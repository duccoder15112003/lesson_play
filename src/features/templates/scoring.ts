import { z } from 'zod';
import { adaptContent } from './adapters';
import { extractClozeSegments } from './adapters/to-cloze-text';
import { getTemplateByKey } from './registry';
import { ContentJSON } from './schemas';

export const ItemResponseInputSchema = z.object({
  itemId: z.string().min(1).max(120),
  promptText: z.string().max(500).default(''),
  expectedText: z.string().max(500).default(''),
  actualText: z.string().max(500).default(''),
  isCorrect: z.boolean().default(false),
  timeMs: z.number().int().min(0).max(3_600_000).default(0),
  multiplier: z.union([z.literal(1), z.literal(2)]).optional(),
  usedFiftyFifty: z.boolean().optional(),
});

export type ItemResponseRecord = z.infer<typeof ItemResponseInputSchema>;

export interface PowerupState {
  fiftyFiftyRemaining: number;
  doublePointsRemaining: number;
  doublePointsActive: boolean;
}

export interface ScoreSummary {
  score: number;
  maxScore: number;
  correctCount: number;
  totalItems: number;
  accuracyPct: number;
  bestStreak: number;
  bonusPoints: number;
  totalTimeMs: number;
}

export interface VerifiedSubmissionResult {
  scorable: boolean;
  score: number;
  maxScore: number;
  correctCount: number;
  totalItems: number;
  accuracyPct: number;
  bonusPoints: number;
  verifiedResponses: ItemResponseRecord[];
}

export const STANDARD_POINTS_PER_ITEM = 1;
export const GAMESHOW_BASE_POINTS = 100;
export const GAMESHOW_MAX_DOUBLE_USES = 2;

export function createInitialPowerups(): PowerupState {
  return {
    fiftyFiftyRemaining: 1,
    doublePointsRemaining: GAMESHOW_MAX_DOUBLE_USES,
    doublePointsActive: false,
  };
}

export function normalizeComparableAnswer(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').normalize('NFC').toLowerCase();
}

export function calculatePoints(options: {
  isCorrect: boolean;
  templateKey: string;
  streak?: number;
  doublePoints?: boolean;
}): { points: number; bonusPoints: number } {
  if (!options.isCorrect) {
    return { points: 0, bonusPoints: 0 };
  }

  if (options.templateKey === 'gameshow-quiz') {
    const base = GAMESHOW_BASE_POINTS;
    const bonusPoints = options.doublePoints ? base : 0;
    return {
      points: base + bonusPoints,
      bonusPoints,
    };
  }

  return {
    points: STANDARD_POINTS_PER_ITEM,
    bonusPoints: 0,
  };
}

export function computeBestStreak(responses: readonly Pick<ItemResponseRecord, 'isCorrect'>[]): number {
  let current = 0;
  let best = 0;
  for (const response of responses) {
    if (response.isCorrect) {
      current += 1;
      if (current > best) {
        best = current;
      }
    } else {
      current = 0;
    }
  }
  return best;
}

export function summarizeSession(
  responses: readonly ItemResponseRecord[],
  templateKey: string,
  totalItemsOverride?: number
): ScoreSummary {
  const totalItems = totalItemsOverride ?? responses.length;
  const correctCount = responses.filter((r) => r.isCorrect).length;

  let score = 0;
  let bonusPoints = 0;
  let doubleUses = 0;

  for (const response of responses) {
    const useDouble =
      templateKey === 'gameshow-quiz' &&
      response.multiplier === 2 &&
      doubleUses < GAMESHOW_MAX_DOUBLE_USES;
    if (response.multiplier === 2 && templateKey === 'gameshow-quiz') {
      doubleUses += 1;
    }
    const calc = calculatePoints({
      isCorrect: response.isCorrect,
      templateKey,
      doublePoints: useDouble,
    });
    score += calc.points;
    bonusPoints += calc.bonusPoints;
  }

  const maxScore =
    templateKey === 'gameshow-quiz'
      ? totalItems * GAMESHOW_BASE_POINTS +
        Math.min(GAMESHOW_MAX_DOUBLE_USES, totalItems) * GAMESHOW_BASE_POINTS
      : totalItems * STANDARD_POINTS_PER_ITEM;

  const accuracyPct =
    totalItems > 0 ? Math.min(100, Math.round((correctCount / totalItems) * 100)) : 0;

  const totalTimeMs = responses.reduce((sum, r) => sum + Math.max(0, r.timeMs), 0);

  return {
    score,
    maxScore,
    correctCount,
    totalItems,
    accuracyPct,
    bestStreak: computeBestStreak(responses),
    bonusPoints,
    totalTimeMs,
  };
}

interface ExpectedEntry {
  itemId: string;
  promptText: string;
  expectedText: string;
  acceptedAnswers: readonly string[];
  openEndedReveal?: boolean;
}

