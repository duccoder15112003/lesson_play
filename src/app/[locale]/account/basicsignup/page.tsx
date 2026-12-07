import { setRequestLocale } from 'next-intl/server';
import { BasicSignupForm } from '@/features/auth/BasicSignupForm';

interface BasicSignupPageProps {
  params: Promise<{ locale: string }>;
}

export default async function BasicSignupPage({ params }: BasicSignupPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-10">
      <BasicSignupForm />
    </main>
  );
}
