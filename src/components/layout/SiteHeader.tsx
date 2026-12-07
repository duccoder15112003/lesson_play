'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  ChevronDown,
  FolderKanban,
  Globe,
  Home,
  Info,
  Layers,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  BarChart3,
  Search,
  Settings,
  UserPlus,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/illustrations/BrandLogo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Link, usePathname, useRouter, type AppLocale } from '@/i18n/routing';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { PlanTierRow } from '@/lib/supabase/types';
import { cn } from '@/lib/utils';
import { SUPPORTED_45_LANGUAGES } from './languages';

export interface HeaderUserInfo {
  id: string;
  displayName: string;
  planTier: PlanTierRow;
}

export interface SiteHeaderProps {
  user: HeaderUserInfo | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const tNav = useTranslations('common.nav');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [drawerPathname, setDrawerPathname] = React.useState<string | null>(null);
  const drawerOpen = drawerPathname === pathname;

  const setDrawerOpen = React.useCallback(
    (open: boolean) => {
      setDrawerPathname(open ? pathname : null);
    },
    [pathname]
  );

  React.useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setDrawerPathname(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  function handleLocaleChange(nextLocale: AppLocale): void {
    router.replace(pathname, { locale: nextLocale });
  }

  async function handleSignOut(): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
    setDrawerOpen(false);
    router.push('/account/login');
    router.refresh();
  }

  const isActive = (href: string): boolean => {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="print:hidden sticky top-0 z-40 w-full">
      {/* ── Desktop Header (>= 768px): Sticky White 52px ──────────────────── */}
      <div className="hidden md:block h-[52px] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-card)]">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4">
          {/* Left: Logo + Tagline */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
            >
              <BrandLogo size="sm" />
            </Link>
            <span className="hidden xl:inline-block border-l border-[var(--color-divider)] pl-3 text-xs font-medium text-[var(--color-text-secondary)]">
              {tCommon('tagline')}
            </span>
          </div>

          {/* Center: Navigation Links */}
          <nav
            aria-label="Primary"
            className="flex items-center gap-1 lg:gap-2 text-sm font-semibold"
          >
            <Link
              href="/"
              className={cn(
                'rounded-[4px] px-2.5 py-1.5 transition-colors hover:bg-[var(--color-surface-muted)]',
                isActive('/')
                  ? 'text-[var(--color-brand-link)]'
                  : 'text-[var(--color-text-primary)]'
              )}
            >
              {tNav('home')}
            </Link>

            <Link
              href="/features"
              className={cn(
                'rounded-[4px] px-2.5 py-1.5 transition-colors hover:bg-[var(--color-surface-muted)]',
                isActive('/features')
                  ? 'text-[var(--color-brand-link)]'
                  : 'text-[var(--color-text-primary)]'
              )}
            >
              {tNav('features')}
            </Link>

            <Link
              href="/community"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 transition-colors hover:bg-[var(--color-surface-muted)]',
                isActive('/community')
                  ? 'text-[var(--color-brand-link)]'
                  : 'text-[var(--color-text-primary)]'
              )}
            >
              <Search className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" />
              {tNav('community')}
            </Link>

            {user && (
              <>
                <Link
                  href="/myactivities"
                  className={cn(
                    'rounded-[4px] px-2.5 py-1.5 transition-colors hover:bg-[var(--color-surface-muted)]',
                    isActive('/myactivities')
                      ? 'text-[var(--color-brand-link)]'
                      : 'text-[var(--color-text-primary)]'
                  )}
                >
                  {tNav('myActivities')}
                </Link>
                <Link
                  href="/myresults"
                  className={cn(
                    'rounded-[4px] px-2.5 py-1.5 transition-colors hover:bg-[var(--color-surface-muted)]',
                    isActive('/myresults')
                      ? 'text-[var(--color-brand-link)]'
                      : 'text-[var(--color-text-primary)]'
                  )}
                >
                  {tNav('myResults')}
                </Link>
              </>
            )}
          </nav>

