'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { BrandLogo } from '@/components/illustrations/BrandLogo';
import {
  CoppaBadgeSvg,
  FerpaBadgeSvg,
} from '@/components/illustrations/StepIllustrations';
import { Link, usePathname, useRouter, type AppLocale } from '@/i18n/routing';
import { SUPPORTED_45_LANGUAGES } from './languages';

export function SiteFooter() {
  const tFooter = useTranslations('common.footer');
  const tNav = useTranslations('common.nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function handleLanguageSwitch(targetLocale: AppLocale): void {
    router.replace(pathname, { locale: targetLocale });
  }

  return (
    <footer className="print:hidden mt-12 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-footer)] text-[var(--color-text-secondary)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Mobile Layout (< 768px): Logo centered -> 2-col links -> horizontal COPPA/FERPA badges */}
        <div className="flex flex-col items-center gap-6 md:hidden">
          <Link href="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] rounded">
            <BrandLogo size="sm" />
          </Link>

          <div className="grid w-full max-w-sm grid-cols-2 gap-6 text-sm">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-primary)]">
                {tFooter('sitemapTitle')}
              </p>
              <ul className="space-y-1.5">
                <li>
                  <Link href="/" className="hover:text-[var(--color-brand-link)]">
                    {tNav('home')}
                  </Link>
                </li>
                <li>
                  <Link href="/features" className="hover:text-[var(--color-brand-link)]">
                    {tFooter('featuresLink')}
                  </Link>
                </li>
                <li>
                  <Link href="/community" className="hover:text-[var(--color-brand-link)]">
                    {tFooter('communityLink')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-primary)]">
                {tFooter('companyTitle')}
              </p>
              <ul className="space-y-1.5">
                <li>
                  <Link href="/about" className="hover:text-[var(--color-brand-link)]">
                    {tFooter('aboutLink')}
                  </Link>
                </li>
                <li>
                  <Link href="/about#compliance" className="hover:text-[var(--color-brand-link)]">
                    {tFooter('privacyPolicy')}
                  </Link>
                </li>
                <li>
                  <Link href="/about#compliance" className="hover:text-[var(--color-brand-link)]">
                    {tFooter('cookiePolicy')}
                  </Link>
                </li>
                <li>
                  <Link href="/about#compliance" className="hover:text-[var(--color-brand-link)]">
                    {tFooter('termsOfUse')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-row items-center justify-center gap-3">
            <CoppaBadgeSvg label={tFooter('coppaLabel')} />
            <FerpaBadgeSvg label={tFooter('ferpaLabel')} />
          </div>

          <p className="text-center text-xs">{tFooter('copyright')}</p>
        </div>

        {/* Desktop Layout (>= 768px): 2 Columns (Left: Sitemap + Legal + Badges | Right: 45 languages inline) */}
        <div className="hidden md:grid md:grid-cols-12 md:gap-8">
          <div className="col-span-5 space-y-5">
            <Link
              href="/"
              className="inline-flex rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
            >
              <BrandLogo size="sm" />
            </Link>

            <div className="grid grid-cols-2 gap-6 text-xs sm:text-sm">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-primary)]">
                  {tFooter('sitemapTitle')}
                </p>
                <ul className="space-y-1.5">
                  <li>
                    <Link href="/" className="hover:text-[var(--color-brand-link)]">
                      {tNav('home')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/features" className="hover:text-[var(--color-brand-link)]">
                      {tFooter('featuresLink')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/community" className="hover:text-[var(--color-brand-link)]">
                      {tFooter('communityLink')}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-primary)]">
                  {tFooter('companyTitle')}
                </p>
                <ul className="space-y-1.5">
                  <li>
                    <Link href="/about" className="hover:text-[var(--color-brand-link)]">
                      {tFooter('aboutLink')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/about#compliance" className="hover:text-[var(--color-brand-link)]">
                      {tFooter('cookiePolicy')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/about#compliance" className="hover:text-[var(--color-brand-link)]">
                      {tFooter('privacyPolicy')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/about#compliance" className="hover:text-[var(--color-brand-link)]">
                      {tFooter('termsOfUse')}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <CoppaBadgeSvg label={tFooter('coppaLabel')} />
              <FerpaBadgeSvg label={tFooter('ferpaLabel')} />
            </div>

            <p className="text-xs">{tFooter('copyright')}</p>
          </div>

          <div className="col-span-7 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-primary)]">
              {tFooter('languagesTitle')}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed">
              {SUPPORTED_45_LANGUAGES.map((lang, idx) => {
                const isActive = lang.code === locale;
                return (
                  <React.Fragment key={lang.code}>
                    <button
                      type="button"
                      onClick={() => handleLanguageSwitch(lang.uiLocale)}
                      className={
                        isActive
                          ? 'font-bold text-[var(--color-brand-link)] underline underline-offset-2 cursor-pointer'
                          : 'hover:text-[var(--color-brand-link)] cursor-pointer'
                      }
                    >
                      {lang.label}
                    </button>
                    {idx < SUPPORTED_45_LANGUAGES.length - 1 && (
                      <span aria-hidden="true" className="text-[var(--color-border-control)]">
                        |
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
