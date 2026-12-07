'use client';

import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Link, useRouter } from '@/i18n/routing';
import { COUNTRIES, detectDefaultCountryCode } from '@/lib/countries';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { GoogleOAuthButton } from './GoogleOAuthButton';

const SignupSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  confirmPassword: z.string().min(8),
  displayName: z.string().trim().max(80).optional(),
  countryCode: z.string().length(2),
  acceptedTerms: z.literal(true),
  marketingOptIn: z.boolean(),
});

export function BasicSignupForm() {
  const t = useTranslations('common.auth');
  const locale = useLocale() === 'en' ? 'en' : 'vi';
  const router = useRouter();

  const [email, setEmail] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const detectedCountryCode = React.useSyncExternalStore(
    () => () => undefined,
    () =>
      detectDefaultCountryCode({
        locale,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        navigatorLanguage:
          typeof navigator !== 'undefined' ? navigator.language : undefined,
      }),
    () => detectDefaultCountryCode({ locale })
  );
  const [selectedCountryCode, setSelectedCountryCode] = React.useState<
    string | null
  >(null);
  const countryCode = selectedCountryCode ?? detectedCountryCode;
  const [acceptedTerms, setAcceptedTerms] = React.useState(false);
  const [marketingOptIn, setMarketingOptIn] = React.useState(false);

  const [pending, setPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  async function handleGoogleSignup(): Promise<void> {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(t('supabaseUnconfigured'));
      return;
    }

    setPending(true);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent('/myactivities')}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      setErrorMessage(error.message);
      setPending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!z.string().trim().email().safeParse(email).success) {
      setErrorMessage(t('invalidEmail'));
      return;
    }
    if (password.length < 8) {
      setErrorMessage(t('passwordTooShort'));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage(t('passwordMismatch'));
      return;
    }
    if (!acceptedTerms) {
      setErrorMessage(t('termsRequired'));
      return;
    }

    const parsed = SignupSchema.safeParse({
      email,
      password,
      confirmPassword,
      displayName: displayName.trim() || undefined,
      countryCode,
      acceptedTerms: true,
      marketingOptIn,
    });

    if (!parsed.success) {
      setErrorMessage(t('invalidEmail'));
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(t('supabaseUnconfigured'));
      return;
    }

    setPending(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/myactivities')}`,
        data: {
          display_name:
            parsed.data.displayName ?? parsed.data.email.split('@')[0] ?? 'Teacher',
          country_code: parsed.data.countryCode,
          locale,
          marketing_opt_in: parsed.data.marketingOptIn,
          accepted_terms_at: new Date().toISOString(),
        },
      },
    });

    if (error) {
      setErrorMessage(error.message);
      setPending(false);
      return;
    }

    if (data.session) {
      router.push('/myactivities');
      router.refresh();
      return;
    }

    setSuccessMessage(t('signupSuccessConfirm'));
    setPending(false);
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1.5 text-center">
        <CardTitle className="text-2xl font-extrabold">{t('signupTitle')}</CardTitle>
        <CardDescription>{t('signupSubtitle')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <GoogleOAuthButton
          label={t('googleSignIn')}
          disabled={pending}
          onClick={handleGoogleSignup}
        />

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--color-divider)]" />
          <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wide text-[var(--color-text-secondary)]">
            {t('orDivider')}
          </span>
          <div className="flex-grow border-t border-[var(--color-divider)]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="signup-email">{t('emailLabel')}</Label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-display-name">{t('displayNameLabel')}</Label>
            <Input
              id="signup-display-name"
              type="text"
              autoComplete="name"
              placeholder={t('displayNamePlaceholder')}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">{t('passwordLabel')}</Label>
            <div className="relative">
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={pending}
                className="pr-11"
                required
              />
              <button
                type="button"
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[4px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-confirm-password">{t('confirmPasswordLabel')}</Label>
            <Input
              id="signup-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-country">{t('countryLabel')}</Label>
            <Select
              value={countryCode}
              onValueChange={setSelectedCountryCode}
              disabled={pending}
            >
              <SelectTrigger id="signup-country" aria-label={t('countryLabel')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((country) => (
                  <SelectItem key={country.code} value={country.code}>
                    {country.flag}{' '}
                    {locale === 'vi' ? country.nameVi : country.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2.5 pt-1 text-xs text-[var(--color-text-secondary)]">
            <label className="flex cursor-pointer items-start gap-2.5">
              <Checkbox
                checked={acceptedTerms}
                onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                disabled={pending}
                className="mt-0.5"
              />
              <span>
                {t('acceptTermsPrefix')}{' '}
                <Link
                  href="/about"
                  className="font-semibold text-[var(--color-brand-link)] hover:underline"
                >
                  {t('termsOfUse')}
                </Link>
                ,{' '}
                <Link
                  href="/about"
                  className="font-semibold text-[var(--color-brand-link)] hover:underline"
                >
                  {t('privacyPolicy')}
                </Link>{' '}
                {t('andWord')}{' '}
                <Link
                  href="/about"
                  className="font-semibold text-[var(--color-brand-link)] hover:underline"
                >
                  {t('cookiePolicy')}
                </Link>
                .
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5">
              <Checkbox
                checked={marketingOptIn}
                onCheckedChange={(checked) => setMarketingOptIn(checked === true)}
                disabled={pending}
                className="mt-0.5"
              />
              <span>{t('marketingOptIn')}</span>
            </label>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[6px] border border-[var(--color-feedback-wrong)]/40 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-[6px] border border-[var(--color-feedback-correct)]/40 bg-green-50 px-3 py-2 text-sm text-green-800"
            >
              {successMessage}
            </div>
          )}

          <Button type="submit" size="touch" disabled={pending} className="w-full">
            {pending ? t('signingUp') : t('signupButton')}
          </Button>
        </form>

        <div className="space-y-2 border-t border-[var(--color-divider)] pt-4 text-center text-sm">
          <p className="text-[var(--color-text-secondary)]">
            {t('haveAccount')}{' '}
            <Link
              href="/account/login"
              className="font-semibold text-[var(--color-brand-link)] hover:underline"
            >
              {t('goToLogin')}
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
