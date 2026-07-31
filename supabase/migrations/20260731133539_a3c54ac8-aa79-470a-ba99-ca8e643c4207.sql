ALTER TABLE public.profiles ALTER COLUMN credits SET DEFAULT 15;

CREATE OR REPLACE FUNCTION public.check_and_reset_credits()
 RETURNS TABLE(credits integer, last_login_date date)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  UPDATE public.profiles p
    SET credits = 15,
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
$function$;

CREATE OR REPLACE FUNCTION public.reset_daily_credits()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.profiles
    SET credits = 15,
        credits_reset_at = date_trunc('day', now()) + interval '1 day';
END;
$function$;

UPDATE public.profiles SET credits = 15 WHERE credits <= 10;