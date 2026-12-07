'use client';

import { Volume2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MediaPrompt } from '@/features/templates/schemas';
import { cn } from '@/lib/utils';

interface MediaPromptDisplayProps {
  prompt: MediaPrompt;
  soundEnabled?: boolean;
  compact?: boolean;
  textClassName?: string;
  imageClassName?: string;
  className?: string;
}

export function MediaPromptDisplay({
  prompt,
  soundEnabled = true,
  compact = false,
  textClassName,
  imageClassName,
  className,
}: MediaPromptDisplayProps) {
  const t = useTranslations('player');

  const handlePlayAudio = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!soundEnabled || !prompt.audioUrl) return;
    try {
      const audio = new Audio(prompt.audioUrl);
      void audio.play().catch(() => undefined);
    } catch {
      // Ignore audio playback errors in headless/blocked environments
    }
  };

  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 text-center', className)}>
      {prompt.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- User/activity media can originate from arbitrary validated HTTPS URLs
        <img
          src={prompt.imageUrl}
          alt={prompt.text || 'Activity media'}
          referrerPolicy="no-referrer"
          className={cn(
            'rounded-[6px] object-contain',
            compact ? 'max-h-14 max-w-20' : 'max-h-28 max-w-full sm:max-h-36',
            imageClassName
          )}
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-2">
        {prompt.text ? (
          <span
            className={cn(
              'break-words font-semibold',
              compact ? 'text-sm leading-snug' : 'text-base leading-snug sm:text-lg',
              textClassName
            )}
          >
            {prompt.text}
          </span>
        ) : null}

        {prompt.audioUrl ? (
          <button
            type="button"
            onClick={handlePlayAudio}
            aria-label={t('hud.playAudio')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#CBD5E1] bg-white/95 p-2 text-[#0369A1] shadow-xs transition hover:bg-[#E0F2FE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
