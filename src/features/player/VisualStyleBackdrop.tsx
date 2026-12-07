'use client';

import type { ReactNode } from 'react';
import type { FontKey, VisualStyleKey } from '@/features/templates/schemas';
import { cn } from '@/lib/utils';

export interface VisualStyleTokens {
  key: VisualStyleKey;
  stageBgClass: string;
  stageBorderClass: string;
  hudPillClass: string;
  hudButtonClass: string;
  headingTextClass: string;
  mutedTextClass: string;
  surfaceCardClass: string;
  tileClass: string;
  tileHoverClass: string;
  tileSelectedClass: string;
  tileCorrectClass: string;
  tileWrongClass: string;
  slotClass: string;
  slotActiveClass: string;
  accentBgClass: string;
  accentTextClass: string;
  tileRadiusClass: string;
  cardRadiusClass: string;
  optionBadgeClass: string;
}

const STYLE_TOKENS_MAP: Record<VisualStyleKey, VisualStyleTokens> = {
  classic: {
    key: 'classic',
    stageBgClass: 'bg-[#F8FAFC]',
    stageBorderClass: 'border-[#D8E2E8]',
    hudPillClass: 'bg-white/95 text-[#0F172A] border border-[#CBD5E1] shadow-xs',
    hudButtonClass:
      'bg-white/95 text-[#0F172A] border border-[#CBD5E1] hover:bg-[#F1F5F9] shadow-xs',
    headingTextClass: 'text-[#0F172A]',
    mutedTextClass: 'text-[#475569]',
    surfaceCardClass: 'bg-white text-[#0F172A] border border-[#CBD5E1] shadow-xs',
    tileClass: 'bg-white text-[#0F172A] border-2 border-[#CBD5E1] shadow-xs',
    tileHoverClass: 'hover:border-[#03ABF2] hover:bg-[#F0F9FF]',
    tileSelectedClass:
      'bg-[#E0F2FE] text-[#0C4A6E] border-2 border-[#0284C7] ring-2 ring-[#03ABF2]/40',
    tileCorrectClass:
      'bg-[#DCFCE7] text-[#14532D] border-2 border-[#16A34A]',
    tileWrongClass:
      'bg-[#FEE2E2] text-[#7F1D1D] border-2 border-[#DC2626]',
    slotClass:
      'bg-[#F1F5F9] text-[#334155] border-2 border-dashed border-[#94A3B8]',
    slotActiveClass:
      'bg-[#E0F2FE] text-[#0C4A6E] border-2 border-[#0284C7]',
    accentBgClass: 'bg-[#03ABF2] text-white',
    accentTextClass: 'text-[#0369A1]',
    tileRadiusClass: 'rounded-[4px]',
    cardRadiusClass: 'rounded-[6px]',
    optionBadgeClass: 'bg-[#0284C7] text-white',
  },
  clouds: {
    key: 'clouds',
    stageBgClass: 'bg-gradient-to-b from-[#BAE6FD] via-[#D8F1FE] to-[#E0F2FE]',
    stageBorderClass: 'border-[#7DD3FC]',
    hudPillClass: 'bg-white/95 text-[#0F172A] border border-[#7DD3FC] shadow-sm',
    hudButtonClass:
      'bg-white/95 text-[#0F172A] border border-[#7DD3FC] hover:bg-[#F0F9FF] shadow-sm',
    headingTextClass: 'text-[#0C4A6E]',
    mutedTextClass: 'text-[#1E40AF]',
    surfaceCardClass: 'bg-white/95 text-[#0F172A] border-2 border-[#BAE6FD] shadow-sm',
    tileClass: 'bg-white/95 text-[#0F172A] border-2 border-[#7DD3FC] shadow-sm',
    tileHoverClass: 'hover:border-[#0284C7] hover:bg-[#F0F9FF]',
    tileSelectedClass:
      'bg-[#E0F2FE] text-[#0C4A6E] border-2 border-[#0284C7] ring-2 ring-[#0284C7]/35',
    tileCorrectClass:
      'bg-[#DCFCE7] text-[#14532D] border-2 border-[#16A34A]',
    tileWrongClass:
      'bg-[#FEE2E2] text-[#7F1D1D] border-2 border-[#DC2626]',
    slotClass:
      'bg-white/80 text-[#0F172A] border-2 border-dashed border-[#38BDF8]',
    slotActiveClass:
      'bg-[#E0F2FE] text-[#0C4A6E] border-2 border-[#0284C7]',
    accentBgClass: 'bg-[#0284C7] text-white',
    accentTextClass: 'text-[#0369A1]',
    tileRadiusClass: 'rounded-[16px]',
    cardRadiusClass: 'rounded-[16px]',
    optionBadgeClass: 'bg-[#0284C7] text-white',
  },
  underwater: {
    key: 'underwater',
    stageBgClass: 'bg-gradient-to-b from-[#0E7490] via-[#155E75] to-[#164E63]',
    stageBorderClass: 'border-[#0891B2]',
    hudPillClass:
      'bg-[#083344]/90 text-white border border-[#22D3EE]/50 shadow-sm backdrop-blur-xs',
    hudButtonClass:
      'bg-[#083344]/90 text-white border border-[#22D3EE]/50 hover:bg-[#0E4A60] shadow-sm',
    headingTextClass: 'text-white',
    mutedTextClass: 'text-[#CFFAFE]',
    surfaceCardClass:
      'bg-[#ECFEFF]/95 text-[#0F172A] border-2 border-[#67E8F9] shadow-md',
    tileClass:
      'bg-[#ECFEFF]/95 text-[#0F172A] border-2 border-[#67E8F9] shadow-sm',
    tileHoverClass: 'hover:bg-white hover:border-[#22D3EE]',
    tileSelectedClass:
      'bg-[#FEF08A] text-[#0F172A] border-2 border-[#F59E0B] ring-2 ring-[#FDE047]/60',
    tileCorrectClass:
      'bg-[#DCFCE7] text-[#14532D] border-2 border-[#22C55E]',
    tileWrongClass:
      'bg-[#FEE2E2] text-[#7F1D1D] border-2 border-[#EF4444]',
    slotClass:
      'bg-[#083344]/85 text-[#ECFEFF] border-2 border-dashed border-[#67E8F9]/80',
    slotActiveClass:
      'bg-[#164E63] text-white border-2 border-[#FDE047]',
    accentBgClass: 'bg-[#06B6D4] text-[#083344]',
    accentTextClass: 'text-[#A5F3FC]',
    tileRadiusClass: 'rounded-[12px]',
    cardRadiusClass: 'rounded-[14px]',
    optionBadgeClass: 'bg-[#0E7490] text-white',
  },
};