function buildExpectedEntries(
  adaptedContent: ContentJSON,
  templateKey: string
): ExpectedEntry[] {
  switch (adaptedContent.schemaType) {
    case 'QUESTION_SET':
      return adaptedContent.items.map((item) => {
        const correct = item.options.find((opt) => opt.isCorrect) ?? item.options[0];
        const accepted: string[] = [];
        if (correct) {
          accepted.push(normalizeComparableAnswer(correct.text));
          accepted.push(normalizeComparableAnswer(correct.id));
        }
        return {
          itemId: item.id,
          promptText: item.prompt.text,
          expectedText: correct?.text ?? '',
          acceptedAnswers: accepted,
        };
      });

    case 'PAIR_SET':
      return adaptedContent.items.map((pair) => ({
        itemId: pair.id,
        promptText: pair.left.text,
        expectedText: pair.right.text,
        acceptedAnswers: [
          normalizeComparableAnswer(pair.right.text),
          normalizeComparableAnswer(pair.id),
        ],
      }));

    case 'GROUP_SET': {
      const entries: ExpectedEntry[] = [];
      adaptedContent.groups.forEach((group) => {
        group.items.forEach((item, idx) => {
          entries.push({
            itemId: `${group.id}:${idx}`,
            promptText: item.text,
            expectedText: group.name,
            acceptedAnswers: [
              normalizeComparableAnswer(group.name),
              normalizeComparableAnswer(group.id),
            ],
          });
        });
      });
      return entries;
    }

    case 'CLOZE_TEXT':
      return adaptedContent.items.map((entry) => {
        const { answers } = extractClozeSegments(entry.template);
        const joinedComma = normalizeComparableAnswer(answers.join(', '));
        const joinedSpace = normalizeComparableAnswer(answers.join(' '));
        return {
          itemId: entry.id,
          promptText: entry.template,
          expectedText: answers.join(', '),
          acceptedAnswers: [joinedComma, joinedSpace],
        };
      });

    case 'SENTENCE_LIST':
      return adaptedContent.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.clue ?? '',
        expectedText: entry.sentence,
        acceptedAnswers: [normalizeComparableAnswer(entry.sentence)],
      }));

    case 'WORD_LIST':
      return adaptedContent.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.clue ?? '',
        expectedText: entry.word,
        acceptedAnswers: [normalizeComparableAnswer(entry.word)],
      }));

    case 'ITEM_LIST':
      return adaptedContent.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.prompt.text,
        expectedText: entry.detail ?? entry.prompt.text,
        acceptedAnswers: [
          normalizeComparableAnswer(entry.detail ?? entry.prompt.text),
        ],
        openEndedReveal: templateKey === 'open-the-box',
      }));
  }
}

/**
 * Deterministically recomputes and verifies submission scores server-side
 * against the activity's canonical content so clients cannot spoof scores.
 */
export function verifyAndScoreSubmission(
  content: ContentJSON,
  templateKey: string,
  rawResponses: readonly ItemResponseRecord[]
): VerifiedSubmissionResult {
  const template = getTemplateByKey(templateKey);
  if (!template || !template.supportsAssignment) {
    return {
      scorable: false,
      score: 0,
      maxScore: 0,
      correctCount: 0,
      totalItems: 0,
      accuracyPct: 0,
      bonusPoints: 0,
      verifiedResponses: [],
    };
  }

  let adapted: ContentJSON;
  try {
    adapted = adaptContent(content, templateKey);
  } catch {
    adapted = content;
  }

  const expectedEntries = buildExpectedEntries(adapted, templateKey);
  const expectedById = new Map<string, ExpectedEntry>(
    expectedEntries.map((entry) => [entry.itemId, entry])
  );

  const seenItemIds = new Set<string>();
  const verifiedResponses: ItemResponseRecord[] = [];

  for (const raw of rawResponses) {
    const parsed = ItemResponseInputSchema.safeParse(raw);
    if (!parsed.success) {
      continue;
    }
    const response = parsed.data;
    if (seenItemIds.has(response.itemId)) {
      continue;
    }

    const expected = expectedById.get(response.itemId);
    if (!expected) {
      continue;
    }

    seenItemIds.add(response.itemId);

    const normalizedActual = normalizeComparableAnswer(response.actualText);
    const verifiedCorrect = expected.openEndedReveal
      ? normalizedActual.length > 0
      : normalizedActual.length > 0 && expected.acceptedAnswers.includes(normalizedActual);

    verifiedResponses.push({
      itemId: expected.itemId,
      promptText: expected.promptText,
      expectedText: expected.expectedText,
      actualText: response.actualText.trim(),
      isCorrect: verifiedCorrect,
      timeMs: response.timeMs,
      ...(response.multiplier !== undefined ? { multiplier: response.multiplier } : {}),
      ...(response.usedFiftyFifty !== undefined
        ? { usedFiftyFifty: response.usedFiftyFifty }
        : {}),
    });
  }

  const summary = summarizeSession(verifiedResponses, templateKey, expectedEntries.length);

  return {
    scorable: true,
    score: summary.score,
    maxScore: summary.maxScore,
    correctCount: summary.correctCount,
    totalItems: summary.totalItems,
    accuracyPct: summary.accuracyPct,
    bonusPoints: summary.bonusPoints,
    verifiedResponses,
  };
}
