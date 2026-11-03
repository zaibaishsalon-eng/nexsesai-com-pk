-- Monthly image-generation tracking for Pro users
ALTER TABLE public.profiles
  ADD COLUMN image_month_count integer NOT NULL DEFAULT 0,
  ADD COLUMN image_month_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'utc')::date);

-- BYOK personal API key storage (managed by edge functions only)
ALTER TABLE public.user_secrets
  ADD COLUMN byok_api_key text;
GRANT ALL ON public.user_secrets TO service_role;

-- Admin roles (server-side bypass via has_role)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Unified image quota: free = 10/day, pro = 500/month. Returns remaining allowance, -1 when exhausted.
CREATE OR REPLACE FUNCTION public.consume_image_quota(_user uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  plan text;
  today date := (now() at time zone 'utc')::date;
  this_month date := date_trunc('month', (now() at time zone 'utc'))::date;
  result integer;
BEGIN
  SELECT p.plan INTO plan FROM public.profiles p WHERE p.id = _user;
  IF COALESCE(plan, 'free') = 'free' THEN
    UPDATE public.profiles SET image_count = 0, usage_date = today
      WHERE id = _user AND usage_date < today;
    UPDATE public.profiles SET image_count = image_count + 1
      WHERE id = _user AND image_count < 10 RETURNING image_count INTO result;
  ELSE
    UPDATE public.profiles SET image_month_count = 0, image_month_date = this_month
      WHERE id = _user AND image_month_date < this_month;
    UPDATE public.profiles SET image_month_count = image_month_count + 1
      WHERE id = _user AND image_month_count < 500 RETURNING image_month_count INTO result;
  END IF;
  RETURN COALESCE(result, -1);
END $$;