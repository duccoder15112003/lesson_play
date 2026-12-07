import { ContentJSON, SentenceListContent } from '../schemas';
import { extractClozeSegments } from './to-cloze-text';

export function toSentenceList(content: ContentJSON): SentenceListContent {
  switch (content.schemaType) {
    case 'SENTENCE_LIST':
      return {
        schemaType: 'SENTENCE_LIST',
        ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
        items: content.items.map((item) => ({
          id: item.id,
          sentence: item.sentence.normalize('NFC'),
          ...(item.clue !== undefined ? { clue: item.clue } : {}),
        })),
      };
    case 'CLOZE_TEXT':
      return {
        schemaType: 'SENTENCE_LIST',
        ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
        items: content.items.slice(0, 30).map((entry) => {
          const { reconstructedSentence } = extractClozeSegments(entry.template);
          return {
            id: `sent-${entry.id}`,
            sentence: reconstructedSentence.normalize('NFC'),
          };
        }),
      };
    default:
      throw new Error(`Cannot adapt ${content.schemaType} to SENTENCE_LIST`);
  }
}
