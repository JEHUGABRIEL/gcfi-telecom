import type { NextRequest } from 'next/server';
import * as z from 'zod';
import {
  createWriteClient,
  isAllowedOrigin,
  limitByEmail,
  limitByIp,
  rateLimited,
  readJson,
  json,
} from '@/shared/lib/public-form';

// Inscription à la newsletter.
// La réponse est toujours un succès quand l'adresse est valide : répéter
// « déjà inscrit » apprendrait à un inconnu qui figure dans la liste.

const IP_LIMIT = 10;
const IP_WINDOW_SEC = 15 * 60;
const EMAIL_LIMIT = 1;
const EMAIL_WINDOW_SEC = 24 * 60 * 60;

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email invalide').max(150),
  website: z.string().optional().default(''),
});

export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return json({ error: 'Origine non autorisée' }, 403);
  }

  const body = await readJson(request);
  if (body === null) {
    return json({ error: 'Corps de requête invalide' }, 400);
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? 'Email invalide' }, 400);
  }

  const { email, website } = parsed.data;

  if (website) {
    return json({ success: true });
  }

  const perIp = await limitByIp('subscribe', request, IP_LIMIT, IP_WINDOW_SEC);
  if (!perIp.allowed) return rateLimited(perIp.retryAfterSeconds);

  const perEmail = await limitByEmail('subscribe', email, EMAIL_LIMIT, EMAIL_WINDOW_SEC);
  if (!perEmail.allowed) {
    // Déjà reçue récemment : même réponse qu'une inscription neuve.
    return json({ success: true });
  }

  const supabase = createWriteClient();
  if (!supabase) {
    console.error('[subscribers] Client Supabase indisponible');
    return json({ error: 'Service indisponible' }, 500);
  }

  // Déjà présent : rien à faire, et on ne crée pas de doublon.
  const { data: existing } = await supabase
    .from('subscribers')
    .select('id')
    .eq('email', email)
    .limit(1);

  if (!existing?.length) {
    const { error } = await supabase
      .from('subscribers')
      .insert([{ email, subscribed_at: new Date().toISOString() }]);

    if (error) {
      console.error('[subscribers] Insertion impossible :', error.message);
      return json({ error: "L'inscription a échoué. Réessayez plus tard." }, 500);
    }
  }

  return json({ success: true });
}
