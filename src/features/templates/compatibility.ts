import {
  getTemplateByKey,
  TemplateKey,
  TemplateMetadata,
  TEMPLATES,
} from './registry';
import { ContentJSON, ContentJSONSchema } from './schemas';
import { isValidAnagramWord } from './adapters/to-word-list';
import { extractClozeSegments } from './adapters/to-cloze-text';
import { adaptToSchema, resolveTargetSchema } from './adapters/schema-routing';

export type CompatibilityReasonCode =
  | 'TEMPLATE_NOT_FOUND'
  | 'UNSUPPORTED_SCHEMA'
  | 'INSUFFICIENT_ITEMS'
  | 'MISSING_TEXT_CONTENT'
  | 'NO_VALID_WORDS_FOR_ANAGRAM'
  | 'MISSING_CLUES_FOR_PAIRS'
  | 'ADAPTATION_FAILED';

export interface TemplateCompatibilityResult {
  template: TemplateMetadata;
  compatible: boolean;
  reasonCode?: CompatibilityReasonCode;
  reasonMessage?: string;
}

export interface GetCompatibleTemplatesOptions {
  includePro?: boolean;
  showAll?: boolean;
}

export interface CompatibleTemplatesSummary {
  compatible: TemplateCompatibilityResult[];
  incompatible: TemplateCompatibilityResult[];
  all: TemplateCompatibilityResult[];
}

function countSourceItems(content: ContentJSON): number {
  if (content.schemaType === 'GROUP_SET') {
    return content.groups.reduce((sum, group) => sum + group.items.length, 0);
  }
  return content.items.length;
}

function countValidAnagramWords(content: ContentJSON): number {
  switch (content.schemaType) {
    case 'WORD_LIST':
      return content.items.filter((item) => isValidAnagramWord(item.word)).length;
    case 'PAIR_SET':
      return content.items.filter((item) => isValidAnagramWord(item.right.text)).length;
    case 'QUESTION_SET':
      return content.items.filter((item) => {
        const correct = item.options.find((opt) => opt.isCorrect) ?? item.options[0];
        return correct ? isValidAnagramWord(correct.text) : false;
      }).length;
    default:
      return 0;
  }
}

// Rules alone can drift from the adapters, so a compatible verdict is only final once a dry-run
// conversion succeeds and yields schema-valid content; otherwise Switch template would offer a crash.
function verifyAdaptation(
  content: ContentJSON,
  result: TemplateCompatibilityResult
): TemplateCompatibilityResult {
  if (!result.compatible) return result;
  const failure: TemplateCompatibilityResult = {
    template: result.template,
    compatible: false,
    reasonCode: 'ADAPTATION_FAILED',
    reasonMessage: `${result.template.nameEn} cannot be generated from this ${content.schemaType} content.`,
  };
  try {
    const targetSchema = resolveTargetSchema(content.schemaType, result.template.key as TemplateKey);
    const adapted = adaptToSchema(content, targetSchema);
    return ContentJSONSchema.safeParse(adapted).success ? result : failure;
  } catch {
    return failure;
  }
}

export function evaluateTemplateCompatibility(
  content: ContentJSON,
  templateKey: string
): TemplateCompatibilityResult | null {
  const template = getTemplateByKey(templateKey);
  if (!template) {
    return null;
  }
  return verifyAdaptation(content, evaluateRules(content, template));
}