export function getVisualStyleTokens(style: VisualStyleKey): VisualStyleTokens {
  return STYLE_TOKENS_MAP[style];
}

export function getFontFamilyStyle(fontKey: FontKey): string {
  if (fontKey === 'primary') {
    return 'var(--font-primary-learner, var(--font-andika, ui-sans-serif, system-ui, sans-serif))';
  }
  return 'var(--font-default, var(--font-nunito, ui-sans-serif, system-ui, sans-serif))';
}

interface VisualStyleBackdropProps {
  visualStyle: VisualStyleKey;
  fontKey: FontKey;
  className?: string;
  children: ReactNode;
}

export function VisualStyleBackdrop({
  visualStyle,
  fontKey,
  className,
  children,
}: VisualStyleBackdropProps) {
  const tokens = getVisualStyleTokens(visualStyle);

  return (
    <div
      data-visual-style={visualStyle}
      data-font-key={fontKey}
      style={{ fontFamily: getFontFamilyStyle(fontKey) }}
      className={cn(
        'relative flex h-full w-full flex-col overflow-hidden border transition-colors',
        tokens.stageBgClass,
        tokens.stageBorderClass,
        fontKey === 'primary' && 'font-primary-learner tracking-wide',
        className
      )}
    >
      {visualStyle === 'classic' && <ClassicDecor />}
      {visualStyle === 'clouds' && <CloudsDecor />}
      {visualStyle === 'underwater' && <UnderwaterDecor />}
      <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
    </div>
  );
}

function ClassicDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
    >
      <div className="absolute inset-x-0 top-0 h-1.5 bg-[#03ABF2]" />
      <svg
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
      >
        <defs>
          <pattern
            id="lp-classic-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="0.8"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#lp-classic-grid)" />
      </svg>
    </div>
  );
}

function CloudsDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        {/* Warm sun */}
        <circle cx="845" cy="78" r="38" fill="#FEF08A" opacity="0.85" />
        <circle cx="845" cy="78" r="52" fill="#FEF08A" opacity="0.28" />

        {/* Drifting cloud 1 */}
        <g className="animate-[pulse_10s_ease-in-out_infinite] motion-reduce:animate-none">
          <path
            d="M80 120c0-18 14-32 32-32 4-19 21-33 41-33 23 0 42 19 42 42 15 2 27 15 27 31 0 17-14 31-31 31H108c-16 0-28-13-28-29z"
            fill="#FFFFFF"
            opacity="0.85"
          />
        </g>

        {/* Drifting cloud 2 */}
        <g className="animate-[pulse_13s_ease-in-out_infinite] motion-reduce:animate-none">
          <path
            d="M420 96c0-14 11-26 26-26 4-16 18-28 36-28 20 0 36 16 36 36 12 2 22 12 22 25 0 14-11 25-25 25H444c-13 0-24-10-24-22z"
            fill="#FFFFFF"
            opacity="0.72"
          />
        </g>

        {/* Soft bottom rolling clouds */}
        <path
          d="M0 495c45-26 95-24 140 0 48-34 115-30 165 4 48-28 112-26 160 2 55-32 122-28 175 4 50-30 110-26 165 2 45-24 105-24 155-4v41H0z"
          fill="#FFFFFF"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}

function UnderwaterDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="lp-sunray" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#0E7490" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Light shafts */}
        <polygon points="140,0 260,0 360,540 80,540" fill="url(#lp-sunray)" />
        <polygon points="520,0 640,0 760,540 440,540" fill="url(#lp-sunray)" />

        {/* Rising bubbles */}
        <g className="animate-[bounce_6s_ease-in-out_infinite] motion-reduce:animate-none">
          <circle cx="110" cy="340" r="8" fill="#CFFAFE" opacity="0.35" />
          <circle cx="128" cy="270" r="5" fill="#CFFAFE" opacity="0.45" />
          <circle cx="835" cy="310" r="9" fill="#CFFAFE" opacity="0.3" />
          <circle cx="812" cy="230" r="5" fill="#CFFAFE" opacity="0.45" />
          <circle cx="480" cy="180" r="6" fill="#A5F3FC" opacity="0.28" />
        </g>

        {/* Sandy seabed */}
        <path
          d="M0 500 Q 240 476 480 498 T 960 492 L 960 540 L 0 540 Z"
          fill="#0C4A6E"
          opacity="0.7"
        />

        {/* Seaweed & coral silhouettes */}
        <path
          d="M52 540 C 38 485, 70 445, 52 395 C 66 435, 84 480, 68 540 Z"
          fill="#14B8A6"
          opacity="0.65"
        />
        <path
          d="M84 540 C 98 492, 74 452, 92 418 C 106 458, 108 498, 98 540 Z"
          fill="#2DD4BF"
          opacity="0.55"
        />
        <path
          d="M878 540 C 864 490, 892 440, 875 390 C 895 438, 908 488, 894 540 Z"
          fill="#14B8A6"
          opacity="0.65"
        />
        <path
          d="M910 540 C 918 500, 900 468, 916 442 C 928 472, 930 506, 922 540 Z"
          fill="#FB7185"
          opacity="0.6"
        />
      </svg>
    </div>
  );
}
