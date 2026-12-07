import { setRequestLocale } from 'next-intl/server';
import { redirect } from '@/i18n/routing';

export default async function SchoolPricePlansPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect({ href: '/', locale: locale === 'en' ? 'en' : 'vi' });
}
