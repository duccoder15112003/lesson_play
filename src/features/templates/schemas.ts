import { z } from 'zod';

export const SCHEMA_TYPES = [
  'QUESTION_SET',
  'PAIR_SET',
  'GROUP_SET',
  'ITEM_LIST',
  'CLOZE_TEXT',
  'SENTENCE_LIST',
  'WORD_LIST',
] as const;

export const SchemaTypeSchema = z.enum(SCHEMA_TYPES);
export type SchemaType = z.infer<typeof SchemaTypeSchema>;

export const VISUAL_STYLE_KEYS = ['classic', 'clouds', 'underwater'] as const;
export const VisualStyleKeySchema = z.enum(VISUAL_STYLE_KEYS);
export type VisualStyleKey = z.infer<typeof VisualStyleKeySchema>;

export const FONT_KEYS = ['default', 'primary'] as const;
export const FontKeySchema = z.enum(FONT_KEYS);
export type FontKey = z.infer<typeof FontKeySchema>;

export const VISIBILITY_OPTIONS = ['private', 'unlisted', 'public'] as const;
export const VisibilitySchema = z.enum(VISIBILITY_OPTIONS);
export type Visibility = z.infer<typeof VisibilitySchema>;

const LOCAL_DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1']);

function normalizeHostname(rawHostname: string): string {
  const lower = rawHostname.toLowerCase();
  if (lower.startsWith('[') && lower.endsWith(']')) {
    return lower.slice(1, -1);
  }
  return lower;
}

function parseIpv4Octets(hostname: string): readonly [number, number, number, number] | null {
  const parts = hostname.split('.');
  if (parts.length !== 4) {
    return null;
  }
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return null;
    }
    const num = Number(part);
    if (num < 0 || num > 255) {
      return null;
    }
    octets.push(num);
  }
  const [a, b, c, d] = octets;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return null;
  }
  return [a, b, c, d] as const;
}

function isDisallowedIpv4(octets: readonly [number, number, number, number]): boolean {
  const [a, b] = octets;
  // 0.0.0.0/8 (unspecified / this network)
  if (a === 0) return true;
  // 10.0.0.0/8 (private)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local & cloud metadata 169.254.169.254)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16 (private)
  if (a === 192 && b === 168) return true;
  // 224.0.0.0/4+ (multicast/reserved)
  if (a >= 224) return true;
  return false;
}

function isDisallowedIpv6(hostname: string): boolean {
  if (!hostname.includes(':')) {
    return false;
  }
  // Loopback / unspecified
  if (hostname === '::1' || hostname === '::' || hostname === '0:0:0:0:0:0:0:1') {
    return true;
  }
  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1 or ::ffff:169.254.169.254
  const lower = hostname.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice('::ffff:'.length);
    const mappedOctets = parseIpv4Octets(mapped);
    if (mappedOctets !== null) {
      return isDisallowedIpv4(mappedOctets);
    }
    const hexParts = mapped.split(':');
    if (hexParts.length === 2) {
      const hi = Number.parseInt(hexParts[0] ?? '', 16);
      const lo = Number.parseInt(hexParts[1] ?? '', 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo) && hi <= 0xffff && lo <= 0xffff) {
        const octets: readonly [number, number, number, number] = [
          (hi >> 8) & 0xff,
          hi & 0xff,
          (lo >> 8) & 0xff,
          lo & 0xff,
        ];
        return isDisallowedIpv4(octets);
      }
    }
    return true;
  }
  // Unique local addresses (fc00::/7) and link-local (fe80::/10)
  const firstSegment = lower.split(':')[0] ?? '';
  if (firstSegment.startsWith('fc') || firstSegment.startsWith('fd')) {
    return true;
  }
  if (
    firstSegment.startsWith('fe8') ||
    firstSegment.startsWith('fe9') ||
    firstSegment.startsWith('fea') ||
    firstSegment.startsWith('feb')
  ) {
    return true;
  }
  return false;
}

