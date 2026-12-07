'use client';

import * as React from 'react';
import { AlertCircle, ArrowLeft, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { BrandLogo } from '@/components/illustrations/BrandLogo';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { BRAND } from '@/config/brand';
import type { ActivityDto } from '@/features/activities/service';
import { getFontFamilyStyle } from '@/features/player/VisualStyleBackdrop';
import {
  getTemplateByKey,
  type StandardTemplateKey,
} from '@/features/templates/registry';
import type { ContentJSON, FontKey } from '@/features/templates/schemas';
import {
  formatOptionLabel,
  shuffleWithSeed,
} from '@/features/templates/settings-engine';
import { Link } from '@/i18n/routing';
import type { PlanTier } from '@/lib/entitlements';
import { cn } from '@/lib/utils';
import {
  prepareAnagramWord,
  prepareClozeWorksheet,
  prepareUnjumbleSentence,
  resolvePrintableTemplateKey,
  safeAdaptForPrint,
} from './print-helpers';

export interface PrintableSheetProps {
  activity: ActivityDto;
  planTier: PlanTier;
  requestedTemplate?: string;
}

type CopiesPerPage = 1 | 2 | 4;

interface WorksheetBodyProps {
  title: string;
  instruction: string;
  templateKey: StandardTemplateKey;
  adapted: ContentJSON;
  showAnswerKey: boolean;
  compact: boolean;
}

function WorksheetBody({
  title,
  instruction,
  templateKey,
  adapted,
  showAnswerKey,
  compact,
}: WorksheetBodyProps) {
  const t = useTranslations('player.print');

  const renderContent = (): React.ReactNode => {
    if (
      (templateKey === 'quiz' || templateKey === 'gameshow-quiz') &&
      adapted.schemaType === 'QUESTION_SET'
    ) {
      return (
        <div className="space-y-4">
          <ol className="space-y-3">
            {adapted.items.map((item, idx) => (
              <li key={item.id} className="print-break-avoid space-y-1.5">
                <p className="font-bold">
                  {idx + 1}. {item.prompt.text}
                </p>
                <div className="grid grid-cols-1 gap-1 pl-4 sm:grid-cols-2">
                  {item.options.map((opt, optIdx) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-black"
                      />
                      <span>
                        {formatOptionLabel(optIdx, 'letters')}. {opt.text}
                      </span>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <p className="text-xs leading-relaxed">
                {adapted.items
                  .map((item, idx) => {
                    const correctIdx = item.options.findIndex((o) => o.isCorrect);
                    const correctOpt = item.options[correctIdx];
                    const letter = formatOptionLabel(
                      correctIdx >= 0 ? correctIdx : 0,
                      'letters'
                    );
                    return `${idx + 1}. ${letter} (${correctOpt?.text ?? ''})`;
                  })
                  .join('  •  ')}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (
      (templateKey === 'match-up' || templateKey === 'find-the-match') &&
      adapted.schemaType === 'PAIR_SET'
    ) {
      const shuffledRights = shuffleWithSeed(
        adapted.items.map((p, idx) => ({ id: p.id, text: p.right.text, origIdx: idx })),
        19
      );
      const letterById = new Map(
        shuffledRights.map((entry, idx) => [
          entry.id,
          String.fromCharCode(65 + idx),
        ])
      );

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-6">
            <ol className="space-y-2.5">
              {adapted.items.map((pair, idx) => (
                <li
                  key={pair.id}
                  className="flex items-center justify-between gap-2 border-b border-dotted border-black/40 pb-1"
                >
                  <span>
                    <strong>{idx + 1}.</strong> {pair.left.text}
                  </span>
                  <span className="font-mono text-xs">[ ___ ]</span>
                </li>
              ))}
            </ol>
            <ul className="space-y-2.5">
              {shuffledRights.map((entry, idx) => (
                <li
                  key={entry.id}
                  className="border-b border-dotted border-black/40 pb-1"
                >
                  <strong>{String.fromCharCode(65 + idx)}.</strong> {entry.text}
                </li>
              ))}
            </ul>
          </div>

          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <p className="text-xs">
                {adapted.items
                  .map((p, idx) => `${idx + 1} → ${letterById.get(p.id) ?? '?'}`)
                  .join('  •  ')}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (
      templateKey === 'flash-cards' &&
      (adapted.schemaType === 'PAIR_SET' || adapted.schemaType === 'ITEM_LIST')
    ) {
      const cards =
        adapted.schemaType === 'PAIR_SET'
          ? adapted.items.map((p) => ({
              id: p.id,
              front: p.left.text,
              back: p.right.text,
            }))
          : adapted.items.map((item) => ({
              id: item.id,
              front: item.prompt.text,
              back: item.detail ?? '',
            }));

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {cards.map((card) => (
              <div
                key={card.id}
                className="print-break-avoid grid grid-cols-2 border border-dashed border-black"
              >
                <div className="border-r border-dashed border-black p-3 font-bold">
                  {card.front}
                </div>
                <div className="p-3">{showAnswerKey ? card.back : ' '}</div>
              </div>
            ))}
          </div>
          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <p className="text-xs">
                {cards.map((c, idx) => `${idx + 1}. ${c.front} = ${c.back}`).join('  •  ')}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (templateKey === 'speaking-cards' && adapted.schemaType === 'ITEM_LIST') {
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {adapted.items.map((item, idx) => (
              <div
                key={item.id}
                className="print-break-avoid space-y-2 border border-black p-3"
              >
                <p className="font-bold">
                  {idx + 1}. {item.prompt.text}
                </p>
                <div className="space-y-2 pt-1 text-xs text-black/60">
                  <div className="border-b border-black/40 pb-2">
                    {t('notesLabel')}:
                  </div>
                  <div className="border-b border-black/40 pb-2" />
                </div>
              </div>
            ))}
          </div>
          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <ul className="space-y-1 text-xs">
                {adapted.items.map((item, idx) => (
                  <li key={item.id}>
                    {idx + 1}. {item.detail ?? item.prompt.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    }

    if (templateKey === 'group-sort' && adapted.schemaType === 'GROUP_SET') {
      const flatItems = shuffleWithSeed(
        adapted.groups.flatMap((g) =>
          g.items.map((item) => ({ groupName: g.name, text: item.text }))
        ),
        31
      );

      return (
        <div className="space-y-4">
          <div className="border border-black p-2.5">
            <p className="mb-1.5 text-xs font-extrabold uppercase">
              {t('wordBankLabel')}
            </p>
            <div className="flex flex-wrap gap-2">
              {flatItems.map((entry, idx) => (
                <span
                  key={`${entry.text}-${idx}`}
                  className="border border-black px-2 py-0.5 text-xs font-semibold"
                >
                  {entry.text}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {adapted.groups.map((group) => (
              <div
                key={group.id}
                className="print-break-avoid space-y-2 border border-black p-3"
              >
                <h4 className="border-b border-black pb-1 text-xs font-extrabold uppercase">
                  {group.name}
                </h4>
                {group.items.map((_item, idx) => (
                  <div
                    key={idx}
                    className="h-5 border-b border-dotted border-black/50"
                  />
                ))}
              </div>
            ))}
          </div>

          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <ul className="space-y-1 text-xs">
                {adapted.groups.map((g) => (
                  <li key={g.id}>
                    <strong>{g.name}:</strong>{' '}
                    {g.items.map((item) => item.text).join(', ')}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    }

    if (
      templateKey === 'complete-the-sentence' &&
      adapted.schemaType === 'CLOZE_TEXT'
    ) {
      const prepared = prepareClozeWorksheet(adapted.items);
      return (
        <div className="space-y-4">
          <div className="border border-black p-2.5">
            <p className="mb-1 text-xs font-extrabold uppercase">
              {t('wordBankLabel')}
            </p>
            <p className="text-xs font-semibold">
              {prepared.wordBank.join('   •   ')}
            </p>
          </div>

          <ol className="space-y-2.5">
            {prepared.rows.map((row, idx) => (
              <li key={row.id} className="print-break-avoid leading-relaxed">
                <strong>{idx + 1}.</strong>{' '}
                {row.parts.map((part, pIdx) =>
                  part.kind === 'text' ? (
                    <span key={pIdx}>{part.value}</span>
                  ) : (
                    <span
                      key={pIdx}
                      className="mx-1 inline-block min-w-[72px] border-b border-black text-center font-mono"
                    >
                      {' '}
                    </span>
                  )
                )}
              </li>
            ))}
          </ol>

          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <p className="text-xs">
                {prepared.rows
                  .map((r, idx) => `${idx + 1}. ${r.answers.join(', ')}`)
                  .join('  •  ')}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (templateKey === 'unjumble' && adapted.schemaType === 'SENTENCE_LIST') {
      return (
        <div className="space-y-4">
          <ol className="space-y-3.5">
            {adapted.items.map((item, idx) => {
              const jumbled = prepareUnjumbleSentence(item.sentence, idx);
              return (
                <li key={item.id} className="print-break-avoid space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong>{idx + 1}.</strong>
                    {jumbled.map((word, wIdx) => (
                      <span
                        key={`${word}-${wIdx}`}
                        className="border border-black px-2 py-0.5 text-xs font-semibold"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                  <div className="h-6 border-b border-black" />
                </li>
              );
            })}
          </ol>

          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <ol className="space-y-1 text-xs">
                {adapted.items.map((item, idx) => (
                  <li key={item.id}>
                    {idx + 1}. {item.sentence}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      );
    }

    if (templateKey === 'anagram' && adapted.schemaType === 'WORD_LIST') {
      return (
        <div className="space-y-4">
          <ol className="space-y-3.5">
            {adapted.items.map((item, idx) => {
              const prep = prepareAnagramWord(item.word, idx);
              return (
                <li key={item.id} className="print-break-avoid space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-bold">
                      {idx + 1}. {item.clue ?? t('clueLabel')}
                    </span>
                    <span className="font-mono text-xs tracking-widest">
                      [ {prep.letterPool.map((tok) => tok.value).join(' ')} ]
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {prep.tokens.map((tok, tIdx) =>
                      tok.kind === 'space' ? (
                        <span key={tIdx} className="w-3" aria-hidden="true" />
                      ) : (
                        <span
                          key={tIdx}
                          className="inline-block h-7 w-7 border border-black"
                        />
                      )
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {showAnswerKey && (
            <div
              data-testid="print-answer-key"
              className="print-break-avoid border-t-2 border-black pt-3"
            >
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide">
                {t('answerKeyTitle')}
              </h3>
              <p className="text-xs">
                {adapted.items
                  .map((item, idx) => `${idx + 1}. ${item.word}`)
                  .join('  •  ')}
              </p>
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <article
      className={cn(
        'print-break-avoid rounded-[4px] border border-black bg-white text-black',
        compact ? 'p-4 text-xs' : 'p-6 text-sm'
      )}
    >
      <header className="mb-4 border-b-2 border-black pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className={cn('font-extrabold', compact ? 'text-base' : 'text-xl')}>
              {title}
            </h2>
            {instruction ? (
              <p className="mt-0.5 text-xs text-black/80">{instruction}</p>
            ) : null}
          </div>
          <span className="shrink-0 border border-black px-2 py-0.5 text-[10px] font-bold uppercase">
            {BRAND.name}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap justify-between gap-3 text-xs">
          <span>{t('nameField')}</span>
          <span>{t('dateField')}</span>
        </div>
      </header>

      {renderContent()}
    </article>
  );
}

function PrintBrandHeader({
  backHref,
  backLabel,
}: {
  backHref: string;
  backLabel: string;
}) {
  return (
    <header className="print:hidden sticky top-0 z-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-4 py-3 shadow-xs">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
        >
          <BrandLogo size="sm" />
        </Link>
        <Button asChild variant="outline" size="sm">
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}

export function PrintableSheet({
  activity,
  requestedTemplate,
}: PrintableSheetProps) {
  const t = useTranslations('player.print');
  const locale = useLocale();

  const activeTemplateKey = resolvePrintableTemplateKey(
    activity.defaultTemplateKey,
    requestedTemplate
  );
  const templateMeta = getTemplateByKey(activeTemplateKey);
  const templateName = templateMeta
    ? locale === 'vi'
      ? templateMeta.nameVi
      : templateMeta.nameEn
    : activeTemplateKey;

  const [fontKey, setFontKey] = React.useState<FontKey>(activity.fontKey);
  const [copiesPerPage, setCopiesPerPage] = React.useState<CopiesPerPage>(1);
  const [showAnswerKey, setShowAnswerKey] = React.useState<boolean>(true);

  const adapted = React.useMemo(
    () => safeAdaptForPrint(activity.content, activeTemplateKey),
    [activity.content, activeTemplateKey]
  );

  const backHref = `/resource/${activity.id}/${activity.slug}`;

  if (!templateMeta?.supportsPrintable || !adapted) {
    return (
      <div className="min-h-screen">
        <PrintBrandHeader backHref={backHref} backLabel={t('backToActivity')} />
        <main className="mx-auto max-w-2xl px-4 py-12">
          <div
            data-testid="print-unsupported-notice"
            className="space-y-4 rounded-[8px] border border-[var(--color-badge-gold)]/50 bg-[var(--color-surface-card)] p-6 text-center"
          >
            <AlertCircle
              className="mx-auto h-10 w-10 text-[var(--color-badge-gold)]"
              aria-hidden="true"
            />
            <h1 className="text-xl font-extrabold text-[var(--color-text-primary)]">
              {t('unsupportedTitle', { name: templateName })}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {t('unsupportedDesc')}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 print:bg-white print:pb-0">
      {/* Print Controls Toolbar (hidden in @media print) */}
      <header className="print:hidden sticky top-0 z-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-4 py-3 shadow-xs">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm">
              <Link href={backHref}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t('backToActivity')}</span>
              </Link>
            </Button>
            <div>
              <h1 className="text-sm font-extrabold text-[var(--color-text-primary)]">
                {t('pageTitle')} — {templateName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Font selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                {t('fontLabel')}:
              </span>
              {(['default', 'primary'] as const).map((fk) => (
                <button
                  key={fk}
                  type="button"
                  data-testid={`print-font-${fk}`}
                  aria-pressed={fontKey === fk}
                  onClick={() => setFontKey(fk)}
                  className={cn(
                    'rounded-[4px] border px-2.5 py-1 text-xs font-bold cursor-pointer',
                    fontKey === fk
                      ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                      : 'border-[var(--color-border-control)] bg-white text-[var(--color-text-primary)]'
                  )}
                >
                  {fk === 'default' ? t('fontDefault') : t('fontPrimary')}
                </button>
              ))}
            </div>

            {/* Copies per page */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                {t('copiesPerPage')}:
              </span>
              {([1, 2, 4] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  data-testid={`print-copies-${count}`}
                  aria-pressed={copiesPerPage === count}
                  onClick={() => setCopiesPerPage(count)}
                  className={cn(
                    'rounded-[4px] border px-2.5 py-1 text-xs font-bold cursor-pointer',
                    copiesPerPage === count
                      ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                      : 'border-[var(--color-border-control)] bg-white text-[var(--color-text-primary)]'
                  )}
                >
                  {count}
                </button>
              ))}
            </div>

            {/* Answer key switch */}
            <div className="flex items-center gap-2">
              <Label htmlFor="print-answer-key-switch" className="text-xs font-bold">
                {t('showAnswerKey')}
              </Label>
              <Switch
                id="print-answer-key-switch"
                data-testid="print-answer-key-toggle"
                checked={showAnswerKey}
                onCheckedChange={setShowAnswerKey}
              />
            </div>

            <Button
              type="button"
              onClick={() => window.print()}
              data-testid="print-trigger-btn"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{t('printButton')}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Printable A4 Sheet Canvas */}
      <main
        data-testid="printable-sheet-canvas"
        data-font-key={fontKey}
        data-copies={copiesPerPage}
        style={{ fontFamily: getFontFamilyStyle(fontKey) }}
        className={cn(
          'mx-auto mt-6 max-w-[900px] px-4 print:mt-0 print:max-w-none print:px-0',
          fontKey === 'primary' && 'font-primary-learner'
        )}
      >
        <div
          className={cn(
            'grid gap-4',
            copiesPerPage === 1 && 'grid-cols-1',
            copiesPerPage === 2 && 'grid-cols-1 md:grid-cols-2 print:grid-cols-2',
            copiesPerPage === 4 && 'grid-cols-1 md:grid-cols-2 print:grid-cols-2'
          )}
        >
          {Array.from({ length: copiesPerPage }).map((_, copyIdx) => (
            <WorksheetBody
              key={copyIdx}
              title={activity.title}
              instruction={activity.instruction}
              templateKey={activeTemplateKey}
              adapted={adapted}
              showAnswerKey={showAnswerKey}
              compact={copiesPerPage > 1}
            />
          ))}
        </div>
      </main>
    </div>
  );
}