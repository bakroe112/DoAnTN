export const group = "11111111-1111-4111-8111-111111111111"
export const camera = "22222222-2222-4222-8222-222222222222"
export const member = "33333333-3333-4333-8333-333333333333"
export const outsider = "44444444-4444-4444-8444-444444444444"

export const fixture = `
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA storage;
CREATE TABLE public.care_groups (id uuid PRIMARY KEY);
CREATE TABLE public.care_group_members (group_id uuid, user_id uuid, status text);
CREATE TABLE public.care_group_cameras (id uuid PRIMARY KEY, group_id uuid REFERENCES public.care_groups(id));
CREATE TABLE public.camera_detection_events (
  id uuid PRIMARY KEY, group_id uuid NOT NULL REFERENCES public.care_groups(id) ON DELETE CASCADE,
  camera_id uuid REFERENCES public.care_group_cameras(id) ON DELETE SET NULL,
  camera_name text NOT NULL, event_type text NOT NULL CHECK (event_type IN ('fall', 'needs_check')),
  occurred_at timestamptz NOT NULL, track_id bigint, confidence double precision
);
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
CREATE TABLE storage.objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text REFERENCES storage.buckets(id),
  name text NOT NULL, created_at timestamptz DEFAULT now(), UNIQUE(bucket_id, name)
);
CREATE FUNCTION public.is_active_member(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.care_group_members
    WHERE group_id = target AND status = 'active'
      AND user_id::text = current_setting('request.jwt.claim.sub', true));
$$;
ALTER TABLE public.camera_detection_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY camera_events_members_read ON public.camera_detection_events FOR SELECT TO authenticated
  USING (public.is_active_member(group_id));
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA storage TO authenticated, service_role;
GRANT SELECT ON public.camera_detection_events, storage.objects TO authenticated;
GRANT ALL ON public.camera_detection_events, public.care_groups, public.care_group_cameras,
  public.care_group_members, storage.objects, storage.buckets TO service_role;
INSERT INTO public.care_groups VALUES ('${group}');
INSERT INTO public.care_group_cameras VALUES ('${camera}', '${group}');
INSERT INTO public.care_group_members VALUES ('${group}', '${member}', 'active');
`
