'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Link } from '@/i18n/routing';

export interface LoginRequiredModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actionLabel?: string;
  nextPath?: string;
}

export function LoginRequiredModal({
  open,
  onOpenChange,
  actionLabel,
  nextPath,
}: LoginRequiredModalProps) {
  const t = useTranslations('common.gating.loginRequired');

  const loginHref = nextPath
    ? `/account/login?next=${encodeURIComponent(nextPath)}`
    : '/account/login';
  const signupHref = nextPath
    ? `/account/basicsignup?next=${encodeURIComponent(nextPath)}`
    : '/account/basicsignup';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="space-y-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-primary)]">
            <Lock className="h-5 w-5" />
          </div>
          <DialogTitle className="text-xl font-extrabold">
            {t('title')}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {t('description')}
            {actionLabel ? (
              <span className="mt-1 block font-semibold text-[var(--color-text-primary)]">
                ({actionLabel})
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button asChild size="touch" className="w-full">
            <Link href={loginHref} onClick={() => onOpenChange(false)}>
              {t('loginCta')}
            </Link>
          </Button>
          <Button asChild variant="outline" size="touch" className="w-full">
            <Link href={signupHref} onClick={() => onOpenChange(false)}>
              {t('signupCta')}
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="touch"
            className="w-full text-[var(--color-text-secondary)]"
            onClick={() => onOpenChange(false)}
          >
            {t('cancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
