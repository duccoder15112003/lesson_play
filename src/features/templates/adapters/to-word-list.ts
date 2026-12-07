import { ContentJSON, WordItem, WordListContent } from '../schemas';
import { mulberry32 } from '../settings-engine';

export interface AnagramToken {
  kind: 'char' | 'space';
  value: string;
  originalIndex: number;
}

export const MAX_ANAGRAM_WORD_LENGTH = 40;
export const MIN_ANAGRAM_WORD_LENGTH = 2;

export function normalizeWordNfc(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').normalize('NFC');
}

function segmentGraphemes(input: string): string[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('vi', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(input), (seg) => seg.segment);
  }
  return Array.from(input);
}

/**
 * Splits a Vietnamese/English word or multi-word phrase into NFC-normalized grapheme tokens
 * while preserving spaces as fixed non-draggable separators.
 */
export function tokenizeAnagramWord(word: string): AnagramToken[] {
  const normalized = normalizeWordNfc(word);
  const graphemes = segmentGraphemes(normalized);

  return graphemes.map((grapheme, index) => ({
    kind: /\s/.test(grapheme) ? 'space' : 'char',
    value: /\s/.test(grapheme) ? ' ' : grapheme,
    originalIndex: index,
  }));
}

/**
 * Scrambles only character tiles deterministically while keeping word space separators fixed.
 */
export function scrambleAnagramTiles(word: string, seed = 1): AnagramToken[] {
  const tokens = tokenizeAnagramWord(word);
  const charPositions: number[] = [];
  const charTokens: AnagramToken[] = [];

  tokens.forEach((token, idx) => {
    if (token.kind === 'char') {
      charPositions.push(idx);
      charTokens.push(token);
    }
  });

  if (charTokens.length < 2) {
    return tokens;
  }

  const rng = mulberry32(seed);
  const shuffledChars = [...charTokens];
  for (let i = shuffledChars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = shuffledChars[i];
    const target = shuffledChars[j];
    if (current !== undefined && target !== undefined) {
      shuffledChars[i] = target;
      shuffledChars[j] = current;
    }
  }

  // Ensure scrambled order differs from original when at least 2 distinct characters exist
  const uniqueChars = new Set(charTokens.map((t) => t.value));
  const unchanged = shuffledChars.every(
    (token, idx) => token.value === charTokens[idx]?.value
  );
  if (unchanged && uniqueChars.size >= 2) {
    const first = shuffledChars[0];
    const swapIdx = shuffledChars.findIndex((t) => t.value !== first?.value);
    if (first !== undefined && swapIdx > 0) {
      const target = shuffledChars[swapIdx];
      if (target !== undefined) {
        shuffledChars[0] = target;
        shuffledChars[swapIdx] = first;
      }
    }
  }

  const result = [...tokens];
  charPositions.forEach((pos, idx) => {
    const replacement = shuffledChars[idx];
    if (replacement !== undefined) {
      result[pos] = replacement;
    }
  });

  return result;
}

export function isValidAnagramWord(raw: string): boolean {
  const normalized = normalizeWordNfc(raw);
  const nonSpaceCount = segmentGraphemes(normalized).filter((g) => !/\s/.test(g)).length;
  return (
    normalized.length >= MIN_ANAGRAM_WORD_LENGTH &&
    normalized.length <= MAX_ANAGRAM_WORD_LENGTH &&
    nonSpaceCount >= 2
  );
}

export function toWordList(content: ContentJSON): WordListContent {
  let items: WordItem[] = [];

  switch (content.schemaType) {
    case 'WORD_LIST':
      items = content.items.map((item) => ({
        id: item.id,
        word: normalizeWordNfc(item.word),
        ...(item.clue !== undefined ? { clue: item.clue.normalize('NFC') } : {}),
        ...(item.imageUrl !== undefined ? { imageUrl: item.imageUrl } : {}),
      }));
      break;
    case 'PAIR_SET':
      items = content.items
        .map((pair) => {
          const word = normalizeWordNfc(pair.right.text);
          if (!isValidAnagramWord(word)) {
            return null;
          }
          const clue = pair.left.text.trim().normalize('NFC');
          const imageUrl = pair.right.imageUrl ?? pair.left.imageUrl;
          return {
            id: `word-${pair.id}`,
            word,
            ...(clue.length > 0 ? { clue: clue.slice(0, 240) } : {}),
            ...(imageUrl !== undefined ? { imageUrl } : {}),
          } satisfies WordItem;
        })
        .filter((item): item is WordItem => item !== null);
      break;
    case 'QUESTION_SET':
      items = content.items
        .map((question) => {
          const correctOption =
            question.options.find((opt) => opt.isCorrect) ?? question.options[0];
          const word = normalizeWordNfc(correctOption?.text ?? '');
          if (!isValidAnagramWord(word)) {
            return null;
          }
          const clue = question.prompt.text.trim().normalize('NFC');
          const imageUrl = correctOption?.imageUrl ?? question.prompt.imageUrl;
          return {
            id: `word-${question.id}`,
            word,
            ...(clue.length > 0 ? { clue: clue.slice(0, 240) } : {}),
            ...(imageUrl !== undefined ? { imageUrl } : {}),
          } satisfies WordItem;
        })
        .filter((item): item is WordItem => item !== null);
      break;
    default:
      throw new Error(`Cannot adapt ${content.schemaType} to WORD_LIST`);
  }

  if (items.length === 0) {
    throw new Error(`No valid words (2-${MAX_ANAGRAM_WORD_LENGTH} chars) available for WORD_LIST`);
  }

  return {
    schemaType: 'WORD_LIST',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: items.slice(0, 50),
  };
}
