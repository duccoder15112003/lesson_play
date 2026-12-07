import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Nunito, Andika } from 'next/font/google';
import { ShellChrome } from '@/components/layout/ShellChrome';
import type { HeaderUserInfo } from '@/components/layout/SiteHeader';
import { BRAND } from '@/config/brand';
import { routing } from '@/i18n/routing';
import { logger } from '@/lib/logger';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const nunito = Nunito({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-default',
  display: 'swap',
});

const andika = Andika({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '700'],
  variable: '--font-primary-learner',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#03ABF2',
};

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.tagline.en}`,
  description: BRAND.description.en,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

async function resolveHeaderUser(): Promise<HeaderUserInfo | null> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return null;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return null;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name, plan_tier')
      .eq('id', user.id)
      .maybeSingle();

    return {
      id: user.id,
      displayName:
        profile?.display_name ??
        user.email?.split('@')[0] ??
        'Teacher',
      planTier: profile?.plan_tier ?? 'basic',
    };
  } catch (error) {
    logger.warn('Failed to resolve header session user', {
      reason: error instanceof Error ? error.message : 'unknown',
    });
    return null;
  }
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const [messages, headerUser] = await Promise.all([
    getMessages(),
    resolveHeaderUser(),
  ]);

  return (
    <html
      lang={locale}
      className={`${nunito.variable} ${andika.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] antialiased">
        <NextIntlClientProvider messages={messages}>
          <ShellChrome user={headerUser}>{children}</ShellChrome>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
