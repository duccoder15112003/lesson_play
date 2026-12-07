import { ClozeTextContent, ContentJSON } from '../schemas';

export function extractClozeSegments(template: string): {
  parts: readonly { kind: 'text' | 'blank'; value: string; blankIndex?: number }[];
  answers: readonly string[];
  reconstructedSentence: string;
} {
  const parts: { kind: 'text' | 'blank'; value: string; blankIndex?: number }[] = [];
  const answers: string[] = [];
  const regex = /\{\{([^}]+)\}\}/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(template);

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push({
        kind: 'text',
        value: template.slice(lastIndex, match.index),
      });
    }
    const blankValue = (match[1] ?? '').trim();
    const blankIndex = answers.length;
    answers.push(blankValue);
    parts.push({
      kind: 'blank',
      value: blankValue,
      blankIndex,
    });
    lastIndex = match.index + match[0].length;
    match = regex.exec(template);
  }

  if (lastIndex < template.length) {
    parts.push({
      kind: 'text',
      value: template.slice(lastIndex),
    });
  }

  const reconstructedSentence = template
    .replace(/\{\{([^}]+)\}\}/g, (_m, word: string) => word.trim())
    .replace(/\s+/g, ' ')
    .trim();

  return { parts, answers, reconstructedSentence };
}

export function toClozeText(content: ContentJSON): ClozeTextContent {
  if (content.schemaType !== 'CLOZE_TEXT') {
    throw new Error(`Cannot adapt ${content.schemaType} to CLOZE_TEXT`);
  }

  return {
    schemaType: 'CLOZE_TEXT',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: content.items.map((item) => ({
      id: item.id,
      template: item.template,
      distractors: [...item.distractors],
    })),
  };
}
