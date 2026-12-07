import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getActivityById } from '@/features/activities/service';
import { resolveViewerContext } from '@/features/player/server-loader';
import { redirect } from '@/i18n/routing';

export default async function ResourceCanonicalRedirectPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string; id: string }>;
}>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const viewer = await resolveViewerContext();
  const activity = await getActivityById(id, viewer.userId ?? undefined);
  if (!activity) {
    notFound();
  }

  redirect({
    href: `/resource/${activity.id}/${activity.slug}`,
    locale: appLocale,
  });
}