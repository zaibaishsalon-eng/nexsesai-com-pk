
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS credits integer NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS credits_reset_at timestamptz NOT NULL DEFAULT (date_trunc('day', now()) + interval '1 day');

-- Lock credit columns from direct client updates
REVOKE UPDATE (credits, credits_reset_at) ON public.profiles FROM authenticated, anon;

-- Deduct 1 credit atomically; returns remaining credits or -1 if insufficient
CREATE OR REPLACE FUNCTION public.consume_credit()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining integer;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  UPDATE public.profiles
    SET credits = credits - 1
    WHERE id = uid AND credits > 0
    RETURNING credits INTO remaining;

  IF remaining IS NULL THEN
    RETURN -1;
  END IF;
  RETURN remaining;
END;
$$;

GRANT EXECUTE ON FUNCTION public.consume_credit() TO authenticated;

-- Reset all users to 10 credits (called by cron via service_role)
CREATE OR REPLACE FUNCTION public.reset_daily_credits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
    SET credits = 10,
        credits_reset_at = date_trunc('day', now()) + interval '1 day';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reset_daily_credits() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_daily_credits() TO service_role;

-- Schedule daily reset at 00:00 UTC
CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  PERFORM cron.unschedule('reset-daily-credits');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'reset-daily-credits',
  '0 0 * * *',
  $$SELECT public.reset_daily_credits();$$
);

-- Give existing users 10 credits
UPDATE public.profiles SET credits = 10 WHERE credits IS NULL OR credits < 10;