/**
 * Validates that a media URL uses `https:` on a public host, or `http://localhost` /
 * `http://127.0.0.1` for local development. Rejects `javascript:`, `data:`,
 * embedded credentials, and private/link-local/metadata IP ranges.
 */
export function isSafeExternalOrLocalMediaUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.username !== '' || parsed.password !== '') {
    return false;
  }

  const protocol = parsed.protocol.toLowerCase();
  const hostname = normalizeHostname(parsed.hostname);

  if (hostname.length === 0) {
    return false;
  }

  if (protocol === 'http:') {
    return LOCAL_DEV_HOSTNAMES.has(hostname);
  }

  if (protocol !== 'https:') {
    return false;
  }

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return false;
  }

  const ipv4Octets = parseIpv4Octets(hostname);
  if (ipv4Octets !== null) {
    return !isDisallowedIpv4(ipv4Octets);
  }

  if (isDisallowedIpv6(hostname)) {
    return false;
  }

  return true;
}

/**
 * SafeMediaUrlSchema rejects `javascript:`, `data:`, and private/link-local/cloud-metadata hosts
 * (`169.254.169.254`, `10.*`, `192.168.*`, `172.16-31.*`, `0.0.0.0`, `[::1]`) while permitting
 * `https:` public URLs and `http://localhost` / `http://127.0.0.1` for local dev.
 */
export const SafeMediaUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(isSafeExternalOrLocalMediaUrl, {
    message: 'Unsafe or unsupported media URL',
  });

export const MediaPromptSchema = z.object({
  text: z.string().trim().max(500).default(''),
  imageUrl: SafeMediaUrlSchema.nullable().optional(),
  audioUrl: SafeMediaUrlSchema.nullable().optional(),
});
export type MediaPrompt = z.infer<typeof MediaPromptSchema>;

// 1. QUESTION_SET (Quiz, Gameshow quiz, Open the box)
export const QuestionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(200),
  imageUrl: SafeMediaUrlSchema.nullable().optional(),
  isCorrect: z.boolean(),
});
export type QuestionOption = z.infer<typeof QuestionOptionSchema>;

export const QuestionItemSchema = z.object({
  id: z.string().min(1),
  prompt: MediaPromptSchema,
  options: z.array(QuestionOptionSchema).min(2).max(6),
});
export type QuestionItem = z.infer<typeof QuestionItemSchema>;

// 2. PAIR_SET (Match up, Find the match, Flash cards)
export const PairItemSchema = z.object({
  id: z.string().min(1),
  left: MediaPromptSchema,
  right: MediaPromptSchema,
});
export type PairItem = z.infer<typeof PairItemSchema>;

// 3. GROUP_SET (Group sort)
export const GroupCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  items: z.array(MediaPromptSchema).min(1).max(30),
});
export type GroupCategory = z.infer<typeof GroupCategorySchema>;

// 4. ITEM_LIST (Spin the wheel, Speaking cards, Open the box)
export const ListItemSchema = z.object({
  id: z.string().min(1),
  prompt: MediaPromptSchema,
  detail: z.string().trim().max(500).optional(),
});
export type ListItem = z.infer<typeof ListItemSchema>;

// 5. CLOZE_TEXT (Complete the sentence)
export const ClozeSentenceSchema = z.object({
  id: z.string().min(1),
  /** Use {{word}} tokens for masked blanks, e.g. "The cat is {{under}} the table." */
  template: z.string().trim().min(3).max(500),
  distractors: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
});
export type ClozeSentence = z.infer<typeof ClozeSentenceSchema>;

// 6. SENTENCE_LIST (Unjumble)
export const SentenceItemSchema = z.object({
  id: z.string().min(1),
  sentence: z.string().trim().min(3).max(400),
  clue: z.string().trim().max(200).optional(),
});
export type SentenceItem = z.infer<typeof SentenceItemSchema>;

