import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from './supabase-server';

/**
 * Garde des routes réservées aux administrateurs.
 *
 * L'identité vient toujours du cookie de session, jamais du corps de la
 * requête. Le rôle est lu avec la clé service, pour ne pas dépendre des
 * policies RLS le temps de la vérification.
 */

export type AdminAuthResult =
  | { ok: true; user: User; admin: SupabaseClient }
  | { ok: false; status: 401 | 403 | 500; error: string };

/** Client service (contourne RLS). Renvoie null si la clé manque. */
export function createServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // `your_...` est la valeur du fichier d'exemple : inutile d'appeler
  // Supabase avec elle, l'erreur serait moins claire.
  if (!url || !key || key.startsWith('your_')) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireAdmin(): Promise<AdminAuthResult> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { ok: false, status: 401, error: 'Non authentifié' };

  const admin = createServiceClient();
  if (!admin) return { ok: false, status: 500, error: 'Configuration serveur invalide' };

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    return { ok: false, status: 403, error: 'Accès refusé' };
  }

  return { ok: true, user, admin };
}
