CREATE TABLE public.generated_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  prompt text NOT NULL,
  model text,
  aspect_ratio text,
  duration int,
  video_url text,
  status text NOT NULL DEFAULT 'pending',
  prediction_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.generated_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY vid_all_own ON public.generated_videos FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER set_videos_updated_at BEFORE UPDATE ON public.generated_videos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();