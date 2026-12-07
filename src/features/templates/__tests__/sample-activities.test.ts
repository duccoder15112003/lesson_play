import { describe, expect, it } from 'vitest';
import { canUseTemplate } from '../compatibility';
import { STANDARD_TEMPLATE_KEYS } from '../registry';
import {
  getPublicSampleActivities,
  SAMPLE_ACTIVITIES,
  SAMPLE_ASSIGNMENTS,
  SAMPLE_SUBMISSIONS,
  SAMPLE_TEACHER_IDS,
} from '../sample-activities';
import { ContentJSONSchema } from '../schemas';
import { verifyAndScoreSubmission } from '../scoring';

describe('sample-activities catalog', () => {
  it('provides 42 original bilingual activities (>= 40 public) with >= 3 per Standard template', () => {
    expect(SAMPLE_ACTIVITIES).toHaveLength(42);
    expect(getPublicSampleActivities().length).toBeGreaterThanOrEqual(40);

    const basicOwned = SAMPLE_ACTIVITIES.filter(
      (a) => a.ownerId === SAMPLE_TEACHER_IDS.basic
    );
    expect(basicOwned).toHaveLength(2);

    for (const key of STANDARD_TEMPLATE_KEYS) {
      const count = SAMPLE_ACTIVITIES.filter(
        (a) => a.defaultTemplateKey === key
      ).length;
      expect(count, `Expected >= 3 activities for ${key}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('validates every activity content with ContentJSONSchema and compatibility engine', () => {
    for (const activity of SAMPLE_ACTIVITIES) {
      const parsed = ContentJSONSchema.safeParse(activity.content);
      expect(parsed.success, `Schema check failed for ${activity.title}`).toBe(true);

      const compat = canUseTemplate(activity.content, activity.defaultTemplateKey);
      expect(
        compat.compatible,
        `Compatibility failed for ${activity.title} -> ${activity.defaultTemplateKey}: ${compat.reasonMessage}`
      ).toBe(true);
    }
  });

  it('contains zero disallowed brand references and verified sample submissions', () => {
    const serialized = JSON.stringify({
      SAMPLE_ACTIVITIES,
      SAMPLE_ASSIGNMENTS,
      SAMPLE_SUBMISSIONS,
    }).toLowerCase();
    expect(serialized).not.toContain('wordwall');

    expect(SAMPLE_ASSIGNMENTS).toHaveLength(2);
    expect(SAMPLE_SUBMISSIONS.length).toBeGreaterThanOrEqual(12);

    for (const submission of SAMPLE_SUBMISSIONS) {
      const assignment = SAMPLE_ASSIGNMENTS.find((a) => a.id === submission.assignmentId);
      const activity = SAMPLE_ACTIVITIES.find((a) => a.id === assignment?.activityId);
      expect(assignment).toBeDefined();
      expect(activity).toBeDefined();
      if (assignment && activity) {
        const verified = verifyAndScoreSubmission(
          activity.content,
          assignment.templateKey,
          submission.itemResponses
        );
        expect(verified.score).toBe(submission.score);
        expect(verified.maxScore).toBe(submission.maxScore);
      }
    }
  });
});
