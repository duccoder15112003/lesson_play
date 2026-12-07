'use client';

import * as React from 'react';
import { Eye, EyeOff, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link, useRouter } from '@/i18n/routing';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { GoogleOAuthButton } from './GoogleOAuthButton';

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

interface LoginFormProps {
  nextPath?: string;
  initialError?: string;
}

export function LoginForm({ nextPath = '/myactivities', initialError }: LoginFormProps) {
  const t = useTranslations('common.auth');
  const router = useRouter();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [rememberMe, setRememberMe] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    initialError ?? null
  );

  const [forgotOpen, setForgotOpen] = React.useState(false);
  const [resetEmail, setResetEmail] = React.useState('');
  const [resetPending, setResetPending] = React.useState(false);
  const [resetSuccess, setResetSuccess] = React.useState(false);
  const [resetError, setResetError] = React.useState<string | null>(null);

  async function handleGoogleLogin(): Promise<void> {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(t('supabaseUnconfigured'));
      return;
    }

    setPending(true);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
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

    const parsed = LoginSchema.safeParse({ email, password });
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
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      setErrorMessage(error.message);
      setPending(false);
      return;
    }

    router.push(nextPath);
    router.refresh();
  }

  async function handleResetPassword(
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    setResetError(null);
    setResetSuccess(false);

    const emailCheck = z.string().trim().email().safeParse(resetEmail || email);
    if (!emailCheck.success) {
      setResetError(t('invalidEmail'));
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setResetError(t('supabaseUnconfigured'));
      return;
    }

    setResetPending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(emailCheck.data, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/account/settings')}`,
    });
    setResetPending(false);

    if (error) {
      setResetError(error.message);
      return;
    }
    setResetSuccess(true);
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1.5 text-center">
        <CardTitle className="text-2xl font-extrabold">{t('loginTitle')}</CardTitle>
        <CardDescription>{t('loginSubtitle')}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <GoogleOAuthButton
          label={t('googleSignIn')}
          disabled={pending}
          onClick={handleGoogleLogin}
        />

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--color-divider)]" />
          <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wide text-[var(--color-text-secondary)]">
            {t('orDivider')}
          </span>
          <div className="flex-grow border-t border-[var(--color-divider)]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">{t('emailLabel')}</Label>
            <Input
              id="login-email"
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
            <Label htmlFor="login-password">{t('passwordLabel')}</Label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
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

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[var(--color-text-secondary)]">
              <Checkbox
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked === true)}
                disabled={pending}
              />
              <span>{t('rememberMe')}</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setResetEmail(email);
                setResetSuccess(false);
                setResetError(null);
                setForgotOpen(true);
              }}
              className="min-h-[44px] font-medium text-[var(--color-brand-link)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer"
            >
              {t('forgotPassword')}
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[6px] border border-[var(--color-feedback-wrong)]/40 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <Button type="submit" size="touch" disabled={pending} className="w-full">
            {pending ? t('loggingIn') : t('loginButton')}
          </Button>
        </form>

        <div className="space-y-2 border-t border-[var(--color-divider)] pt-4 text-center text-sm">
          <p className="text-[var(--color-text-secondary)]">
            {t('noAccount')}{' '}
            <Link
              href="/account/basicsignup"
              className="font-semibold text-[var(--color-brand-link)] hover:underline"
            >
              {t('goToSignup')}
            </Link>
          </p>
        </div>
      </CardContent>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-[var(--color-brand-primary)]" />
              {t('forgotPasswordTitle')}
            </DialogTitle>
            <DialogDescription>{t('forgotPasswordDesc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">{t('emailLabel')}</Label>
              <Input
                id="reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                required
              />
            </div>
            {resetError && (
              <p role="alert" className="text-sm text-red-700">
                {resetError}
              </p>
            )}
            {resetSuccess && (
              <p role="status" className="text-sm text-green-700">
                {t('resetLinkSent')}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setForgotOpen(false)}
              >
                {t('close')}
              </Button>
              <Button type="submit" disabled={resetPending}>
                {t('sendResetLink')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
