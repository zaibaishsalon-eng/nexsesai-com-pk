
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_date date;

-- Remove pg_cron daily reset job if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname IN ('reset_daily_credits','daily_credit_reset');
  END IF;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.check_and_reset_credits()
RETURNS TABLE(credits integer, last_login_date date)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  UPDATE public.profiles p
    SET credits = 10,
        last_login_date = today,
        credits_reset_at = ((today + 1)::timestamp at time zone 'utc')
    WHERE p.id = uid
      AND (p.last_login_date IS NULL OR p.last_login_date < today);

  UPDATE public.profiles p
    SET last_login_date = today
    WHERE p.id = uid AND p.last_login_date IS DISTINCT FROM today;

  RETURN QUERY
    SELECT p.credits, p.last_login_date FROM public.profiles p WHERE p.id = uid;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_reset_credits() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_reset_credits() TO service_role;
