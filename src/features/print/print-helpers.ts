import { adaptContent } from '@/features/templates/adapters';
import { extractClozeSegments } from '@/features/templates/adapters/to-cloze-text';
import {
  scrambleAnagramTiles,
  tokenizeAnagramWord,
} from '@/features/templates/adapters/to-word-list';
import {
  getTemplateByKey,
  type StandardTemplateKey,
} from '@/features/templates/registry';
import type { ContentJSON } from '@/features/templates/schemas';
import { shuffleWithSeed } from '@/features/templates/settings-engine';

export function resolvePrintableTemplateKey(
  defaultTemplateKey: string,
  requestedTemplate?: string
): StandardTemplateKey {
  if (requestedTemplate) {
    const requestedMeta = getTemplateByKey(requestedTemplate);
    if (requestedMeta && requestedMeta.tier === 'basic') {
      return requestedMeta.key as StandardTemplateKey;
    }
  }
  const defaultMeta = getTemplateByKey(defaultTemplateKey);
  if (defaultMeta && defaultMeta.tier === 'basic') {
    return defaultMeta.key as StandardTemplateKey;
  }
  return 'quiz';
}

export function safeAdaptForPrint(
  content: ContentJSON,
  templateKey: StandardTemplateKey
): ContentJSON | null {
  try {
    return adaptContent(content, templateKey);
  } catch {
    return null;
  }
}

export function prepareClozeWorksheet(
  items: readonly { id: string; template: string; distractors: readonly string[] }[]
) {
  const bankWords: string[] = [];
  const rows = items.map((item) => {
    const parsed = extractClozeSegments(item.template);
    for (const ans of parsed.answers) {
      bankWords.push(ans);
    }
    for (const d of item.distractors) {
      bankWords.push(d);
    }
    return {
      id: item.id,
      parts: parsed.parts,
      answers: parsed.answers,
    };
  });

  return {
    wordBank: shuffleWithSeed(bankWords, 42),
    rows,
  };
}

export function prepareUnjumbleSentence(sentence: string, index: number): string[] {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  return shuffleWithSeed(words, 100 + index);
}

export function prepareAnagramWord(word: string, index: number) {
  const tokens = tokenizeAnagramWord(word);
  const scrambled = scrambleAnagramTiles(word, 200 + index);
  const letterPool = scrambled.filter((tok) => tok.kind === 'char');
  return {
    tokens,
    letterPool,
  };
}