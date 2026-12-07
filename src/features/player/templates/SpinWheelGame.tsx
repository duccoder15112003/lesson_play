'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Trash2, Check, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ItemListContent, ListItem } from '@/features/templates/schemas';
import { mulberry32 } from '@/features/templates/settings-engine';
import { playClick, playReveal, playSpinTick } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

const WHEEL_SLICE_COLORS = [
  '#0284C7',
  '#16A34A',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#0D9488',
  '#DC2626',
  '#2563EB',
] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export default function SpinWheelGame({
  content,
  visualStyle,
  soundEnabled,
  runId,
  onProgressChange,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<ItemListContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const [remainingItems, setRemainingItems] = useState<ListItem[]>(() => [...content.items]);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedSlice, setSelectedSlice] = useState<ListItem | null>(null);
  const spinCountRef = useRef(0);
  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    };
  }, []);

  const eliminatedCount = content.items.length - remainingItems.length;

  useEffect(() => {
    onProgressChange(eliminatedCount, content.items.length, false);
  }, [eliminatedCount, content.items.length, onProgressChange]);

  const sliceAngle = useMemo(
    () => (remainingItems.length > 0 ? 360 / remainingItems.length : 360),
    [remainingItems.length]
  );

  const handleSpin = () => {
    if (isSpinning || remainingItems.length === 0) return;

    spinCountRef.current += 1;
    const rng = mulberry32(runId * 97 + spinCountRef.current * 37);
    const chosenIndex = Math.floor(rng() * remainingItems.length);
    const chosenItem = remainingItems[chosenIndex];
    if (!chosenItem) return;

    // Target center angle of chosenIndex under the top pointer (0 deg)
    const sliceCenterDeg = chosenIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - sliceCenterDeg) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotationDeg + 1440 + delta;

    setIsSpinning(true);
    setSelectedSlice(null);
    setRotationDeg(nextRotation);
    onAnnounce(t('templates.spinWheel.spinning'));

    if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
    tickIntervalRef.current = setInterval(() => {
      playSpinTick(soundEnabled);
    }, 180);

    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(() => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
      setIsSpinning(false);
      setSelectedSlice(chosenItem);
      playReveal(soundEnabled);
      onAnnounce(`${t('templates.spinWheel.selectedItem')}: ${chosenItem.prompt.text}`);
    }, 1800);
  };

  const handleEliminate = () => {
    if (!selectedSlice) return;
    playClick(soundEnabled);
    onRecordResponse(
      {
        itemId: selectedSlice.id,
        promptText: selectedSlice.prompt.text,
        expectedText: selectedSlice.detail ?? selectedSlice.prompt.text,
        actualText: selectedSlice.prompt.text,
        isCorrect: true,
        timeMs: 0,
      },
      1,
      false
    );
    const nextItems = remainingItems.filter((item) => item.id !== selectedSlice.id);
    setRemainingItems(nextItems);
    setSelectedSlice(null);
    if (nextItems.length === 0) {
      onFinishGame();
    }
  };

  const handleKeep = () => {
    playClick(soundEnabled);
    setSelectedSlice(null);
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between gap-2 px-4 py-2 sm:px-8">
      <div className="flex w-full items-center justify-between gap-2">
        <span className={cn('rounded-full px-3 py-1 text-xs font-bold', tokens.hudPillClass)}>
          {t('templates.spinWheel.remainingSlices', {
            count: remainingItems.length,
          })}
        </span>

        <button
          type="button"
          onClick={() => onFinishGame()}
          className={cn(
            'inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
            tokens.hudButtonClass
          )}
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>{t('controls.finish')}</span>
        </button>
      </div>

      {/* Wheel Container */}
      <div className="relative flex flex-1 items-center justify-center">
        {remainingItems.length === 0 ? (
          <div className={cn('p-6 text-center font-semibold', tokens.surfaceCardClass, tokens.cardRadiusClass)}>
            {t('templates.spinWheel.noMoreSlices')}
          </div>
        ) : (
          <div className="relative flex items-center justify-center">
            {/* Pointer */}
            <div
              aria-hidden="true"
              className="absolute -top-2 z-20 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent border-t-[#F59E0B] drop-shadow"
            />

            <svg
              viewBox="0 0 260 260"
              aria-label="Spin wheel"
              style={{ transform: `rotate(${rotationDeg}deg)` }}
              className="h-56 w-56 transition-transform duration-[1800ms] ease-out motion-reduce:transition-none sm:h-64 sm:w-64"
            >
              {remainingItems.length === 1 ? (
                <circle
                  cx="130"
                  cy="130"
                  r="122"
                  fill={WHEEL_SLICE_COLORS[0]}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
              ) : (
                remainingItems.map((item, idx) => {
                  const start = idx * sliceAngle;
                  const end = start + sliceAngle;
                  const fill = WHEEL_SLICE_COLORS[idx % WHEEL_SLICE_COLORS.length];
                  const midAngle = start + sliceAngle / 2;
                  const labelPos = polarToCartesian(130, 130, 78, midAngle);
                  const shortText =
                    item.prompt.text.length > 12
                      ? `${item.prompt.text.slice(0, 11)}…`
                      : item.prompt.text;

                  return (
                    <g key={item.id}>
                      <path
                        d={buildSlicePath(130, 130, 122, start, end)}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#FFFFFF"
                        fontSize="10"
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                      >
                        {shortText}
                      </text>
                    </g>
                  );
                })
              )}
              <circle cx="130" cy="130" r="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
            </svg>
          </div>
        )}
      </div>

      {/* Spin Button */}
      <button
        type="button"
        onClick={handleSpin}
        disabled={isSpinning || remainingItems.length === 0}
        data-testid="spinwheel-spin-btn"
        className="inline-flex min-h-[44px] min-w-[160px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-6 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RotateCw className={cn('h-4 w-4', isSpinning && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
        <span>
          {isSpinning
            ? t('templates.spinWheel.spinning')
            : t('templates.spinWheel.spin')}
        </span>
      </button>

      {/* Selected Slice Modal */}
      {selectedSlice ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('templates.spinWheel.selectedItem')}
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
        >
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-[12px] border border-[#CBD5E1] bg-white p-6 text-center text-[#0F172A] shadow-xl">
            <span className="rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#0369A1]">
              {t('templates.spinWheel.selectedItem')}
            </span>

            <MediaPromptDisplay
              prompt={selectedSlice.prompt}
              soundEnabled={soundEnabled}
              textClassName="text-xl font-bold"
            />

            {selectedSlice.detail ? (
              <p className="text-sm text-[#475569]">{selectedSlice.detail}</p>
            ) : null}

            <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleEliminate}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#EF4444] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('templates.spinWheel.eliminate')}</span>
              </button>
              <button
                type="button"
                onClick={handleKeep}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{t('templates.spinWheel.keep')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
