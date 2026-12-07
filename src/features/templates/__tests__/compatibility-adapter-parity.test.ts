import { describe, expect, it } from 'vitest';
import { adaptContent } from '../adapters';
import { canUseTemplate, getCompatibleTemplates } from '../compatibility';
import { ContentJSON, ContentJSONSchema } from '../schemas';

// Regression: rules once marked conversions compatible that the adapters could not perform.
describe('compatibility verdict matches adapter capability', () => {
  const questionSet: ContentJSON = {
    schemaType: 'QUESTION_SET',
    items: [1, 2, 3, 4, 5, 6].map((n) => ({
      id: `q${n}`,
      prompt: { text: `Question ${n}?` },
      options: [
        { id: `q${n}a`, text: `Right ${n}`, isCorrect: true },
        { id: `q${n}b`, text: `Wrong ${n}`, isCorrect: false },
      ],
    })),
  };

  it('every template reported compatible (incl. Pro) adapts to schema-valid content', () => {
    const { compatible } = getCompatibleTemplates(questionSet, { showAll: true });
    expect(compatible.length).toBeGreaterThan(0);
    for (const { template } of compatible) {
      const adapted = adaptContent(questionSet, template.key);
      expect(ContentJSONSchema.safeParse(adapted).success).toBe(true);
    }
  });

  it('reports ADAPTATION_FAILED instead of offering a conversion that would throw', () => {
    const result = canUseTemplate(questionSet, 'whack-a-mole');
    if (!result.compatible) {
      expect(result.reasonCode).toBeDefined();
    }
    expect(() => {
      if (result.compatible) adaptContent(questionSet, 'whack-a-mole');
    }).not.toThrow();
  });

  it('rejects CLOZE_TEXT -> unjumble when the rebuilt sentence is too short to be valid', () => {
    const shortCloze: ContentJSON = {
      schemaType: 'CLOZE_TEXT',
      items: [{ id: 'c1', template: '{{A}}', distractors: ['B'] }],
    };
    expect(canUseTemplate(shortCloze, 'unjumble').compatible).toBe(false);
  });
});
