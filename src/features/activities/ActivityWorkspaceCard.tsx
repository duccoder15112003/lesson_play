'use client';

import * as React from 'react';
import {
  Bookmark,
  ClipboardCheck,
  Code2,
  Copy,
  Eye,
  Folder,
  FolderInput,
  Globe,
  Lock,
  MoreVertical,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { TemplateThumbnail } from '@/components/illustrations/TemplateThumbnails';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ActivityDto } from '@/features/activities/service';
import { getTemplateByKey } from '@/features/templates/registry';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';

export interface ActivityWorkspaceCardProps {
  activity: ActivityDto;
  isOwner: boolean;
  isSavedTab?: boolean;
  folderName?: string | null;
  isDuplicating?: boolean;
  onEditContent: (activity: ActivityDto) => void;
  onRename: (activity: ActivityDto) => void;
  onDuplicate: (activity: ActivityDto) => void;
  onMoveToFolder: (activity: ActivityDto) => void;
  onShareOrMakePublic: (activity: ActivityDto) => void;
  onManageVisibility: (activity: ActivityDto) => void;
  onSetAssignment: (activity: ActivityDto) => void;
  onEmbed: (activity: ActivityDto) => void;
  onDelete: (activity: ActivityDto) => void;
}

export function ActivityWorkspaceCard({
  activity,
  isOwner,
  isSavedTab = false,
  folderName,
  isDuplicating = false,
  onEditContent,
  onRename,
  onDuplicate,
  onMoveToFolder,
  onShareOrMakePublic,
  onManageVisibility,
  onSetAssignment,
  onEmbed,
  onDelete,
}: ActivityWorkspaceCardProps) {
  const t = useTranslations('activities');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const templateMeta = getTemplateByKey(activity.defaultTemplateKey);
  const templateLabel = templateMeta
    ? appLocale === 'vi'
      ? templateMeta.nameVi
      : templateMeta.nameEn
    : activity.defaultTemplateKey;

  const resourceHref = `/resource/${activity.id}/${activity.slug}`;

  return (
    <article
      data-testid={`my-activity-card-${activity.id}`}
      className="group flex flex-col rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-2.5 transition-colors hover:border-[var(--color-brand-primary)]"
    >
      <div className="relative">
        <Link
          href={resourceHref}
          className="block rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-1"
        >
          <TemplateThumbnail templateKey={activity.defaultTemplateKey} />
        </Link>

        {/* Visibility / Saved Badge overlay */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap items-center gap-1">
          {isOwner ? (
            <Badge
              variant={
                activity.visibility === 'public'
                  ? 'success'
                  : activity.visibility === 'unlisted'
                    ? 'default'
                    : 'secondary'
              }
              data-testid={`activity-visibility-badge-${activity.id}`}
              className="shadow-xs"
            >
              {activity.visibility === 'public' ? (
                <Globe className="h-3 w-3" aria-hidden="true" />
              ) : activity.visibility === 'unlisted' ? (
                <Eye className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Lock className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{t(`visibility.${activity.visibility}`)}</span>
            </Badge>
          ) : (
            <Badge variant="default" className="shadow-xs">
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              <span>{t('visibility.savedBadge')}</span>
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-1.5">
          <h3 className="min-w-0 flex-1 text-[14px] font-bold leading-snug">
            <Link
              href={resourceHref}
              className="line-clamp-2 text-[var(--color-brand-link)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:rounded-xs"
            >
              {activity.title}
            </Link>
          </h3>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('card.menuLabel', { title: activity.title })}
                data-testid={`activity-menu-trigger-${activity.id}`}
                className="h-9 w-9 shrink-0 rounded-[4px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
              >
                <MoreVertical className="h-4 w-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                onSelect={() => onEditContent(activity)}
                data-testid={`activity-action-edit-${activity.id}`}
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>{t('menu.editContent')}</span>
              </DropdownMenuItem>

              {isOwner && (
                <DropdownMenuItem
                  onSelect={() => onRename(activity)}
                  data-testid={`activity-action-rename-${activity.id}`}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>{t('menu.rename')}</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                disabled={isDuplicating}
                onSelect={() => onDuplicate(activity)}
                data-testid={`activity-action-duplicate-${activity.id}`}
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isDuplicating ? t('states.duplicating') : t('menu.duplicate')}
                </span>
              </DropdownMenuItem>

              {isOwner && (
                <DropdownMenuItem
                  onSelect={() => onMoveToFolder(activity)}
                  data-testid={`activity-action-move-${activity.id}`}
                >
                  <FolderInput className="h-4 w-4" aria-hidden="true" />
                  <span>{t('menu.moveToFolder')}</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => onShareOrMakePublic(activity)}
                data-testid={`activity-action-share-${activity.id}`}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('menu.shareOrMakePublic')}</span>
              </DropdownMenuItem>

              {isOwner && activity.visibility !== 'private' && (
                <DropdownMenuItem
                  onSelect={() => onManageVisibility(activity)}
                  data-testid={`activity-action-visibility-${activity.id}`}
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>{t('menu.manageVisibility')}</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onSelect={() => onSetAssignment(activity)}
                data-testid={`activity-action-assign-${activity.id}`}
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('menu.setAssignment')}</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onSelect={() => onEmbed(activity)}
                data-testid={`activity-action-embed-${activity.id}`}
              >
                <Code2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('menu.embed')}</span>
              </DropdownMenuItem>

              {isOwner && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => onDelete(activity)}
                    data-testid={`activity-action-delete-${activity.id}`}
                    className="text-[var(--color-feedback-wrong)] focus:bg-red-50 focus:text-[var(--color-feedback-wrong)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('menu.delete')}</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {(isSavedTab || !isOwner) && activity.author && (
          <p className="truncate text-xs text-[var(--color-text-secondary)]">
            {t('card.byAuthor', { author: activity.author.displayName })}
          </p>
        )}

        {folderName && isOwner && (
          <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
            <Folder className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{folderName}</span>
          </div>
        )}

        <div
          className={cn(
            'mt-auto flex items-center justify-between gap-2 border-t border-[var(--color-divider)] pt-2 text-xs text-[var(--color-text-secondary)]'
          )}
        >
          <span className="truncate font-medium">{templateLabel}</span>
          <span className="shrink-0 tabular-nums">
            {t('card.plays', { count: activity.playCount })}
          </span>
        </div>
      </div>
    </article>
  );
}
