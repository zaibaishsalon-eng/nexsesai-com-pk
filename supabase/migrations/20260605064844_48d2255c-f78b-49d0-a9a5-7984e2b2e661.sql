
-- Prevent clients from changing their own subscription plan; only service_role can.
CREATE OR REPLACE FUNCTION public.prevent_plan_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (auth.role() IS DISTINCT FROM 'service_role') THEN
    IF NEW.plan IS DISTINCT FROM OLD.plan THEN
      RAISE EXCEPTION 'plan can only be changed by the server';
    END IF;
    IF NEW.plan_updated_at IS DISTINCT FROM OLD.plan_updated_at THEN
      NEW.plan_updated_at := OLD.plan_updated_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_prevent_plan_self_update ON public.profiles;
CREATE TRIGGER profiles_prevent_plan_self_update
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_plan_self_update();

-- Restrict storage.objects SELECT on user-images so anonymous/users cannot list other users' files.
-- Public URLs (getPublicUrl) for the public bucket continue to work without RLS.
DROP POLICY IF EXISTS "Public read user-images" ON storage.objects;
CREATE POLICY "Users read own user-images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'user-images' AND (storage.foldername(name))[1] = auth.uid()::text);
