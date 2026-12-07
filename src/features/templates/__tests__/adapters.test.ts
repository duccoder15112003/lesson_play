import { describe, expect, it } from 'vitest';
import {
  adaptContent,
  adaptContentDetailed,
  toItemList,
  toPairSet,
  toQuestionSet,
  toSentenceList,
  toWordList,
} from '../adapters';
import {
  scrambleAnagramTiles,
  tokenizeAnagramWord,
} from '../adapters/to-word-list';
import { ContentJSON, ContentJSONSchema } from '../schemas';

describe('Template content adapters', () => {
  const pairContent: ContentJSON = {
    schemaType: 'PAIR_SET',
    instruction: 'Match animal names',
    items: [
      { id: 'p1', left: { text: 'Dog' }, right: { text: 'Con chó' } },
      { id: 'p2', left: { text: 'Cat' }, right: { text: 'Con mèo' } },
      { id: 'p3', left: { text: 'Bird' }, right: { text: 'Con chim' } },
      { id: 'p4', left: { text: 'Fish' }, right: { text: 'Con cá' } },
    ],
  };

  it('never mutates the original content input', () => {
    const snapshot = JSON.stringify(pairContent);
    const adapted = adaptContent(pairContent, 'quiz');
    expect(adapted.schemaType).toBe('QUESTION_SET');
    expect(JSON.stringify(pairContent)).toBe(snapshot);
  });

  it('adapts PAIR_SET (>= 2) to QUESTION_SET with 2-4 deterministic options', () => {
    const q1 = toQuestionSet(pairContent);
    const q2 = toQuestionSet(pairContent);

    expect(q1).toEqual(q2);
    expect(ContentJSONSchema.safeParse(q1).success).toBe(true);
    expect(q1.items).toHaveLength(4);
    for (const item of q1.items) {
      expect(item.options.length).toBeGreaterThanOrEqual(2);
      expect(item.options.length).toBeLessThanOrEqual(4);
      expect(item.options.filter((o) => o.isCorrect)).toHaveLength(1);
    }

    const twoPairContent: ContentJSON = {
      schemaType: 'PAIR_SET',
      items: pairContent.items.slice(0, 2),
    };
    const twoQ = toQuestionSet(twoPairContent);
    expect(twoQ.items[0]?.options).toHaveLength(2);
  });

  it('adapts GROUP_SET to QUESTION_SET, PAIR_SET, and ITEM_LIST', () => {
    const groupContent: ContentJSON = {
      schemaType: 'GROUP_SET',
      groups: [
        { id: 'g1', name: 'Fruits', items: [{ text: 'Apple' }, { text: 'Mango' }] },
        { id: 'g2', name: 'Animals', items: [{ text: 'Tiger' }] },
      ],
    };

    const q = toQuestionSet(groupContent);
    expect(q.items).toHaveLength(3);
    expect(q.items[0]?.options.find((o) => o.isCorrect)?.text).toBe('Fruits');

    const pairs = toPairSet(groupContent);
    expect(pairs.items).toHaveLength(3);
    expect(pairs.items[2]?.right.text).toBe('Animals');

    const list = toItemList(groupContent);
    expect(list.items).toHaveLength(3);
    expect(list.items[0]?.detail).toBe('Fruits');
  });

  it('adapts CLOZE_TEXT to SENTENCE_LIST and PAIR_SET cleanly', () => {
    const cloze: ContentJSON = {
      schemaType: 'CLOZE_TEXT',
      items: [
        {
          id: 'c1',
          template: 'The cat is {{under}} the table.',
          distractors: ['over', 'in'],
        },
      ],
    };

    const sentences = toSentenceList(cloze);
    expect(sentences.items[0]?.sentence).toBe('The cat is under the table.');

    const pairs = toPairSet(cloze);
    expect(pairs.items[0]?.left.text).toBe('The cat is _____ the table.');
    expect(pairs.items[0]?.right.text).toBe('under');
  });

  it('preserves Vietnamese Unicode NFC normalization and space separators in Anagram', () => {
    // NFD decomposed Vietnamese input: "Quả táo"
    const nfdWord = 'Qua\u0309 ta\u0301o';
    const pairWithNfd: ContentJSON = {
      schemaType: 'PAIR_SET',
      items: [
        { id: 'v1', left: { text: 'Red fruit' }, right: { text: nfdWord } },
      ],
    };

    const wordList = toWordList(pairWithNfd);
    const normalized = wordList.items[0]?.word ?? '';
    expect(normalized).toBe('Quả táo');
    expect(normalized).toBe(normalized.normalize('NFC'));

    const tokens = tokenizeAnagramWord(nfdWord);
    expect(tokens.map((t) => t.kind)).toEqual([
      'char',
      'char',
      'char',
      'space',
      'char',
      'char',
      'char',
    ]);

    const scrambled1 = scrambleAnagramTiles(nfdWord, 42);
    const scrambled2 = scrambleAnagramTiles(nfdWord, 42);
    expect(scrambled1).toEqual(scrambled2);
    // Space separator remains fixed at index 3
    expect(scrambled1[3]?.kind).toBe('space');
    expect(scrambled1[3]?.value).toBe(' ');
  });

  it('reports lossless status accurately via adaptContentDetailed', () => {
    const direct = adaptContentDetailed(pairContent, 'match-up');
    expect(direct.isLossless).toBe(true);
    expect(direct.targetSchema).toBe('PAIR_SET');

    const adapted = adaptContentDetailed(pairContent, 'quiz');
    expect(adapted.isLossless).toBe(false);
    expect(adapted.targetSchema).toBe('QUESTION_SET');
  });
});