function evaluateRules(
  content: ContentJSON,
  template: TemplateMetadata
): TemplateCompatibilityResult {

  if (!template.supportedSchemas.includes(content.schemaType)) {
    return {
      template,
      compatible: false,
      reasonCode: 'UNSUPPORTED_SCHEMA',
      reasonMessage: `${template.nameEn} does not support ${content.schemaType} content.`,
    };
  }

  // Pinned threshold: PAIR_SET -> Quiz / Gameshow quiz requires >= 2 pairs for distractors
  if (
    content.schemaType === 'PAIR_SET' &&
    (template.key === 'quiz' || template.key === 'gameshow-quiz')
  ) {
    if (content.items.length < 2) {
      return {
        template,
        compatible: false,
        reasonCode: 'INSUFFICIENT_ITEMS',
        reasonMessage: `${template.nameEn} requires at least 2 pairs to generate answer options.`,
      };
    }
    const hasSomeTextOrImage = content.items.every(
      (pair) =>
        pair.right.text.trim().length > 0 || Boolean(pair.right.imageUrl)
    );
    if (!hasSomeTextOrImage) {
      return {
        template,
        compatible: false,
        reasonCode: 'MISSING_TEXT_CONTENT',
        reasonMessage: `${template.nameEn} requires valid answer content on each pair.`,
      };
    }
  }

  // WORD_LIST -> Match up requires non-empty clues
  if (content.schemaType === 'WORD_LIST' && template.key === 'match-up') {
    const clueCount = content.items.filter(
      (item) => typeof item.clue === 'string' && item.clue.trim().length > 0
    ).length;
    if (clueCount < template.minItems) {
      return {
        template,
        compatible: false,
        reasonCode: 'MISSING_CLUES_FOR_PAIRS',
        reasonMessage: `${template.nameEn} requires at least ${template.minItems} words with clues.`,
      };
    }
  }

  // Word/Letter templates require valid text words (2..40 chars)
  if (
    template.key === 'anagram' ||
    template.key === 'spell-the-word' ||
    template.key === 'hangman' ||
    template.key === 'crossword' ||
    template.key === 'wordsearch'
  ) {
    const validWords = countValidAnagramWords(content);
    if (validWords < template.minItems) {
      return {
        template,
        compatible: false,
        reasonCode: 'NO_VALID_WORDS_FOR_ANAGRAM',
        reasonMessage: `${template.nameEn} requires at least ${template.minItems} short text answer(s) (2–40 chars).`,
      };
    }
  }

  // CLOZE_TEXT requires {{blank}} tokens for Complete the sentence and Unjumble
  if (content.schemaType === 'CLOZE_TEXT') {
    const validCloze = content.items.filter(
      (item) => extractClozeSegments(item.template).answers.length > 0
    ).length;
    if (template.key === 'complete-the-sentence' && validCloze < template.minItems) {
      return {
        template,
        compatible: false,
        reasonCode: 'MISSING_TEXT_CONTENT',
        reasonMessage: 'Complete the sentence requires at least one {{blank}} token.',
      };
    }
  }

  // GROUP_SET item threshold checks
  if (content.schemaType === 'GROUP_SET') {
    if (template.key === 'group-sort' || template.key === 'speed-sorting') {
      if (content.groups.length < template.minItems) {
        return {
          template,
          compatible: false,
          reasonCode: 'INSUFFICIENT_ITEMS',
          reasonMessage: `${template.nameEn} requires at least ${template.minItems} groups.`,
        };
      }
      return { template, compatible: true };
    }
    const totalGroupItems = countSourceItems(content);
    if (totalGroupItems < template.minItems) {
      return {
        template,
        compatible: false,
        reasonCode: 'INSUFFICIENT_ITEMS',
        reasonMessage: `${template.nameEn} requires at least ${template.minItems} items.`,
      };
    }
    return { template, compatible: true };
  }

  // SENTENCE_LIST -> Unjumble requires at least 2 words in at least one sentence
  if (content.schemaType === 'SENTENCE_LIST' && template.key === 'unjumble') {
    const multiWordCount = content.items.filter(
      (item) => item.sentence.trim().split(/\s+/).length >= 2
    ).length;
    if (multiWordCount < template.minItems) {
      return {
        template,
        compatible: false,
        reasonCode: 'MISSING_TEXT_CONTENT',
        reasonMessage: 'Unjumble requires sentences with at least 2 words.',
      };
    }
  }

  const itemCount = countSourceItems(content);
  if (itemCount < template.minItems) {
    return {
      template,
      compatible: false,
      reasonCode: 'INSUFFICIENT_ITEMS',
      reasonMessage: `${template.nameEn} requires at least ${template.minItems} items.`,
    };
  }

  return { template, compatible: true };
}

export function canUseTemplate(
  content: ContentJSON,
  templateKey: string
): { compatible: boolean; reasonCode?: CompatibilityReasonCode; reasonMessage?: string } {
  const result = evaluateTemplateCompatibility(content, templateKey);
  if (!result) {
    return {
      compatible: false,
      reasonCode: 'TEMPLATE_NOT_FOUND',
      reasonMessage: `Unknown template "${templateKey}".`,
    };
  }
  return {
    compatible: result.compatible,
    ...(result.reasonCode !== undefined ? { reasonCode: result.reasonCode } : {}),
    ...(result.reasonMessage !== undefined ? { reasonMessage: result.reasonMessage } : {}),
  };
}

export function getCompatibleTemplates(
  content: ContentJSON,
  options: GetCompatibleTemplatesOptions = {}
): CompatibleTemplatesSummary {
  const { includePro = false, showAll = false } = options;
  const allowPro = includePro || showAll;

  const candidateTemplates = TEMPLATES.filter((template) =>
    allowPro ? true : template.tier === 'basic'
  );

  const all: TemplateCompatibilityResult[] = [];
  const compatible: TemplateCompatibilityResult[] = [];
  const incompatible: TemplateCompatibilityResult[] = [];

  for (const template of candidateTemplates) {
    const evaluated = evaluateTemplateCompatibility(content, template.key as TemplateKey);
    if (!evaluated) continue;
    all.push(evaluated);
    if (evaluated.compatible) {
      compatible.push(evaluated);
    } else {
      incompatible.push(evaluated);
    }
  }

  return { compatible, incompatible, all };
}
