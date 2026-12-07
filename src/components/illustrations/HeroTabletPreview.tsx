'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PreviewOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export function HeroTabletPreview() {
  const t = useTranslations('common.home');
  const rawOptions = t.raw('previewOptions') as PreviewOption[];
  const options = Array.isArray(rawOptions) ? rawOptions : [];

  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const selectedOption = options.find((opt) => opt.id === selectedId) ?? null;

  return (
    <div className="w-full max-w-[440px] mx-auto">
      {/* Tablet Bezel */}
      <div className="rounded-[18px] border-2 border-[var(--color-border-control)] bg-[#1E293B] p-2.5 shadow-sm">
        {/* Camera Dot */}
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-300">
            {t('previewSampleTitle')}
          </span>
          <span
            className="inline-block h-2 w-2 rounded-full bg-slate-500"
            aria-hidden="true"
          />
        </div>

        {/* Interactive Clouds Stage */}
        <div className="relative overflow-hidden rounded-[12px] bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#F0F9FF] p-4">
          {/* Drifting SVG Clouds & Sun */}
          <svg
            viewBox="0 0 400 110"
            className="mb-2 h-24 w-full select-none"
            role="img"
            aria-label={t('previewQuestion')}
          >
            {/* Sun */}
            <circle cx="332" cy="40" r="22" fill="#FBBF24" />
            <g stroke="#F59E0B" strokeWidth="3" strokeLinecap="round">
              <line x1="332" y1="8" x2="332" y2="14" />
              <line x1="332" y1="66" x2="332" y2="72" />
              <line x1="300" y1="40" x2="306" y2="40" />
              <line x1="358" y1="40" x2="364" y2="40" />
              <line x1="310" y1="18" x2="314" y2="22" />
              <line x1="350" y1="58" x2="354" y2="62" />
              <line x1="354" y1="18" x2="350" y2="22" />
              <line x1="314" y1="58" x2="310" y2="62" />
            </g>

            {/* Left Cloud */}
            <g fill="#FFFFFF" opacity="0.95">
              <ellipse cx="90" cy="58" rx="34" ry="18" />
              <circle cx="72" cy="48" r="18" />
              <circle cx="98" cy="42" r="22" />
              <circle cx="118" cy="54" r="14" />
            </g>

            {/* Middle Soft Cloud */}
            <g fill="#FFFFFF" opacity="0.85">
              <ellipse cx="220" cy="72" rx="38" ry="15" />
              <circle cx="204" cy="63" r="15" />
              <circle cx="228" cy="58" r="19" />
              <circle cx="248" cy="68" r="13" />
            </g>
          </svg>

          {/* Mini HUD */}
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#0C4A6E]">
            <span className="rounded-full bg-white/85 px-2.5 py-0.5">
              1 / 5
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5">
              <Volume2 className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" />
              Clouds
            </span>
          </div>

          {/* Question Prompt */}
          <div className="mb-3 rounded-[10px] border border-sky-200 bg-white/95 px-3 py-2.5 text-center shadow-xs">
            <p className="text-base font-extrabold text-[var(--color-text-primary)]">
              {t('previewQuestion')}
            </p>
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">
              {t('previewQuestionSub')}
            </p>
          </div>

          {/* 2x2 Interactive Cloud Answer Tiles */}
          <div className="grid grid-cols-2 gap-2">
            {options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isCorrectSelected = isSelected && opt.isCorrect;
              const isWrongSelected = isSelected && !opt.isCorrect;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedId(opt.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border-2 px-2.5 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                    !isSelected &&
                      'border-sky-200 bg-white/95 text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)] hover:bg-white',
                    isCorrectSelected &&
                      'border-[var(--color-feedback-correct)] bg-green-50 text-green-800',
                    isWrongSelected &&
                      'border-[var(--color-feedback-wrong)] bg-red-50 text-red-800'
                  )}
                >
                  {isCorrectSelected && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-feedback-correct)]" />
                  )}
                  {isWrongSelected && (
                    <XCircle className="h-4 w-4 shrink-0 text-[var(--color-feedback-wrong)]" />
                  )}
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Feedback Bar */}
          <div
            aria-live="polite"
            className="mt-2.5 flex min-h-[32px] items-center justify-between gap-2 rounded-[8px] bg-white/85 px-3 py-1.5 text-xs"
          >
            {selectedOption ? (
              <>
                <span
                  className={cn(
                    'font-semibold',
                    selectedOption.isCorrect
                      ? 'text-green-700'
                      : 'text-red-700'
                  )}
                >
                  {selectedOption.isCorrect
                    ? t('previewCorrectFeedback')
                    : t('previewWrongFeedback')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-[var(--color-brand-link)] hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </>
            ) : (
              <span className="text-[var(--color-text-secondary)]">
                {t('previewCaption')}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-center text-xs font-semibold text-[var(--color-text-secondary)]">
        {t('previewCaption')}
      </p>
    </div>
  );
}
