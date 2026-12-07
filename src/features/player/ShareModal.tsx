'use client';

import * as React from 'react';
import { Check, Copy, ExternalLink, Globe, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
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
import { Input } from '@/components/ui/input';
import type { Visibility } from '@/features/templates/schemas';
import { Link } from '@/i18n/routing';
import { QrCodeSvg } from './QrCodeSvg';

export interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activityTitle: string;
  shareUrl: string;
  visibility: Visibility;
  isOwner: boolean;
}

export function ShareModal({
  open,
  onOpenChange,
  activityTitle,
  shareUrl,
  visibility,
  isOwner,
}: ShareModalProps) {
  const t = useTranslations('player.shareModal');
  const tw = useTranslations('player.workspace');
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(activityTitle);

  const classroomUrl = `https://classroom.google.com/share?url=${encodedUrl}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const pinterestUrl = `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="share-modal">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Copy link row */}
          <div className="flex gap-2">
            <Input
              readOnly
              value={shareUrl}
              aria-label={t('copyLink')}
              data-testid="share-link-input"
              onClick={(e) => e.currentTarget.select()}
            />
            <Button
              type="button"
              onClick={handleCopy}
              data-testid="share-copy-btn"
              className="shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{t('copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>{t('copyLink')}</span>
                </>
              )}
            </Button>
          </div>

          {/* QR Code + Social channels */}
          <div className="grid gap-4 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <div className="flex flex-col items-center gap-1.5">
              <QrCodeSvg value={shareUrl} size={128} label={t('qrTitle')} />
              <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                {t('qrTitle')}
              </span>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                {t('channelsTitle')}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {t('qrSubtitle')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <a
                    href={classroomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="share-classroom-link"
                  >
                    <span>{t('googleClassroom')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-[var(--color-social-facebook)] text-white hover:opacity-90"
                >
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="share-facebook-link"
                  >
                    <span>{t('facebook')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-[var(--color-social-pinterest)] text-white hover:opacity-90"
                >
                  <a
                    href={pinterestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="share-pinterest-link"
                  >
                    <span>{t('pinterest')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </div>
          </div>

          {/* Visibility hint */}
          {isOwner && (
            <div
              data-testid="share-owner-visibility-hint"
              className="flex flex-col gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-plan-standard-bg)] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[var(--color-text-primary)]">
                  {visibility === 'public' ? (
                    <Globe className="h-3.5 w-3.5 text-[var(--color-feedback-correct)]" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-[var(--color-badge-gold)]" aria-hidden="true" />
                  )}
                  <span>{t('visibilityTitle')}:</span>
                  <Badge variant="secondary">
                    {visibility === 'public'
                      ? tw('visibilityPublic')
                      : visibility === 'unlisted'
                        ? tw('visibilityUnlisted')
                        : tw('visibilityPrivate')}
                  </Badge>
                </div>
                <p className="text-[var(--color-text-secondary)]">
                  {visibility === 'public'
                    ? t('ownerPublicHint')
                    : visibility === 'unlisted'
                      ? t('ownerUnlistedHint')
                      : t('ownerPrivateHint')}
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <Link href="/myactivities" onClick={() => onOpenChange(false)}>
                  {t('manageVisibility')}
                </Link>
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}