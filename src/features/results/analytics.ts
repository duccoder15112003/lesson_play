import { adaptContent } from '@/features/templates/adapters';
import { extractClozeSegments } from '@/features/templates/adapters/to-cloze-text';
import type { ContentJSON } from '@/features/templates/schemas';
import type { ItemResponseRecord } from '@/features/templates/scoring';

export interface SubmissionRowDto {
  id: string;
  studentName: string;
  score: number;
  maxScore: number;
  accuracyPct: number;
  durationMs: number;
  itemResponses: readonly ItemResponseRecord[];
  submittedAt: string;
}

export interface ScoreDistributionBucket {
  range: string;
  count: number;
}

export interface QuestionAnalyticsRow {
  itemId: string;
  promptText: string;
  expectedText: string;
  totalAttempts: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPct: number;
  avgTimeMs: number;
}

export interface AssignmentKpis {
  submissionCount: number;
  avgScore: number;
  avgMaxScore: number;
  avgAccuracyPct: number;
  highestScore: {
    score: number;
    maxScore: number;
    studentName: string;
  } | null;
  fastestDurationMs: number | null;
}

export interface AssignmentAnalyticsResult {
  kpis: AssignmentKpis;
  scoreDistribution: ScoreDistributionBucket[];
  questionStats: QuestionAnalyticsRow[];
}

interface CanonicalItemLabel {
  itemId: string;
  promptText: string;
  expectedText: string;
}

function extractCanonicalItemLabels(
  content: ContentJSON | null,
  templateKey: string
): CanonicalItemLabel[] {
  if (!content) {
    return [];
  }

  let adapted = content;
  try {
    adapted = adaptContent(content, templateKey);
  } catch {
    adapted = content;
  }

  switch (adapted.schemaType) {
    case 'QUESTION_SET':
      return adapted.items.map((item) => {
        const correct = item.options.find((opt) => opt.isCorrect) ?? item.options[0];
        return {
          itemId: item.id,
          promptText: item.prompt.text,
          expectedText: correct?.text ?? '',
        };
      });
    case 'PAIR_SET':
      return adapted.items.map((pair) => ({
        itemId: pair.id,
        promptText: pair.left.text,
        expectedText: pair.right.text,
      }));
    case 'GROUP_SET': {
      const rows: CanonicalItemLabel[] = [];
      adapted.groups.forEach((group) => {
        group.items.forEach((item, idx) => {
          rows.push({
            itemId: `${group.id}:${idx}`,
            promptText: item.text,
            expectedText: group.name,
          });
        });
      });
      return rows;
    }
    case 'CLOZE_TEXT':
      return adapted.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.template,
        expectedText: extractClozeSegments(entry.template).answers.join(', '),
      }));
    case 'SENTENCE_LIST':
      return adapted.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.clue ?? entry.sentence,
        expectedText: entry.sentence,
      }));
    case 'WORD_LIST':
      return adapted.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.clue ?? entry.word,
        expectedText: entry.word,
      }));
    case 'ITEM_LIST':
      return adapted.items.map((entry) => ({
        itemId: entry.id,
        promptText: entry.prompt.text,
        expectedText: entry.detail ?? entry.prompt.text,
      }));
  }
}

export function computeAccuracyPct(score: number, maxScore: number): number {
  if (maxScore <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));
}

