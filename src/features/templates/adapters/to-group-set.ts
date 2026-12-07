import { ContentJSON, GroupSetContent } from '../schemas';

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

export function toGroupSet(content: ContentJSON): GroupSetContent {
  if (content.schemaType !== 'GROUP_SET') {
    throw new Error(`Cannot adapt ${content.schemaType} to GROUP_SET`);
  }

  return {
    schemaType: 'GROUP_SET',
    ...(content.instruction !== undefined ? { instruction: content.instruction } : {}),
    groups: content.groups.map((group) => ({
      id: group.id,
      name: group.name,
      items: group.items.map(clonePrompt),
    })),
  };
}
