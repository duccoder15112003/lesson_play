-- 0002_core_tables.sql
-- Core domain tables, FTS search vector trigger, like_count trigger, signup trigger, and rate limiter RPC.

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 1. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  country_code char(2) NOT NULL DEFAULT 'VN',
  locale text NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi', 'en')),
  plan_tier text NOT NULL DEFAULT 'basic' CHECK (plan_tier IN ('basic', 'standard', 'pro', 'school')),
  is_verified_creator boolean NOT NULL DEFAULT false,
  marketing_opt_in boolean NOT NULL DEFAULT false,
  accepted_terms_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_display_name text;
  v_country_code char(2);
  v_locale text;
  v_marketing_opt_in boolean;
  v_accepted_terms_at timestamptz;
BEGIN
  v_email := COALESCE(NEW.email, NEW.id::text || '@users.lessonplay.local');
  v_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
    split_part(v_email, '@', 1)
  );
  v_country_code := upper(COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'country_code'), ''), 'VN'))::char(2);
  v_locale := CASE
    WHEN NEW.raw_user_meta_data->>'locale' IN ('vi', 'en') THEN NEW.raw_user_meta_data->>'locale'
    ELSE 'vi'
  END;
  v_marketing_opt_in := COALESCE((NEW.raw_user_meta_data->>'marketing_opt_in')::boolean, false);
  v_accepted_terms_at := CASE
    WHEN NULLIF(trim(NEW.raw_user_meta_data->>'accepted_terms_at'), '') IS NOT NULL
      THEN (NEW.raw_user_meta_data->>'accepted_terms_at')::timestamptz
    ELSE now()
  END;

  INSERT INTO public.profiles (
    id,
    email,
    display_name,
    avatar_url,
    country_code,
    locale,
    plan_tier,
    marketing_opt_in,
    accepted_terms_at
  )
  VALUES (
    NEW.id,
    v_email,
    v_display_name,
    NULLIF(trim(NEW.raw_user_meta_data->>'avatar_url'), ''),
    v_country_code,
    v_locale,
    'basic',
    v_marketing_opt_in,
    v_accepted_terms_at
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 2. Folders
CREATE TABLE IF NOT EXISTS public.folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  parent_id uuid REFERENCES public.folders(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_folders_owner ON public.folders (owner_id, name);

DROP TRIGGER IF EXISTS trg_folders_updated_at ON public.folders;
CREATE TRIGGER trg_folders_updated_at
  BEFORE UPDATE ON public.folders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Activities
CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES public.folders(id) ON DELETE SET NULL,
  forked_from_id uuid REFERENCES public.activities(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  slug text NOT NULL,
  instruction text NOT NULL DEFAULT '',
  schema_type text NOT NULL CHECK (
    schema_type IN (
      'QUESTION_SET',
      'PAIR_SET',
      'GROUP_SET',
      'ITEM_LIST',
      'CLOZE_TEXT',
      'SENTENCE_LIST',
      'WORD_LIST'
    )
  ),
  content_json jsonb NOT NULL,
  default_template_key text NOT NULL REFERENCES public.templates(key),
  default_visual_style_key text NOT NULL DEFAULT 'classic' REFERENCES public.visual_styles(key),
  font_key text NOT NULL DEFAULT 'default' CHECK (font_key IN ('default', 'primary')),
  settings_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'unlisted', 'public')),
  locale text NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi', 'en')),
  like_count integer NOT NULL DEFAULT 0 CHECK (like_count >= 0),
  play_count integer NOT NULL DEFAULT 0 CHECK (play_count >= 0),
  search_vector tsvector,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.activities_search_vector_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', public.unaccent(coalesce(NEW.title, ''))), 'A') ||
    setweight(to_tsvector('simple', public.unaccent(coalesce(NEW.instruction, ''))), 'B') ||
    setweight(to_tsvector('simple', public.unaccent(coalesce(NEW.content_json::text, ''))), 'C');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_activities_search_vector ON public.activities;
CREATE TRIGGER trg_activities_search_vector
  BEFORE INSERT OR UPDATE OF title, instruction, content_json
  ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.activities_search_vector_update();

DROP TRIGGER IF EXISTS trg_activities_updated_at ON public.activities;
CREATE TRIGGER trg_activities_updated_at
  BEFORE UPDATE ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_activities_search_vector
  ON public.activities USING GIN (search_vector);

CREATE INDEX IF NOT EXISTS idx_activities_owner_visibility
  ON public.activities (owner_id, visibility, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_activities_public_feed
  ON public.activities (visibility, like_count DESC, created_at DESC)
  WHERE visibility = 'public';

CREATE INDEX IF NOT EXISTS idx_activities_template
  ON public.activities (default_template_key);

-- 4. Tags & Activity Tags
CREATE TABLE IF NOT EXISTS public.tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  category text NOT NULL CHECK (category IN ('age', 'subject', 'topic')),
  label_vi text NOT NULL,
  label_en text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.activity_tags (
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (activity_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_activity_tags_tag ON public.activity_tags (tag_id, activity_id);

-- 5. Likes & Bookmarks
CREATE TABLE IF NOT EXISTS public.likes (
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (activity_id, user_id)
);

CREATE OR REPLACE FUNCTION public.sync_activity_like_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.activities
      SET like_count = like_count + 1
      WHERE id = NEW.activity_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.activities
      SET like_count = GREATEST(0, like_count - 1)
      WHERE id = OLD.activity_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_likes_sync_count ON public.likes;
CREATE TRIGGER trg_likes_sync_count
  AFTER INSERT OR DELETE ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_activity_like_count();

CREATE TABLE IF NOT EXISTS public.bookmarks (
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (activity_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.bookmarks (user_id, created_at DESC);

-- 6. Assignments & Submissions (COPPA/FERPA Zero PII)
CREATE TABLE IF NOT EXISTS public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  access_code text UNIQUE NOT NULL,
  title text NOT NULL,
  template_key text NOT NULL REFERENCES public.templates(key),
  visual_style_key text NOT NULL REFERENCES public.visual_styles(key),
  font_key text NOT NULL DEFAULT 'default' CHECK (font_key IN ('default', 'primary')),
  locked_settings_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  registration_mode text NOT NULL DEFAULT 'enter_name' CHECK (registration_mode IN ('enter_name', 'anonymous')),
  deadline_at timestamptz,
  show_answers boolean NOT NULL DEFAULT true,
  show_leaderboard boolean NOT NULL DEFAULT true,
  allow_restart boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assignments_teacher ON public.assignments (teacher_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assignments_activity ON public.assignments (activity_id);

CREATE TABLE IF NOT EXISTS public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_name text NOT NULL CHECK (char_length(student_name) BETWEEN 1 AND 60),
  score integer NOT NULL CHECK (score >= 0),
  max_score integer NOT NULL CHECK (max_score >= 0),
  duration_ms integer NOT NULL CHECK (duration_ms >= 0),
  item_responses_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment_rank
  ON public.submissions (assignment_id, score DESC, duration_ms ASC, submitted_at ASC);

-- 7. Rate Limits & Atomic RPC
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 1,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS TABLE(allowed boolean, remaining integer, reset_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.rate_limits%ROWTYPE;
  v_new_expires timestamptz;
BEGIN
  IF p_limit <= 0 OR p_window_seconds <= 0 THEN
    RETURN QUERY SELECT false, 0, v_now;
    RETURN;
  END IF;

  v_new_expires := v_now + make_interval(secs => p_window_seconds);

  SELECT * INTO v_row
    FROM public.rate_limits
    WHERE key = p_key
    FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.rate_limits (key, count, window_started_at, expires_at)
    VALUES (p_key, 1, v_now, v_new_expires);
    RETURN QUERY SELECT true, GREATEST(0, p_limit - 1), v_new_expires;
    RETURN;
  END IF;

  IF v_row.expires_at <= v_now THEN
    UPDATE public.rate_limits
      SET count = 1,
          window_started_at = v_now,
          expires_at = v_new_expires
      WHERE key = p_key;
    RETURN QUERY SELECT true, GREATEST(0, p_limit - 1), v_new_expires;
    RETURN;
  END IF;

  IF v_row.count >= p_limit THEN
    RETURN QUERY SELECT false, 0, v_row.expires_at;
    RETURN;
  END IF;

  UPDATE public.rate_limits
    SET count = v_row.count + 1
    WHERE key = p_key
    RETURNING count, expires_at INTO v_row.count, v_row.expires_at;

  RETURN QUERY SELECT true, GREATEST(0, p_limit - v_row.count), v_row.expires_at;
END;
$$;
