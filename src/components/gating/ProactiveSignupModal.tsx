'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Check, Sparkles } from 'lucide-react';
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
import { Link } from '@/i18n/routing';

export interface ProactiveSignupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nextPath?: string;
}

export function ProactiveSignupModal({
  open,
  onOpenChange,
  nextPath,
}: ProactiveSignupModalProps) {
  const t = useTranslations('common.gating.proactive');
  const rawBenefits = t.raw('benefits') as string[];
  const benefits = Array.isArray(rawBenefits) ? rawBenefits : [];

  const signupHref = nextPath
    ? `/account/basicsignup?next=${encodeURIComponent(nextPath)}`
    : '/account/basicsignup';
  const loginHref = nextPath
    ? `/account/login?next=${encodeURIComponent(nextPath)}`
    : '/account/login';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="space-y-2">
          <div>
            <Badge variant="default" className="gap-1">
              <Sparkles className="h-3 w-3" />
              {t('badge')}
            </Badge>
          </div>
          <DialogTitle className="text-xl font-extrabold">
            {t('title')}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {t('description')}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-plan-standard-bg)] p-3.5 text-sm">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-feedback-correct)]" />
              <span className="text-[var(--color-text-primary)]">{benefit}</span>
            </li>
          ))}
        </ul>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button asChild size="touch" className="w-full">
            <Link href={signupHref} onClick={() => onOpenChange(false)}>
              {t('signupCta')}
            </Link>
          </Button>
          <div className="flex w-full items-center justify-between gap-2">
            <Button asChild variant="outline" size="touch" className="flex-1">
              <Link href={loginHref} onClick={() => onOpenChange(false)}>
                {t('loginCta')}
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="touch"
              className="flex-1 text-[var(--color-text-secondary)]"
              onClick={() => onOpenChange(false)}
            >
              {t('continueGuest')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
