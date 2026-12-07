-- 0003_rls_and_quota.sql
-- Row Level Security on every table, safe public_profiles view,
-- Basic 3-activity quota trigger, privilege escalation prevention, and safe Leaderboard RPCs.

-- Enable RLS on EVERY table
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visual_styles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- 1. Reference catalogs (public read-only)
DROP POLICY IF EXISTS "templates_select_public" ON public.templates;
CREATE POLICY "templates_select_public"
  ON public.templates FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "visual_styles_select_public" ON public.visual_styles;
CREATE POLICY "visual_styles_select_public"
  ON public.visual_styles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "tags_select_public" ON public.tags;
CREATE POLICY "tags_select_public"
  ON public.tags FOR SELECT
  USING (true);

-- 2. Profiles: owner-only SELECT/UPDATE + safe public_profiles view (never exposes email)
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  id,
  display_name,
  avatar_url,
  is_verified_creator,
  created_at
FROM public.profiles;

ALTER VIEW public.public_profiles SET (security_invoker = false);
REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'authenticated' THEN
    IF NEW.plan_tier IS DISTINCT FROM OLD.plan_tier
      OR NEW.is_verified_creator IS DISTINCT FROM OLD.is_verified_creator
      OR NEW.email IS DISTINCT FROM OLD.email
      OR NEW.id IS DISTINCT FROM OLD.id
    THEN
      RAISE EXCEPTION 'PROFILE_PROTECTED_COLUMN_UPDATE'
        USING ERRCODE = '42501',
              DETAIL = 'Authenticated clients cannot modify protected profile fields.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 3. Folders (owner-only)
DROP POLICY IF EXISTS "folders_owner_all" ON public.folders;
CREATE POLICY "folders_owner_all"
  ON public.folders FOR ALL
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 4. Activities (public/unlisted read, owner-only write) + Basic 3-activity quota trigger
DROP POLICY IF EXISTS "activities_select_visible_or_owner" ON public.activities;
CREATE POLICY "activities_select_visible_or_owner"
  ON public.activities FOR SELECT
  USING (visibility IN ('public', 'unlisted') OR auth.uid() = owner_id);

DROP POLICY IF EXISTS "activities_insert_owner" ON public.activities;
CREATE POLICY "activities_insert_owner"
  ON public.activities FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "activities_update_owner" ON public.activities;
CREATE POLICY "activities_update_owner"
  ON public.activities FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "activities_delete_owner" ON public.activities;
CREATE POLICY "activities_delete_owner"
  ON public.activities FOR DELETE
  USING (auth.uid() = owner_id);

CREATE OR REPLACE FUNCTION public.enforce_basic_activity_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan_tier text;
  v_activity_count integer;
BEGIN
  SELECT plan_tier INTO v_plan_tier
    FROM public.profiles
    WHERE id = NEW.owner_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND'
      USING ERRCODE = '42501';
  END IF;

  IF v_plan_tier = 'basic' THEN
    SELECT count(*)::integer INTO v_activity_count
      FROM public.activities
      WHERE owner_id = NEW.owner_id;

    IF v_activity_count >= 3 THEN
      RAISE EXCEPTION 'BASIC_QUOTA_EXCEEDED'
        USING ERRCODE = '42501',
              DETAIL = 'Basic accounts can create up to 3 activities.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_activities_enforce_basic_quota ON public.activities;
CREATE TRIGGER trg_activities_enforce_basic_quota
  BEFORE INSERT ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_basic_activity_quota();

