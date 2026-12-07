import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AccountSettingsForm,
  type AccountProfileDto,
} from '@/features/auth/AccountSettingsForm';
import { redirect } from '@/i18n/routing';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface AccountSettingsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AccountSettingsPage({
  params,
}: AccountSettingsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const t = await getTranslations('common.auth');
    return (
      <main className="flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t('loginTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-[var(--color-text-secondary)]">
            {t('supabaseUnconfigured')}
          </CardContent>
        </Card>
      </main>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect({ href: '/account/login?next=/account/settings', locale: appLocale });
  }

  const authenticatedUser = user!;
  const { data: profileRow } = await supabase
    .from('profiles')
    .select('id, email, display_name, country_code, locale, plan_tier')
    .eq('id', authenticatedUser.id)
    .maybeSingle();

  const profileDto: AccountProfileDto = {
    id: authenticatedUser.id,
    email: profileRow?.email ?? authenticatedUser.email ?? '',
    displayName:
      profileRow?.display_name ??
      authenticatedUser.email?.split('@')[0] ??
      'Teacher',
    countryCode: profileRow?.country_code ?? 'VN',
    locale: profileRow?.locale === 'en' ? 'en' : 'vi',
    planTier: profileRow?.plan_tier ?? 'basic',
  };

  return (
    <main className="flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-10">
      <AccountSettingsForm profile={profileDto} />
    </main>
  );
}
