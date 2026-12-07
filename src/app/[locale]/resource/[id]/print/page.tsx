import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getActivityById } from '@/features/activities/service';
import { resolveViewerContext } from '@/features/player/server-loader';
import { PrintableSheet } from '@/features/print/PrintableSheet';

export default async function ResourcePrintPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ template?: string }>;
}>) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const viewer = await resolveViewerContext();
  const activity = await getActivityById(id, viewer.userId ?? undefined);

  if (!activity) {
    notFound();
  }

  return (
    <PrintableSheet
      activity={activity}
      planTier={viewer.planTier}
      requestedTemplate={query.template}
    />
  );
}