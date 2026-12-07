import { describe, expect, it } from 'vitest';
import {
  getProTemplates,
  getStandardTemplates,
  getTemplateByKey,
  getTemplateBySlug,
  TEMPLATES,
} from '../registry';
import { canUseTemplate, getCompatibleTemplates } from '../compatibility';
import { ContentJSON, SafeMediaUrlSchema } from '../schemas';

describe('SafeMediaUrlSchema', () => {
  it('accepts public HTTPS URLs and local dev localhost/127.0.0.1 URLs', () => {
    expect(SafeMediaUrlSchema.safeParse('https://cdn.lessonplay.app/img/cat.png').success).toBe(true);
    expect(SafeMediaUrlSchema.safeParse('http://localhost:54321/storage/v1/object/public/a.png').success).toBe(true);
    expect(SafeMediaUrlSchema.safeParse('http://127.0.0.1:3000/test.png').success).toBe(true);
  });

  it('rejects javascript:, data:, non-local http:, credentials, and private/metadata IPs', () => {
    const blockedUrls = [
      'javascript:alert(1)',
      'data:image/svg+xml;base64,PHN2Zz4=',
      'http://example.com/image.png',
      'https://user:pass@example.com/image.png',
      'https://169.254.169.254/latest/meta-data/',
      'https://10.0.0.1/secret.png',
      'https://192.168.1.10/local.png',
      'https://172.16.0.5/internal.png',
      'https://172.31.255.254/internal.png',
      'https://127.0.0.1/loopback.png',
      'https://0.0.0.0/any.png',
      'https://[::1]/loopback.png',
      'https://[fe80::1]/link-local.png',
      'https://[fd00::1]/ula.png',
      'https://[::ffff:169.254.169.254]/mapped.png',
      'https://metadata.internal/token',
    ];

    for (const url of blockedUrls) {
      expect(SafeMediaUrlSchema.safeParse(url).success, `Expected rejection for ${url}`).toBe(false);
    }
  });
});

describe('Template registry', () => {
  it('contains exactly 34 templates: 12 Standard and 22 Pro', () => {
    expect(TEMPLATES).toHaveLength(34);
    expect(getStandardTemplates()).toHaveLength(12);
    expect(getProTemplates()).toHaveLength(22);

    const uniqueKeys = new Set(TEMPLATES.map((t) => t.key));
    expect(uniqueKeys.size).toBe(34);
  });

  it('resolves templates by key and slug without disallowed branding', () => {
    const quiz = getTemplateByKey('quiz');
    expect(quiz?.nameEn).toBe('Quiz');
    expect(quiz?.nameVi).toBe('Trắc nghiệm');
    expect(getTemplateBySlug('gameshow-quiz')?.tier).toBe('basic');
    expect(getTemplateByKey('maze-chase')?.tier).toBe('pro');
    expect(JSON.stringify(TEMPLATES).toLowerCase()).not.toContain('wordwall');
  });
});

describe('Template compatibility engine', () => {
  const sampleQuestionSet: ContentJSON = {
    schemaType: 'QUESTION_SET',
    items: [
      {
        id: 'q1',
        prompt: { text: 'Capital of Vietnam?' },
        options: [
          { id: 'o1', text: 'Hanoi', isCorrect: true },
          { id: 'o2', text: 'Tokyo', isCorrect: false },
        ],
      },
      {
        id: 'q2',
        prompt: { text: '2 + 3 = ?' },
        options: [
          { id: 'o3', text: '5', isCorrect: true },
          { id: 'o4', text: '6', isCorrect: false },
        ],
      },
    ],
  };

  it('pins PAIR_SET -> Quiz / Gameshow quiz at >= 2 pairs consistently', () => {
    const singlePair: ContentJSON = {
      schemaType: 'PAIR_SET',
      items: [{ id: 'p1', left: { text: 'Dog' }, right: { text: 'Con chó' } }],
    };

    expect(canUseTemplate(singlePair, 'quiz').compatible).toBe(false);
    expect(canUseTemplate(singlePair, 'quiz').reasonCode).toBe('INSUFFICIENT_ITEMS');
    expect(canUseTemplate(singlePair, 'gameshow-quiz').compatible).toBe(false);

    const twoPairs: ContentJSON = {
      schemaType: 'PAIR_SET',
      items: [
        { id: 'p1', left: { text: 'Dog' }, right: { text: 'Con chó' } },
        { id: 'p2', left: { text: 'Cat' }, right: { text: 'Con mèo' } },
      ],
    };

    expect(canUseTemplate(twoPairs, 'quiz').compatible).toBe(true);
    expect(canUseTemplate(twoPairs, 'gameshow-quiz').compatible).toBe(true);
  });

  it('requires clues when adapting WORD_LIST to Match up', () => {
    const wordsWithoutClues: ContentJSON = {
      schemaType: 'WORD_LIST',
      items: [
        { id: 'w1', word: 'Apple' },
        { id: 'w2', word: 'Banana' },
      ],
    };

    const res = canUseTemplate(wordsWithoutClues, 'match-up');
    expect(res.compatible).toBe(false);
    expect(res.reasonCode).toBe('MISSING_CLUES_FOR_PAIRS');

    const wordsWithClues: ContentJSON = {
      schemaType: 'WORD_LIST',
      items: [
        { id: 'w1', word: 'Apple', clue: 'Red fruit' },
        { id: 'w2', word: 'Banana', clue: 'Yellow fruit' },
      ],
    };
    expect(canUseTemplate(wordsWithClues, 'match-up').compatible).toBe(true);
  });

  it('rejects Anagram when QUESTION_SET answers exceed 40 characters', () => {
    const longAnswers: ContentJSON = {
      schemaType: 'QUESTION_SET',
      items: [
        {
          id: 'q1',
          prompt: { text: 'Explain photosynthesis' },
          options: [
            {
              id: 'o1',
              text: 'Plants convert sunlight water and carbon dioxide into glucose and oxygen',
              isCorrect: true,
            },
            { id: 'o2', text: 'Incorrect option', isCorrect: false },
          ],
        },
      ],
    };

    const res = canUseTemplate(longAnswers, 'anagram');
    expect(res.compatible).toBe(false);
    expect(res.reasonCode).toBe('NO_VALID_WORDS_FOR_ANAGRAM');
  });

  it('filters Standard vs All templates via includePro/showAll options', () => {
    const standardOnly = getCompatibleTemplates(sampleQuestionSet, { showAll: false });
    expect(standardOnly.all.every((r) => r.template.tier === 'basic')).toBe(true);
    expect(standardOnly.compatible.some((r) => r.template.key === 'quiz')).toBe(true);
    expect(standardOnly.compatible.some((r) => r.template.key === 'gameshow-quiz')).toBe(true);
    expect(standardOnly.incompatible.some((r) => r.template.key === 'group-sort')).toBe(true);

    const withPro = getCompatibleTemplates(sampleQuestionSet, { showAll: true });
    expect(withPro.all).toHaveLength(34);
    expect(withPro.compatible.some((r) => r.template.key === 'type-the-answer')).toBe(true);
  });
});
