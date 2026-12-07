-- 0005_remove_basic_quota.sql
-- Subscriptions removed: drop the 3-activity Basic quota trigger so all users
-- can create unlimited activities.
-- Rollback: re-apply lines 115-155 of 0003_rls_and_quota.sql.

DROP TRIGGER IF EXISTS trg_activities_enforce_basic_quota ON public.activities;
DROP FUNCTION IF EXISTS public.enforce_basic_activity_quota();
