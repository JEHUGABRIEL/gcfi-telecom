import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import * as z from 'zod';
import * as OTPAuth from 'otpauth';
import { requireAdmin } from '@/shared/lib/server-auth';
import { consumeRateLimit } from '@/shared/lib/auth-rate-limit';

const APP_NAME = 'GCFI Telecom';

// Activation ou désactivation du MFA.
//
// Le code TOTP est vérifié ici, pas seulement dans le navigateur : sans cela,
// une session admin volée pourrait couper le second facteur d'un simple appel
// à l'API. Cinq essais par quart d'heure et par compte suffisent à un humain
// et rendent le tâtonnement inutile.

const MAX_ATTEMPTS = 5;
const WINDOW_SEC = 15 * 60;

const bodySchema = z.object({
  enabled: z.boolean(),
  token: z.string().regex(/^\d{6}$/, 'Code invalide'),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { user, admin } = auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corps de requête invalide' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Paramètres invalides' },
      { status: 400 }
    );
  }

  const { enabled, token } = parsed.data;

  // Quota avant toute lecture de secret : un code faux ne doit pas coûter
  // une requête de plus qu'un code juste.
  const limit = await consumeRateLimit(`mfa-state:${user.id}`, MAX_ATTEMPTS, WINDOW_SEC);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Réessayez dans quelques minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const { data: secretRow } = await admin
    .from('user_mfa_secrets')
    .select('secret')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!secretRow?.secret) {
    return NextResponse.json({ error: 'MFA non configuré' }, { status: 400 });
  }

  const totp = new OTPAuth.TOTP({
    issuer: APP_NAME,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretRow.secret),
  });

  // window: 1 tolère ±30 s de décalage d'horloge.
  const delta = totp.validate({ token, window: 1 });
  if (delta === null) {
    // On compte aussi les échecs dans le verrouillage partagé avec la
    // connexion, pour qu'une session volée ne puisse pas tâtonner.
    const { data: settings } = await admin
      .from('user_mfa_settings')
      .select('failed_attempts')
      .eq('user_id', user.id)
      .maybeSingle();

    const attempts = (settings?.failed_attempts ?? 0) + 1;
    await admin
      .from('user_mfa_settings')
      .update({ failed_attempts: attempts >= MAX_ATTEMPTS ? 0 : attempts })
      .eq('user_id', user.id);

    return NextResponse.json({ error: 'Code incorrect ou expiré' }, { status: 401 });
  }

  const { error: updateError } = await admin
    .from('user_mfa_settings')
    .update({
      enabled,
      failed_attempts: 0,
      locked_until: null,
    })
    .eq('user_id', user.id);

  if (updateError) {
    console.error('[mfa/state] Mise à jour impossible :', updateError.message);
    return NextResponse.json({ error: 'Enregistrement impossible' }, { status: 500 });
  }

  if (!enabled) {
    // Désactivation : le secret disparaît. Réactiver demande un nouvel
    // enrôlement, donc un nouveau scan du QR code.
    const { error: deleteError } = await admin
      .from('user_mfa_secrets')
      .delete()
      .eq('user_id', user.id);

    if (deleteError) {
      console.error('[mfa/state] Suppression du secret impossible :', deleteError.message);
    }
  }

  return NextResponse.json({ success: true, enabled });
}
