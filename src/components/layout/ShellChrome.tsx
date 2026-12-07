'use client';

import * as React from 'react';
import { usePathname } from '@/i18n/routing';
import { CookieConsent } from './CookieConsent';
import { SiteFooter } from './SiteFooter';
import { SiteHeader, type HeaderUserInfo } from './SiteHeader';

export interface ShellChromeProps {
  user: HeaderUserInfo | null;
  children: React.ReactNode;
}

function shouldHideChrome(rawPathname: string): boolean {
  const normalized = rawPathname.replace(/^\/(vi|en)(?=\/|$)/, '') || '/';
  if (normalized === '/play' || normalized.startsWith('/play/')) {
    return true;
  }
  if (normalized === '/embed' || normalized.startsWith('/embed/')) {
    return true;
  }
  if (/^\/resource\/[^/]+\/print(\/|$)/.test(normalized)) {
    return true;
  }
  return false;
}

export function ShellChrome({ user, children }: ShellChromeProps) {
  const pathname = usePathname();
  const hideChrome = shouldHideChrome(pathname);

  if (hideChrome) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user} />
      <div className="flex-1">{children}</div>
      <SiteFooter />
      <CookieConsent />
    </div>
  );
}
