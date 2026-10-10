ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS chat_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS image_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS usage_date date NOT NULL DEFAULT ((now() at time zone 'utc')::date);

CREATE OR REPLACE FUNCTION public.prevent_plan_self_update()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF (auth.role() IS DISTINCT FROM 'service_role') THEN
    IF NEW.plan IS DISTINCT FROM OLD.plan THEN
      RAISE EXCEPTION 'plan can only be changed by the server';
    END IF;
    NEW.plan_updated_at := OLD.plan_updated_at;
    NEW.chat_count := OLD.chat_count;
    NEW.image_count := OLD.image_count;
    NEW.usage_date := OLD.usage_date;
  END IF;
  RETURN NEW;
END;
$function$;

-- Atomically consume one daily unit. Returns new count, or -1 when the limit is reached.
CREATE OR REPLACE FUNCTION public.consume_daily_usage(_user uuid, _kind text, _limit integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  today date := (now() at time zone 'utc')::date;
  result integer;
BEGIN
  UPDATE public.profiles SET chat_count = 0, image_count = 0, usage_date = today
    WHERE id = _user AND usage_date < today;
  IF _kind = 'chat' THEN
    UPDATE public.profiles SET chat_count = chat_count + 1
      WHERE id = _user AND chat_count < _limit RETURNING chat_count INTO result;
  ELSIF _kind = 'image' THEN
    UPDATE public.profiles SET image_count = image_count + 1
      WHERE id = _user AND image_count < _limit RETURNING image_count INTO result;
  ELSE
    RAISE EXCEPTION 'invalid kind';
  END IF;
  RETURN COALESCE(result, -1);
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_daily_usage(uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_daily_usage(uuid, text, integer) TO service_role;