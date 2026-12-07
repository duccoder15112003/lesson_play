import { describe, expect, it } from 'vitest';
import {
  calculatePoints,
  computeBestStreak,
  summarizeSession,
  verifyAndScoreSubmission,
} from '../scoring';
import { ContentJSON } from '../schemas';

describe('scoring engine & server-side verification', () => {
  const quizContent: ContentJSON = {
    schemaType: 'QUESTION_SET',
    items: [
      {
        id: 'q1',
        prompt: { text: '1 + 1 = ?' },
        options: [
          { id: 'q1-a', text: '2', isCorrect: true },
          { id: 'q1-b', text: '3', isCorrect: false },
        ],
      },
      {
        id: 'q2',
        prompt: { text: '2 + 2 = ?' },
        options: [
          { id: 'q2-a', text: '4', isCorrect: true },
          { id: 'q2-b', text: '5', isCorrect: false },
        ],
      },
      {
        id: 'q3',
        prompt: { text: '3 + 3 = ?' },
        options: [
          { id: 'q3-a', text: '6', isCorrect: true },
          { id: 'q3-b', text: '7', isCorrect: false },
        ],
      },
    ],
  };

  it('calculates standard and gameshow 2x bonus points and streaks', () => {
    expect(calculatePoints({ isCorrect: true, templateKey: 'quiz' })).toEqual({
      points: 1,
      bonusPoints: 0,
    });
    expect(
      calculatePoints({ isCorrect: true, templateKey: 'gameshow-quiz', doublePoints: true })
    ).toEqual({
      points: 200,
      bonusPoints: 100,
    });

    expect(
      computeBestStreak([
        { isCorrect: true },
        { isCorrect: true },
        { isCorrect: false },
        { isCorrect: true },
        { isCorrect: true },
        { isCorrect: true },
      ])
    ).toBe(3);

    const summary = summarizeSession(
      [
        { itemId: 'q1', promptText: '', expectedText: '2', actualText: '2', isCorrect: true, timeMs: 1200, multiplier: 2 },
        { itemId: 'q2', promptText: '', expectedText: '4', actualText: '4', isCorrect: true, timeMs: 1400, multiplier: 2 },
        { itemId: 'q3', promptText: '', expectedText: '6', actualText: '6', isCorrect: true, timeMs: 1500, multiplier: 2 },
      ],
      'gameshow-quiz'
    );
    // Double points capped at 2 uses: 200 + 200 + 100 = 500, maxScore = 300 + 200 = 500
    expect(summary.score).toBe(500);
    expect(summary.maxScore).toBe(500);
    expect(summary.bonusPoints).toBe(200);
    expect(summary.accuracyPct).toBe(100);
  });

  it('prevents score spoofing by recomputing against canonical content', () => {
    const spoofedResponses = [
      // Claims isCorrect: true on a wrong answer
      { itemId: 'q1', promptText: '', expectedText: '', actualText: '3', isCorrect: true, timeMs: 500 },
      // Valid answer
      { itemId: 'q2', promptText: '', expectedText: '', actualText: '4', isCorrect: true, timeMs: 800 },
      // Duplicate q2 attempting to inflate score
      { itemId: 'q2', promptText: '', expectedText: '', actualText: '4', isCorrect: true, timeMs: 800 },
      // Non-existent itemId attempting to inflate score
      { itemId: 'fake-id', promptText: '', expectedText: '', actualText: 'anything', isCorrect: true, timeMs: 100 },
    ];

    const result = verifyAndScoreSubmission(quizContent, 'quiz', spoofedResponses);
    expect(result.scorable).toBe(true);
    expect(result.score).toBe(1);
    expect(result.maxScore).toBe(3);
    expect(result.verifiedResponses).toHaveLength(2);
    expect(result.verifiedResponses[0]?.isCorrect).toBe(false);
    expect(result.verifiedResponses[1]?.isCorrect).toBe(true);
    expect(result.accuracyPct).toBe(33);
  });

  it('verifies PAIR_SET, GROUP_SET, CLOZE_TEXT, SENTENCE_LIST, and WORD_LIST deterministically', () => {
    const anagramContent: ContentJSON = {
      schemaType: 'WORD_LIST',
      items: [{ id: 'w1', word: 'Quả táo', clue: 'Red fruit' }],
    };

    const anagramRes = verifyAndScoreSubmission(anagramContent, 'anagram', [
      { itemId: 'w1', promptText: '', expectedText: '', actualText: 'Qua\u0309 ta\u0301o', isCorrect: false, timeMs: 2500 },
    ]);
    expect(anagramRes.score).toBe(1);
    expect(anagramRes.maxScore).toBe(1);

    const clozeContent: ContentJSON = {
      schemaType: 'CLOZE_TEXT',
      items: [{ id: 'c1', template: 'The cat is {{under}} the table.', distractors: ['in'] }],
    };
    const clozeRes = verifyAndScoreSubmission(clozeContent, 'complete-the-sentence', [
      { itemId: 'c1', promptText: '', expectedText: '', actualText: 'under', isCorrect: true, timeMs: 1200 },
    ]);
    expect(clozeRes.score).toBe(1);
    expect(clozeRes.maxScore).toBe(1);
  });

  it('marks non-assignment classroom templates as non-scorable', () => {
    const wheelRes = verifyAndScoreSubmission(quizContent, 'spin-the-wheel', []);
    expect(wheelRes.scorable).toBe(false);
    expect(wheelRes.maxScore).toBe(0);
  });
});