          {/* Right: Auth / Workspace Actions + Language Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <Button asChild size="sm" className="h-8 font-bold">
                  <Link href="/create">
                    <PlusCircle className="h-3.5 w-3.5" />
                    {tNav('create')}
                  </Link>
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 rounded-[4px]"
                    >
                      <span className="max-w-[110px] truncate font-semibold">
                        {user.displayName}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuLabel>{user.displayName}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/myactivities">
                        <FolderKanban className="h-4 w-4" />
                        {tNav('myActivities')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/myresults">
                        <BarChart3 className="h-4 w-4" />
                        {tNav('myResults')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/account/settings">
                        <Settings className="h-4 w-4" />
                        {tNav('accountSettings')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        void handleSignOut();
                      }}
                    >
                      <LogOut className="h-4 w-4" />
                      {tNav('signOut')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-[4px] px-3 text-sm font-semibold"
                >
                  <Link href="/account/login">{tNav('login')}</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-[4px] border-[var(--color-brand-primary)] px-3 text-sm font-semibold text-[var(--color-brand-link)] hover:bg-[var(--color-plan-standard-bg)]"
                >
                  <Link href="/account/basicsignup">{tNav('signup')}</Link>
                </Button>
              </>
            )}

            {/* 45-Language Selector Dropdown + Active VI/EN Switch */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={tNav('language')}
                  className="h-8 gap-1 px-2 text-xs font-bold uppercase"
                >
                  <Globe className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" />
                  <span>{locale}</span>
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[360px] p-2">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>{tNav('language')}</span>
                  <span className="text-[11px] font-normal">
                    {tNav('moreLanguages')}
                  </span>
                </DropdownMenuLabel>
                <div className="mb-2 flex gap-2 px-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={locale === 'vi' ? 'default' : 'outline'}
                    className="flex-1 h-8"
                    onClick={() => handleLocaleChange('vi')}
                  >
                    Tiếng Việt
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={locale === 'en' ? 'default' : 'outline'}
                    className="flex-1 h-8"
                    onClick={() => handleLocaleChange('en')}
                  >
                    English
                  </Button>
                </div>
                <DropdownMenuSeparator />
                <div className="grid max-h-60 grid-cols-3 gap-0.5 overflow-y-auto p-1">
                  {SUPPORTED_45_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLocaleChange(lang.uiLocale)}
                      className={cn(
                        'truncate rounded-[4px] px-2 py-1 text-left text-xs transition-colors hover:bg-[var(--color-surface-muted)] cursor-pointer',
                        lang.code === locale &&
                          'bg-[var(--color-plan-standard-bg)] font-bold text-[var(--color-brand-link)]'
                      )}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 border-t border-[var(--color-divider)] px-2 pt-1.5 text-[11px] leading-snug text-[var(--color-text-secondary)]">
                  {tNav('activeLanguageNote')}
                </p>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* ── Mobile Header (< 768px): Brand Blue #03ABF2 53px ────────────── */}
      <div className="flex md:hidden h-[53px] items-center justify-between bg-[var(--color-brand-primary)] px-3 text-white shadow-xs">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <BrandLogo variant="white" size="sm" />
        </Link>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={tNav('openMenu')}
          aria-expanded={drawerOpen}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {/* ── Mobile Slide-over Drawer from Right ───────────────────────────── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={tNav('openMenu')}
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed bottom-0 right-0 top-0 flex w-[290px] max-w-[85vw] flex-col bg-[var(--color-surface-card)] text-[var(--color-text-primary)] shadow-xl">
            <div className="flex h-[53px] items-center justify-between border-b border-[var(--color-border-subtle)] bg-[var(--color-brand-primary)] px-4 text-white">
              <BrandLogo variant="white" size="sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={tNav('closeMenu')}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              <Link
                href="/"
                className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
              >
                <Home className="h-4 w-4 text-[var(--color-brand-primary)]" />
                {tNav('home')}
              </Link>
              <Link
                href="/features"
                className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
              >
                <Layers className="h-4 w-4 text-[var(--color-brand-primary)]" />
                {tNav('features')}
              </Link>
              <Link
                href="/community"
                className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
              >
                <Search className="h-4 w-4 text-[var(--color-brand-primary)]" />
                {tNav('community')}
              </Link>
              <Link
                href="/about"
                className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
              >
                <Info className="h-4 w-4 text-[var(--color-brand-primary)]" />
                {tNav('contact')}
              </Link>

              <div className="my-2 border-t border-[var(--color-divider)]" />

              {user ? (
                <>
                  <Link
                    href="/create"
                    className="flex min-h-[44px] items-center gap-3 rounded-[6px] bg-[var(--color-plan-standard-bg)] px-3 py-2 text-sm font-bold text-[var(--color-brand-link)]"
                  >
                    <PlusCircle className="h-4 w-4" />
                    {tNav('create')}
                  </Link>
                  <Link
                    href="/myactivities"
                    className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
                  >
                    <FolderKanban className="h-4 w-4 text-[var(--color-brand-primary)]" />
                    {tNav('myActivities')}
                  </Link>
                  <Link
                    href="/myresults"
                    className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
                  >
                    <BarChart3 className="h-4 w-4 text-[var(--color-brand-primary)]" />
                    {tNav('myResults')}
                  </Link>
                  <Link
                    href="/account/settings"
                    className="flex min-h-[44px] items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
                  >
                    <Settings className="h-4 w-4 text-[var(--color-brand-primary)]" />
                    {tNav('accountSettings')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      void handleSignOut();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    {tNav('signOut')}
                  </button>
                </>
              ) : (
                <div className="space-y-2 pt-1">
                  <Link
                    href="/account/login"
                    className="flex min-h-[44px] items-center gap-3 rounded-[6px] border border-[var(--color-border-control)] px-3 py-2 text-sm font-semibold hover:bg-[var(--color-surface-muted)]"
                  >
                    <LogIn className="h-4 w-4 text-[var(--color-brand-primary)]" />
                    {tNav('login')}
                  </Link>
                  <Link
                    href="/account/basicsignup"
                    className="flex min-h-[44px] items-center gap-3 rounded-[6px] bg-[var(--color-brand-primary)] px-3 py-2 text-sm font-bold text-white"
                  >
                    <UserPlus className="h-4 w-4" />
                    {tNav('signup')}
                  </Link>
                </div>
              )}

              <div className="my-2 border-t border-[var(--color-divider)]" />

              <div className="px-2 py-1 space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                  <Globe className="h-3.5 w-3.5" />
                  {tNav('language')}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={locale === 'vi' ? 'default' : 'outline'}
                    className="flex-1 min-h-[44px]"
                    onClick={() => handleLocaleChange('vi')}
                  >
                    Tiếng Việt
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={locale === 'en' ? 'default' : 'outline'}
                    className="flex-1 min-h-[44px]"
                    onClick={() => handleLocaleChange('en')}
                  >
                    English
                  </Button>
                </div>
              </div>
            </nav>

            <div className="border-t border-[var(--color-border-subtle)] px-4 py-3 text-xs text-[var(--color-text-secondary)] flex items-center justify-between">
              <Link href="/about#compliance" className="hover:underline">
                {tNav('terms')}
              </Link>
              <Link href="/about#compliance" className="hover:underline">
                {tNav('privacy')}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
