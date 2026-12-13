-- ============================================================
-- Fermer l'edge function `send-emails`
--
-- La fonction était déployée avec `verify_jwt = false` et n'attendait aucun
-- jeton : un simple POST public la lançait. Elle vide `emails_queue`, donc un
-- visiteur pouvait épuiser le quota Brevo (300 emails/jour) et faire marquer
-- des emails comme envoyés sans qu'ils partent.
--
-- La fonction exige maintenant `Authorization: Bearer <clé service>`. Le
-- Database Webhook de production envoie déjà ce jeton. Le job pg_cron, lui,
-- n'envoyait rien : on lui fait lire la clé dans Vault pour ne pas l'écrire
-- dans `cron.job`.
--
-- Mise en service (une fois) :
--     select vault.create_secret('<clé service>', 'email_worker_key');
--     select public.enable_email_drain();   -- si la vidange était active
-- ============================================================

CREATE EXTENSION IF NOT EXISTS supabase_vault;

-- En-têtes d'appel, lus à chaque exécution du job : la clé reste dans Vault et
-- n'apparaît pas dans le texte du job.
CREATE OR REPLACE FUNCTION public.email_worker_headers()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_key text;
BEGIN
  SELECT d.decrypted_secret INTO v_key
  FROM vault.decrypted_secrets d
  WHERE d.name = 'email_worker_key'
  LIMIT 1;

  IF v_key IS NULL THEN
    RAISE EXCEPTION
      'Clé service absente de Vault. Exécutez : select vault.create_secret(''<clé service>'', ''email_worker_key'');';
  END IF;

  RETURN jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || v_key
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.email_worker_headers() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.email_worker_headers() FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.enable_email_drain()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_url        text := 'https://tivlllahuykbfnawwhba.supabase.co/functions/v1/send-emails';
  v_net_schema text;
BEGIN
  -- Échoue tôt, avec un message clair, si la clé manque : un job qui renvoie
  -- 401 à chaque passage ne se verrait pas.
  PERFORM public.email_worker_headers();

  SELECT n.nspname INTO v_net_schema
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
  WHERE p.proname = 'http_post'
  LIMIT 1;

  IF v_net_schema IS NULL THEN
    RAISE EXCEPTION 'pg_net introuvable : http_post absent de tout schéma.';
  END IF;

  -- cron.schedule remplace le job de même nom s'il existe : rejouable sans
  -- effet de bord.
  RETURN cron.schedule(
    'drain-emails-queue',
    '*/5 * * * *',
    format(
      $job$select %I.http_post(
        url := %L,
        headers := public.email_worker_headers(),
        body := '{}'::jsonb,
        timeout_milliseconds := 20000
      );$job$,
      v_net_schema,
      v_url
    )
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.enable_email_drain()  FROM PUBLIC;
REVOKE ALL ON FUNCTION public.disable_email_drain() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enable_email_drain()  FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.disable_email_drain() FROM anon, authenticated;
