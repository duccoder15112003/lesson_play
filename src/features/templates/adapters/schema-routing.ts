import { TemplateKey } from '../registry';
import { ContentJSON, SchemaType } from '../schemas';
import { toClozeText } from './to-cloze-text';
import { toGroupSet } from './to-group-set';
import { toItemList } from './to-item-list';
import { toPairSet } from './to-pair-set';
import { toQuestionSet } from './to-question-set';
import { toSentenceList } from './to-sentence-list';
import { toWordList } from './to-word-list';

// Kept free of compatibility imports so the compatibility engine can dry-run adapters without a cycle.
const TARGET_SCHEMA_OVERRIDES: Partial<Record<TemplateKey, SchemaType>> = {
  'match-up': 'PAIR_SET',
  quiz: 'QUESTION_SET',
  'gameshow-quiz': 'QUESTION_SET',
  'group-sort': 'GROUP_SET',
  'complete-the-sentence': 'CLOZE_TEXT',
  unjumble: 'SENTENCE_LIST',
  'find-the-match': 'PAIR_SET',
  anagram: 'WORD_LIST',
  'speaking-cards': 'ITEM_LIST',
  'spin-the-wheel': 'ITEM_LIST',
  'type-the-answer': 'PAIR_SET',
  'spell-the-word': 'WORD_LIST',
  'image-quiz': 'QUESTION_SET',
  'true-or-false': 'QUESTION_SET',
  hangman: 'WORD_LIST',
  crossword: 'WORD_LIST',
  wordsearch: 'WORD_LIST',
  'win-or-lose-quiz': 'QUESTION_SET',
  'maze-chase': 'QUESTION_SET',
  airplane: 'QUESTION_SET',
  'balloon-pop': 'PAIR_SET',
  'whack-a-mole': 'GROUP_SET',
  'flying-fruit': 'QUESTION_SET',
  'matching-pairs': 'PAIR_SET',
  'labelled-diagram': 'PAIR_SET',
  'flip-tiles': 'PAIR_SET',
  'watch-and-memorize': 'ITEM_LIST',
  'pair-or-no-pair': 'PAIR_SET',
  'speed-sorting': 'GROUP_SET',
  'rank-order': 'ITEM_LIST',
  'word-magnets': 'SENTENCE_LIST',
  'maths-generator': 'QUESTION_SET',
};

export function resolveTargetSchema(
  sourceSchema: SchemaType,
  targetTemplateKey: TemplateKey
): SchemaType {
  if (targetTemplateKey === 'open-the-box') {
    return sourceSchema === 'QUESTION_SET' ? 'QUESTION_SET' : 'ITEM_LIST';
  }

  if (targetTemplateKey === 'flash-cards') {
    const pairable: SchemaType[] = ['PAIR_SET', 'QUESTION_SET', 'CLOZE_TEXT'];
    return pairable.includes(sourceSchema) ? 'PAIR_SET' : 'ITEM_LIST';
  }

  if (targetTemplateKey === 'find-the-match' && sourceSchema === 'QUESTION_SET') {
    return 'PAIR_SET';
  }

  return TARGET_SCHEMA_OVERRIDES[targetTemplateKey] ?? sourceSchema;
}

export function adaptToSchema(content: ContentJSON, targetSchema: SchemaType): ContentJSON {
  switch (targetSchema) {
    case 'QUESTION_SET':
      return toQuestionSet(content);
    case 'PAIR_SET':
      return toPairSet(content);
    case 'GROUP_SET':
      return toGroupSet(content);
    case 'ITEM_LIST':
      return toItemList(content);
    case 'CLOZE_TEXT':
      return toClozeText(content);
    case 'SENTENCE_LIST':
      return toSentenceList(content);
    case 'WORD_LIST':
      return toWordList(content);
  }
}
