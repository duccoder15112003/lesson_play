import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { BRAND } from '@/config/brand';
import { PlayerWorkspace } from '@/features/player/PlayerWorkspace';
import { loadPlayerWorkspaceData } from '@/features/player/server-loader';
import { getPublicEnv } from '@/lib/env';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string; slug: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { activity } = await loadPlayerWorkspaceData(id);
  if (!activity) {
    return { title: BRAND.name };
  }
  return {
    title: `${activity.title} | ${BRAND.name}`,
    description: activity.instruction || BRAND.description.en,
  };
}

export default async function ResourcePlayerPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string; id: string; slug: string }>;
}>) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const { activity, viewer, liked, bookmarked, assignments, leaderboard } =
    await loadPlayerWorkspaceData(id);

  if (!activity) {
    notFound();
  }

  const { appUrl } = getPublicEnv();

  return (
    <PlayerWorkspace
      activity={activity}
      planTier={viewer.planTier}
      viewerUserId={viewer.userId}
      initialLiked={liked}
      initialBookmarked={bookmarked}
      initialAssignments={assignments}
      initialLeaderboard={leaderboard}
      appOrigin={appUrl}
    />
  );
}