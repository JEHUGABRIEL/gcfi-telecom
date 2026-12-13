-- ============================================================
-- Lectures publiques et rôles
--
-- Trois défauts restaient ouverts :
--   1. `testimonials_select` et `comments_select` étaient en `USING (true)` :
--      la clé publique du site lisait les témoignages en attente et tous les
--      commentaires, y compris ceux refusés.
--   2. `comments_insert` acceptait tout utilisateur connecté, sans lien avec
--      l'auteur, et le statut par défaut était `approved` : un commentaire
--      s'affichait sans modération.
--   3. Cinq policies d'administration s'appuyaient sur l'adresse codée en dur
--      `jehubin@gmail.com`. `authenticated` pouvait modifier les `trainings`,
--      donc n'importe quel compte client.
--
-- ⚠️ Le site public filtre déjà `status = 'approved'` : aucune page ne perd
-- de contenu approuvé. La console admin garde l'accès complet via `is_admin()`.
-- ============================================================

-- ── Témoignages ────────────────────────────────────────────────
-- Seuls les témoignages approuvés et non supprimés sont lisibles sans compte.
-- « Admins manage testimonials » (USING is_admin()) couvre déjà l'admin.
DROP POLICY IF EXISTS "testimonials_select" ON public.testimonials;
CREATE POLICY "testimonials_select" ON public.testimonials
  FOR SELECT USING (deleted_at IS NULL AND status = 'approved');

-- ── Commentaires ───────────────────────────────────────────────
-- Un commentaire naît en attente. Avant, le défaut `approved` le publiait
-- aussitôt.
ALTER TABLE public.comments ALTER COLUMN status SET DEFAULT 'pending';

DROP POLICY IF EXISTS "comments_select" ON public.comments;
CREATE POLICY "comments_select" ON public.comments
  FOR SELECT USING (status = 'approved');

-- Auteur obligatoire, et statut imposé : le client ne choisit pas « approved ».
DROP POLICY IF EXISTS "comments_insert" ON public.comments;
CREATE POLICY "comments_insert" ON public.comments
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- ── Adresse codée en dur → is_admin() ──────────────────────────
-- Même droit, mais il suit le rôle en base : un changement d'adresse ou un
-- second administrateur n'oblige plus à rejouer une migration.
DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;
CREATE POLICY "Admins manage profiles" ON public.profiles
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage all comments" ON public.comments;
CREATE POLICY "Admins manage comments" ON public.comments
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Ces trois policies ne servaient à rien : les policies `notifications_*`,
-- `global_notifications_*` et « Admins manage orders » couvrent déjà
-- l'administrateur avec `is_admin()`. On les supprime sans les recréer.
DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;
DROP POLICY IF EXISTS "Admins can manage notifications" ON public.global_notifications;
DROP POLICY IF EXISTS "Admins can manage orders" ON public.orders;

-- ── Formations ─────────────────────────────────────────────────
-- `auth.role() = 'authenticated'` ne dit rien du rôle métier : tout compte
-- client pouvait créer, modifier ou supprimer une formation. Les écritures
-- viennent uniquement de la console admin.
DROP POLICY IF EXISTS "Allow authenticated delete" ON public.trainings;
DROP POLICY IF EXISTS "Allow authenticated insert" ON public.trainings;
DROP POLICY IF EXISTS "Allow authenticated update" ON public.trainings;
DROP POLICY IF EXISTS "Enable all for authenticated" ON public.trainings;
DROP POLICY IF EXISTS "Admins manage trainings" ON public.trainings;
CREATE POLICY "Admins manage trainings" ON public.trainings
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- « Allow public read » reste en place : le catalogue est public.
