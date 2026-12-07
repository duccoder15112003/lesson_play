import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BRAND } from '@/config/brand';
import { listTags } from '@/features/activities/service';
import { CommunityClient } from '@/features/community/CommunityClient';
import { CommunitySearchParamsSchema } from '@/features/community/schemas';
import { searchCommunityActivities } from '@/features/community/service';
import { resolveViewerContext } from '@/features/player/server-loader';
import { can } from '@/lib/entitlements';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'community' });
  return {
    title: `${t('title')} | ${BRAND.name}`,
    description: t('subtitle'),
  };
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CommunityPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);

  const resolvedSearchParams = await searchParams;
  const parsed = CommunitySearchParamsSchema.safeParse({
    q: firstParam(resolvedSearchParams.q),
    tag: firstParam(resolvedSearchParams.tag),
    template: firstParam(resolvedSearchParams.template),
    locale: firstParam(resolvedSearchParams.locale),
    page: firstParam(resolvedSearchParams.page),
    limit: firstParam(resolvedSearchParams.limit),
  });

  const filters = parsed.success
    ? parsed.data
    : {
        q: '',
        tag: '',
        template: '',
        locale: 'all' as const,
        page: 1,
        limit: 30,
      };

  const viewer = await resolveViewerContext();
  const canSearch = can(viewer.planTier, 'community:search').allowed;
  const initialSearchLocked = filters.q.length > 0 && !canSearch;
  const effectiveQuery = canSearch ? filters.q : '';

  const [initialData, tags] = await Promise.all([
    searchCommunityActivities({
      q: effectiveQuery,
      tag: filters.tag,
      template: filters.template,
      locale: filters.locale,
      page: filters.page,
      limit: filters.limit,
    }),
    listTags(),
  ]);

  return (
    <CommunityClient
      initialData={initialData}
      tags={tags}
      planTier={viewer.planTier}
      initialFilters={{
        q: filters.q,
        tag: filters.tag,
        template: filters.template,
        locale: filters.locale,
        page: filters.page,
      }}
      initialSearchLocked={initialSearchLocked}
    />
  );
}
