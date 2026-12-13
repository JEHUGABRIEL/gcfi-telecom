-- ============================================================
-- MFA : le secret TOTP passe côté serveur
--
-- Constat : `user_mfa_settings` n'avait aucune colonne `secret`, et aucune
-- policy UPDATE. L'activation du MFA échouait donc toujours en silence, et
-- le backoffice restait protégé par le seul mot de passe.
--
-- Nouvelle organisation :
--   • `user_mfa_secrets` garde le secret TOTP. RLS active, aucune policy :
--     ni `anon` ni `authenticated` ne peuvent le lire. Seule la clé service
--     y accède (routes `/api/auth/mfa/*` et `/api/auth/verify-mfa`).
--   • `user_mfa_settings` garde l'état (`enabled`) et le verrouillage
--     anti-brute-force. Aucune policy d'écriture : les mises à jour passent
--     par la clé service, jamais par le navigateur. Un client ne peut donc
--     ni activer ni désactiver le MFA sans fournir un code valide.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.user_mfa_secrets (
  user_id    uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  secret     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_mfa_secrets ENABLE ROW LEVEL SECURITY;

-- RLS sans policy bloque déjà les lignes ; on retire aussi les droits par
-- défaut que Supabase accorde aux rôles publics sur les nouvelles tables.
REVOKE ALL ON TABLE public.user_mfa_secrets FROM anon, authenticated;
GRANT ALL ON TABLE public.user_mfa_secrets TO service_role;

COMMENT ON TABLE public.user_mfa_secrets IS
  'Secrets TOTP. Aucun accès client : lecture et écriture par la clé service uniquement.';

-- ------------------------------------------------------------
-- Aucun compte ne doit rester « MFA activé » sans secret : le middleware
-- exigerait un code que personne ne peut produire, et l'admin serait
-- enfermé dehors. On désactive ces lignes orphelines.
-- ------------------------------------------------------------
UPDATE public.user_mfa_settings s
   SET enabled = false
 WHERE s.enabled = true
   AND NOT EXISTS (
     SELECT 1 FROM public.user_mfa_secrets x WHERE x.user_id = s.user_id
   );
