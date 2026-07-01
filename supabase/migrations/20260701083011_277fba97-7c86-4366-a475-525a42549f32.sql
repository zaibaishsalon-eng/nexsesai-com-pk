
-- 1) Enforce plan lock via trigger + column privileges
DROP TRIGGER IF EXISTS trg_prevent_plan_self_update ON public.profiles;
CREATE TRIGGER trg_prevent_plan_self_update
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_plan_self_update();

REVOKE UPDATE (plan, plan_updated_at) ON public.profiles FROM authenticated, anon;

-- 2) Move replicate_api_token to a server-only table
CREATE TABLE IF NOT EXISTS public.user_secrets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  replicate_api_token text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.user_secrets TO service_role;
-- Intentionally no grants to anon/authenticated: only edge functions (service_role) may read/write.

ALTER TABLE public.user_secrets ENABLE ROW LEVEL SECURITY;
-- No policies: RLS denies all access to non-service_role callers.

-- Migrate existing tokens
INSERT INTO public.user_secrets (user_id, replicate_api_token)
SELECT id, replicate_api_token FROM public.profiles WHERE replicate_api_token IS NOT NULL
ON CONFLICT (user_id) DO UPDATE SET replicate_api_token = EXCLUDED.replicate_api_token, updated_at = now();

ALTER TABLE public.profiles DROP COLUMN IF EXISTS replicate_api_token;