export function computeAssignmentAnalytics(
  submissions: readonly SubmissionRowDto[],
  content: ContentJSON | null,
  templateKey: string
): AssignmentAnalyticsResult {
  const submissionCount = submissions.length;

  const buckets: ScoreDistributionBucket[] = [
    { range: '0-20%', count: 0 },
    { range: '21-40%', count: 0 },
    { range: '41-60%', count: 0 },
    { range: '61-80%', count: 0 },
    { range: '81-100%', count: 0 },
  ];

  let scoreSum = 0;
  let maxScoreSum = 0;
  let accuracySum = 0;
  let highest: AssignmentKpis['highestScore'] = null;
  let fastestDurationMs: number | null = null;

  const questionAcc = new Map<
    string,
    {
      itemId: string;
      promptText: string;
      expectedText: string;
      totalAttempts: number;
      correctCount: number;
      totalTimeMs: number;
    }
  >();

  const canonicalItems = extractCanonicalItemLabels(content, templateKey);
  for (const item of canonicalItems) {
    questionAcc.set(item.itemId, {
      itemId: item.itemId,
      promptText: item.promptText,
      expectedText: item.expectedText,
      totalAttempts: 0,
      correctCount: 0,
      totalTimeMs: 0,
    });
  }

  for (const sub of submissions) {
    scoreSum += sub.score;
    maxScoreSum += sub.maxScore;
    const pct = computeAccuracyPct(sub.score, sub.maxScore);
    accuracySum += pct;

    if (pct <= 20) {
      buckets[0]!.count += 1;
    } else if (pct <= 40) {
      buckets[1]!.count += 1;
    } else if (pct <= 60) {
      buckets[2]!.count += 1;
    } else if (pct <= 80) {
      buckets[3]!.count += 1;
    } else {
      buckets[4]!.count += 1;
    }

    if (
      highest === null ||
      sub.score > highest.score ||
      (sub.score === highest.score && pct > computeAccuracyPct(highest.score, highest.maxScore))
    ) {
      highest = {
        score: sub.score,
        maxScore: sub.maxScore,
        studentName: sub.studentName,
      };
    }

    if (fastestDurationMs === null || sub.durationMs < fastestDurationMs) {
      fastestDurationMs = sub.durationMs;
    }

    for (const resp of sub.itemResponses) {
      const existing = questionAcc.get(resp.itemId);
      if (existing) {
        existing.totalAttempts += 1;
        if (resp.isCorrect) {
          existing.correctCount += 1;
        }
        existing.totalTimeMs += Math.max(0, resp.timeMs);
        if (!existing.promptText && resp.promptText) {
          existing.promptText = resp.promptText;
        }
        if (!existing.expectedText && resp.expectedText) {
          existing.expectedText = resp.expectedText;
        }
      } else {
        questionAcc.set(resp.itemId, {
          itemId: resp.itemId,
          promptText: resp.promptText || resp.itemId,
          expectedText: resp.expectedText,
          totalAttempts: 1,
          correctCount: resp.isCorrect ? 1 : 0,
          totalTimeMs: Math.max(0, resp.timeMs),
        });
      }
    }
  }

  const questionStats: QuestionAnalyticsRow[] = Array.from(questionAcc.values()).map(
    (entry) => {
      const incorrectCount = Math.max(0, entry.totalAttempts - entry.correctCount);
      const accuracyPct =
        entry.totalAttempts > 0
          ? Math.round((entry.correctCount / entry.totalAttempts) * 100)
          : 0;
      const avgTimeMs =
        entry.totalAttempts > 0
          ? Math.round(entry.totalTimeMs / entry.totalAttempts)
          : 0;
      return {
        itemId: entry.itemId,
        promptText: entry.promptText,
        expectedText: entry.expectedText,
        totalAttempts: entry.totalAttempts,
        correctCount: entry.correctCount,
        incorrectCount,
        accuracyPct,
        avgTimeMs,
      };
    }
  );

  const avgScore =
    submissionCount > 0 ? Math.round((scoreSum / submissionCount) * 10) / 10 : 0;
  const avgMaxScore =
    submissionCount > 0 ? Math.round((maxScoreSum / submissionCount) * 10) / 10 : 0;
  const avgAccuracyPct =
    submissionCount > 0 ? Math.round(accuracySum / submissionCount) : 0;

  return {
    kpis: {
      submissionCount,
      avgScore,
      avgMaxScore,
      avgAccuracyPct,
      highestScore: highest,
      fastestDurationMs,
    },
    scoreDistribution: buckets,
    questionStats,
  };
}

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;
const LEADING_SPACE_FORMULA_REGEX = /^[\s\u00A0]+[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and formats an RFC 4180 CSV cell.
 */
export function escapeCsvCell(rawValue: string | number | boolean | null | undefined): string {
  if (rawValue === null || rawValue === undefined) {
    return '';
  }

  let str = String(rawValue);
  if (FORMULA_PREFIX_REGEX.test(str) || LEADING_SPACE_FORMULA_REGEX.test(str)) {
    str = `'${str}`;
  }

  if (
    str.includes('"') ||
    str.includes(',') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

export interface CsvExportableDetail {
  assignmentTitle: string;
  accessCode: string;
  submissions: readonly SubmissionRowDto[];
}

export function formatSubmissionsCsv(detail: CsvExportableDetail): string {
  const headers = [
    'Assignment',
    'Access Code',
    'Student Name',
    'Score',
    'Max Score',
    'Accuracy (%)',
    'Duration (s)',
    'Submitted At',
  ];

  const rows = detail.submissions.map((sub) => {
    const durationSeconds = (sub.durationMs / 1000).toFixed(1);
    return [
      escapeCsvCell(detail.assignmentTitle),
      escapeCsvCell(detail.accessCode),
      escapeCsvCell(sub.studentName),
      escapeCsvCell(sub.score),
      escapeCsvCell(sub.maxScore),
      escapeCsvCell(sub.accuracyPct),
      escapeCsvCell(durationSeconds),
      escapeCsvCell(sub.submittedAt),
    ].join(',');
  });

  const csvBody = [headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n');
  // UTF-8 BOM ensures Excel opens Vietnamese diacritics cleanly.
  return `\uFEFF${csvBody}`;
}
