import * as React from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  variant?: 'default' | 'white';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 24, text: 'text-lg' },
  md: { icon: 28, text: 'text-xl' },
  lg: { icon: 34, text: 'text-2xl' },
} as const;

export function BrandLogo({
  variant = 'default',
  size = 'md',
  showWordmark = true,
  className,
}: BrandLogoProps) {
  const { icon, text } = SIZE_MAP[size];
  const isWhite = variant === 'white';

  const tilePrimary = isWhite ? '#FFFFFF' : '#03ABF2';
  const tileAccent1 = isWhite ? '#E0F2FE' : '#F59E0B';
  const tileAccent2 = isWhite ? '#BAE6FD' : '#22C55E';
  const tileAccent3 = isWhite ? '#F0FDF4' : '#7C3AED';
  const tileMuted = isWhite ? 'rgba(255,255,255,0.75)' : '#38BDF8';

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* 3x3 interactive grid tiles */}
        <rect x="2" y="2" width="9" height="9" rx="2.2" fill={tilePrimary} />
        <rect x="13.5" y="2" width="9" height="9" rx="2.2" fill={tileAccent1} />
        <rect x="25" y="2" width="9" height="9" rx="2.2" fill={tilePrimary} />

        <rect x="2" y="13.5" width="9" height="9" rx="2.2" fill={tileMuted} />
        <rect x="13.5" y="13.5" width="9" height="9" rx="2.2" fill={tilePrimary} />
        <rect x="25" y="13.5" width="9" height="9" rx="2.2" fill={tileAccent2} />

        <rect x="2" y="25" width="9" height="9" rx="2.2" fill={tileAccent3} />
        <rect x="13.5" y="25" width="9" height="9" rx="2.2" fill={tilePrimary} />
        <rect x="25" y="25" width="9" height="9" rx="2.2" fill={tileMuted} />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            'font-extrabold tracking-tight leading-none',
            text,
            isWhite ? 'text-white' : 'text-[var(--color-text-primary)]'
          )}
        >
          {BRAND.name}
        </span>
      )}
    </span>
  );
}
