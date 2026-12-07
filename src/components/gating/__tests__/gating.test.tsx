import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import enCommon from '../../../../messages/en/common.json';
import viCommon from '../../../../messages/vi/common.json';
import { LoginRequiredModal } from '../LoginRequiredModal';
import { ProactiveSignupModal } from '../ProactiveSignupModal';

vi.mock('@/i18n/routing', () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function renderWithIntl(ui: React.ReactElement, locale: 'en' | 'vi' = 'en') {
  const messages = {
    common: locale === 'en' ? enCommon : viCommon,
  };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>
  );
}

describe('gating modals', () => {
  it('renders ProactiveSignupModal and invokes onOpenChange when dismissed', () => {
    const onOpenChange = vi.fn();
    renderWithIntl(
      <ProactiveSignupModal
        open
        onOpenChange={onOpenChange}
        nextPath="/resource/123/quiz"
      />,
      'en'
    );

    expect(
      screen.getByText(enCommon.gating.proactive.title)
    ).toBeInTheDocument();
    const signupLink = screen.getByRole('link', {
      name: enCommon.gating.proactive.signupCta,
    });
    expect(signupLink).toHaveAttribute(
      'href',
      '/account/basicsignup?next=%2Fresource%2F123%2Fquiz'
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: enCommon.gating.proactive.continueGuest,
      })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('renders LoginRequiredModal in Vietnamese with login and signup links', () => {
    const onOpenChange = vi.fn();
    renderWithIntl(
      <LoginRequiredModal
        open
        onOpenChange={onOpenChange}
        actionLabel="Lưu hoạt động"
      />,
      'vi'
    );

    expect(
      screen.getByText(viCommon.gating.loginRequired.title)
    ).toBeInTheDocument();
    expect(screen.getByText('(Lưu hoạt động)')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: viCommon.gating.loginRequired.loginCta })
    ).toHaveAttribute('href', '/account/login');
    expect(
      screen.getByRole('link', {
        name: viCommon.gating.loginRequired.signupCta,
      })
    ).toHaveAttribute('href', '/account/basicsignup');

    // Never leak Wordwall anywhere
    expect(document.body.textContent?.toLowerCase()).not.toContain('wordwall');
  });
});