// 7. WORD_LIST (Anagram)
export const WordItemSchema = z.object({
  id: z.string().min(1),
  word: z.string().trim().min(2).max(40),
  clue: z.string().trim().max(240).optional(),
  imageUrl: SafeMediaUrlSchema.nullable().optional(),
});
export type WordItem = z.infer<typeof WordItemSchema>;

export const QuestionSetContentSchema = z.object({
  schemaType: z.literal('QUESTION_SET'),
  instruction: z.string().trim().max(300).optional(),
  items: z.array(QuestionItemSchema).min(1).max(50),
});

export const PairSetContentSchema = z.object({
  schemaType: z.literal('PAIR_SET'),
  instruction: z.string().trim().max(300).optional(),
  items: z.array(PairItemSchema).min(1).max(50),
});

export const GroupSetContentSchema = z.object({
  schemaType: z.literal('GROUP_SET'),
  instruction: z.string().trim().max(300).optional(),
  groups: z.array(GroupCategorySchema).min(2).max(8),
});

export const ItemListContentSchema = z.object({
  schemaType: z.literal('ITEM_LIST'),
  instruction: z.string().trim().max(300).optional(),
  items: z.array(ListItemSchema).min(1).max(60),
});

export const ClozeTextContentSchema = z.object({
  schemaType: z.literal('CLOZE_TEXT'),
  instruction: z.string().trim().max(300).optional(),
  items: z.array(ClozeSentenceSchema).min(1).max(30),
});

export const SentenceListContentSchema = z.object({
  schemaType: z.literal('SENTENCE_LIST'),
  instruction: z.string().trim().max(300).optional(),
  items: z.array(SentenceItemSchema).min(1).max(30),
});

export const WordListContentSchema = z.object({
  schemaType: z.literal('WORD_LIST'),
  instruction: z.string().trim().max(300).optional(),
  items: z.array(WordItemSchema).min(1).max(50),
});

export const ContentJSONSchema = z.discriminatedUnion('schemaType', [
  QuestionSetContentSchema,
  PairSetContentSchema,
  GroupSetContentSchema,
  ItemListContentSchema,
  ClozeTextContentSchema,
  SentenceListContentSchema,
  WordListContentSchema,
]);

export type QuestionSetContent = z.infer<typeof QuestionSetContentSchema>;
export type PairSetContent = z.infer<typeof PairSetContentSchema>;
export type GroupSetContent = z.infer<typeof GroupSetContentSchema>;
export type ItemListContent = z.infer<typeof ItemListContentSchema>;
export type ClozeTextContent = z.infer<typeof ClozeTextContentSchema>;
export type SentenceListContent = z.infer<typeof SentenceListContentSchema>;
export type WordListContent = z.infer<typeof WordListContentSchema>;
export type ContentJSON = z.infer<typeof ContentJSONSchema>;

export const TIMER_MODES = ['none', 'count_up', 'count_down'] as const;
export const OPTION_LABEL_MODES = ['letters', 'none'] as const;

export const ActivitySettingsSchema = z.object({
  timerMode: z.enum(TIMER_MODES).default('count_up'),
  timerSeconds: z.number().int().min(10).max(3600).default(300),
  autoProceed: z.boolean().default(true),
  allowSingleRetry: z.boolean().default(false),
  showAnswersAtEnd: z.boolean().default(true),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
  blurOnTabLeave: z.boolean().default(false),
  optionLabels: z.enum(OPTION_LABEL_MODES).default('letters'),
  lives: z.number().int().min(0).max(5).default(0),
  soundEnabled: z.boolean().default(true),
});

export type ActivitySettings = z.infer<typeof ActivitySettingsSchema>;
export type TimerMode = z.infer<typeof ActivitySettingsSchema>['timerMode'];
export type OptionLabelMode = z.infer<typeof ActivitySettingsSchema>['optionLabels'];

export const DEFAULT_ACTIVITY_SETTINGS: ActivitySettings = ActivitySettingsSchema.parse({});
