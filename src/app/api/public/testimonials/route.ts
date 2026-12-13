import type { NextRequest } from 'next/server';
import * as z from 'zod';
import {
  createWriteClient,
  isAllowedOrigin,
  limitByIp,
  rateLimited,
  readJson,
  json,
} from '@/shared/lib/public-form';

// Dépôt d'un témoignage.
// Le statut est forcé à « pending » : un visiteur ne publie jamais directement
// sur la page d'accueil, la modération passe par la console admin.

const IP_LIMIT = 3;
const IP_WINDOW_SEC = 60 * 60;

const testimonialSchema = z.object({
  name: z.string().trim().min(2, 'Nom trop court').max(80, 'Nom trop long'),
  role: z.string().trim().min(2, 'Fonction trop courte').max(80, 'Fonction trop longue'),
  content: z.string().trim().min(10, 'Témoignage trop court').max(1000, 'Témoignage trop long'),
  rating: z.coerce.number().int().min(1).max(5).optional().default(5),
  lang: z.enum(['fr', 'en']).optional().default('fr'),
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

  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? 'Champs invalides' }, 400);
  }

  const data = parsed.data;

  if (data.website) {
    return json({ success: true });
  }

  const perIp = await limitByIp('testimonial', request, IP_LIMIT, IP_WINDOW_SEC);
  if (!perIp.allowed) return rateLimited(perIp.retryAfterSeconds);

  const supabase = createWriteClient();
  if (!supabase) {
    console.error('[testimonials] Client Supabase indisponible');
    return json({ error: 'Service indisponible' }, 500);
  }

  const { error } = await supabase.from('testimonials').insert([{
    name: data.name,
    role: data.role,
    content: data.content,
    rating: data.rating,
    lang: data.lang,
    status: 'pending',
  }]);

  if (error) {
    console.error('[testimonials] Insertion impossible :', error.message);
    return json({ error: "L'envoi a échoué. Réessayez plus tard." }, 500);
  }

  return json({ success: true });
}
