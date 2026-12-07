'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRouter } from '@/i18n/routing';
import { COUNTRIES } from '@/lib/countries';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { PlanTierRow } from '@/lib/supabase/types';

export interface AccountProfileDto {
  id: string;
  email: string;
  displayName: string;
  countryCode: string;
  locale: 'vi' | 'en';
  planTier: PlanTierRow;
}

interface AccountSettingsFormProps {
  profile: AccountProfileDto;
}

export function AccountSettingsForm({ profile }: AccountSettingsFormProps) {
  const tAccount = useTranslations('common.account');
  const tAuth = useTranslations('common.auth');
  const router = useRouter();

  const [displayName, setDisplayName] = React.useState(profile.displayName);
  const [countryCode, setCountryCode] = React.useState(profile.countryCode);
  const [preferredLocale, setPreferredLocale] = React.useState<'vi' | 'en'>(
    profile.locale
  );
  const [pending, setPending] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  async function handleSave(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const trimmedName = displayName.trim();
    if (trimmedName.length === 0) {
      setErrorMessage(tAuth('displayNameLabel'));
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(tAuth('supabaseUnconfigured'));
      return;
    }

    setPending(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: trimmedName,
        country_code: countryCode,
        locale: preferredLocale,
      })
      .eq('id', profile.id);

    setPending(false);
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setStatusMessage(tAccount('savedSuccess'));
    router.refresh();
  }

  async function handleSignOut(): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
    router.push('/account/login');
    router.refresh();
  }

  return (
    <Card className="w-full max-w-xl shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="text-2xl font-extrabold">
            {tAccount('settingsTitle')}
          </CardTitle>
          <CardDescription>{tAccount('settingsSubtitle')}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="settings-email">{tAccount('emailReadOnly')}</Label>
            <Input
              id="settings-email"
              type="email"
              value={profile.email}
              readOnly
              disabled
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-display-name">
              {tAuth('displayNameLabel')}
            </Label>
            <Input
              id="settings-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={pending}
              maxLength={80}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="settings-country">{tAuth('countryLabel')}</Label>
              <Select
                value={countryCode}
                onValueChange={setCountryCode}
                disabled={pending}
              >
                <SelectTrigger id="settings-country">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.flag}{' '}
                      {preferredLocale === 'vi' ? country.nameVi : country.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-locale">{tAccount('localeLabel')}</Label>
              <Select
                value={preferredLocale}
                onValueChange={(v) => setPreferredLocale(v === 'en' ? 'en' : 'vi')}
                disabled={pending}
              >
                <SelectTrigger id="settings-locale">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vi">{tAccount('localeVi')}</SelectItem>
                  <SelectItem value="en">{tAccount('localeEn')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[6px] border border-[var(--color-feedback-wrong)]/40 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="rounded-[6px] border border-[var(--color-feedback-correct)]/40 bg-green-50 px-3 py-2 text-sm text-green-800"
            >
              {statusMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="submit" size="touch" disabled={pending}>
              {pending ? tAccount('savingChanges') : tAccount('saveChanges')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="touch"
              onClick={handleSignOut}
            >
              {tAccount('signOut')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
