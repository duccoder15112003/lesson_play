import type { ActivitySettings } from '@/features/templates/schemas';

/**
 * Legacy constant retained for compatibility; all accounts now have unlimited activities.
 */
export const BASIC_ACTIVITY_QUOTA = Number.POSITIVE_INFINITY;

export type PlanTier = 'guest' | 'basic' | 'standard' | 'pro' | 'school';

export type EntitlementAction =
  | 'activity:create'
  | 'activity:fork'
  | 'activity:use_template'
  | 'activity:change_style'
  | 'activity:configure_advanced_settings'
  | 'activity:assign'
  | 'activity:embed'
  | 'activity:print'
  | 'community:search'
  | 'ai:generate';

export interface EntitlementContext {
  currentActivityCount?: number;
  templateTier?: 'basic' | 'pro';
  schoolTier?: 'standard' | 'pro';
}

export type EntitlementDenialReason =
  | 'LOGIN_REQUIRED'
  | 'SUBSCRIPTION_REQUIRED'
  | 'QUOTA_EXCEEDED'
  | 'PRO_REQUIRED';

export interface EntitlementDecision {
  allowed: boolean;
  reason?: EntitlementDenialReason;
}

// Actions that do not persist user-owned data or invoke paid AI APIs are open to guests too.
const GUEST_OPEN_ACTIONS = new Set<EntitlementAction>([
  'community:search',
  'activity:print',
  'activity:change_style',
  'activity:configure_advanced_settings',
  'activity:use_template',
  'activity:embed',
]);

export function hasAdvancedSettings(settings: Partial<ActivitySettings>): boolean {
  return (
    settings.timerMode === 'count_down' ||
    settings.blurOnTabLeave === true ||
    (typeof settings.lives === 'number' && settings.lives > 0)
  );
}

/**
 * Subscriptions have been removed: every feature is free for all users.
 * Guests can browse, search, play, customize styles/settings, embed, and print;
 * write actions and AI generation still require a free signed-in account.
 */
export function can(
  plan: PlanTier,
  action: EntitlementAction,
  _ctx: EntitlementContext = {}
): EntitlementDecision {
  if (plan === 'guest') {
    if (GUEST_OPEN_ACTIONS.has(action)) {
      return { allowed: true };
    }
    return { allowed: false, reason: 'LOGIN_REQUIRED' };
  }

  return { allowed: true };
}
