import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing, type AppLocale } from './routing';

type MessagesRecord = Record<string, unknown>;

async function loadNamespace(
  locale: AppLocale,
  namespace: string
): Promise<MessagesRecord> {
  const mod = (await import(
    `../../messages/${locale}/${namespace}.json`
  )) as { default: MessagesRecord };
  return mod.default;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale: AppLocale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const [common, player, community, editor, activities, results] =
    await Promise.all([
      loadNamespace(locale, 'common'),
      loadNamespace(locale, 'player'),
      loadNamespace(locale, 'community'),
      loadNamespace(locale, 'editor'),
      loadNamespace(locale, 'activities'),
      loadNamespace(locale, 'results'),
    ]);

  return {
    locale,
    messages: {
      common,
      player,
      community,
      editor,
      activities,
      results,
    },
  };
});
