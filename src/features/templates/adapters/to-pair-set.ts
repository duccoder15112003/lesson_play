import {
  ClozeTextContent,
  ContentJSON,
  GroupSetContent,
  PairItem,
  PairSetContent,
  QuestionSetContent,
  WordListContent,
} from '../schemas';

function clonePrompt(prompt: {
  text: string;
  imageUrl?: string | null;
  audioUrl?: string | null;
}) {
  return {
    text: prompt.text,
    ...(prompt.imageUrl !== undefined ? { imageUrl: prompt.imageUrl } : {}),
    ...(prompt.audioUrl !== undefined ? { audioUrl: prompt.audioUrl } : {}),
  };
}

function questionSetToPairSet(content: QuestionSetContent): PairSetContent {
  const items: PairItem[] = content.items.map((question) => {
    const correctOption =
      question.options.find((opt) => opt.isCorrect) ?? question.options[0];
    return {
      id: `pair-${question.id}`,
      left: clonePrompt(question.prompt),
      right: {
        text: correctOption?.text ?? '',
        ...(correctOption?.imageUrl !== undefined
          ? { imageUrl: correctOption.imageUrl }
          : {}),
      },
    };
  });

  return {
    schemaType: 'PAIR_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: items.slice(0, 50),
  };
}

function groupSetToPairSet(content: GroupSetContent): PairSetContent {
  const items: PairItem[] = [];
  content.groups.forEach((group) => {
    group.items.forEach((item, idx) => {
      items.push({
        id: `pair-${group.id}-${idx}`,
        left: clonePrompt(item),
        right: { text: group.name },
      });
    });
  });

  return {
    schemaType: 'PAIR_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: items.slice(0, 50),
  };
}

function wordListToPairSet(content: WordListContent): PairSetContent {
  const itemsWithClues = content.items.filter(
    (item) => typeof item.clue === 'string' && item.clue.trim().length > 0
  );

  if (itemsWithClues.length === 0) {
    throw new Error('Cannot adapt WORD_LIST without non-empty clues to PAIR_SET');
  }

  return {
    schemaType: 'PAIR_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: itemsWithClues.slice(0, 50).map((item) => ({
      id: `pair-${item.id}`,
      left: {
        text: item.clue?.trim() ?? '',
        ...(item.imageUrl !== undefined ? { imageUrl: item.imageUrl } : {}),
      },
      right: {
        text: item.word,
      },
    })),
  };
}

function clozeTextToPairSet(content: ClozeTextContent): PairSetContent {
  const items: PairItem[] = content.items.map((entry) => {
    const blanks: string[] = [];
    const masked = entry.template.replace(/\{\{([^}]+)\}\}/g, (_match, word: string) => {
      blanks.push(word.trim());
      return '_____';
    });

    return {
      id: `pair-${entry.id}`,
      left: { text: masked },
      right: { text: blanks.join(', ') || entry.template },
    };
  });

  return {
    schemaType: 'PAIR_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: items.slice(0, 50),
  };
}

export function toPairSet(content: ContentJSON): PairSetContent {
  switch (content.schemaType) {
    case 'PAIR_SET':
      return {
        schemaType: 'PAIR_SET',
        ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
        items: content.items.map((pair) => ({
          id: pair.id,
          left: clonePrompt(pair.left),
          right: clonePrompt(pair.right),
        })),
      };
    case 'QUESTION_SET':
      return questionSetToPairSet(content);
    case 'GROUP_SET':
      return groupSetToPairSet(content);
    case 'WORD_LIST':
      return wordListToPairSet(content);
    case 'CLOZE_TEXT':
      return clozeTextToPairSet(content);
    default:
      throw new Error(`Cannot adapt ${content.schemaType} to PAIR_SET`);
  }
}
