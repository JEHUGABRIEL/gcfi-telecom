import type { NextRequest } from 'next/server';
import * as z from 'zod';
import {
  createWriteClient,
  isAllowedOrigin,
  limitByEmail,
  limitByIp,
  normalizeServiceType,
  rateLimited,
  readJson,
  json,
} from '@/shared/lib/public-form';

// Demande de devis.
// Deux quotas : par IP, contre le balayage ; par email, contre le harcèlement
// d'une même boîte. La valeur `status` et le type de service sont imposés ici,
// jamais lus depuis le corps de la requête.

const IP_LIMIT = 5;
const IP_WINDOW_SEC = 15 * 60;
const EMAIL_LIMIT = 2;
const EMAIL_WINDOW_SEC = 60 * 60;

const quoteSchema = z.object({
  full_name: z.string().trim().min(2, 'Nom trop court').max(100, 'Nom trop long'),
  email: z.string().trim().toLowerCase().email('Email invalide').max(150),
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  service_type: z.string().trim().min(1, 'Service requis').max(50),
  message: z.string().trim().min(10, 'Message trop court').max(2000, 'Message trop long'),
  budget: z.string().trim().max(50).optional().default(''),
  // Champ invisible pour les humains : rempli ⇒ bot.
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

  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? 'Champs invalides' }, 400);
  }

  const data = parsed.data;

  if (data.website) {
    // Bot : on répond comme si tout s'était bien passé.
    return json({ success: true });
  }

  const serviceType = normalizeServiceType(data.service_type);
  if (!serviceType) {
    return json({ error: 'Type de service invalide' }, 400);
  }

  const perIp = await limitByIp('quote', request, IP_LIMIT, IP_WINDOW_SEC);
  if (!perIp.allowed) return rateLimited(perIp.retryAfterSeconds);

  const perEmail = await limitByEmail('quote', data.email, EMAIL_LIMIT, EMAIL_WINDOW_SEC);
  if (!perEmail.allowed) return rateLimited(perEmail.retryAfterSeconds);

  const supabase = createWriteClient();
  if (!supabase) {
    console.error('[quotes] Client Supabase indisponible');
    return json({ error: 'Service indisponible' }, 500);
  }

  const { error } = await supabase.from('quotes').insert([{
    full_name: data.full_name,
    email: data.email,
    phone: data.phone || null,
    company: data.company || null,
    service_type: serviceType,
    message: data.message,
    budget: data.budget || null,
    status: 'nouveau',
  }]);

  if (error) {
    console.error('[quotes] Insertion impossible :', error.message);
    return json({ error: "L'envoi a échoué. Réessayez plus tard." }, 500);
  }

  return json({ success: true });
}
