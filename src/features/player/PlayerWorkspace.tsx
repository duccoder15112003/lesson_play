'use client';

import * as React from 'react';
import {
  Award,
  Bookmark,
  ChevronDown,
  ClipboardCheck,
  Code2,
  Heart,
  Pencil,
  Printer,
  Share2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { LoginRequiredModal } from '@/components/gating/LoginRequiredModal';
import { ProactiveSignupModal } from '@/components/gating/ProactiveSignupModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ActivityDto } from '@/features/activities/service';
import {
  getTemplateByKey,
  type StandardTemplateKey,
} from '@/features/templates/registry';
import type {
  ActivitySettings,
  FontKey,
  VisualStyleKey,
} from '@/features/templates/schemas';
import { Link, useRouter } from '@/i18n/routing';
import { can, type PlanTier } from '@/lib/entitlements';
import { cn } from '@/lib/utils';
import { ActivitySettingsTab } from './ActivitySettingsTab';
import { AssignmentsTab } from './AssignmentsTab';
import { EmbedModal } from './EmbedModal';
import { GameShell } from './GameShell';
import { LeaderboardTab, type LeaderboardEntryItem } from './LeaderboardTab';
import {
  SetAssignmentModal,
  type CreatedAssignmentSummary,
} from './SetAssignmentModal';
import { ShareModal } from './ShareModal';
import { SwitchTemplateSidebar } from './SwitchTemplateSidebar';

export interface PlayerWorkspaceProps {
  activity: ActivityDto;
  planTier: PlanTier;
  viewerUserId: string | null;
  initialLiked: boolean;
  initialBookmarked: boolean;
  initialAssignments: readonly CreatedAssignmentSummary[];
  initialLeaderboard?: readonly LeaderboardEntryItem[];
  appOrigin: string;
}

const PROACTIVE_SESSION_KEY = 'lp_proactive_signup_shown';

function resolveInitialStandardTemplate(key: string): StandardTemplateKey {
  const meta = getTemplateByKey(key);
  if (meta && meta.tier === 'basic') {
    return meta.key as StandardTemplateKey;
  }
  return 'quiz';
}

export function PlayerWorkspace({
  activity,
  planTier,
  viewerUserId,
  initialLiked,
  initialBookmarked,
  initialAssignments,
  initialLeaderboard,
  appOrigin,
}: PlayerWorkspaceProps) {
  const t = useTranslations('player');
  const locale = useLocale();
  const router = useRouter();

  const isOwner = Boolean(viewerUserId && viewerUserId === activity.ownerId);
  const isAuthenticated = planTier !== 'guest';

  const [activeTemplateKey, setActiveTemplateKey] =
    React.useState<StandardTemplateKey>(() =>
      resolveInitialStandardTemplate(activity.defaultTemplateKey)
    );
  const [defaultTemplateKey, setDefaultTemplateKey] = React.useState(
    activity.defaultTemplateKey
  );
  const [visualStyle, setVisualStyle] = React.useState<VisualStyleKey>(
    activity.defaultVisualStyleKey
  );
  const [fontKey, setFontKey] = React.useState<FontKey>(activity.fontKey);
  const [settings, setSettings] = React.useState<ActivitySettings>(
    activity.settings
  );

  const [liked, setLiked] = React.useState(initialLiked);
  const [likeCount, setLikeCount] = React.useState(activity.likeCount);
  const [bookmarked, setBookmarked] = React.useState(initialBookmarked);
  const [assignments, setAssignments] =
    React.useState<readonly CreatedAssignmentSummary[]>(initialAssignments);

  const [activeTab, setActiveTab] = React.useState<
    'settings' | 'leaderboard' | 'assignments'
  >('settings');
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isSavingDefault, setIsSavingDefault] = React.useState(false);
  const [isForking, setIsForking] = React.useState(false);

  // Modal states
  const [proactiveOpen, setProactiveOpen] = React.useState(false);
  const [loginModalOpen, setLoginModalOpen] = React.useState(false);
  const [loginActionLabel, setLoginActionLabel] = React.useState<string>();
  const [shareModalOpen, setShareModalOpen] = React.useState(false);
  const [embedModalOpen, setEmbedModalOpen] = React.useState(false);
  const [assignmentModalOpen, setAssignmentModalOpen] = React.useState(false);

  const desktopTabsRef = React.useRef<HTMLDivElement | null>(null);

  const localePrefix = locale === 'en' ? '/en' : '';
  const resourcePath = `/resource/${activity.id}/${activity.slug}`;
  const resourceUrl = `${appOrigin}${localePrefix}${resourcePath}`;
  const embedBaseUrl = `${appOrigin}${localePrefix}/embed/${activity.id}`;

  // Proactive signup modal lightly shown once per session for guests
  React.useEffect(() => {
    if (planTier !== 'guest' || typeof window === 'undefined') {
      return;
    }
    try {
      const alreadyShown = window.sessionStorage.getItem(PROACTIVE_SESSION_KEY);
      if (!alreadyShown) {
        window.sessionStorage.setItem(PROACTIVE_SESSION_KEY, '1');
        const timer = window.setTimeout(() => {
          setProactiveOpen(true);
        }, 1200);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    return undefined;
  }, [planTier]);

  const requireLogin = (actionLabel: string) => {
    setLoginActionLabel(actionLabel);
    setLoginModalOpen(true);
  };

  const requireSubscription = () => {
    // Subscriptions removed — all features are free.
  };

  const persistOwnerPatch = async (patch: Record<string, unknown>) => {
    if (!isOwner) return;
    setStatusMessage(t('workspace.saving'));
    try {
      const response = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        }
      );
      if (!response.ok) {
        setStatusMessage(t('workspace.saveError'));
        return;
      }
      setStatusMessage(t('workspace.savedNotice'));
      window.setTimeout(() => setStatusMessage(null), 2200);
    } catch {
      setStatusMessage(t('workspace.saveError'));
    }
  };

  const handleSetAsDefault = async (templateKey: StandardTemplateKey) => {
    if (!isOwner) return;
    setIsSavingDefault(true);
    try {
      const response = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ defaultTemplateKey: templateKey }),
        }
      );
      if (response.ok) {
        setDefaultTemplateKey(templateKey);
        setStatusMessage(t('workspace.savedNotice'));
        window.setTimeout(() => setStatusMessage(null), 2200);
      } else {
        setStatusMessage(t('workspace.saveError'));
      }
    } catch {
      setStatusMessage(t('workspace.saveError'));
    } finally {
      setIsSavingDefault(false);
    }
  };

  const handleSelectVisualStyle = (nextStyle: VisualStyleKey) => {
    setVisualStyle(nextStyle);
    if (isOwner) {
      void persistOwnerPatch({ defaultVisualStyleKey: nextStyle });
    }
  };

  const handleSelectFont = (nextFont: FontKey) => {
    setFontKey(nextFont);
    if (isOwner) {
      void persistOwnerPatch({ fontKey: nextFont });
    }
  };

  const handleUpdateSettings = (nextSettings: ActivitySettings) => {
    setSettings(nextSettings);
    if (isOwner) {
      void persistOwnerPatch({ settingsJson: nextSettings });
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) {
      requireLogin(t('workspace.loginToLike'));
      return;
    }
    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}/like`,
        { method: 'POST' }
      );
      if (res.status === 401) {
        requireLogin(t('workspace.loginToLike'));
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { active: boolean; count: number };
        setLiked(data.active);
        setLikeCount(data.count);
      }
    } catch {
      setStatusMessage(t('workspace.saveError'));
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      requireLogin(t('workspace.loginToSave'));
      return;
    }
    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}/bookmark`,
        { method: 'POST' }
      );
      if (res.status === 401) {
        requireLogin(t('workspace.loginToSave'));
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { active: boolean };
        setBookmarked(data.active);
      }
    } catch {
      setStatusMessage(t('workspace.saveError'));
    }
  };

  const handleEditContent = async () => {
    if (!isAuthenticated) {
      requireLogin(t('workspace.loginToEdit'));
      return;
    }
    if (isOwner) {
      router.push(`/create?edit=${activity.id}`);
      return;
    }
    setIsForking(true);
    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}/fork`,
        { method: 'POST' }
      );
      if (res.status === 401) {
        requireLogin(t('workspace.loginToEdit'));
        return;
      }
      const data = (await res.json()) as { id?: string; code?: string };
      if (res.ok && data.id) {
        router.push(`/create?edit=${data.id}`);
        return;
      }
      setStatusMessage(t('workspace.forkError'));
    } catch {
      setStatusMessage(t('workspace.forkError'));
    } finally {
      setIsForking(false);
    }
  };

  const handlePrint = () => {
    router.push(
      `/resource/${activity.id}/print?template=${encodeURIComponent(activeTemplateKey)}`
    );
  };

  const handleOpenEmbed = () => {
    const embedDecision = can(planTier, 'activity:embed');
    if (!embedDecision.allowed) {
      requireLogin(t('workspace.loginToEmbed'));
      return;
    }
    setEmbedModalOpen(true);
  };

  const handleOpenAssignment = () => {
    const assignDecision = can(planTier, 'activity:assign');
    if (!assignDecision.allowed) {
      requireLogin(t('workspace.loginToAssign'));
      return;
    }
    setAssignmentModalOpen(true);
  };

  const handleViewLeaderboardFromStage = () => {
    setActiveTab('leaderboard');
    desktopTabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(resourceUrl)}`;
  const pinterestShareUrl = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(resourceUrl)}&description=${encodeURIComponent(activity.title)}`;

  return (
    <main className="mx-auto w-full max-w-[1320px] pb-10 md:px-4 md:pt-5 lg:px-6">
      {/* Main Stage Row: Left Share Dock (desktop) + Center Stage + Right Switch Sidebar (desktop) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* Left Floating Share Dock (Desktop >= 768px) */}
        <div
          data-testid="floating-share-dock"
          className="hidden shrink-0 flex-col gap-2 pt-2 md:flex"
        >
          <a
            href={facebookShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('workspace.shareFacebook')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--color-social-facebook)] text-xs font-extrabold text-white shadow-xs transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            f
          </a>
          <a
            href={pinterestShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('workspace.sharePinterest')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--color-social-pinterest)] text-xs font-extrabold text-white shadow-xs transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            P
          </a>
          <button
            type="button"
            onClick={handleOpenEmbed}
            aria-label={t('workspace.openEmbed')}
            data-testid="dock-embed-btn"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--color-border-control)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] shadow-xs transition hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Center Stage + Metadata + Bottom Panel */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* Interactive Game Stage (full-bleed on mobile, max 958px on desktop) */}
          <div className="flex justify-center">
            <GameShell
              activityId={activity.id}
              title={activity.title}
              instruction={activity.instruction}
              content={activity.content}
              templateKey={activeTemplateKey}
              visualStyle={visualStyle}
              fontKey={fontKey}
              settings={settings}
              onViewLeaderboard={handleViewLeaderboardFromStage}
            />
          </div>

          {/* Action & Metadata Card */}
          <section className="mx-3 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4 md:mx-0 md:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <h1 className="text-xl font-extrabold text-[var(--color-text-primary)] sm:text-2xl">
                  {activity.title}
                </h1>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                  {activity.author && (
                    <Link
                      href={`/teacher/${activity.author.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand-link)] hover:underline"
                    >
                      <span>
                        {t('workspace.byAuthor', {
                          author: activity.author.displayName,
                        })}
                      </span>
                      {activity.author.isVerifiedCreator && (
                        <Award
                          className="h-3.5 w-3.5 text-[var(--color-badge-gold)]"
                          aria-label={t('workspace.verifiedCreator')}
                        />
                      )}
                    </Link>
                  )}

                  {/* Mobile inline Facebook/Pinterest icons (moved from left dock per design.md §2.5) */}
                  <div className="inline-flex items-center gap-1.5 md:hidden">
                    <a
                      href={facebookShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t('workspace.shareFacebook')}
                      className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--color-social-facebook)] text-[11px] font-bold text-white"
                    >
                      f
                    </a>
                    <a
                      href={pinterestShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t('workspace.sharePinterest')}
                      className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--color-social-pinterest)] text-[11px] font-bold text-white"
                    >
                      P
                    </a>
                  </div>

                  {activity.tags.map((tag) => (
                    <Badge key={tag.id} variant="secondary">
                      {locale === 'vi' ? tag.labelVi : tag.labelEn}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Primary CTAs: Set Assignment & Share (Desktop) */}
              <div className="hidden shrink-0 items-center gap-2 md:flex">
                <Button
                  type="button"
                  onClick={handleOpenAssignment}
                  data-testid="workspace-set-assignment-btn"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{t('workspace.setAssignment')}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShareModalOpen(true)}
                  data-testid="workspace-share-btn"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t('workspace.share')}</span>
                </Button>
              </div>
            </div>

            {/* Desktop Inline Actions */}
            <div className="mt-4 hidden flex-wrap items-center gap-2 border-t border-[var(--color-divider)] pt-3 md:flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isForking}
                onClick={handleEditContent}
                data-testid="workspace-edit-btn"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isForking ? t('workspace.forking') : t('workspace.editContent')}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBookmark}
                aria-pressed={bookmarked}
                data-testid="workspace-save-btn"
              >
                <Bookmark
                  className={cn(
                    'h-3.5 w-3.5',
                    bookmarked && 'fill-[var(--color-brand-primary)] text-[var(--color-brand-primary)]'
                  )}
                  aria-hidden="true"
                />
                <span>{bookmarked ? t('workspace.saved') : t('workspace.save')}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLike}
                aria-pressed={liked}
                data-testid="workspace-like-btn"
              >
                <Heart
                  className={cn(
                    'h-3.5 w-3.5',
                    liked && 'fill-[#EF4444] text-[#EF4444]'
                  )}
                  aria-hidden="true"
                />
                <span>
                  {liked ? t('workspace.liked') : t('workspace.like')} ({likeCount})
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrint}
                data-testid="workspace-print-btn"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('workspace.printWorksheet')}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenEmbed}
                data-testid="workspace-embed-btn"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('workspace.embed')}</span>
              </Button>

              {statusMessage && (
                <span className="ml-auto text-xs font-semibold text-[var(--color-brand-link)]">
                  {statusMessage}
                </span>
              )}
            </div>

            {/* Mobile Collapsed Actions: Edit Content | More ^ (per design.md §2.5) */}
            <div className="mt-4 flex items-center gap-2 border-t border-[var(--color-divider)] pt-3 md:hidden">
              <Button
                type="button"
                variant="outline"
                size="touch"
                disabled={isForking}
                onClick={handleEditContent}
                className="flex-1"
                data-testid="mobile-edit-btn"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>{t('workspace.editContent')}</span>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="touch"
                    className="flex-1"
                    data-testid="mobile-more-btn"
                  >
                    <span>{t('workspace.moreActions')}</span>
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onSelect={handleOpenAssignment}>
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{t('workspace.setAssignment')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setShareModalOpen(true)}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('workspace.share')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleBookmark}>
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                    <span>{bookmarked ? t('workspace.saved') : t('workspace.save')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleLike}>
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {liked ? t('workspace.liked') : t('workspace.like')} ({likeCount})
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handlePrint}>
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    <span>{t('workspace.printWorksheet')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleOpenEmbed}>
                    <Code2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('workspace.embed')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </section>

          {/* Desktop Bottom 3-Tab Panel */}
          <section
            ref={desktopTabsRef}
            data-testid="desktop-3tab-panel"
            className="hidden rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-5 md:block"
          >
            <Tabs
              value={activeTab}
              onValueChange={(v) =>
                setActiveTab(v as 'settings' | 'leaderboard' | 'assignments')
              }
            >
              <TabsList className="w-full justify-start">
                <TabsTrigger value="settings" data-testid="tab-trigger-settings">
                  {t('tabs.settings.tabLabel')}
                </TabsTrigger>
                <TabsTrigger
                  value="leaderboard"
                  data-testid="tab-trigger-leaderboard"
                >
                  {t('tabs.leaderboard.tabLabel')}
                </TabsTrigger>
                <TabsTrigger
                  value="assignments"
                  data-testid="tab-trigger-assignments"
                >
                  {t('tabs.assignments.tabLabel')}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="settings">
                <ActivitySettingsTab
                  settings={settings}
                  planTier={planTier}
                  isOwner={isOwner}
                  onUpdateSettings={handleUpdateSettings}
                  onRequireSubscription={requireSubscription}
                />
              </TabsContent>

              <TabsContent value="leaderboard">
                <LeaderboardTab
                  activityId={activity.id}
                  activeTemplateKey={activeTemplateKey}
                  initialEntries={initialLeaderboard}
                />
              </TabsContent>

              <TabsContent value="assignments">
                <AssignmentsTab
                  assignments={assignments}
                  onOpenSetAssignment={handleOpenAssignment}
                />
              </TabsContent>
            </Tabs>
          </section>

          {/* Mobile Direct Leaderboard + 2-column Switch Template Grid (per design.md §2.5) */}
          <div className="mx-3 space-y-4 md:hidden">
            <section
              data-testid="mobile-direct-leaderboard"
              className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4"
            >
              <h2 className="mb-3 text-sm font-extrabold text-[var(--color-text-primary)]">
                {t('tabs.leaderboard.tabLabel')}
              </h2>
              <LeaderboardTab
                activityId={activity.id}
                activeTemplateKey={activeTemplateKey}
                initialEntries={initialLeaderboard}
              />
            </section>

            <SwitchTemplateSidebar
              content={activity.content}
              activeTemplateKey={activeTemplateKey}
              defaultTemplateKey={defaultTemplateKey}
              visualStyle={visualStyle}
              fontKey={fontKey}
              planTier={planTier}
              isOwner={isOwner}
              isSavingDefault={isSavingDefault}
              layout="mobile-grid"
              onSelectTemplate={setActiveTemplateKey}
              onSetAsDefault={handleSetAsDefault}
              onSelectVisualStyle={handleSelectVisualStyle}
              onSelectFont={handleSelectFont}
              onRequireLogin={requireLogin}
              onRequirePro={requireSubscription}
            />
          </div>
        </div>

        {/* Desktop Right Switch Template + Visual Style Sidebar */}
        <div className="hidden w-full shrink-0 lg:block lg:w-[272px]">
          <SwitchTemplateSidebar
            content={activity.content}
            activeTemplateKey={activeTemplateKey}
            defaultTemplateKey={defaultTemplateKey}
            visualStyle={visualStyle}
            fontKey={fontKey}
            planTier={planTier}
            isOwner={isOwner}
            isSavingDefault={isSavingDefault}
            layout="sidebar"
            onSelectTemplate={setActiveTemplateKey}
            onSetAsDefault={handleSetAsDefault}
            onSelectVisualStyle={handleSelectVisualStyle}
            onSelectFont={handleSelectFont}
            onRequireLogin={requireLogin}
            onRequirePro={requireSubscription}
          />
        </div>
      </div>

      {/* Tablet-only Switch Sidebar (md to lg) */}
      <div className="mt-4 hidden md:block lg:hidden">
        <SwitchTemplateSidebar
          content={activity.content}
          activeTemplateKey={activeTemplateKey}
          defaultTemplateKey={defaultTemplateKey}
          visualStyle={visualStyle}
          fontKey={fontKey}
          planTier={planTier}
          isOwner={isOwner}
          isSavingDefault={isSavingDefault}
          layout="sidebar"
          onSelectTemplate={setActiveTemplateKey}
          onSetAsDefault={handleSetAsDefault}
          onSelectVisualStyle={handleSelectVisualStyle}
          onSelectFont={handleSelectFont}
          onRequireLogin={requireLogin}
          onRequirePro={requireSubscription}
        />
      </div>

      {/* Modals */}
      <ProactiveSignupModal
        open={proactiveOpen}
        onOpenChange={setProactiveOpen}
        nextPath={resourcePath}
      />

      <LoginRequiredModal
        open={loginModalOpen}
        onOpenChange={setLoginModalOpen}
        actionLabel={loginActionLabel}
        nextPath={resourcePath}
      />

      <ShareModal
        open={shareModalOpen}
        onOpenChange={setShareModalOpen}
        activityTitle={activity.title}
        shareUrl={resourceUrl}
        visibility={activity.visibility}
        isOwner={isOwner}
      />

      <EmbedModal
        open={embedModalOpen}
        onOpenChange={setEmbedModalOpen}
        activityId={activity.id}
        activityTitle={activity.title}
        resourceUrl={resourceUrl}
        embedBaseUrl={embedBaseUrl}
        assignments={assignments.map((a) => ({
          id: a.id,
          title: a.title,
          accessCode: a.accessCode,
        }))}
      />

      <SetAssignmentModal
        open={assignmentModalOpen}
        onOpenChange={setAssignmentModalOpen}
        activityId={activity.id}
        activityTitle={activity.title}
        templateKey={activeTemplateKey}
        visualStyleKey={visualStyle}
        fontKey={fontKey}
        settings={settings}
        onCreated={(created) => {
          setAssignments((prev) => [created, ...prev]);
          setActiveTab('assignments');
        }}
      />
    </main>
  );
}