-- ============================================================
-- Formulaires publics : l'écriture passe uniquement par l'API
--
-- Les policies d'insertion publiques laissaient n'importe qui remplir
-- `quotes`, `subscribers` et `testimonials` avec la clé publique du site,
-- sans quota ni validation : quelques lignes de script suffisaient à noyer
-- la console admin.
--
-- Les routes `/api/public/quotes`, `/api/public/subscribers` et
-- `/api/public/testimonials` valident les champs, imposent `status` et
-- appliquent un quota par IP et par email. Elles écrivent avec la clé
-- service, qui contourne la RLS.
--
-- ⚠️ À appliquer en même temps que le déploiement des routes : entre les
-- deux, les formulaires du site échouent.
-- ============================================================

-- Devis
DROP POLICY IF EXISTS "Anyone submits quote" ON public.quotes;
DROP POLICY IF EXISTS "quotes_insert" ON public.quotes;

-- Newsletter
DROP POLICY IF EXISTS "subscribers_insert" ON public.subscribers;

-- Témoignages : la modération passe par la console admin.
DROP POLICY IF EXISTS "Anyone submits testimonial" ON public.testimonials;
DROP POLICY IF EXISTS "testimonials_insert" ON public.testimonials;

-- La console admin crée encore des témoignages depuis le navigateur :
-- son rôle lui suffit, le visiteur non.
-- DROP puis CREATE : le fichier reste rejouable (application manuelle).
DROP POLICY IF EXISTS "testimonials_insert_admin" ON public.testimonials;
CREATE POLICY "testimonials_insert_admin" ON public.testimonials
  FOR INSERT WITH CHECK (public.is_admin());

-- Accélère la recherche de doublon faite par la route newsletter.
CREATE INDEX IF NOT EXISTS idx_subscribers_email
  ON public.subscribers (email);
