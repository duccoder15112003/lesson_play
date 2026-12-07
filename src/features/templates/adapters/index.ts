import { evaluateTemplateCompatibility } from '../compatibility';
import { getTemplateByKey } from '../registry';
import { ContentJSON, SchemaType } from '../schemas';
import { toClozeText } from './to-cloze-text';
import { toGroupSet } from './to-group-set';
import { toItemList } from './to-item-list';
import { toPairSet } from './to-pair-set';
import { toQuestionSet } from './to-question-set';
import { toSentenceList } from './to-sentence-list';
import { toWordList } from './to-word-list';
import { adaptToSchema, resolveTargetSchema } from './schema-routing';

export {
  toQuestionSet,
  toPairSet,
  toGroupSet,
  toItemList,
  toClozeText,
  toSentenceList,
  toWordList,
  adaptToSchema,
};

export interface AdaptContentResult {
  adaptedContent: ContentJSON;
  sourceSchema: SchemaType;
  targetSchema: SchemaType;
  isLossless: boolean;
}

/**
 * Pure, immutable adapter converting `content` for playback in `targetTemplateKey`.
 * Never mutates the caller's `content` object.
 */
export function adaptContentDetailed(
  content: ContentJSON,
  targetTemplateKey: string
): AdaptContentResult {
  const template = getTemplateByKey(targetTemplateKey);
  if (!template) {
    throw new Error(`Unknown template "${targetTemplateKey}"`);
  }

  const compatibility = evaluateTemplateCompatibility(content, targetTemplateKey);
  if (!compatibility || !compatibility.compatible) {
    throw new Error(
      compatibility?.reasonMessage ??
        `Content (${content.schemaType}) is incompatible with ${template.nameEn}`
    );
  }

  const targetSchema = resolveTargetSchema(content.schemaType, template.key);
  const adaptedContent = adaptToSchema(content, targetSchema);

  return {
    adaptedContent,
    sourceSchema: content.schemaType,
    targetSchema,
    isLossless: content.schemaType === targetSchema,
  };
}

export function adaptContent(
  content: ContentJSON,
  targetTemplateKey: string
): ContentJSON {
  return adaptContentDetailed(content, targetTemplateKey).adaptedContent;
}
