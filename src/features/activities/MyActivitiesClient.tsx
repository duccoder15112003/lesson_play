'use client';

import * as React from 'react';
import {
  AlertCircle,
  FolderPlus,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { EmptyStateIllustration } from '@/components/illustrations/StepIllustrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { FolderDto } from '@/features/activities/folder-service';
import type { ActivityDto, TagDto } from '@/features/activities/service';
import {
  EmbedModal,
  type EmbedAssignmentOption,
} from '@/features/player/EmbedModal';
import {
  SetAssignmentModal,
  type CreatedAssignmentSummary,
} from '@/features/player/SetAssignmentModal';
import { ShareModal } from '@/features/player/ShareModal';
import { Link, useRouter } from '@/i18n/routing';
import type { PlanTier } from '@/lib/entitlements';
import { cn } from '@/lib/utils';
import { ActivityWorkspaceCard } from './ActivityWorkspaceCard';
import { FolderSidebar } from './FolderSidebar';
import { MakePublicDialog } from './MakePublicDialog';
import {
  DeleteActivityDialog,
  DeleteFolderDialog,
  FolderFormDialog,
  MoveToFolderDialog,
  RenameActivityDialog,
} from './MyActivitiesDialogs';

export type MyActivitiesFilterTab = 'all' | 'private' | 'public' | 'saved';

export interface MyActivitiesClientProps {
  initialOwnedActivities: ActivityDto[];
  initialSavedActivities: ActivityDto[];
  initialFolders: FolderDto[];
  tags: readonly TagDto[];
  planTier: PlanTier;
  viewerUserId: string;
  appOrigin: string;
  initialAssignmentsByActivity?: Record<string, EmbedAssignmentOption[]>;
  initialLoading?: boolean;
}

const SKELETON_CARD_COUNT = 6;
const FILTER_TABS: readonly MyActivitiesFilterTab[] = [
  'all',
  'private',
  'public',
  'saved',
];

export function MyActivitiesClient({
  initialOwnedActivities,
  initialSavedActivities,
  initialFolders,
  tags,
  viewerUserId,
  appOrigin,
  initialAssignmentsByActivity = {},
  initialLoading = false,
}: MyActivitiesClientProps) {
  const t = useTranslations('activities');
  const locale = useLocale();
  const router = useRouter();
  const localePrefix = locale === 'en' ? '/en' : '';

  const [ownedActivities, setOwnedActivities] = React.useState<ActivityDto[]>(
    initialOwnedActivities
  );
  const [savedActivities, setSavedActivities] = React.useState<ActivityDto[]>(
    initialSavedActivities
  );
  const [folders, setFolders] = React.useState<FolderDto[]>(initialFolders);
  const [assignmentsByActivity, setAssignmentsByActivity] = React.useState<
    Record<string, EmbedAssignmentOption[]>
  >(initialAssignmentsByActivity);

  const [activeFilter, setActiveFilter] =
    React.useState<MyActivitiesFilterTab>('all');
  const [selectedFolderId, setSelectedFolderId] = React.useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = React.useState('');

  const [isLoading, setIsLoading] = React.useState(initialLoading);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = React.useState<string | null>(null);

  // Dialog & Modal states
  const [folderDialog, setFolderDialog] = React.useState<{
    mode: 'create' | 'rename';
    folder: FolderDto | null;
  } | null>(null);
  const [deleteFolderTarget, setDeleteFolderTarget] =
    React.useState<FolderDto | null>(null);
  const [renameTarget, setRenameTarget] = React.useState<ActivityDto | null>(
    null
  );
  const [moveTarget, setMoveTarget] = React.useState<ActivityDto | null>(null);
  const [makePublicTarget, setMakePublicTarget] =
    React.useState<ActivityDto | null>(null);
  const [shareTarget, setShareTarget] = React.useState<ActivityDto | null>(
    null
  );
  const [assignmentTarget, setAssignmentTarget] =
    React.useState<ActivityDto | null>(null);
  const [embedTarget, setEmbedTarget] = React.useState<ActivityDto | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<ActivityDto | null>(
    null
  );

  const folderNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const folder of folders) {
      map.set(folder.id, folder.name);
    }
    return map;
  }, [folders]);

  const countByFolderId = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const activity of ownedActivities) {
      if (activity.folderId) {
        map.set(activity.folderId, (map.get(activity.folderId) ?? 0) + 1);
      }
    }
    return map;
  }, [ownedActivities]);

  const filteredActivities = React.useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    const baseList =
      activeFilter === 'saved'
        ? savedActivities
        : ownedActivities.filter((activity) => {
            if (activeFilter === 'private' && activity.visibility !== 'private') {
              return false;
            }
            if (activeFilter === 'public' && activity.visibility !== 'public') {
              return false;
            }
            if (selectedFolderId !== null && activity.folderId !== selectedFolderId) {
              return false;
            }
            return true;
          });

    if (!normalizedSearch) {
      return baseList;
    }

    return baseList.filter(
      (activity) =>
        activity.title.toLowerCase().includes(normalizedSearch) ||
        activity.instruction.toLowerCase().includes(normalizedSearch)
    );
  }, [
    activeFilter,
    ownedActivities,
    savedActivities,
    searchQuery,
    selectedFolderId,
  ]);

  const refreshWorkspace = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [ownedRes, savedRes, foldersRes] = await Promise.all([
        fetch('/api/v1/activities?visibility=all'),
        fetch('/api/v1/activities?visibility=saved'),
        fetch('/api/v1/folders'),
      ]);

      if (!ownedRes.ok || !savedRes.ok || !foldersRes.ok) {
        setErrorMessage(t('states.errorTitle'));
        return;
      }

      const ownedData = (await ownedRes.json()) as { activities?: ActivityDto[] };
      const savedData = (await savedRes.json()) as { activities?: ActivityDto[] };
      const foldersData = (await foldersRes.json()) as { folders?: FolderDto[] };

      if (ownedData.activities) setOwnedActivities(ownedData.activities);
      if (savedData.activities) setSavedActivities(savedData.activities);
      if (foldersData.folders) setFolders(foldersData.folders);
    } catch {
      setErrorMessage(t('states.errorTitle'));
    } finally {
      setIsLoading(false);
    }
  };

  const applyActivityUpdate = (updated: ActivityDto) => {
    setOwnedActivities((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSavedActivities((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleSelectFolder = (folderId: string | null) => {
    setSelectedFolderId(folderId);
    if (folderId !== null && activeFilter === 'saved') {
      setActiveFilter('all');
    }
  };

  const handleSelectFilter = (tab: MyActivitiesFilterTab) => {
    setActiveFilter(tab);
    if (tab === 'saved') {
      setSelectedFolderId(null);
    }
  };

  const handleCreateOrRenameFolder = async (name: string): Promise<boolean> => {
    if (!folderDialog) return false;
    setErrorMessage(null);

    try {
      if (folderDialog.mode === 'create') {
        const res = await fetch('/api/v1/folders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        const data = (await res.json()) as {
          folder?: FolderDto;
          detail?: string;
        };
        if (!res.ok || !data.folder) {
          setErrorMessage(data.detail ?? t('states.errorTitle'));
          return false;
        }
        const createdFolder = data.folder;
        setFolders((prev) =>
          [...prev, createdFolder].sort((a, b) => a.name.localeCompare(b.name))
        );
        return true;
      }

      if (!folderDialog.folder) return false;
      const targetId = folderDialog.folder.id;
      const res = await fetch(
        `/api/v1/folders/${encodeURIComponent(targetId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        }
      );
      const data = (await res.json()) as {
        folder?: FolderDto;
        detail?: string;
      };
      if (!res.ok || !data.folder) {
        setErrorMessage(data.detail ?? t('states.errorTitle'));
        return false;
      }
      const updatedFolder = data.folder;
      setFolders((prev) =>
        prev
          .map((item) => (item.id === targetId ? updatedFolder : item))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      return true;
    } catch {
      setErrorMessage(t('states.errorTitle'));
      return false;
    }
  };

  const handleDeleteFolderConfirm = async (): Promise<boolean> => {
    if (!deleteFolderTarget) return false;
    const targetId = deleteFolderTarget.id;
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/v1/folders/${encodeURIComponent(targetId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        setErrorMessage(t('states.errorTitle'));
        return false;
      }

      setFolders((prev) => prev.filter((item) => item.id !== targetId));
      setOwnedActivities((prev) =>
        prev.map((activity) =>
          activity.folderId === targetId
            ? { ...activity, folderId: null }
            : activity
        )
      );
      if (selectedFolderId === targetId) {
        setSelectedFolderId(null);
      }
      return true;
    } catch {
      setErrorMessage(t('states.errorTitle'));
      return false;
    }
  };

  const forkAndHydrate = async (
    activity: ActivityDto
  ): Promise<ActivityDto | null> => {
    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}/fork`,
        { method: 'POST' }
      );
      const payload = (await res.json()) as {
        id?: string;
        slug?: string;
        code?: string;
        detail?: string;
      };

      if (!res.ok || !payload.id) {
        setErrorMessage(payload.detail ?? t('states.errorTitle'));
        return null;
      }

      const detailRes = await fetch(
        `/api/v1/activities/${encodeURIComponent(payload.id)}`
      );
      if (detailRes.ok) {
        const detailData = (await detailRes.json()) as {
          activity?: ActivityDto;
        };
        if (detailData.activity) {
          return detailData.activity;
        }
      }

      const now = new Date().toISOString();
      return {
        ...activity,
        id: payload.id,
        slug: payload.slug ?? activity.slug,
        ownerId: viewerUserId,
        folderId: null,
        forkedFromId: activity.id,
        title: `${activity.title} (Copy)`.slice(0, 160),
        visibility: 'private',
        likeCount: 0,
        playCount: 0,
        createdAt: now,
        updatedAt: now,
      };
    } catch {
      setErrorMessage(t('states.errorTitle'));
      return null;
    }
  };

  const handleEditContent = async (activity: ActivityDto) => {
    if (activity.ownerId === viewerUserId) {
      router.push(`/create?edit=${encodeURIComponent(activity.id)}`);
      return;
    }

    setDuplicatingId(activity.id);
    const forked = await forkAndHydrate(activity);
    setDuplicatingId(null);
    if (forked) {
      setOwnedActivities((prev) => [forked, ...prev]);
      router.push(`/create?edit=${encodeURIComponent(forked.id)}`);
    }
  };

  const handleDuplicate = async (activity: ActivityDto) => {
    if (duplicatingId) return;
    setErrorMessage(null);
    setDuplicatingId(activity.id);
    const forked = await forkAndHydrate(activity);
    setDuplicatingId(null);

    if (forked) {
      setOwnedActivities((prev) => [forked, ...prev]);
      if (activeFilter === 'saved' || activeFilter === 'public') {
        setActiveFilter('all');
      }
    }
  };

  const handleRenameActivity = async (title: string): Promise<boolean> => {
    if (!renameTarget) return false;
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(renameTarget.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title }),
        }
      );
      const data = (await res.json()) as {
        activity?: ActivityDto;
        detail?: string;
      };
      if (!res.ok || !data.activity) {
        setErrorMessage(data.detail ?? t('states.errorTitle'));
        return false;
      }
      applyActivityUpdate(data.activity);
      return true;
    } catch {
      setErrorMessage(t('states.errorTitle'));
      return false;
    }
  };

  const handleMoveToFolder = async (
    folderId: string | null
  ): Promise<boolean> => {
    if (!moveTarget) return false;
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(moveTarget.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ folderId }),
        }
      );
      const data = (await res.json()) as {
        activity?: ActivityDto;
        detail?: string;
      };
      if (!res.ok || !data.activity) {
        setErrorMessage(data.detail ?? t('states.errorTitle'));
        return false;
      }
      applyActivityUpdate(data.activity);
      return true;
    } catch {
      setErrorMessage(t('states.errorTitle'));
      return false;
    }
  };

  const handleDeleteActivityConfirm = async (): Promise<boolean> => {
    if (!deleteTarget) return false;
    const targetId = deleteTarget.id;
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/v1/activities/${encodeURIComponent(targetId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        setErrorMessage(t('states.errorTitle'));
        return false;
      }
      setOwnedActivities((prev) => prev.filter((item) => item.id !== targetId));
      setSavedActivities((prev) => prev.filter((item) => item.id !== targetId));
      return true;
    } catch {
      setErrorMessage(t('states.errorTitle'));
      return false;
    }
  };

  const handleShareOrMakePublic = (activity: ActivityDto) => {
    const isOwner = activity.ownerId === viewerUserId;
    if (isOwner && activity.visibility === 'private') {
      setMakePublicTarget(activity);
      return;
    }
    setShareTarget(activity);
  };

  const handleAssignmentCreated = (
    activityId: string,
    created: CreatedAssignmentSummary
  ) => {
    setAssignmentsByActivity((prev) => ({
      ...prev,
      [activityId]: [
        {
          id: created.id,
          title: created.title,
          accessCode: created.accessCode,
        },
        ...(prev[activityId] ?? []),
      ],
    }));
  };

  const hasFilters =
    activeFilter !== 'all' ||
    selectedFolderId !== null ||
    searchQuery.trim().length > 0;

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="space-y-5">
        {/* Header & Primary Toolbar */}
        <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-[26px] font-bold leading-tight text-[var(--color-text-primary)] sm:text-[32px]">
                {t('title')}
              </h1>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                {t('subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="touch"
                onClick={() => setFolderDialog({ mode: 'create', folder: null })}
                data-testid="new-folder-btn"
              >
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                <span>{t('newFolder')}</span>
              </Button>

              <Button asChild size="touch" data-testid="create-activity-btn">
                <Link href="/create">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{t('createActivity')}</span>
                </Link>
              </Button>
            </div>
          </div>

          {/* Filter Tabs + Personal Search */}
          <div className="mt-4 flex flex-col gap-3 border-t border-[var(--color-divider)] pt-4 md:flex-row md:items-center md:justify-between">
            <div
              role="tablist"
              aria-label={t('title')}
              className="flex flex-wrap gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`filter-tab-${tab}`}
                    onClick={() => handleSelectFilter(tab)}
                    className={cn(
                      'inline-flex min-h-[40px] items-center rounded-[6px] border px-3.5 py-1.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                      isActive
                        ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)]'
                    )}
                  >
                    {t(`filters.${tab}`)}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                aria-label={t('searchPlaceholder')}
                data-testid="myactivities-search-input"
                className="h-11 pl-9 pr-9"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('clearSearch')}
                  className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Workspace Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            data-testid="myactivities-error-banner"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--color-feedback-wrong)]/40 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refreshWorkspace()}
              data-testid="myactivities-retry-btn"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('states.retry')}</span>
            </Button>
          </div>
        )}

        {/* Folders Sidebar + Activity Grid */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <FolderSidebar
            folders={folders}
            selectedFolderId={selectedFolderId}
            totalOwnedCount={ownedActivities.length}
            countByFolderId={countByFolderId}
            onSelectFolder={handleSelectFolder}
            onCreateFolder={() =>
              setFolderDialog({ mode: 'create', folder: null })
            }
            onRenameFolder={(folder) =>
              setFolderDialog({ mode: 'rename', folder })
            }
            onDeleteFolder={(folder) => setDeleteFolderTarget(folder)}
          />

          <section className="min-w-0 flex-1 space-y-3" aria-live="polite">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                {t('states.resultsCount', { count: filteredActivities.length })}
              </p>
            </div>

            {isLoading ? (
              <div
                data-testid="myactivities-loading-skeleton"
                aria-label={t('states.loading')}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {Array.from({ length: SKELETON_CARD_COUNT }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex min-h-[220px] flex-col rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-2.5"
                  >
                    <Skeleton className="aspect-[4/3] w-full" />
                    <Skeleton className="mt-2.5 h-4 w-4/5" />
                    <Skeleton className="mt-2 h-3 w-1/2" />
                    <div className="mt-auto flex justify-between pt-3">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredActivities.length === 0 ? (
              <div
                data-testid="myactivities-empty-state"
                className="flex flex-col items-center justify-center rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-6 py-12 text-center"
              >
                <EmptyStateIllustration />
                <p className="mt-3 text-base font-bold text-[var(--color-text-primary)]">
                  {t('states.emptyTitle')}
                </p>
                <p className="mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">
                  {activeFilter === 'saved'
                    ? t('states.emptySaved')
                    : hasFilters
                      ? t('states.emptyFiltered')
                      : t('states.emptyAll')}
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {activeFilter === 'saved' ? (
                    <Button asChild size="touch">
                      <Link href="/community">{t('states.browseCommunity')}</Link>
                    </Button>
                  ) : hasFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="touch"
                      onClick={() => {
                        setActiveFilter('all');
                        setSelectedFolderId(null);
                        setSearchQuery('');
                      }}
                    >
                      {t('states.clearFilters')}
                    </Button>
                  ) : (
                    <Button asChild size="touch">
                      <Link href="/create">{t('createActivity')}</Link>
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div
                data-testid="myactivities-grid"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {filteredActivities.map((activity) => (
                  <ActivityWorkspaceCard
                    key={activity.id}
                    activity={activity}
                    isOwner={activity.ownerId === viewerUserId}
                    isSavedTab={activeFilter === 'saved'}
                    folderName={
                      activity.folderId
                        ? (folderNameById.get(activity.folderId) ?? null)
                        : null
                    }
                    isDuplicating={duplicatingId === activity.id}
                    onEditContent={(item) => void handleEditContent(item)}
                    onRename={setRenameTarget}
                    onDuplicate={(item) => void handleDuplicate(item)}
                    onMoveToFolder={setMoveTarget}
                    onShareOrMakePublic={handleShareOrMakePublic}
                    onManageVisibility={setMakePublicTarget}
                    onSetAssignment={setAssignmentTarget}
                    onEmbed={setEmbedTarget}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Folder Create / Rename Dialog */}
      {folderDialog && (
        <FolderFormDialog
          key={`${folderDialog.mode}-${folderDialog.folder?.id ?? 'new'}`}
          open
          onOpenChange={(open) => {
            if (!open) setFolderDialog(null);
          }}
          mode={folderDialog.mode}
          folder={folderDialog.folder}
          onSubmit={handleCreateOrRenameFolder}
        />
      )}

      {/* Folder Delete Confirmation */}
      {deleteFolderTarget && (
        <DeleteFolderDialog
          key={deleteFolderTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setDeleteFolderTarget(null);
          }}
          folder={deleteFolderTarget}
          onConfirm={handleDeleteFolderConfirm}
        />
      )}

      {/* Activity Rename Dialog */}
      {renameTarget && (
        <RenameActivityDialog
          key={renameTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setRenameTarget(null);
          }}
          activity={renameTarget}
          onSubmit={handleRenameActivity}
        />
      )}

      {/* Move to Folder Dialog */}
      {moveTarget && (
        <MoveToFolderDialog
          key={moveTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setMoveTarget(null);
          }}
          activity={moveTarget}
          folders={folders}
          onSubmit={handleMoveToFolder}
        />
      )}

      {/* Delete Activity Confirmation */}
      {deleteTarget && (
        <DeleteActivityDialog
          key={deleteTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          activity={deleteTarget}
          onConfirm={handleDeleteActivityConfirm}
        />
      )}

      {/* Make Public / Visibility & Tag Selector Dialog */}
      {makePublicTarget && (
        <MakePublicDialog
          key={makePublicTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setMakePublicTarget(null);
          }}
          activity={makePublicTarget}
          tags={tags}
          onUpdated={applyActivityUpdate}
          onOpenShareModal={() => setShareTarget(makePublicTarget)}
        />
      )}

      {/* Share Modal (Reused from M5) */}
      {shareTarget && (
        <ShareModal
          key={shareTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setShareTarget(null);
          }}
          activityTitle={shareTarget.title}
          shareUrl={`${appOrigin}${localePrefix}/resource/${shareTarget.id}/${shareTarget.slug}`}
          visibility={shareTarget.visibility}
          isOwner={shareTarget.ownerId === viewerUserId}
        />
      )}

      {/* Set Assignment Modal (Reused from M5) */}
      {assignmentTarget && (
        <SetAssignmentModal
          key={assignmentTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setAssignmentTarget(null);
          }}
          activityId={assignmentTarget.id}
          activityTitle={assignmentTarget.title}
          templateKey={assignmentTarget.defaultTemplateKey}
          visualStyleKey={assignmentTarget.defaultVisualStyleKey}
          fontKey={assignmentTarget.fontKey}
          settings={assignmentTarget.settings}
          onCreated={(created) =>
            handleAssignmentCreated(assignmentTarget.id, created)
          }
        />
      )}

      {/* Embed Modal (Reused from M5) */}
      {embedTarget && (
        <EmbedModal
          key={embedTarget.id}
          open
          onOpenChange={(open) => {
            if (!open) setEmbedTarget(null);
          }}
          activityId={embedTarget.id}
          activityTitle={embedTarget.title}
          resourceUrl={`${appOrigin}${localePrefix}/resource/${embedTarget.id}/${embedTarget.slug}`}
          embedBaseUrl={`${appOrigin}${localePrefix}/embed/${embedTarget.id}`}
          assignments={assignmentsByActivity[embedTarget.id] ?? []}
        />
      )}
    </main>
  );
}
