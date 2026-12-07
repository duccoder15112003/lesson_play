import { ContentJSON, ItemListContent, ListItem } from '../schemas';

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

export function toItemList(content: ContentJSON): ItemListContent {
  let items: ListItem[];

  switch (content.schemaType) {
    case 'ITEM_LIST':
      items = content.items.map((item) => ({
        id: item.id,
        prompt: clonePrompt(item.prompt),
        ...(item.detail !== undefined ? { detail: item.detail } : {}),
      }));
      break;
    case 'QUESTION_SET':
      items = content.items.map((question) => {
        const correctOption =
          question.options.find((opt) => opt.isCorrect) ?? question.options[0];
        return {
          id: `item-${question.id}`,
          prompt: clonePrompt(question.prompt),
          ...(correctOption ? { detail: correctOption.text } : {}),
        };
      });
      break;
    case 'PAIR_SET':
      items = content.items.map((pair) => ({
        id: `item-${pair.id}`,
        prompt: clonePrompt(pair.left),
        ...(pair.right.text.trim().length > 0 ? { detail: pair.right.text.trim() } : {}),
      }));
      break;
    case 'GROUP_SET':
      items = [];
      content.groups.forEach((group) => {
        group.items.forEach((item, idx) => {
          items.push({
            id: `item-${group.id}-${idx}`,
            prompt: clonePrompt(item),
            detail: group.name,
          });
        });
      });
      break;
    case 'CLOZE_TEXT':
      items = content.items.map((entry) => {
        const blanks: string[] = [];
        const masked = entry.template.replace(/\{\{([^}]+)\}\}/g, (_match, word: string) => {
          blanks.push(word.trim());
          return '_____';
        });
        return {
          id: `item-${entry.id}`,
          prompt: { text: masked },
          ...(blanks.length > 0 ? { detail: blanks.join(', ') } : {}),
        };
      });
      break;
    case 'SENTENCE_LIST':
      items = content.items.map((entry) => ({
        id: `item-${entry.id}`,
        prompt: { text: entry.sentence },
        ...(entry.clue !== undefined && entry.clue.trim().length > 0
          ? { detail: entry.clue.trim() }
          : {}),
      }));
      break;
    case 'WORD_LIST':
      items = content.items.map((entry) => ({
        id: `item-${entry.id}`,
        prompt: {
          text: entry.word,
          ...(entry.imageUrl !== undefined ? { imageUrl: entry.imageUrl } : {}),
        },
        ...(entry.clue !== undefined && entry.clue.trim().length > 0
          ? { detail: entry.clue.trim() }
          : {}),
      }));
      break;
  }

  return {
    schemaType: 'ITEM_LIST',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: items.slice(0, 60),
  };
}
