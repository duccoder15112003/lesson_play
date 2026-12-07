import { setRequestLocale } from 'next-intl/server';
import { LoginForm } from '@/features/auth/LoginForm';
import { sanitizeInternalRedirectPath } from '@/features/auth/redirect';

interface LoginPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ params, searchParams }: LoginPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = await searchParams;
  const nextPath = sanitizeInternalRedirectPath(query.next);

  return (
    <main className="flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-10">
      <LoginForm nextPath={nextPath} initialError={query.error} />
    </main>
  );
}
