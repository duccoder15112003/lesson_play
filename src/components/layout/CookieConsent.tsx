'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Cookie } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

const COOKIE_CONSENT_KEY = 'lp_cookie_consent';

const CookieConsentSchema = z.object({
  essential: z.literal(true),
  functional: z.boolean(),
  analytics: z.boolean(),
  updatedAt: z.string(),
});

type CookieConsentValue = z.infer<typeof CookieConsentSchema>;

function readConsentFromStorage(): CookieConsentValue | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (raw) {
      const parsed = CookieConsentSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return parsed.data;
      }
    }
    const hasCookie = document.cookie
      .split(';')
      .some((part) => part.trim().startsWith(`${COOKIE_CONSENT_KEY}=`));
    if (hasCookie) {
      return {
        essential: true,
        functional: true,
        analytics: false,
        updatedAt: new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

const CONSENT_EVENT = 'lp-cookie-consent-change';

function subscribeConsent(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(CONSENT_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(CONSENT_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getClientVisibilitySnapshot(): boolean {
  return readConsentFromStorage() === null;
}

function getServerVisibilitySnapshot(): boolean {
  return false;
}

function saveConsentToStorage(value: CookieConsentValue): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(COOKIE_CONSENT_KEY, serialized);
    document.cookie = `${COOKIE_CONSENT_KEY}=${encodeURIComponent(serialized)}; path=/; max-age=15552000; SameSite=Lax`;
    window.dispatchEvent(new Event(CONSENT_EVENT));
  } catch {
    // Ignore storage quota or private mode failures.
  }
}

export function CookieConsent() {
  const t = useTranslations('common.cookieConsent');

  const visible = React.useSyncExternalStore(
    subscribeConsent,
    getClientVisibilitySnapshot,
    getServerVisibilitySnapshot
  );
  const [prefsOpen, setPrefsOpen] = React.useState(false);
  const [functional, setFunctional] = React.useState(true);
  const [analytics, setAnalytics] = React.useState(false);

  function commitConsent(nextFunctional: boolean, nextAnalytics: boolean): void {
    saveConsentToStorage({
      essential: true,
      functional: nextFunctional,
      analytics: nextAnalytics,
      updatedAt: new Date().toISOString(),
    });
    setPrefsOpen(false);
  }

  if (!visible) {
    return null;
  }

  return (
    <>
      <div
        role="region"
        aria-label={t('title')}
        className="print:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-4 py-3.5 shadow-lg"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <Cookie
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-brand-primary)]"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-xs sm:text-sm">
              <p className="font-bold text-[var(--color-text-primary)]">
                {t('title')}
              </p>
              <p className="text-[var(--color-text-secondary)]">
                {t('description')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPrefsOpen(true)}
            >
              {t('preferences')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => commitConsent(false, false)}
            >
              {t('reject')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => commitConsent(true, true)}
            >
              {t('accept')}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={prefsOpen} onOpenChange={setPrefsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('modalTitle')}</DialogTitle>
            <DialogDescription>{t('modalDesc')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="flex items-start justify-between gap-3 rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-3">
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">
                  {t('essentialTitle')}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {t('essentialDesc')}
                </p>
              </div>
              <Switch checked disabled aria-label={t('essentialTitle')} />
            </div>

            <div className="flex items-start justify-between gap-3 rounded-[6px] border border-[var(--color-border-subtle)] p-3">
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">
                  {t('functionalTitle')}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {t('functionalDesc')}
                </p>
              </div>
              <Switch
                checked={functional}
                onCheckedChange={setFunctional}
                aria-label={t('functionalTitle')}
              />
            </div>

            <div className="flex items-start justify-between gap-3 rounded-[6px] border border-[var(--color-border-subtle)] p-3">
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">
                  {t('analyticsTitle')}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {t('analyticsDesc')}
                </p>
              </div>
              <Switch
                checked={analytics}
                onCheckedChange={setAnalytics}
                aria-label={t('analyticsTitle')}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => commitConsent(false, false)}
            >
              {t('reject')}
            </Button>
            <Button
              type="button"
              onClick={() => commitConsent(functional, analytics)}
            >
              {t('savePreferences')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
