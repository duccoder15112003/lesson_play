import { describe, expect, it, vi } from 'vitest';
import { adaptContent } from '@/features/templates/adapters';
import {
  scrambleAnagramTiles,
  tokenizeAnagramWord,
} from '@/features/templates/adapters/to-word-list';
import {
  canUseTemplate,
  getCompatibleTemplates,
} from '@/features/templates/compatibility';
import { STANDARD_TEMPLATE_KEYS } from '@/features/templates/registry';
import {
  getPublicSampleActivities,
  SAMPLE_ACTIVITIES,
  SAMPLE_TAGS,
} from '@/features/templates/sample-activities';
import {
  ContentJSON,
  ContentJSONSchema,
  SchemaType,
} from '@/features/templates/schemas';
import {
  applyOptionShuffle,
  applyQuestionShuffle,
  computeRemainingTime,
  formatOptionLabel,
  mulberry32,
} from '@/features/templates/settings-engine';
import {
  isAudioMuted,
  playClick,
  playCorrect,
  playReveal,
  playSpinTick,
  playWin,
  playWrong,
  setAudioMuted,
} from '@/lib/audio/synth';
import { COUNTRIES } from '@/lib/countries';

describe('Gate 2 Challenger — Domain Adapters, Compatibility, Unicode, Catalog, Settings & Audio', () => {
  describe('1. Exhaustive Compatibility x Adapter Matrix (7 SchemaTypes, Vietnamese & bilingual)', () => {
    const schemaSamples: Record<SchemaType, ContentJSON> = {
      QUESTION_SET: {
        schemaType: 'QUESTION_SET',
        instruction: 'Chọn đáp án đúng nhất về văn hóa và ngôn ngữ Việt Nam.',
        items: [
          {
            id: 'qs-1',
            prompt: { text: 'Thủ đô của Việt Nam là gì?' },
            options: [
              { id: 'qs-1a', text: 'Hà Nội', isCorrect: true },
              { id: 'qs-1b', text: 'Đà Nẵng', isCorrect: false },
              { id: 'qs-1c', text: 'Huế', isCorrect: false },
            ],
          },
          {
            id: 'qs-2',
            prompt: { text: 'Loài hoa biểu tượng mùa xuân miền Bắc?' },
            options: [
              { id: 'qs-2a', text: 'Hoa đào', isCorrect: true },
              { id: 'qs-2b', text: 'Hoa phượng', isCorrect: false },
            ],
          },
          {
            id: 'qs-3',
            prompt: { text: 'Quả nào có vị chua và màu vàng?' },
            options: [
              { id: 'qs-3a', text: 'Quả chanh', isCorrect: true },
              { id: 'qs-3b', text: 'Quả dưa hấu', isCorrect: false },
            ],
          },
          {
            id: 'qs-4',
            prompt: { text: 'Con vật nào biết bay và hót vào buổi sáng?' },
            options: [
              { id: 'qs-4a', text: 'Con chim', isCorrect: true },
              { id: 'qs-4b', text: 'Con cá', isCorrect: false },
            ],
          },
          {
            id: 'qs-5',
            prompt: { text: 'Mùa nào thời tiết ấm áp và có nhiều hoa nở?' },
            options: [
              { id: 'qs-5a', text: 'Mùa xuân', isCorrect: true },
              { id: 'qs-5b', text: 'Mùa đông', isCorrect: false },
            ],
          },
        ],
      },
      PAIR_SET: {
        schemaType: 'PAIR_SET',
        instruction: 'Ghép từ tiếng Anh với nghĩa tiếng Việt tương ứng.',
        items: [
          { id: 'ps-1', left: { text: 'Apple' }, right: { text: 'Quả táo' } },
          { id: 'ps-2', left: { text: 'Orange' }, right: { text: 'Quả cam' } },
          { id: 'ps-3', left: { text: 'Banana' }, right: { text: 'Quả chuối' } },
          { id: 'ps-4', left: { text: 'Mango' }, right: { text: 'Quả xoài' } },
          { id: 'ps-5', left: { text: 'Watermelon' }, right: { text: 'Dưa hấu' } },
        ],
      },
      GROUP_SET: {
        schemaType: 'GROUP_SET',
        instruction: 'Phân loại danh từ Tiếng Việt theo nhóm chủ đề.',
        groups: [
          {
            id: 'gs-1',
            name: 'Trái cây (Fruits)',
            items: [{ text: 'Quả na' }, { text: 'Quả ổi' }, { text: 'Quả nhãn' }],
          },
          {
            id: 'gs-2',
            name: 'Động vật (Animals)',
            items: [{ text: 'Con trâu' }, { text: 'Con cò' }],
          },
        ],
      },
      ITEM_LIST: {
        schemaType: 'ITEM_LIST',
        instruction: 'Thảo luận các chủ đề giao tiếp hàng ngày.',
        items: [
          { id: 'il-1', prompt: { text: 'Món ăn truyền thống ngày Tết' }, detail: 'Bánh chưng' },
          { id: 'il-2', prompt: { text: 'Lễ hội mùa thu nổi tiếng' }, detail: 'Tết Trung thu' },
          { id: 'il-3', prompt: { text: 'Nhạc cụ dân tộc bằng tre' }, detail: 'Đàn T’rưng' },
          { id: 'il-4', prompt: { text: 'Trang phục truyền thống Việt Nam' }, detail: 'Áo dài' },
          { id: 'il-5', prompt: { text: 'Di sản thiên nhiên vịnh biển' }, detail: 'Vịnh Hạ Long' },
        ],
      },
      CLOZE_TEXT: {
        schemaType: 'CLOZE_TEXT',
        instruction: 'Điền từ thích hợp vào chỗ trống.',
        items: [
          {
            id: 'ct-1',
            template: 'Bầu trời buổi sáng có màu {{xanh}} rất đẹp.',
            distractors: ['đỏ', 'tím'],
          },
          {
            id: 'ct-2',
            template: 'Học sinh cần đi học {{đúng}} giờ mỗi ngày.',
            distractors: ['muộn', 'sai'],
          },
        ],
      },
      SENTENCE_LIST: {
        schemaType: 'SENTENCE_LIST',
        instruction: 'Sắp xếp các từ thành câu Tiếng Việt hoàn chỉnh.',
        items: [
          {
            id: 'sl-1',
            sentence: 'Em rất thích đọc sách vào buổi tối.',
            clue: 'Thói quen học tập',
          },
          {
            id: 'sl-2',
            sentence: 'Gia đình em thường đi dạo công viên cuối tuần.',
            clue: 'Hoạt động cuối tuần',
          },
          {
            id: 'sl-3',
            sentence: 'Mùa thu lá vàng rơi đầy trên sân trường.',
            clue: 'Cảnh đẹp bốn mùa',
          },
        ],
      },
      WORD_LIST: {
        schemaType: 'WORD_LIST',
        instruction: 'Sắp xếp các chữ cái thành từ Tiếng Việt đúng.',
        items: [
          { id: 'wl-1', word: 'Quả táo', clue: 'Trái cây giòn ngọt' },
          { id: 'wl-2', word: 'Bánh mì', clue: 'Món ăn sáng phổ biến' },
          { id: 'wl-3', word: 'Cầu vồng', clue: 'Xuất hiện sau cơn mưa' },
          { id: 'wl-4', word: 'Phở bò', clue: 'Món nước nổi tiếng' },
          { id: 'wl-5', word: 'Áo dài', clue: 'Trang phục truyền thống' },
        ],
      },
    };

    it.each(Object.entries(schemaSamples) as [SchemaType, ContentJSON][])(
      'adapts every compatible Standard template for %s without mutation and passes Zod validation',
      (_schemaType, sample) => {
        const originalSnapshot = structuredClone(sample);
        const summary = getCompatibleTemplates(sample, { showAll: false });
        expect(summary.compatible.length).toBeGreaterThan(0);

        for (const entry of summary.compatible) {
          const adapted = adaptContent(sample, entry.template.key);
          const parsed = ContentJSONSchema.safeParse(adapted);
          expect(
            parsed.success,
            `${sample.schemaType} -> ${entry.template.key} failed ContentJSONSchema validation`
          ).toBe(true);
          expect(sample).toStrictEqual(originalSnapshot);
        }
      }
    );

    it.each(Object.entries(schemaSamples) as [SchemaType, ContentJSON][])(
      'adapts every compatible template (including Pro via showAll: true) for %s cleanly',
      (_schemaType, sample) => {
        const originalSnapshot = structuredClone(sample);
        const summary = getCompatibleTemplates(sample, { showAll: true });
        expect(summary.all).toHaveLength(34);

        const failures: string[] = [];
        for (const entry of summary.compatible) {
          try {
            const adapted = adaptContent(sample, entry.template.key);
            const parsed = ContentJSONSchema.safeParse(adapted);
            if (!parsed.success) {
              failures.push(
                `${sample.schemaType} -> ${entry.template.key}: Zod error ${parsed.error.message}`
              );
            }
          } catch (error) {
            failures.push(
              `${sample.schemaType} -> ${entry.template.key}: threw ${(error as Error).message}`
            );
          }
          expect(sample).toStrictEqual(originalSnapshot);
        }

        expect(failures).toEqual([]);
      }
    );
  });

  describe('2. Boundary Counts, Thresholds & Vietnamese Unicode NFC Normalization', () => {
    it('enforces PAIR_SET item thresholds for 1, 2, and 3+ pairs across match-up and quiz', () => {
      const onePair: ContentJSON = {
        schemaType: 'PAIR_SET',
        items: [{ id: 'p1', left: { text: 'Mèo' }, right: { text: 'Cat' } }],
      };

      expect(canUseTemplate(onePair, 'match-up').compatible).toBe(false);
      expect(canUseTemplate(onePair, 'match-up').reasonCode).toBe('INSUFFICIENT_ITEMS');
      expect(canUseTemplate(onePair, 'quiz').compatible).toBe(false);
      expect(canUseTemplate(onePair, 'quiz').reasonCode).toBe('INSUFFICIENT_ITEMS');
      expect(() => adaptContent(onePair, 'match-up')).toThrow();
      expect(() => adaptContent(onePair, 'quiz')).toThrow();

      const twoPairs: ContentJSON = {
        schemaType: 'PAIR_SET',
        items: [
          { id: 'p1', left: { text: 'Mèo' }, right: { text: 'Cat' } },
          { id: 'p2', left: { text: 'Chó' }, right: { text: 'Dog' } },
        ],
      };

      expect(canUseTemplate(twoPairs, 'quiz').compatible).toBe(true);
      const quizFromTwo = adaptContent(twoPairs, 'quiz');
      expect(ContentJSONSchema.safeParse(quizFromTwo).success).toBe(true);
      if (quizFromTwo.schemaType === 'QUESTION_SET') {
        expect(quizFromTwo.items).toHaveLength(2);
        for (const q of quizFromTwo.items) {
          expect(q.options).toHaveLength(2);
          expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
          const uniqueTexts = new Set(q.options.map((o) => o.text));
          expect(uniqueTexts.size).toBe(2);
        }
      }

      const fivePairs: ContentJSON = {
        schemaType: 'PAIR_SET',
        items: [
          { id: 'p1', left: { text: 'Một' }, right: { text: 'One' } },
          { id: 'p2', left: { text: 'Hai' }, right: { text: 'Two' } },
          { id: 'p3', left: { text: 'Ba' }, right: { text: 'Three' } },
          { id: 'p4', left: { text: 'Bốn' }, right: { text: 'Four' } },
          { id: 'p5', left: { text: 'Năm' }, right: { text: 'Five' } },
        ],
      };

      const quizFromFive = adaptContent(fivePairs, 'quiz');
      expect(ContentJSONSchema.safeParse(quizFromFive).success).toBe(true);
      if (quizFromFive.schemaType === 'QUESTION_SET') {
        expect(quizFromFive.items).toHaveLength(5);
        for (const q of quizFromFive.items) {
          expect(q.options.length).toBeGreaterThanOrEqual(3);
          expect(q.options.length).toBeLessThanOrEqual(4);
          expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
          const uniqueTexts = new Set(q.options.map((o) => o.text));
          expect(uniqueTexts.size).toBe(q.options.length);
        }
      }
    });

    it('rejects 1-group GROUP_SET in schema & group-sort compatibility while accepting 2 groups', () => {
      const oneGroupCandidate = {
        schemaType: 'GROUP_SET' as const,
        groups: [
          { id: 'g1', name: 'Chỉ một nhóm', items: [{ text: 'Mục 1' }, { text: 'Mục 2' }] },
        ],
      };

      expect(ContentJSONSchema.safeParse(oneGroupCandidate).success).toBe(false);
      expect(canUseTemplate(oneGroupCandidate, 'group-sort').compatible).toBe(false);
      expect(canUseTemplate(oneGroupCandidate, 'group-sort').reasonCode).toBe(
        'INSUFFICIENT_ITEMS'
      );

      const twoGroups: ContentJSON = {
        schemaType: 'GROUP_SET',
        groups: [
          { id: 'g1', name: 'Số chẵn', items: [{ text: '2' }, { text: '4' }] },
          { id: 'g2', name: 'Số lẻ', items: [{ text: '1' }, { text: '3' }] },
        ],
      };

      expect(ContentJSONSchema.safeParse(twoGroups).success).toBe(true);
      expect(canUseTemplate(twoGroups, 'group-sort').compatible).toBe(true);
    });

    it('normalizes Vietnamese NFD decomposed input to NFC and preserves fixed spaces in Anagram', () => {
      const nfdPhrase = 'Qua\u0309 ta\u0301o';
      const nfcPhrase = 'Quả táo';
      expect(nfdPhrase).not.toBe(nfcPhrase);

      const nfdTokens = tokenizeAnagramWord(nfdPhrase);
      const nfcTokens = tokenizeAnagramWord(nfcPhrase);
      expect(nfdTokens).toEqual(nfcTokens);
      expect(nfdTokens).toHaveLength(7);
      expect(nfdTokens[3]).toEqual({ kind: 'space', value: ' ', originalIndex: 3 });

      const nfdWordContent: ContentJSON = {
        schemaType: 'WORD_LIST',
        items: [{ id: 'vn-1', word: nfdPhrase, clue: 'Qua\u0309 ma\u0300u đo\u0309' }],
      };
      const adapted = adaptContent(nfdWordContent, 'anagram');
      expect(ContentJSONSchema.safeParse(adapted).success).toBe(true);
      if (adapted.schemaType === 'WORD_LIST') {
        expect(adapted.items[0]?.word).toBe(nfcPhrase);
        expect(adapted.items[0]?.word).toBe(adapted.items[0]?.word.normalize('NFC'));
        expect(adapted.items[0]?.clue).toBe('Quả màu đỏ');
      }

      const scrambledNfd = scrambleAnagramTiles(nfdPhrase, 77);
      const scrambledNfc = scrambleAnagramTiles(nfcPhrase, 77);
      expect(scrambledNfd).toEqual(scrambledNfc);
      expect(scrambledNfd[3]).toEqual({ kind: 'space', value: ' ', originalIndex: 3 });
      expect(scrambledNfd.filter((t) => t.kind === 'char').map((t) => t.value).sort()).toEqual(
        ['Q', 'u', 'ả', 't', 'á', 'o'].sort()
      );
    });

    it('validates CLOZE_TEXT -> unjumble boundary sentence lengths cleanly', () => {
      const shortCloze: ContentJSON = {
        schemaType: 'CLOZE_TEXT',
        items: [{ id: 'c-short', template: '{{A}}', distractors: ['B'] }],
      };
      if (canUseTemplate(shortCloze, 'unjumble').compatible) {
        const adapted = adaptContent(shortCloze, 'unjumble');
        expect(ContentJSONSchema.safeParse(adapted).success).toBe(true);
      }
    });
  });

  describe('3. Sample Catalog & Countries Invariants', () => {
    it('ensures >= 40 public activities covering all 12 Standard templates (>= 3 each)', () => {
      const publicActivities = getPublicSampleActivities();
      expect(publicActivities.length).toBeGreaterThanOrEqual(40);

      for (const templateKey of STANDARD_TEMPLATE_KEYS) {
        const countAll = SAMPLE_ACTIVITIES.filter(
          (a) => a.defaultTemplateKey === templateKey
        ).length;
        const countPublic = publicActivities.filter(
          (a) => a.defaultTemplateKey === templateKey
        ).length;
        expect(countAll, `Template ${templateKey} total count`).toBeGreaterThanOrEqual(3);
        expect(countPublic, `Template ${templateKey} public count`).toBeGreaterThanOrEqual(3);
      }
    });

    it('validates every sample activity against ContentJSONSchema and zero wordwall leakage', () => {
      for (const activity of SAMPLE_ACTIVITIES) {
        const parsed = ContentJSONSchema.safeParse(activity.content);
        expect(parsed.success, `Invalid ContentJSON for ${activity.id}`).toBe(true);

        const serialized = JSON.stringify({
          title: activity.title,
          instruction: activity.instruction,
          content: activity.content,
        }).toLowerCase();
        expect(serialized).not.toContain('wordwall');
      }
    });

    it('verifies localized vi/en SAMPLE_TAGS and 103 unique ISO country codes', () => {
      expect(SAMPLE_TAGS.length).toBeGreaterThan(0);
      const tagSlugs = new Set<string>();
      for (const tag of SAMPLE_TAGS) {
        expect(tag.labelVi.trim().length).toBeGreaterThan(0);
        expect(tag.labelEn.trim().length).toBeGreaterThan(0);
        expect(tagSlugs.has(tag.slug)).toBe(false);
        tagSlugs.add(tag.slug);
      }

      expect(COUNTRIES).toHaveLength(103);
      const isoCodes = new Set(COUNTRIES.map((c) => c.code));
      expect(isoCodes.size).toBe(103);
      for (const country of COUNTRIES) {
        expect(country.code).toMatch(/^[A-Z]{2}$/);
        expect(country.nameVi.trim().length).toBeGreaterThan(0);
        expect(country.nameEn.trim().length).toBeGreaterThan(0);
      }
    });
  });

  describe('4. Settings Engine & Web Audio Synth', () => {
    it('verifies mulberry32 determinism and range [0, 1)', () => {
      const rng1 = mulberry32(987654321);
      const rng2 = mulberry32(987654321);
      const rngOther = mulberry32(123456789);

      const seq1 = Array.from({ length: 20 }, () => rng1());
      const seq2 = Array.from({ length: 20 }, () => rng2());
      const seqOther = Array.from({ length: 20 }, () => rngOther());

      expect(seq1).toEqual(seq2);
      expect(seq1).not.toEqual(seqOther);
      for (const v of seq1) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    });

    it('keeps applyQuestionShuffle and applyOptionShuffle completely immutable', () => {
      const questions = [
        { id: 'q1', text: 'Câu 1' },
        { id: 'q2', text: 'Câu 2' },
        { id: 'q3', text: 'Câu 3' },
        { id: 'q4', text: 'Câu 4' },
      ];
      const questionsSnapshot = structuredClone(questions);

      const noShuffleQ = applyQuestionShuffle(questions, { shuffleQuestions: false }, 11);
      expect(noShuffleQ).toEqual(questionsSnapshot);
      expect(noShuffleQ).not.toBe(questions);

      const shuffledQ = applyQuestionShuffle(questions, { shuffleQuestions: true }, 11);
      expect(questions).toStrictEqual(questionsSnapshot);
      expect(shuffledQ).not.toBe(questions);
      expect(shuffledQ.map((q) => q.id).sort()).toEqual(['q1', 'q2', 'q3', 'q4']);

      const options = ['Đáp án 1', 'Đáp án 2', 'Đáp án 3', 'Đáp án 4'];
      const optionsSnapshot = [...options];

      const noShuffleO = applyOptionShuffle(options, { shuffleOptions: false }, 22);
      expect(noShuffleO).toEqual(optionsSnapshot);
      expect(noShuffleO).not.toBe(options);

      const shuffledO = applyOptionShuffle(options, { shuffleOptions: true }, 22);
      expect(options).toStrictEqual(optionsSnapshot);
      expect(shuffledO).not.toBe(options);
      expect([...shuffledO].sort()).toEqual([...optionsSnapshot].sort());
    });

    it('formats option labels 0..5 for letters and none modes', () => {
      const expectedLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
      for (let i = 0; i <= 5; i += 1) {
        expect(formatOptionLabel(i, 'letters')).toBe(expectedLetters[i]);
        expect(formatOptionLabel(i, 'none')).toBe('');
      }
      expect(formatOptionLabel(-1, 'letters')).toBe('');
      expect(formatOptionLabel(6, 'letters')).toBe('');
    });

    it('clamps computeRemainingTime at 0 for count_down overflow and negative elapsedMs', () => {
      const exactZero = computeRemainingTime('count_down', 60, 60_000);
      expect(exactZero).toEqual({
        remainingSeconds: 0,
        elapsedSeconds: 60,
        expired: true,
        formatted: '0:00',
      });

      const overflow = computeRemainingTime('count_down', 60, 125_000);
      expect(overflow).toEqual({
        remainingSeconds: 0,
        elapsedSeconds: 125,
        expired: true,
        formatted: '0:00',
      });

      const negativeElapsed = computeRemainingTime('count_down', 60, -5_000);
      expect(negativeElapsed).toEqual({
        remainingSeconds: 60,
        elapsedSeconds: 0,
        expired: false,
        formatted: '1:00',
      });
    });

    it('never throws from Web Audio synth functions in jsdom, throwing AudioContext, or SSR', () => {
      setAudioMuted(false);
      expect(isAudioMuted()).toBe(false);

      expect(() => {
        playClick();
        playCorrect();
        playWrong();
        playSpinTick();
        playReveal();
        playWin();
      }).not.toThrow();

      expect(() => {
        playClick(false);
        playCorrect(false);
        playWrong(false);
        playSpinTick(false);
        playReveal(false);
        playWin(false);
      }).not.toThrow();

      setAudioMuted(true);
      expect(isAudioMuted()).toBe(true);
      expect(() => {
        playClick();
        playCorrect();
        playWrong();
        playSpinTick();
        playReveal();
        playWin();
      }).not.toThrow();
      setAudioMuted(false);

      // Simulate broken browser AudioContext constructor
      vi.stubGlobal('AudioContext', function BrokenAudioContext() {
        throw new Error('NotAllowedError');
      });
      expect(() => {
        playClick();
        playCorrect();
        playWrong();
        playSpinTick();
        playReveal();
        playWin();
      }).not.toThrow();
      vi.unstubAllGlobals();

      // Simulate SSR environment (window === undefined)
      vi.stubGlobal('window', undefined);
      expect(() => {
        playClick();
        playCorrect();
        playWrong();
        playSpinTick();
        playReveal();
        playWin();
      }).not.toThrow();
      vi.unstubAllGlobals();
    });
  });
});
