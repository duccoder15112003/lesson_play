'use client';

import * as React from 'react';
import { Check, Globe, Lock, Share2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { ActivityDto, TagDto } from '@/features/activities/service';
import { cn } from '@/lib/utils';

export interface MakePublicDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: ActivityDto;
  tags: readonly TagDto[];
  onUpdated: (updated: ActivityDto) => void;
  onOpenShareModal?: () => void;
}

const TAG_CATEGORY_ORDER: readonly ('age' | 'subject' | 'topic')[] = [
  'age',
  'subject',
  'topic',
];

export function MakePublicDialog({
  open,
  onOpenChange,
  activity,
  tags,
  onUpdated,
  onOpenShareModal,
}: MakePublicDialogProps) {
  const t = useTranslations('activities.makePublic');
  const tv = useTranslations('activities.visibility');
  const td = useTranslations('activities.dialogs');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>(() =>
    activity.tags.map((tag) => tag.id)
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const tagsByCategory = React.useMemo(() => {
    const grouped: Record<'age' | 'subject' | 'topic', TagDto[]> = {
      age: [],
      subject: [],
      topic: [],
    };
    for (const tag of tags) {
      grouped[tag.category].push(tag);
    }
    return grouped;
  }, [tags]);

  const toggleTag = (tagId: string) => {
    setErrorMessage(null);
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : prev.length >= 10
          ? prev
          : [...prev, tagId]
    );
  };

  const handlePublish = async () => {
    if (selectedTagIds.length < 1) {
      setErrorMessage(t('tagsRequiredError'));
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visibility: 'public',
            tagIds: selectedTagIds,
          }),
        }
      );

      const payload = (await response.json()) as {
        activity?: ActivityDto;
        detail?: string;
      };

      if (!response.ok || !payload.activity) {
        setErrorMessage(payload.detail ?? t('tagsRequiredError'));
        return;
      }

      onUpdated(payload.activity);
      onOpenChange(false);
    } catch {
      setErrorMessage(t('tagsRequiredError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevertPrivate = async () => {
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(
        `/api/v1/activities/${encodeURIComponent(activity.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visibility: 'private',
          }),
        }
      );

      const payload = (await response.json()) as {
        activity?: ActivityDto;
        detail?: string;
      };

      if (!response.ok || !payload.activity) {
        setErrorMessage(payload.detail ?? td('saving'));
        return;
      }

      onUpdated(payload.activity);
      onOpenChange(false);
    } catch {
      setErrorMessage(t('tagsRequiredError'));
    } finally {
      setSubmitting(false);
    }
  };

  const isPublic = activity.visibility === 'public';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
        data-testid="make-public-dialog"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isPublic ? (
              <Globe className="h-5 w-5 text-[var(--color-feedback-correct)]" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5 text-[var(--color-badge-gold)]" aria-hidden="true" />
            )}
            <span>{t('title')}</span>
          </DialogTitle>
          <DialogDescription>
            {t('description', { title: activity.title })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current status & optional ShareModal shortcut */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--color-text-secondary)]">
                {t('currentStatus')}:
              </span>
              <Badge
                variant={isPublic ? 'success' : 'secondary'}
                data-testid="make-public-status-badge"
              >
                {activity.visibility === 'public'
                  ? tv('public')
                  : activity.visibility === 'unlisted'
                    ? tv('unlisted')
                    : tv('private')}
              </Badge>
            </div>

            {isPublic && onOpenShareModal && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  onOpenShareModal();
                }}
                data-testid="make-public-open-share-btn"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('openShareModal')}</span>
              </Button>
            )}
          </div>

          {/* Tag selector grouped by Age / Subject / Topic */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                {t('tagsTitle')}
              </p>
              <span
                data-testid="make-public-selected-count"
                className="text-xs font-semibold text-[var(--color-brand-link)]"
              >
                {t('selectedCount', { count: selectedTagIds.length })}
              </span>
            </div>

            <div className="space-y-3 rounded-[8px] border border-[var(--color-border-subtle)] p-3">
              {TAG_CATEGORY_ORDER.map((category) => {
                const categoryTags = tagsByCategory[category];
                if (categoryTags.length === 0) {
                  return null;
                }
                return (
                  <div key={category} className="space-y-1.5">
                    <h3 className="text-xs font-bold text-[var(--color-text-primary)]">
                      {t(`categories.${category}`)}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {categoryTags.map((tag) => {
                        const selected = selectedTagIds.includes(tag.id);
                        const label =
                          appLocale === 'vi' ? tag.labelVi : tag.labelEn;
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggleTag(tag.id)}
                            aria-pressed={selected}
                            data-testid={`make-public-tag-${tag.slug}`}
                            className={cn(
                              'inline-flex min-h-[36px] items-center gap-1 rounded-[4px] border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                              selected
                                ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                                : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-plan-standard-bg)]'
                            )}
                          >
                            {selected && (
                              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                            )}
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <p
              role="alert"
              data-testid="make-public-error"
              className="rounded-[6px] border border-[var(--color-feedback-wrong)]/40 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
            >
              {errorMessage}
            </p>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2">
          {activity.visibility !== 'private' && (
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleRevertPrivate}
              data-testid="make-private-submit-btn"
              className="sm:mr-auto"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{t('makePrivateCta')}</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {t('close')}
          </Button>

          <Button
            type="button"
            disabled={submitting}
            onClick={handlePublish}
            data-testid="make-public-submit-btn"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? td('saving')
                : isPublic
                  ? t('updateTagsCta')
                  : t('publishCta')}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
