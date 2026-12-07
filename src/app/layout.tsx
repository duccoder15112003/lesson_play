import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — ${BRAND.tagline.en}`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.description.en,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
