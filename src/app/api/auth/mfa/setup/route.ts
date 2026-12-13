import { NextResponse } from 'next/server';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';
import { requireAdmin } from '@/shared/lib/server-auth';

const APP_NAME = 'GCFI Telecom';

// Démarrage de l'activation du MFA.
//
// Le secret TOTP est généré ici, stocké côté serveur et affiché une seule
// fois à l'administrateur (QR code + saisie manuelle). Il n'est jamais
// persisté par le navigateur, et la table qui le contient n'est pas lisible
// avec la clé publique.

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { user, admin } = auth;

  // Un compte déjà protégé ne peut pas réenrôler un second facteur sans le
  // désactiver d'abord : sinon un simple appel suffirait à remplacer le
  // secret et à neutraliser la protection en place.
  const { data: existing } = await admin
    .from('user_mfa_settings')
    .select('enabled')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing?.enabled) {
    return NextResponse.json({ error: 'Le MFA est déjà activé' }, { status: 409 });
  }

  const secret = new OTPAuth.Secret().base32;

  const totp = new OTPAuth.TOTP({
    issuer: APP_NAME,
    label: user.email ?? user.id,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });

  const uri = totp.toString();
  const qrCode = await QRCode.toDataURL(uri);

  const { error: secretError } = await admin
    .from('user_mfa_secrets')
    .upsert({ user_id: user.id, secret }, { onConflict: 'user_id' });

  if (secretError) {
    console.error('[mfa/setup] Écriture du secret impossible :', secretError.message);
    return NextResponse.json({ error: 'Enregistrement impossible' }, { status: 500 });
  }

  // Ligne d'état : `phone` est obligatoire dans le schéma existant, vide ici.
  const { error: settingsError } = await admin
    .from('user_mfa_settings')
    .upsert({
      user_id: user.id,
      phone: '',
      enabled: false,
      failed_attempts: 0,
      locked_until: null,
    }, { onConflict: 'user_id' });

  if (settingsError) {
    console.error('[mfa/setup] État MFA non enregistré :', settingsError.message);
    return NextResponse.json({ error: 'Enregistrement impossible' }, { status: 500 });
  }

  return NextResponse.json({ secret, uri, qrCode });
}
