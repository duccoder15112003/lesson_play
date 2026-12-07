import { getTemplateByKey, type TemplateKey } from '@/features/templates/registry';
import type {
  ClozeSentence,
  ContentJSON,
  GroupCategory,
  ListItem,
  PairItem,
  QuestionItem,
  SchemaType,
  SentenceItem,
  WordItem,
} from '@/features/templates/schemas';

let idCounter = 0;

export function nextEditorId(prefix: string): string {
  idCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${idCounter}`;
}

export function createDefaultQuestionItem(): QuestionItem {
  return {
    id: nextEditorId('q'),
    prompt: { text: '' },
    options: [
      { id: nextEditorId('o'), text: '', isCorrect: true },
      { id: nextEditorId('o'), text: '', isCorrect: false },
      { id: nextEditorId('o'), text: '', isCorrect: false },
      { id: nextEditorId('o'), text: '', isCorrect: false },
    ],
  };
}

export function createDefaultPairItem(): PairItem {
  return {
    id: nextEditorId('p'),
    left: { text: '' },
    right: { text: '' },
  };
}

export function createDefaultGroupCategory(): GroupCategory {
  return {
    id: nextEditorId('g'),
    name: '',
    items: [{ text: '' }],
  };
}

export function createDefaultListItem(): ListItem {
  return {
    id: nextEditorId('i'),
    prompt: { text: '' },
    detail: '',
  };
}

export function createDefaultClozeItem(): ClozeSentence {
  return {
    id: nextEditorId('c'),
    template: '',
    distractors: [],
  };
}

export function createDefaultSentenceItem(): SentenceItem {
  return {
    id: nextEditorId('s'),
    sentence: '',
    clue: '',
  };
}

export function createDefaultWordItem(): WordItem {
  return {
    id: nextEditorId('w'),
    word: '',
    clue: '',
  };
}

export function createEmptyContentForSchema(schemaType: SchemaType): ContentJSON {
  switch (schemaType) {
    case 'QUESTION_SET':
      return {
        schemaType: 'QUESTION_SET',
        items: [createDefaultQuestionItem(), createDefaultQuestionItem()],
      };
    case 'PAIR_SET':
      return {
        schemaType: 'PAIR_SET',
        items: [
          createDefaultPairItem(),
          createDefaultPairItem(),
          createDefaultPairItem(),
        ],
      };
    case 'GROUP_SET':
      return {
        schemaType: 'GROUP_SET',
        groups: [createDefaultGroupCategory(), createDefaultGroupCategory()],
      };
    case 'ITEM_LIST':
      return {
        schemaType: 'ITEM_LIST',
        items: [createDefaultListItem(), createDefaultListItem()],
      };
    case 'CLOZE_TEXT':
      return {
        schemaType: 'CLOZE_TEXT',
        items: [createDefaultClozeItem(), createDefaultClozeItem()],
      };
    case 'SENTENCE_LIST':
      return {
        schemaType: 'SENTENCE_LIST',
        items: [createDefaultSentenceItem(), createDefaultSentenceItem()],
      };
    case 'WORD_LIST':
      return {
        schemaType: 'WORD_LIST',
        items: [createDefaultWordItem(), createDefaultWordItem()],
      };
  }
}

export function createEmptyContentForTemplate(templateKey: TemplateKey): ContentJSON {
  const template = getTemplateByKey(templateKey);
  const schemaType: SchemaType = template?.supportedSchemas[0] ?? 'QUESTION_SET';
  return createEmptyContentForSchema(schemaType);
}

export function moveArrayItem<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) {
    next.splice(toIndex, 0, moved);
  }
  return next;
}

export function duplicateArrayItem<T>(
  items: readonly T[],
  index: number,
  cloneFn: (item: T) => T
): T[] {
  const target = items[index];
  if (target === undefined) {
    return [...items];
  }
  const next = [...items];
  next.splice(index + 1, 0, cloneFn(target));
  return next;
}

export function removeArrayItem<T>(
  items: readonly T[],
  index: number,
  minItems: number
): T[] {
  if (items.length <= minItems || index < 0 || index >= items.length) {
    return [...items];
  }
  return items.filter((_, i) => i !== index);
}