-- 5. Activity Tags
DROP POLICY IF EXISTS "activity_tags_select_visible" ON public.activity_tags;
CREATE POLICY "activity_tags_select_visible"
  ON public.activity_tags FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.activities a
      WHERE a.id = activity_id
        AND (a.visibility IN ('public', 'unlisted') OR a.owner_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "activity_tags_insert_owner" ON public.activity_tags;
CREATE POLICY "activity_tags_insert_owner"
  ON public.activity_tags FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.activities a
      WHERE a.id = activity_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "activity_tags_delete_owner" ON public.activity_tags;
CREATE POLICY "activity_tags_delete_owner"
  ON public.activity_tags FOR DELETE
  USING (
    EXISTS (
      SELECT 1
      FROM public.activities a
      WHERE a.id = activity_id AND a.owner_id = auth.uid()
    )
  );

-- 6. Likes & Bookmarks
DROP POLICY IF EXISTS "likes_select_public" ON public.likes;
CREATE POLICY "likes_select_public"
  ON public.likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "likes_insert_own" ON public.likes;
CREATE POLICY "likes_insert_own"
  ON public.likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "likes_delete_own" ON public.likes;
CREATE POLICY "likes_delete_own"
  ON public.likes FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_select_own" ON public.bookmarks;
CREATE POLICY "bookmarks_select_own"
  ON public.bookmarks FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON public.bookmarks;
CREATE POLICY "bookmarks_insert_own"
  ON public.bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_delete_own" ON public.bookmarks;
CREATE POLICY "bookmarks_delete_own"
  ON public.bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- 7. Assignments (teacher-only RLS)
DROP POLICY IF EXISTS "assignments_select_teacher" ON public.assignments;
CREATE POLICY "assignments_select_teacher"
  ON public.assignments FOR SELECT
  USING (auth.uid() = teacher_id);

DROP POLICY IF EXISTS "assignments_insert_teacher" ON public.assignments;
CREATE POLICY "assignments_insert_teacher"
  ON public.assignments FOR INSERT
  WITH CHECK (auth.uid() = teacher_id);

DROP POLICY IF EXISTS "assignments_update_teacher" ON public.assignments;
CREATE POLICY "assignments_update_teacher"
  ON public.assignments FOR UPDATE
  USING (auth.uid() = teacher_id)
  WITH CHECK (auth.uid() = teacher_id);

DROP POLICY IF EXISTS "assignments_delete_teacher" ON public.assignments;
CREATE POLICY "assignments_delete_teacher"
  ON public.assignments FOR DELETE
  USING (auth.uid() = teacher_id);

-- 8. Submissions (teacher-only SELECT/DELETE; NO anon/authenticated INSERT policy)
DROP POLICY IF EXISTS "submissions_select_teacher" ON public.submissions;
CREATE POLICY "submissions_select_teacher"
  ON public.submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.assignments a
      WHERE a.id = assignment_id AND a.teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "submissions_delete_teacher" ON public.submissions;
CREATE POLICY "submissions_delete_teacher"
  ON public.submissions FOR DELETE
  USING (
    EXISTS (
      SELECT 1
      FROM public.assignments a
      WHERE a.id = assignment_id AND a.teacher_id = auth.uid()
    )
  );

-- 9. Rate limits: zero public policies, revoke direct client privileges
REVOKE ALL ON public.rate_limits FROM PUBLIC, anon, authenticated;

-- 10. Safe Leaderboard SECURITY DEFINER RPCs (exposes zero PII / zero item_responses_json)
CREATE OR REPLACE FUNCTION public.get_activity_leaderboard(p_activity_id uuid)
RETURNS TABLE(
  student_name text,
  score integer,
  max_score integer,
  duration_ms integer,
  submitted_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.student_name,
    s.score,
    s.max_score,
    s.duration_ms,
    s.submitted_at
  FROM public.submissions s
  INNER JOIN public.assignments a ON a.id = s.assignment_id
  INNER JOIN public.activities act ON act.id = a.activity_id
  WHERE act.id = p_activity_id
    AND a.show_leaderboard = true
    AND (act.visibility IN ('public', 'unlisted') OR act.owner_id = auth.uid())
  ORDER BY s.score DESC, s.duration_ms ASC, s.submitted_at ASC
  LIMIT 50;
$$;

CREATE OR REPLACE FUNCTION public.get_assignment_leaderboard(p_access_code text)
RETURNS TABLE(
  student_name text,
  score integer,
  max_score integer,
  duration_ms integer,
  submitted_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.student_name,
    s.score,
    s.max_score,
    s.duration_ms,
    s.submitted_at
  FROM public.submissions s
  INNER JOIN public.assignments a ON a.id = s.assignment_id
  WHERE a.access_code = upper(trim(p_access_code))
    AND a.show_leaderboard = true
  ORDER BY s.score DESC, s.duration_ms ASC, s.submitted_at ASC
  LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.get_activity_leaderboard(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_activity_leaderboard(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_assignment_leaderboard(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_assignment_leaderboard(text) TO anon, authenticated;
