import {
  ContentJSON,
  GroupSetContent,
  PairSetContent,
  QuestionItem,
  QuestionOption,
  QuestionSetContent,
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

function deterministicDistractors(
  allCandidates: readonly string[],
  correctValue: string,
  startIndex: number,
  maxDistractors: number
): string[] {
  const normalizedCorrect = correctValue.trim().toLowerCase();
  const seen = new Set<string>([normalizedCorrect]);
  const result: string[] = [];
  const total = allCandidates.length;

  for (let offset = 1; offset <= total && result.length < maxDistractors; offset += 1) {
    const candidate = allCandidates[(startIndex + offset) % total];
    if (candidate === undefined) continue;
    const trimmed = candidate.trim();
    const key = trimmed.toLowerCase();
    if (trimmed.length === 0 || seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(trimmed.slice(0, 200));
  }

  return result;
}

function pairSetToQuestionSet(content: PairSetContent): QuestionSetContent {
  if (content.items.length < 2) {
    throw new Error('Cannot adapt PAIR_SET with fewer than 2 pairs into QUESTION_SET');
  }

  const candidateTexts = content.items.map((pair, idx) => {
    const text = pair.right.text.trim();
    if (text.length > 0) {
      return text.slice(0, 200);
    }
    return `Option ${idx + 1}`;
  });

  const questions: QuestionItem[] = content.items.map((pair, idx) => {
    const correctText = candidateTexts[idx] ?? `Option ${idx + 1}`;
    const distractors = deterministicDistractors(candidateTexts, correctText, idx, 3);

    if (distractors.length === 0) {
      // Fallback distinct distractor if all pairs shared identical right text
      distractors.push(
        content.items.find((other, otherIdx) => otherIdx !== idx)?.left.text.trim().slice(0, 200) ||
          'Other'
      );
    }

    const rawOptions: QuestionOption[] = [
      {
        id: `${pair.id}-opt-correct`,
        text: correctText,
        ...(pair.right.imageUrl !== undefined ? { imageUrl: pair.right.imageUrl } : {}),
        isCorrect: true,
      },
      ...distractors.map((distText, dIdx) => ({
        id: `${pair.id}-opt-dist-${dIdx + 1}`,
        text: distText,
        isCorrect: false,
      })),
    ];

    // Deterministic rotation so correct answer is not always index 0
    const shift = idx % rawOptions.length;
    const rotatedOptions =
      shift === 0
        ? rawOptions
        : [...rawOptions.slice(shift), ...rawOptions.slice(0, shift)];

    return {
      id: `q-${pair.id}`,
      prompt: clonePrompt(pair.left),
      options: rotatedOptions,
    };
  });

  return {
    schemaType: 'QUESTION_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: questions,
  };
}

function groupSetToQuestionSet(content: GroupSetContent): QuestionSetContent {
  if (content.groups.length < 2) {
    throw new Error('Cannot adapt GROUP_SET with fewer than 2 groups into QUESTION_SET');
  }

  const groupNames = content.groups.map((group) => group.name.trim().slice(0, 200));
  const items: QuestionItem[] = [];

  content.groups.forEach((group, groupIdx) => {
    group.items.forEach((item, itemIdx) => {
      const options: QuestionOption[] = groupNames.slice(0, 6).map((name, optIdx) => ({
        id: `g-${group.id}-item-${itemIdx}-opt-${optIdx}`,
        text: name,
        isCorrect: optIdx === groupIdx,
      }));

      // Ensure the correct group is included even if there were > 6 groups
      if (groupIdx >= 6) {
        const lastIdx = options.length - 1;
        if (lastIdx >= 0) {
          options[lastIdx] = {
            id: `g-${group.id}-item-${itemIdx}-opt-${groupIdx}`,
            text: group.name.trim().slice(0, 200),
            isCorrect: true,
          };
        }
      }

      items.push({
        id: `gq-${group.id}-${itemIdx}`,
        prompt: clonePrompt(item),
        options,
      });
    });
  });

  return {
    schemaType: 'QUESTION_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    items: items.slice(0, 50),
  };
}

export function toQuestionSet(content: ContentJSON): QuestionSetContent {
  switch (content.schemaType) {
    case 'QUESTION_SET':
      return {
        schemaType: 'QUESTION_SET',
        ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
        items: content.items.map((item) => ({
          id: item.id,
          prompt: clonePrompt(item.prompt),
          options: item.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            ...(opt.imageUrl !== undefined ? { imageUrl: opt.imageUrl } : {}),
            isCorrect: opt.isCorrect,
          })),
        })),
      };
    case 'PAIR_SET':
      return pairSetToQuestionSet(content);
    case 'GROUP_SET':
      return groupSetToQuestionSet(content);
    default:
      throw new Error(`Cannot adapt ${content.schemaType} to QUESTION_SET`);
  }
}
