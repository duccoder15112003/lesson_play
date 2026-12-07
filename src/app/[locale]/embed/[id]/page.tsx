import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { GameShell } from '@/features/player/GameShell';
import { loadEmbedConfig } from '@/features/player/server-loader';

export default async function EmbedActivityPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ template?: string; assignmentCode?: string }>;
}>) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const config = await loadEmbedConfig(
    id,
    query.template,
    query.assignmentCode
  );

  if (!config) {
    notFound();
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-transparent p-2">
      <GameShell
        activityId={config.activity.id}
        title={config.activity.title}
        instruction={config.activity.instruction}
        content={config.activity.content}
        templateKey={config.templateKey}
        visualStyle={config.visualStyleKey}
        fontKey={config.fontKey}
        settings={config.settings}
        allowRestart={config.allowRestart}
        showAnswersAtEndOverride={config.showAnswersOverride}
      />
    </main>
  );
}