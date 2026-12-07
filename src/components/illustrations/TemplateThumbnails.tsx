import * as React from 'react';
import { Lock } from 'lucide-react';
import type { TemplateKey } from '@/features/templates/registry';
import { cn } from '@/lib/utils';

export interface TemplateThumbnailProps {
  templateKey: TemplateKey;
  locked?: boolean;
  className?: string;
}

function renderTemplateArtwork(templateKey: TemplateKey): React.ReactNode {
  switch (templateKey) {
    // ── 12 Standard Templates ───────────────────────────────────────────────
    case 'match-up':
      return (
        <>
          <rect x="14" y="20" width="44" height="16" rx="3" fill="#03ABF2" />
          <rect x="86" y="20" width="46" height="16" rx="3" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="1.5" />
          <line x1="58" y1="28" x2="86" y2="28" stroke="#03ABF2" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="14" y="44" width="44" height="16" rx="3" fill="#22C55E" />
          <rect x="86" y="44" width="46" height="16" rx="3" fill="#FFFFFF" stroke="#22C55E" strokeWidth="1.5" />
          <line x1="58" y1="52" x2="86" y2="52" stroke="#22C55E" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="14" y="68" width="44" height="16" rx="3" fill="#F59E0B" />
          <rect x="86" y="68" width="46" height="16" rx="3" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
          <line x1="58" y1="76" x2="86" y2="76" stroke="#F59E0B" strokeWidth="2" strokeDasharray="3 2" />
        </>
      );

    case 'quiz':
      return (
        <>
          <rect x="16" y="14" width="112" height="22" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="26" y="22" width="76" height="5" rx="2.5" fill="#1F2937" />
          <rect x="16" y="44" width="52" height="20" rx="4" fill="#22C55E" />
          <rect x="76" y="44" width="52" height="20" rx="4" fill="#03ABF2" />
          <rect x="16" y="70" width="52" height="20" rx="4" fill="#03ABF2" />
          <rect x="76" y="70" width="52" height="20" rx="4" fill="#03ABF2" />
          <path d="M24 54 L27 57 L33 51" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'flash-cards':
      return (
        <>
          <rect x="30" y="22" width="84" height="62" rx="8" fill="#BAE6FD" transform="rotate(-5 72 53)" />
          <rect x="30" y="20" width="84" height="62" rx="8" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="2" />
          <rect x="46" y="42" width="52" height="7" rx="3.5" fill="#1F2937" />
          <rect x="56" y="55" width="32" height="5" rx="2.5" fill="#94A3B8" />
          <path d="M98 28 A8 8 0 0 1 106 36" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case 'speaking-cards':
      return (
        <>
          <rect x="22" y="22" width="78" height="58" rx="8" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
          <path d="M98 40 C114 40 124 50 124 62 C124 72 116 80 104 82 L94 90 L96 81 C86 78 80 70 80 60 C80 48 88 40 98 40 Z" fill="#7C3AED" />
          <circle cx="94" cy="60" r="2.5" fill="#FFFFFF" />
          <circle cx="102" cy="60" r="2.5" fill="#FFFFFF" />
          <circle cx="110" cy="60" r="2.5" fill="#FFFFFF" />
          <rect x="34" y="38" width="40" height="6" rx="3" fill="#1F2937" />
          <rect x="34" y="50" width="32" height="5" rx="2.5" fill="#94A3B8" />
        </>
      );

    case 'group-sort':
      return (
        <>
          <rect x="14" y="36" width="52" height="50" rx="5" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="2" />
          <rect x="14" y="36" width="52" height="14" rx="4" fill="#03ABF2" />
          <rect x="78" y="36" width="52" height="50" rx="5" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2" />
          <rect x="78" y="36" width="52" height="14" rx="4" fill="#22C55E" />
          <rect x="36" y="14" width="34" height="14" rx="3" fill="#F59E0B" />
          <rect x="76" y="14" width="34" height="14" rx="3" fill="#7C3AED" />
          <rect x="22" y="58" width="36" height="8" rx="2" fill="#BAE6FD" />
          <rect x="86" y="58" width="36" height="8" rx="2" fill="#BBF7D0" />
        </>
      );

    case 'complete-the-sentence':
      return (
        <>
          <rect x="14" y="20" width="116" height="44" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="1.5" />
          <rect x="22" y="32" width="34" height="7" rx="2" fill="#1F2937" />
          <rect x="62" y="30" width="32" height="12" rx="3" fill="#EFF8FF" stroke="#03ABF2" strokeWidth="1.5" strokeDasharray="3 2" />
          <rect x="100" y="32" width="22" height="7" rx="2" fill="#1F2937" />
          <rect x="22" y="48" width="60" height="7" rx="2" fill="#64748B" />
          <rect x="22" y="74" width="34" height="14" rx="4" fill="#03ABF2" />
          <rect x="64" y="74" width="34" height="14" rx="4" fill="#22C55E" />
          <rect x="104" y="74" width="24" height="14" rx="4" fill="#F59E0B" />
        </>
      );

    case 'spin-the-wheel':
      return (
        <>
          <circle cx="72" cy="52" r="34" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M72 52 L72 18 A34 34 0 0 1 106 52 Z" fill="#03ABF2" />
          <path d="M72 52 L106 52 A34 34 0 0 1 72 86 Z" fill="#22C55E" />
          <path d="M72 52 L72 86 A34 34 0 0 1 38 52 Z" fill="#F59E0B" />
          <path d="M72 52 L38 52 A34 34 0 0 1 72 18 Z" fill="#7C3AED" />
          <circle cx="72" cy="52" r="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          <path d="M108 46 L120 40 L120 52 Z" fill="#EF4444" />
        </>
      );

    case 'unjumble':
      return (
        <>
          <rect x="14" y="24" width="28" height="18" rx="4" fill="#F59E0B" />
          <rect x="46" y="24" width="38" height="18" rx="4" fill="#03ABF2" />
          <rect x="88" y="24" width="42" height="18" rx="4" fill="#7C3AED" />
          <path d="M40 50 C52 58 76 58 88 50" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="20" y="64" width="36" height="18" rx="4" fill="#22C55E" />
          <rect x="60" y="64" width="28" height="18" rx="4" fill="#22C55E" />
          <rect x="92" y="64" width="32" height="18" rx="4" fill="#22C55E" />
        </>
      );

    case 'find-the-match':
      return (
        <>
          <rect x="34" y="14" width="76" height="20" rx="5" fill="#1E293B" />
          <rect x="48" y="21" width="48" height="5" rx="2.5" fill="#FFFFFF" />
          <rect x="14" y="42" width="34" height="20" rx="4" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="1.5" />
          <rect x="55" y="42" width="34" height="20" rx="4" fill="#22C55E" />
          <rect x="96" y="42" width="34" height="20" rx="4" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="1.5" />
          <rect x="34" y="68" width="34" height="20" rx="4" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="1.5" />
          <rect x="76" y="68" width="34" height="20" rx="4" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="1.5" />
        </>
      );

    case 'anagram':
      return (
        <>
          <rect x="18" y="22" width="20" height="22" rx="4" fill="#F59E0B" />
          <rect x="44" y="22" width="20" height="22" rx="4" fill="#03ABF2" />
          <rect x="70" y="22" width="20" height="22" rx="4" fill="#7C3AED" />
          <rect x="96" y="22" width="20" height="22" rx="4" fill="#F43F5E" />
          <rect x="18" y="58" width="20" height="22" rx="4" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2" />
          <rect x="44" y="58" width="20" height="22" rx="4" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2" />
          <rect x="70" y="58" width="20" height="22" rx="4" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2" />
          <rect x="96" y="58" width="20" height="22" rx="4" fill="#FFFFFF" stroke="#22C55E" strokeWidth="2" />
        </>
      );

    case 'gameshow-quiz':
      return (
        <>
          <rect x="10" y="10" width="124" height="84" rx="6" fill="#1E1B4B" />
          <circle cx="24" cy="22" r="3" fill="#FBBF24" />
          <circle cx="72" cy="22" r="3" fill="#FBBF24" />
          <circle cx="120" cy="22" r="3" fill="#FBBF24" />
          <rect x="26" y="30" width="92" height="18" rx="4" fill="#312E81" stroke="#FBBF24" strokeWidth="1.5" />
          <rect x="22" y="56" width="46" height="14" rx="3" fill="#03ABF2" />
          <rect x="76" y="56" width="46" height="14" rx="3" fill="#22C55E" />
          <rect x="22" y="74" width="46" height="14" rx="3" fill="#7C3AED" />
          <rect x="76" y="74" width="46" height="14" rx="3" fill="#F59E0B" />
        </>
      );

    case 'open-the-box':
      return (
        <>
          <rect x="18" y="18" width="32" height="30" rx="5" fill="#03ABF2" />
          <rect x="56" y="18" width="32" height="30" rx="5" fill="#F59E0B" />
          <rect x="94" y="18" width="32" height="30" rx="5" fill="#22C55E" />
          <rect x="18" y="56" width="32" height="30" rx="5" fill="#7C3AED" />
          <rect x="56" y="56" width="32" height="30" rx="5" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
          <rect x="94" y="56" width="32" height="30" rx="5" fill="#F43F5E" />
          <path d="M64 71 L70 76 L80 65" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    // ── 22 Pro Templates ────────────────────────────────────────────────────
    case 'maze-chase':
      return (
        <>
          <rect x="14" y="14" width="116" height="76" rx="6" fill="#0F172A" />
          <path d="M26 26 H118 M26 50 H78 M64 74 H118 M26 26 V74 M118 26 V74" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="42" cy="38" r="7" fill="#FBBF24" />
          <circle cx="100" cy="62" r="7" fill="#EF4444" />
          <rect x="86" y="28" width="24" height="12" rx="3" fill="#22C55E" />
        </>
      );

    case 'airplane':
      return (
        <>
          <rect x="10" y="10" width="124" height="84" rx="6" fill="#BAE6FD" />
          <ellipse cx="98" cy="30" rx="22" ry="11" fill="#FFFFFF" />
          <ellipse cx="102" cy="68" rx="22" ry="11" fill="#FFFFFF" />
          <path d="M24 52 L54 44 L46 52 L54 60 Z" fill="#EF4444" />
          <rect x="88" y="26" width="20" height="7" rx="2" fill="#22C55E" />
        </>
      );

    case 'balloon-pop':
      return (
        <>
          <circle cx="40" cy="34" r="14" fill="#F43F5E" />
          <circle cx="76" cy="28" r="14" fill="#03ABF2" />
          <circle cx="108" cy="38" r="14" fill="#F59E0B" />
          <rect x="20" y="68" width="32" height="18" rx="3" fill="#334155" />
          <rect x="58" y="68" width="32" height="18" rx="3" fill="#334155" />
          <rect x="96" y="68" width="32" height="18" rx="3" fill="#334155" />
        </>
      );

    case 'whack-a-mole':
      return (
        <>
          <rect x="10" y="10" width="124" height="84" rx="6" fill="#DCFCE7" />
          <ellipse cx="42" cy="72" rx="20" ry="8" fill="#854D0E" />
          <path d="M28 70 C28 50 56 50 56 70 Z" fill="#A16207" />
          <ellipse cx="100" cy="72" rx="20" ry="8" fill="#854D0E" />
          <path d="M86 70 C86 44 114 44 114 70 Z" fill="#B45309" />
          <rect x="84" y="22" width="32" height="16" rx="3" fill="#22C55E" />
        </>
      );

    case 'flying-fruit':
      return (
        <>
          <circle cx="42" cy="40" r="14" fill="#EF4444" />
          <path d="M42 26 Q48 18 54 22" stroke="#16A34A" strokeWidth="3" fill="none" />
          <circle cx="96" cy="54" r="15" fill="#F59E0B" />
          <path d="M24 72 L120 26" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </>
      );

    case 'crossword':
    case 'wordsearch':
      return (
        <>
          <rect x="26" y="14" width="92" height="76" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="34" y="22" width="16" height="16" fill="#03ABF2" fillOpacity="0.2" stroke="#03ABF2" />
          <rect x="52" y="22" width="16" height="16" fill="#03ABF2" fillOpacity="0.2" stroke="#03ABF2" />
          <rect x="70" y="22" width="16" height="16" fill="#03ABF2" fillOpacity="0.2" stroke="#03ABF2" />
          <rect x="52" y="40" width="16" height="16" fill="#22C55E" fillOpacity="0.25" stroke="#22C55E" />
          <rect x="52" y="58" width="16" height="16" fill="#22C55E" fillOpacity="0.25" stroke="#22C55E" />
          <rect x="88" y="40" width="16" height="16" fill="#F59E0B" fillOpacity="0.25" stroke="#F59E0B" />
        </>
      );

    case 'labelled-diagram':
      return (
        <>
          <circle cx="88" cy="52" r="24" fill="#BAE6FD" stroke="#03ABF2" strokeWidth="2" />
          <rect x="14" y="24" width="38" height="14" rx="3" fill="#03ABF2" />
          <line x1="52" y1="31" x2="72" y2="42" stroke="#1F2937" strokeWidth="1.8" />
          <rect x="14" y="58" width="38" height="14" rx="3" fill="#22C55E" />
          <line x1="52" y1="65" x2="72" y2="58" stroke="#1F2937" strokeWidth="1.8" />
        </>
      );

    case 'maths-generator':
      return (
        <>
          <rect x="22" y="18" width="100" height="68" rx="8" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
          <path d="M40 42 H56 M48 34 V50" stroke="#03ABF2" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M68 42 H84" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M94 36 L106 48 M106 36 L94 48" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="40" y="62" width="64" height="10" rx="3" fill="#EDE9FE" />
        </>
      );

    default:
      // Remaining Pro templates (type-the-answer, spell-the-word, image-quiz, true-or-false,
      // hangman, win-or-lose-quiz, matching-pairs, flip-tiles, watch-and-memorize,
      // pair-or-no-pair, speed-sorting, rank-order, word-magnets)
      return (
        <>
          <rect x="18" y="18" width="108" height="24" rx="5" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.5" />
          <rect x="28" y="27" width="60" height="6" rx="3" fill="#7C3AED" fillOpacity="0.6" />
          <rect x="18" y="50" width="50" height="32" rx="5" fill="#03ABF2" fillOpacity="0.85" />
          <rect x="76" y="50" width="50" height="32" rx="5" fill="#22C55E" fillOpacity="0.85" />
        </>
      );
  }
}

export function TemplateThumbnail({
  templateKey,
  locked = false,
  className,
}: TemplateThumbnailProps) {
  return (
    <div
      className={cn(
        'relative aspect-[4/3] w-full overflow-hidden rounded-[6px] border border-[var(--color-border-subtle)] bg-[#EFF8FF]',
        className
      )}
    >
      <svg
        viewBox="0 0 144 104"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-hidden="true"
      >
        {renderTemplateArtwork(templateKey)}
      </svg>

      {locked && (
        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--color-plan-pro-accent)] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
          <Lock className="h-2.5 w-2.5" />
          PRO
        </span>
      )}
    </div>
  );
}
