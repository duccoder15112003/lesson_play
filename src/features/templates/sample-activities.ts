import { slugify } from '@/lib/utils';
import type { PlanTier } from '@/lib/entitlements';
import type { StandardTemplateKey } from './registry';
import {
  ActivitySettings,
  ContentJSON,
  DEFAULT_ACTIVITY_SETTINGS,
  FontKey,
  SchemaType,
  Visibility,
  VisualStyleKey,
} from './schemas';

export interface SampleTeacher {
  id: string;
  email: string;
  displayName: string;
  planTier: Exclude<PlanTier, 'guest'>;
  isVerifiedCreator: boolean;
  countryCode: string;
  locale: 'vi' | 'en';
}

export interface SampleTag {
  id: string;
  slug: string;
  category: 'age' | 'subject' | 'topic';
  labelVi: string;
  labelEn: string;
  sortOrder: number;
}

export interface SampleActivity {
  id: string;
  ownerId: string;
  authorName: string;
  authorVerified: boolean;
  title: string;
  slug: string;
  instruction: string;
  schemaType: SchemaType;
  content: ContentJSON;
  defaultTemplateKey: StandardTemplateKey;
  defaultVisualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  settings: ActivitySettings;
  visibility: Visibility;
  locale: 'vi' | 'en';
  likeCount: number;
  playCount: number;
  tagSlugs: readonly string[];
  createdAt: string;
}

export interface SampleAssignment {
  id: string;
  activityId: string;
  teacherId: string;
  accessCode: string;
  title: string;
  templateKey: StandardTemplateKey;
  visualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  lockedSettings: ActivitySettings;
  registrationMode: 'enter_name' | 'anonymous';
  deadlineAt: string | null;
  showAnswers: boolean;
  showLeaderboard: boolean;
  allowRestart: boolean;
  status: 'active' | 'closed';
  createdAt: string;
}

export interface SampleSubmissionItemResponse {
  itemId: string;
  promptText: string;
  expectedText: string;
  actualText: string;
  isCorrect: boolean;
  timeMs: number;
}

export interface SampleSubmission {
  id: string;
  assignmentId: string;
  studentName: string;
  score: number;
  maxScore: number;
  durationMs: number;
  itemResponses: readonly SampleSubmissionItemResponse[];
  submittedAt: string;
}

export const SAMPLE_TEACHER_IDS = {
  basic: '10000000-0000-4000-8000-000000000001',
  standard: '10000000-0000-4000-8000-000000000002',
  pro: '10000000-0000-4000-8000-000000000003',
} as const;

export const SAMPLE_TEACHERS: readonly SampleTeacher[] = [
  {
    id: SAMPLE_TEACHER_IDS.basic,
    email: 'basic@demo.local',
    displayName: 'Cô Lan (Basic)',
    planTier: 'basic',
    isVerifiedCreator: false,
    countryCode: 'VN',
    locale: 'vi',
  },
  {
    id: SAMPLE_TEACHER_IDS.standard,
    email: 'standard@demo.local',
    displayName: 'Thầy Minh (Standard)',
    planTier: 'standard',
    isVerifiedCreator: false,
    countryCode: 'VN',
    locale: 'vi',
  },
  {
    id: SAMPLE_TEACHER_IDS.pro,
    email: 'pro@demo.local',
    displayName: 'Cô Hương (Pro)',
    planTier: 'pro',
    isVerifiedCreator: true,
    countryCode: 'VN',
    locale: 'vi',
  },
] as const;

export const SAMPLE_TAGS: readonly SampleTag[] = [
  // Age / Grade
  { id: '20000000-0000-4000-8000-000000000001', slug: 'mam-non', category: 'age', labelVi: 'Mầm Non', labelEn: 'Preschool', sortOrder: 1 },
  { id: '20000000-0000-4000-8000-000000000002', slug: 'tieu-hoc', category: 'age', labelVi: 'Tiểu Học', labelEn: 'Primary', sortOrder: 2 },
  { id: '20000000-0000-4000-8000-000000000003', slug: 'lop-1', category: 'age', labelVi: 'Lớp 1', labelEn: 'Grade 1', sortOrder: 3 },
  { id: '20000000-0000-4000-8000-000000000004', slug: 'lop-2', category: 'age', labelVi: 'Lớp 2', labelEn: 'Grade 2', sortOrder: 4 },
  { id: '20000000-0000-4000-8000-000000000005', slug: 'lop-3', category: 'age', labelVi: 'Lớp 3', labelEn: 'Grade 3', sortOrder: 5 },
  { id: '20000000-0000-4000-8000-000000000006', slug: 'lop-4', category: 'age', labelVi: 'Lớp 4', labelEn: 'Grade 4', sortOrder: 6 },
  { id: '20000000-0000-4000-8000-000000000007', slug: 'lop-5', category: 'age', labelVi: 'Lớp 5', labelEn: 'Grade 5', sortOrder: 7 },
  { id: '20000000-0000-4000-8000-000000000008', slug: 'thcs', category: 'age', labelVi: 'Trung Học Cơ Sở', labelEn: 'Middle School', sortOrder: 8 },
  { id: '20000000-0000-4000-8000-000000000009', slug: 'thpt', category: 'age', labelVi: 'Trung Học Phổ Thông', labelEn: 'High School', sortOrder: 9 },
  // Subject
  { id: '20000000-0000-4000-8000-000000000010', slug: 'tieng-anh-esl', category: 'subject', labelVi: 'Tiếng Anh ESL', labelEn: 'English ESL', sortOrder: 10 },
  { id: '20000000-0000-4000-8000-000000000011', slug: 'toan-hoc', category: 'subject', labelVi: 'Toán Học', labelEn: 'Mathematics', sortOrder: 11 },
  { id: '20000000-0000-4000-8000-000000000012', slug: 'tieng-viet', category: 'subject', labelVi: 'Tiếng Việt', labelEn: 'Vietnamese', sortOrder: 12 },
  { id: '20000000-0000-4000-8000-000000000013', slug: 'khoa-hoc', category: 'subject', labelVi: 'Khoa Học', labelEn: 'Science', sortOrder: 13 },
  { id: '20000000-0000-4000-8000-000000000014', slug: 'lich-su', category: 'subject', labelVi: 'Lịch Sử', labelEn: 'History', sortOrder: 14 },
  { id: '20000000-0000-4000-8000-000000000015', slug: 'dia-ly', category: 'subject', labelVi: 'Địa Lý', labelEn: 'Geography', sortOrder: 15 },
  { id: '20000000-0000-4000-8000-000000000016', slug: 'am-nhac', category: 'subject', labelVi: 'Âm Nhạc', labelEn: 'Music', sortOrder: 16 },
  { id: '20000000-0000-4000-8000-000000000017', slug: 'tin-hoc', category: 'subject', labelVi: 'Tin Học', labelEn: 'Computing', sortOrder: 17 },
  // Topic
  { id: '20000000-0000-4000-8000-000000000018', slug: 'tu-vung', category: 'topic', labelVi: 'Từ vựng', labelEn: 'Vocabulary', sortOrder: 18 },
  { id: '20000000-0000-4000-8000-000000000019', slug: 'ngu-phap', category: 'topic', labelVi: 'Ngữ pháp', labelEn: 'Grammar', sortOrder: 19 },
  { id: '20000000-0000-4000-8000-000000000020', slug: 'phep-tinh', category: 'topic', labelVi: 'Phép tính', labelEn: 'Arithmetic', sortOrder: 20 },
  { id: '20000000-0000-4000-8000-000000000021', slug: 'dong-vat', category: 'topic', labelVi: 'Động vật', labelEn: 'Animals', sortOrder: 21 },
  { id: '20000000-0000-4000-8000-000000000022', slug: 'thien-nhien', category: 'topic', labelVi: 'Thiên nhiên', labelEn: 'Nature', sortOrder: 22 },
] as const;

function activityId(index: number): string {
  return `30000000-0000-4000-8000-${index.toString().padStart(12, '0')}`;
}

interface BuildActivityInput {
  index: number;
  owner: 'basic' | 'standard' | 'pro';
  title: string;
  instruction: string;
  defaultTemplateKey: StandardTemplateKey;
  defaultVisualStyleKey?: VisualStyleKey;
  fontKey?: FontKey;
  visibility?: Visibility;
  locale: 'vi' | 'en';
  likeCount: number;
  playCount: number;
  tagSlugs: readonly string[];
  content: ContentJSON;
}

function makeActivity(input: BuildActivityInput): SampleActivity {
  const teacher =
    SAMPLE_TEACHERS.find((t) => t.id === SAMPLE_TEACHER_IDS[input.owner]) ??
    SAMPLE_TEACHERS[1]!;

  return {
    id: activityId(input.index),
    ownerId: teacher.id,
    authorName: teacher.displayName,
    authorVerified: teacher.isVerifiedCreator,
    title: input.title,
    slug: slugify(input.title),
    instruction: input.instruction,
    schemaType: input.content.schemaType,
    content: input.content,
    defaultTemplateKey: input.defaultTemplateKey,
    defaultVisualStyleKey: input.defaultVisualStyleKey ?? 'classic',
    fontKey: input.fontKey ?? 'default',
    settings: { ...DEFAULT_ACTIVITY_SETTINGS },
    visibility: input.visibility ?? 'public',
    locale: input.locale,
    likeCount: input.likeCount,
    playCount: input.playCount,
    tagSlugs: input.tagSlugs,
    createdAt: `2026-11-${String((input.index % 28) + 1).padStart(2, '0')}T08:00:00.000Z`,
  };
}

function qItem(
  id: string,
  promptText: string,
  correctText: string,
  distractors: readonly string[]
) {
  return {
    id,
    prompt: { text: promptText },
    options: [
      { id: `${id}-a`, text: correctText, isCorrect: true },
      ...distractors.map((d, idx) => ({
        id: `${id}-d-${idx + 1}`,
        text: d,
        isCorrect: false,
      })),
    ],
  };
}

function pair(id: string, leftText: string, rightText: string) {
  return {
    id,
    left: { text: leftText },
    right: { text: rightText },
  };
}

export const SAMPLE_ACTIVITIES: readonly SampleActivity[] = [
  // ── 1. QUIZ (4 activities) ──────────────────────────────────────────────────
  makeActivity({
    index: 1,
    owner: 'pro',
    title: 'Prepositions of Place: IN, ON, UNDER',
    instruction: 'Choose the best preposition for each classroom scene.',
    defaultTemplateKey: 'quiz',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 312,
    playCount: 1840,
    tagSlugs: ['tieu-hoc', 'lop-3', 'tieng-anh-esl', 'ngu-phap'],
    content: {
      schemaType: 'QUESTION_SET',
      instruction: 'Choose the correct preposition.',
      items: [
        qItem('q1', 'The red notebook is ___ the wooden desk.', 'on', ['under', 'between', 'behind']),
        qItem('q2', 'The pencils are kept ___ the pencil case.', 'in', ['above', 'next to', 'under']),
        qItem('q3', 'The sleeping cat is hiding ___ the chair.', 'under', ['in', 'on', 'over']),
        qItem('q4', 'Our school clock hangs ___ the whiteboard.', 'above', ['inside', 'under', 'between']),
        qItem('q5', 'Lan sits right ___ Minh and Hoa.', 'between', ['in', 'on', 'under']),
      ],
    },
  }),
  makeActivity({
    index: 2,
    owner: 'standard',
    title: 'Bảng cửu chương nhân 6 và 7',
    instruction: 'Chọn kết quả đúng cho mỗi phép nhân.',
    defaultTemplateKey: 'quiz',
    defaultVisualStyleKey: 'classic',
    fontKey: 'primary',
    locale: 'vi',
    likeCount: 245,
    playCount: 1420,
    tagSlugs: ['tieu-hoc', 'lop-3', 'toan-hoc', 'phep-tinh'],
    content: {
      schemaType: 'QUESTION_SET',
      instruction: 'Tính nhẩm nhanh và chọn đáp án đúng.',
      items: [
        qItem('m1', '6 × 4 = ?', '24', ['21', '26', '28']),
        qItem('m2', '7 × 5 = ?', '35', ['30', '36', '42']),
        qItem('m3', '6 × 8 = ?', '48', ['42', '46', '54']),
        qItem('m4', '7 × 9 = ?', '63', ['56', '64', '72']),
        qItem('m5', '7 × 7 = ?', '49', ['42', '48', '56']),
      ],
    },
  }),
  makeActivity({
    index: 3,
    owner: 'pro',
    title: 'Hệ Mặt Trời và các hành tinh',
    instruction: 'Trả lời câu hỏi khoa học về vũ trụ.',
    defaultTemplateKey: 'quiz',
    defaultVisualStyleKey: 'underwater',
    locale: 'vi',
    likeCount: 198,
    playCount: 980,
    tagSlugs: ['thcs', 'khoa-hoc', 'thien-nhien'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('s1', 'Hành tinh nào nằm gần Mặt Trời nhất?', 'Sao Thủy', ['Sao Kim', 'Trái Đất', 'Sao Hỏa']),
        qItem('s2', 'Hành tinh nào được gọi là Hành tinh Đỏ?', 'Sao Hỏa', ['Sao Mộc', 'Sao Thổ', 'Sao Hải Vương']),
        qItem('s3', 'Hành tinh lớn nhất trong Hệ Mặt Trời là gì?', 'Sao Mộc', ['Sao Thổ', 'Trái Đất', 'Sao Thiên Vương']),
        qItem('s4', 'Hành tinh nào nổi bật với hệ thống vành đai băng đá rộng lớn?', 'Sao Thổ', ['Sao Kim', 'Sao Thủy', 'Sao Hỏa']),
      ],
    },
  }),
  makeActivity({
    index: 4,
    owner: 'basic',
    title: 'Nhận biết hình học cơ bản',
    instruction: 'Chọn tên hình học phù hợp với mô tả.',
    defaultTemplateKey: 'quiz',
    defaultVisualStyleKey: 'classic',
    fontKey: 'primary',
    visibility: 'public',
    locale: 'vi',
    likeCount: 64,
    playCount: 310,
    tagSlugs: ['mam-non', 'lop-1', 'toan-hoc'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('g1', 'Hình có 3 cạnh và 3 góc là hình gì?', 'Hình tam giác', ['Hình vuông', 'Hình tròn', 'Hình chữ nhật']),
        qItem('g2', 'Hình có 4 cạnh bằng nhau và 4 góc vuông?', 'Hình vuông', ['Hình tam giác', 'Hình thoi', 'Hình tròn']),
        qItem('g3', 'Hình không có cạnh thẳng, lăn tròn đều?', 'Hình tròn', ['Hình vuông', 'Hình chữ nhật', 'Hình ngũ giác']),
      ],
    },
  }),

  // ── 2. MATCH UP (4 activities) ──────────────────────────────────────────────
  makeActivity({
    index: 5,
    owner: 'pro',
    title: 'Động vật rừng xanh — Tiếng Anh & Tiếng Việt',
    instruction: 'Kéo thả tên tiếng Anh vào đúng tên tiếng Việt.',
    defaultTemplateKey: 'match-up',
    defaultVisualStyleKey: 'clouds',
    locale: 'vi',
    likeCount: 289,
    playCount: 1650,
    tagSlugs: ['tieu-hoc', 'lop-2', 'tieng-anh-esl', 'dong-vat', 'tu-vung'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('p1', 'Elephant', 'Con voi'),
        pair('p2', 'Giraffe', 'Hươu cao cổ'),
        pair('p3', 'Monkey', 'Con khỉ'),
        pair('p4', 'Tiger', 'Con hổ'),
        pair('p5', 'Bear', 'Con gấu'),
      ],
    },
  }),
  makeActivity({
    index: 6,
    owner: 'standard',
    title: 'Thủ đô các quốc gia Đông Nam Á',
    instruction: 'Nối tên quốc gia với thủ đô tương ứng.',
    defaultTemplateKey: 'match-up',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 215,
    playCount: 1120,
    tagSlugs: ['thcs', 'dia-ly'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('d1', 'Việt Nam', 'Hà Nội'),
        pair('d2', 'Thái Lan', 'Bangkok'),
        pair('d3', 'Singapore', 'Singapore'),
        pair('d4', 'Malaysia', 'Kuala Lumpur'),
        pair('d5', 'Indonesia', 'Jakarta'),
      ],
    },
  }),
  makeActivity({
    index: 7,
    owner: 'pro',
    title: 'Computer Hardware Terms',
    instruction: 'Match each hardware component to its primary function.',
    defaultTemplateKey: 'match-up',
    defaultVisualStyleKey: 'underwater',
    locale: 'en',
    likeCount: 142,
    playCount: 790,
    tagSlugs: ['thcs', 'thpt', 'tin-hoc', 'tu-vung'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('c1', 'CPU', 'Executes program instructions'),
        pair('c2', 'RAM', 'Temporary fast working memory'),
        pair('c3', 'SSD', 'Long-term solid-state storage'),
        pair('c4', 'GPU', 'Renders graphics and parallel math'),
      ],
    },
  }),
  makeActivity({
    index: 8,
    owner: 'standard',
    title: 'Từ đồng nghĩa Tiếng Việt lớp 5',
    instruction: 'Ghép mỗi từ với từ đồng nghĩa phù hợp.',
    defaultTemplateKey: 'match-up',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 176,
    playCount: 840,
    tagSlugs: ['tieu-hoc', 'lop-5', 'tieng-viet', 'tu-vung'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('v1', 'Bao la', 'Mênh mông'),
        pair('v2', 'Chăm chỉ', 'Siêng năng'),
        pair('v3', 'Dũng cảm', 'Gan dạ'),
        pair('v4', 'Giang sơn', 'Đất nước'),
      ],
    },
  }),

  // ── 3. FLASH CARDS (4 activities) ───────────────────────────────────────────
  makeActivity({
    index: 9,
    owner: 'pro',
    title: 'Weather Vocabulary Flash Cards',
    instruction: 'Flip each card to review the Vietnamese meaning.',
    defaultTemplateKey: 'flash-cards',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 190,
    playCount: 1030,
    tagSlugs: ['tieu-hoc', 'lop-3', 'tieng-anh-esl', 'tu-vung', 'thien-nhien'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('w1', 'Sunny', 'Trời nắng'),
        pair('w2', 'Rainy', 'Trời mưa'),
        pair('w3', 'Windy', 'Có gió'),
        pair('w4', 'Cloudy', 'Nhiều mây'),
        pair('w5', 'Stormy', 'Có bão'),
      ],
    },
  }),
  makeActivity({
    index: 10,
    owner: 'standard',
    title: 'Nhạc cụ dân tộc Việt Nam',
    instruction: 'Lật thẻ để xem đặc điểm từng nhạc cụ truyền thống.',
    defaultTemplateKey: 'flash-cards',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 134,
    playCount: 620,
    tagSlugs: ['tieu-hoc', 'thcs', 'am-nhac'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('mu1', 'Đàn bầu', 'Nhạc cụ một dây có âm sắc ngân vang'),
        pair('mu2', 'Đàn tranh', 'Nhạc cụ dây gảy 16 dây truyền thống'),
        pair('mu3', 'Sáo trúc', 'Nhạc cụ hơi làm từ ống trúc tự nhiên'),
        pair('mu4', 'Trống đồng', 'Biểu tượng văn hóa Đông Sơn cổ đại'),
      ],
    },
  }),
  makeActivity({
    index: 11,
    owner: 'pro',
    title: 'Các triều đại lịch sử Việt Nam',
    instruction: 'Ôn tập mốc thời gian các triều đại tiêu biểu.',
    defaultTemplateKey: 'flash-cards',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 162,
    playCount: 740,
    tagSlugs: ['thcs', 'thpt', 'lich-su'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('h1', 'Nhà Lý', '1009 – 1225 (Dời đô về Thăng Long)'),
        pair('h2', 'Nhà Trần', '1225 – 1400 (Ba lần kháng chiến chống Nguyên Mông)'),
        pair('h3', 'Nhà Lê sơ', '1428 – 1527 (Khởi nghĩa Lam Sơn thắng lợi)'),
        pair('h4', 'Nhà Nguyễn', '1802 – 1945 (Kinh đô Huế)'),
      ],
    },
  }),
  makeActivity({
    index: 12,
    owner: 'basic',
    title: 'Từ vựng trái cây quen thuộc',
    instruction: 'Lật thẻ luyện đọc từ vựng trái cây cho bé.',
    defaultTemplateKey: 'flash-cards',
    defaultVisualStyleKey: 'clouds',
    fontKey: 'primary',
    visibility: 'private',
    locale: 'vi',
    likeCount: 12,
    playCount: 45,
    tagSlugs: ['mam-non', 'lop-1', 'tieng-anh-esl', 'tu-vung'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('fr1', 'Apple', 'Quả táo'),
        pair('fr2', 'Banana', 'Quả chuối'),
        pair('fr3', 'Orange', 'Quả cam'),
        pair('fr4', 'Mango', 'Quả xoài'),
      ],
    },
  }),

  // ── 4. SPEAKING CARDS (3 activities) ────────────────────────────────────────
  makeActivity({
    index: 13,
    owner: 'pro',
    title: 'Daily Routine Speaking Prompts',
    instruction: 'Draw a card and answer in 2–3 full English sentences.',
    defaultTemplateKey: 'speaking-cards',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 174,
    playCount: 910,
    tagSlugs: ['tieu-hoc', 'lop-4', 'tieng-anh-esl'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'sp1', prompt: { text: 'What time do you wake up on school days?' }, detail: 'Use "usually" or "at ... o\'clock".' },
        { id: 'sp2', prompt: { text: 'What do you like eating for breakfast?' }, detail: 'Mention food and drink.' },
        { id: 'sp3', prompt: { text: 'How do you travel to school?' }, detail: 'By bicycle, motorbike, bus, or on foot.' },
        { id: 'sp4', prompt: { text: 'What do you do after finishing homework?' }, detail: 'Share a hobby or family activity.' },
      ],
    },
  }),
  makeActivity({
    index: 14,
    owner: 'standard',
    title: 'Thẻ kể chuyện sáng tạo Tiếng Việt',
    instruction: 'Rút một thẻ và đặt một đoạn kể ngắn khoảng 3 câu.',
    defaultTemplateKey: 'speaking-cards',
    defaultVisualStyleKey: 'classic',
    fontKey: 'primary',
    locale: 'vi',
    likeCount: 128,
    playCount: 540,
    tagSlugs: ['tieu-hoc', 'lop-2', 'tieng-viet'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'tv1', prompt: { text: 'Kể về một người bạn thân ở lớp em.' }, detail: 'Nêu tên và điểm tốt của bạn.' },
        { id: 'tv2', prompt: { text: 'Buổi sáng cuối tuần của gia đình em diễn ra thế nào?' }, detail: 'Dùng từ chỉ thời gian: đầu tiên, sau đó.' },
        { id: 'tv3', prompt: { text: 'Em thích mùa nào nhất trong năm? Vì sao?' }, detail: 'Miêu tả thời tiết và hoạt động yêu thích.' },
        { id: 'tv4', prompt: { text: 'Nếu có một siêu năng lực tốt bụng, em muốn làm gì?' }, detail: 'Chia sẻ cách giúp đỡ mọi người.' },
      ],
    },
  }),
  makeActivity({
    index: 15,
    owner: 'pro',
    title: 'Teen Debate Starters: Tech & Society',
    instruction: 'Pick a prompt card and present one pro and one con argument.',
    defaultTemplateKey: 'speaking-cards',
    defaultVisualStyleKey: 'underwater',
    locale: 'en',
    likeCount: 115,
    playCount: 495,
    tagSlugs: ['thcs', 'thpt', 'tieng-anh-esl', 'tin-hoc'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'db1', prompt: { text: 'Should smartphones be banned during school hours?' }, detail: 'Consider focus vs emergency communication.' },
        { id: 'db2', prompt: { text: 'Can AI tutors replace classroom teachers?' }, detail: 'Compare personalization and human empathy.' },
        { id: 'db3', prompt: { text: 'Should coding be mandatory from primary school?' }, detail: 'Discuss problem-solving and screen time.' },
      ],
    },
  }),

  // ── 5. GROUP SORT (4 activities) ────────────────────────────────────────────
  makeActivity({
    index: 16,
    owner: 'pro',
    title: 'Phân loại Động vật & Thực vật',
    instruction: 'Kéo thả từng sinh vật vào nhóm phù hợp.',
    defaultTemplateKey: 'group-sort',
    defaultVisualStyleKey: 'underwater',
    fontKey: 'primary',
    locale: 'vi',
    likeCount: 267,
    playCount: 1380,
    tagSlugs: ['tieu-hoc', 'lop-2', 'khoa-hoc', 'dong-vat', 'thien-nhien'],
    content: {
      schemaType: 'GROUP_SET',
      groups: [
        {
          id: 'gr-animals',
          name: 'Động vật (Animals)',
          items: [{ text: 'Cá heo' }, { text: 'Chim sẻ' }, { text: 'Rùa biển' }, { text: 'Hươu sao' }],
        },
        {
          id: 'gr-plants',
          name: 'Thực vật (Plants)',
          items: [{ text: 'Cây phượng' }, { text: 'Hoa sen' }, { text: 'Cây tre' }, { text: 'Dương xỉ' }],
        },
      ],
    },
  }),
  makeActivity({
    index: 17,
    owner: 'standard',
    title: 'Nouns, Verbs & Adjectives',
    instruction: 'Sort each English word into its correct part of speech.',
    defaultTemplateKey: 'group-sort',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 234,
    playCount: 1290,
    tagSlugs: ['tieu-hoc', 'lop-4', 'tieng-anh-esl', 'ngu-phap'],
    content: {
      schemaType: 'GROUP_SET',
      groups: [
        {
          id: 'pos-noun',
          name: 'Noun (Danh từ)',
          items: [{ text: 'library' }, { text: 'teacher' }, { text: 'mountain' }],
        },
        {
          id: 'pos-verb',
          name: 'Verb (Động từ)',
          items: [{ text: 'explore' }, { text: 'whisper' }, { text: 'build' }],
        },
        {
          id: 'pos-adj',
          name: 'Adjective (Tính từ)',
          items: [{ text: 'bright' }, { text: 'cheerful' }, { text: 'ancient' }],
        },
      ],
    },
  }),
  makeActivity({
    index: 18,
    owner: 'pro',
    title: 'Số chẵn và Số lẻ',
    instruction: 'Phân loại các số tự nhiên vào hai nhóm Chẵn và Lẻ.',
    defaultTemplateKey: 'group-sort',
    defaultVisualStyleKey: 'classic',
    fontKey: 'primary',
    locale: 'vi',
    likeCount: 185,
    playCount: 950,
    tagSlugs: ['tieu-hoc', 'lop-1', 'toan-hoc', 'phep-tinh'],
    content: {
      schemaType: 'GROUP_SET',
      groups: [
        {
          id: 'even',
          name: 'Số chẵn',
          items: [{ text: '12' }, { text: '28' }, { text: '40' }, { text: '64' }],
        },
        {
          id: 'odd',
          name: 'Số lẻ',
          items: [{ text: '15' }, { text: '37' }, { text: '51' }, { text: '89' }],
        },
      ],
    },
  }),
  makeActivity({
    index: 19,
    owner: 'standard',
    title: 'Input vs Output Devices',
    instruction: 'Classify each computer peripheral correctly.',
    defaultTemplateKey: 'group-sort',
    defaultVisualStyleKey: 'classic',
    locale: 'en',
    likeCount: 112,
    playCount: 510,
    tagSlugs: ['tieu-hoc', 'thcs', 'tin-hoc'],
    content: {
      schemaType: 'GROUP_SET',
      groups: [
        {
          id: 'dev-in',
          name: 'Input Devices',
          items: [{ text: 'Keyboard' }, { text: 'Microphone' }, { text: 'Webcam' }],
        },
        {
          id: 'dev-out',
          name: 'Output Devices',
          items: [{ text: 'Monitor' }, { text: 'Printer' }, { text: 'Speakers' }],
        },
      ],
    },
  }),

  // ── 6. COMPLETE THE SENTENCE (4 activities) ─────────────────────────────────
  makeActivity({
    index: 20,
    owner: 'pro',
    title: 'Present Simple & Continuous Cloze',
    instruction: 'Drag the missing verb forms into the blanks.',
    defaultTemplateKey: 'complete-the-sentence',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 221,
    playCount: 1180,
    tagSlugs: ['tieu-hoc', 'lop-5', 'tieng-anh-esl', 'ngu-phap'],
    content: {
      schemaType: 'CLOZE_TEXT',
      items: [
        { id: 'cl1', template: 'Every morning, Mai {{walks}} to school with her friends.', distractors: ['walked'] },
        { id: 'cl2', template: 'Look! The students are {{planting}} young trees in the yard.', distractors: ['planted'] },
        { id: 'cl3', template: 'Water {{boils}} at 100 degrees Celsius.', distractors: ['boiling'] },
        { id: 'cl4', template: 'Right now, our teacher is {{explaining}} the new lesson.', distractors: ['explains'] },
      ],
    },
  }),
  makeActivity({
    index: 21,
    owner: 'standard',
    title: 'Điền từ miêu tả thiên nhiên Tiếng Việt',
    instruction: 'Chọn từ gợi cảm điền vào chỗ trống cho đúng nghĩa.',
    defaultTemplateKey: 'complete-the-sentence',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 158,
    playCount: 730,
    tagSlugs: ['tieu-hoc', 'lop-4', 'tieng-viet', 'thien-nhien'],
    content: {
      schemaType: 'CLOZE_TEXT',
      items: [
        { id: 'tvcl1', template: 'Bầu trời buổi sớm {{trong xanh}} và dịu mát.', distractors: ['ồn ào'] },
        { id: 'tvcl2', template: 'Dòng sông quê hương chảy {{hiền hòa}} qua những cánh đồng lúa.', distractors: ['gồ ghề'] },
        { id: 'tvcl3', template: 'Tiếng chim {{líu lo}} vang lên trên những cành cây cao.', distractors: ['lấp lánh'] },
      ],
    },
  }),
  makeActivity({
    index: 22,
    owner: 'pro',
    title: 'Chu trình tuần hoàn nước trong tự nhiên',
    instruction: 'Hoàn thành các câu khoa học về vòng tuần hoàn nước.',
    defaultTemplateKey: 'complete-the-sentence',
    defaultVisualStyleKey: 'underwater',
    locale: 'vi',
    likeCount: 169,
    playCount: 810,
    tagSlugs: ['tieu-hoc', 'lop-4', 'khoa-hoc', 'thien-nhien'],
    content: {
      schemaType: 'CLOZE_TEXT',
      items: [
        { id: 'wc1', template: 'Dưới ánh nắng mặt trời, nước từ sông biển {{bay hơi}} lên không trung.', distractors: ['đóng băng'] },
        { id: 'wc2', template: 'Hơi nước gặp lạnh trên cao sẽ {{ngưng tụ}} thành các đám mây.', distractors: ['tan chảy'] },
        { id: 'wc3', template: 'Khi hạt nước đủ nặng, chúng rơi xuống mặt đất tạo thành {{mưa}}.', distractors: ['gió'] },
      ],
    },
  }),
  makeActivity({
    index: 23,
    owner: 'standard',
    title: 'Vietnamese Geography Fill-in-the-Blank',
    instruction: 'Complete each geography fact with the correct place name.',
    defaultTemplateKey: 'complete-the-sentence',
    defaultVisualStyleKey: 'classic',
    locale: 'en',
    likeCount: 109,
    playCount: 470,
    tagSlugs: ['thcs', 'dia-ly'],
    content: {
      schemaType: 'CLOZE_TEXT',
      items: [
        { id: 'geo1', template: 'The highest peak in Vietnam is Mount {{Fansipan}}.', distractors: ['Langbiang'] },
        { id: 'geo2', template: 'The {{Mekong}} Delta is famous for its fertile rice fields.', distractors: ['Danube'] },
        { id: 'geo3', template: 'Ha Long {{Bay}} is a UNESCO World Heritage site in Quang Ninh.', distractors: ['Desert'] },
      ],
    },
  }),

  // ── 7. SPIN THE WHEEL (4 activities) ────────────────────────────────────────
  makeActivity({
    index: 24,
    owner: 'pro',
    title: 'Vòng quay khởi động lớp học vui nhộn',
    instruction: 'Quay vòng quay để chọn hoạt động khởi động cho cả lớp!',
    defaultTemplateKey: 'spin-the-wheel',
    defaultVisualStyleKey: 'clouds',
    locale: 'vi',
    likeCount: 340,
    playCount: 2150,
    tagSlugs: ['tieu-hoc', 'thcs', 'am-nhac'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'sw1', prompt: { text: 'Kể 3 từ tiếng Anh bắt đầu bằng chữ S' } },
        { id: 'sw2', prompt: { text: 'Vỗ tay theo nhịp 1-2-3 cùng cả lớp' } },
        { id: 'sw3', prompt: { text: 'Giải nhanh một phép tính 8 × 7' } },
        { id: 'sw4', prompt: { text: 'Đoán tên một loài vật qua động tác mô phỏng' } },
        { id: 'sw5', prompt: { text: 'Đọc to một câu chúc ngày mới tích cực' } },
        { id: 'sw6', prompt: { text: 'Nêu tên một tỉnh thành của Việt Nam' } },
      ],
    },
  }),
  makeActivity({
    index: 25,
    owner: 'standard',
    title: 'Classroom Brain Break Wheel',
    instruction: 'Spin the wheel for a quick 30-second movement or brain break.',
    defaultTemplateKey: 'spin-the-wheel',
    defaultVisualStyleKey: 'underwater',
    locale: 'en',
    likeCount: 276,
    playCount: 1580,
    tagSlugs: ['mam-non', 'tieu-hoc', 'tieng-anh-esl'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'bb1', prompt: { text: 'Stretch both arms high like a tall tree' } },
        { id: 'bb2', prompt: { text: 'Take 3 deep calm ocean breaths' } },
        { id: 'bb3', prompt: { text: 'Name 3 blue objects you see in the room' } },
        { id: 'bb4', prompt: { text: 'Do 5 quiet star jumps beside your chair' } },
        { id: 'bb5', prompt: { text: 'High-five two classmates near you' } },
      ],
    },
  }),
  makeActivity({
    index: 26,
    owner: 'pro',
    title: 'Vòng quay ôn tập phép cộng trong phạm vi 20',
    instruction: 'Quay chọn phép tính và trả lời nhanh trong 5 giây.',
    defaultTemplateKey: 'spin-the-wheel',
    defaultVisualStyleKey: 'classic',
    fontKey: 'primary',
    locale: 'vi',
    likeCount: 152,
    playCount: 830,
    tagSlugs: ['tieu-hoc', 'lop-1', 'toan-hoc', 'phep-tinh'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'add1', prompt: { text: '8 + 5 = ?' }, detail: '13' },
        { id: 'add2', prompt: { text: '9 + 6 = ?' }, detail: '15' },
        { id: 'add3', prompt: { text: '7 + 8 = ?' }, detail: '15' },
        { id: 'add4', prompt: { text: '6 + 7 = ?' }, detail: '13' },
        { id: 'add5', prompt: { text: '9 + 9 = ?' }, detail: '18' },
      ],
    },
  }),
  makeActivity({
    index: 27,
    owner: 'standard',
    title: 'Music Rhythm & Tempo Wheel',
    instruction: 'Spin to select a musical tempo or rhythm challenge.',
    defaultTemplateKey: 'spin-the-wheel',
    defaultVisualStyleKey: 'classic',
    locale: 'en',
    likeCount: 95,
    playCount: 410,
    tagSlugs: ['tieu-hoc', 'am-nhac'],
    content: {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'ry1', prompt: { text: 'Clap a steady 4/4 beat' }, detail: '1 - 2 - 3 - 4' },
        { id: 'ry2', prompt: { text: 'Hum a melody slowly (Adagio)' }, detail: 'Slow & calm' },
        { id: 'ry3', prompt: { text: 'Tap a brisk march rhythm (Allegro)' }, detail: 'Fast & bright' },
        { id: 'ry4', prompt: { text: 'Echo a 3/4 waltz count' }, detail: '1 - 2 - 3' },
      ],
    },
  }),

  // ── 8. UNJUMBLE (3 activities) ──────────────────────────────────────────────
  makeActivity({
    index: 28,
    owner: 'pro',
    title: 'Sắp xếp câu tiếng Anh giao tiếp lớp 4',
    instruction: 'Sắp xếp lại các từ thành câu tiếng Anh hoàn chỉnh.',
    defaultTemplateKey: 'unjumble',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 204,
    playCount: 1090,
    tagSlugs: ['tieu-hoc', 'lop-4', 'tieng-anh-esl', 'ngu-phap'],
    content: {
      schemaType: 'SENTENCE_LIST',
      items: [
        { id: 'un1', sentence: 'I usually read books in the library', clue: 'Habit at school' },
        { id: 'un2', sentence: 'She can play the piano very well', clue: 'Musical talent' },
        { id: 'un3', sentence: 'We are going to visit Ha Long Bay', clue: 'Weekend plan' },
        { id: 'un4', sentence: 'My favorite subject at school is science', clue: 'School preference' },
      ],
    },
  }),
  makeActivity({
    index: 29,
    owner: 'standard',
    title: 'Ghép thành ngữ & tục ngữ Việt Nam',
    instruction: 'Sắp xếp các tiếng thành câu tục ngữ đúng thứ tự.',
    defaultTemplateKey: 'unjumble',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 248,
    playCount: 1340,
    tagSlugs: ['tieu-hoc', 'thcs', 'tieng-viet'],
    content: {
      schemaType: 'SENTENCE_LIST',
      items: [
        { id: 'tn1', sentence: 'Có công mài sắt có ngày nên kim', clue: 'Sự kiên trì' },
        { id: 'tn2', sentence: 'Uống nước nhớ nguồn ăn quả nhớ kẻ trồng cây', clue: 'Lòng biết ơn' },
        { id: 'tn3', sentence: 'Học thầy không tày học bạn', clue: 'Tinh thần học hỏi' },
      ],
    },
  }),
  makeActivity({
    index: 30,
    owner: 'pro',
    title: 'Python Basic Statements Order',
    instruction: 'Unjumble each short programming statement.',
    defaultTemplateKey: 'unjumble',
    defaultVisualStyleKey: 'classic',
    locale: 'en',
    likeCount: 118,
    playCount: 530,
    tagSlugs: ['thcs', 'thpt', 'tin-hoc'],
    content: {
      schemaType: 'SENTENCE_LIST',
      items: [
        { id: 'py1', sentence: 'for item in range 10', clue: 'Loop header' },
        { id: 'py2', sentence: 'if score >= 80 print pass', clue: 'Conditional branch' },
        { id: 'py3', sentence: 'def greet name return hello', clue: 'Function definition' },
      ],
    },
  }),

  // ── 9. FIND THE MATCH (3 activities) ────────────────────────────────────────
  makeActivity({
    index: 31,
    owner: 'pro',
    title: 'Tìm cặp phép chia hết chính xác',
    instruction: 'Chạm vào thương đúng cho mỗi phép chia.',
    defaultTemplateKey: 'find-the-match',
    defaultVisualStyleKey: 'underwater',
    locale: 'vi',
    likeCount: 187,
    playCount: 940,
    tagSlugs: ['tieu-hoc', 'lop-3', 'toan-hoc', 'phep-tinh'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('dv1', '36 ÷ 6', '6'),
        pair('dv2', '45 ÷ 5', '9'),
        pair('dv3', '56 ÷ 7', '8'),
        pair('dv4', '42 ÷ 6', '7'),
        pair('dv5', '64 ÷ 8', '8'),
      ],
    },
  }),
  makeActivity({
    index: 32,
    owner: 'standard',
    title: 'Country & Landmark Match',
    instruction: 'Tap the matching country for each famous landmark.',
    defaultTemplateKey: 'find-the-match',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 165,
    playCount: 860,
    tagSlugs: ['thcs', 'dia-ly', 'tieng-anh-esl'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('lm1', 'Hội An Ancient Town', 'Vietnam'),
        pair('lm2', 'Mount Fuji', 'Japan'),
        pair('lm3', 'Eiffel Tower', 'France'),
        pair('lm4', 'Colosseum', 'Italy'),
        pair('lm5', 'Angkor Wat', 'Cambodia'),
      ],
    },
  }),
  makeActivity({
    index: 33,
    owner: 'pro',
    title: 'Ký hiệu hóa học nguyên tố phổ biến',
    instruction: 'Chọn nhanh tên nguyên tố khớp với ký hiệu hóa học.',
    defaultTemplateKey: 'find-the-match',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 141,
    playCount: 680,
    tagSlugs: ['thcs', 'thpt', 'khoa-hoc'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('ch1', 'H', 'Hydrogen (Hiđro)'),
        pair('ch2', 'O', 'Oxygen (Oxi)'),
        pair('ch3', 'Fe', 'Iron (Sắt)'),
        pair('ch4', 'Cu', 'Copper (Đồng)'),
        pair('ch5', 'Na', 'Sodium (Natri)'),
      ],
    },
  }),

  // ── 10. ANAGRAM (3 activities — includes Vietnamese NFC multi-word!) ─────────
  makeActivity({
    index: 34,
    owner: 'pro',
    title: 'Đảo chữ từ vựng Trái cây & Thiên nhiên',
    instruction: 'Kéo các chữ cái để ghép thành từ tiếng Việt có dấu đúng.',
    defaultTemplateKey: 'anagram',
    defaultVisualStyleKey: 'clouds',
    fontKey: 'primary',
    locale: 'vi',
    likeCount: 211,
    playCount: 1120,
    tagSlugs: ['tieu-hoc', 'lop-2', 'tieng-viet', 'tu-vung', 'thien-nhien'],
    content: {
      schemaType: 'WORD_LIST',
      items: [
        { id: 'an1', word: 'Quả táo', clue: 'Loại quả màu đỏ hoặc xanh, giòn ngọt' },
        { id: 'an2', word: 'Mặt trời', clue: 'Ngôi sao chiếu sáng ban ngày cho Trái Đất' },
        { id: 'an3', word: 'Cầu vồng', clue: 'Dải bảy màu xuất hiện sau cơn mưa' },
        { id: 'an4', word: 'Hoa sen', clue: 'Loài hoa nở trong đầm, biểu tượng thanh cao' },
      ],
    },
  }),
  makeActivity({
    index: 35,
    owner: 'standard',
    title: 'Classroom Objects Spelling Anagram',
    instruction: 'Unscramble the letters to spell each classroom object.',
    defaultTemplateKey: 'anagram',
    defaultVisualStyleKey: 'classic',
    locale: 'en',
    likeCount: 163,
    playCount: 820,
    tagSlugs: ['tieu-hoc', 'lop-2', 'tieng-anh-esl', 'tu-vung'],
    content: {
      schemaType: 'WORD_LIST',
      items: [
        { id: 'co1', word: 'pencil', clue: 'Used for writing and erasing easily' },
        { id: 'co2', word: 'ruler', clue: 'Measures length in centimeters' },
        { id: 'co3', word: 'eraser', clue: 'Removes pencil marks from paper' },
        { id: 'co4', word: 'notebook', clue: 'Pages bound together for class notes' },
      ],
    },
  }),
  makeActivity({
    index: 36,
    owner: 'pro',
    title: 'Đảo chữ danh nhân & sự kiện Lịch sử',
    instruction: 'Ghép chữ cái thành tên nhân vật hoặc địa danh lịch sử.',
    defaultTemplateKey: 'anagram',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 137,
    playCount: 640,
    tagSlugs: ['thcs', 'thpt', 'lich-su'],
    content: {
      schemaType: 'WORD_LIST',
      items: [
        { id: 'hl1', word: 'Bạch Đằng', clue: 'Dòng sông gắn liền với chiến thắng cọc gỗ' },
        { id: 'hl2', word: 'Thăng Long', clue: 'Tên kinh đô do Lý Công Uẩn đặt năm 1010' },
        { id: 'hl3', word: 'Điện Biên', clue: 'Chiến thắng lừng lẫy năm châu năm 1954' },
      ],
    },
  }),

  // ── 11. GAMESHOW QUIZ (3 activities) ────────────────────────────────────────
  makeActivity({
    index: 37,
    owner: 'pro',
    title: 'Đố vui truyền hình: Khám phá Đại dương',
    instruction: 'Dùng trợ giúp 50:50 và 2x thông minh để giành điểm cao nhất!',
    defaultTemplateKey: 'gameshow-quiz',
    defaultVisualStyleKey: 'underwater',
    locale: 'vi',
    likeCount: 298,
    playCount: 1790,
    tagSlugs: ['tieu-hoc', 'lop-5', 'khoa-hoc', 'dong-vat', 'thien-nhien'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('gs1', 'Loài động vật lớn nhất từng sống trên Trái Đất sống ở đại dương là gì?', 'Cá voi xanh', ['Cá mập trắng', 'Bạch tuộc khổng lồ', 'Rùa da']),
        qItem('gs2', 'Đại dương nào có diện tích lớn nhất hành tinh?', 'Thái Bình Dương', ['Đại Tây Dương', 'Ấn Độ Dương', 'Bắc Băng Dương']),
        qItem('gs3', 'Sinh vật biển nào thở bằng phổi thay vì mang?', 'Cá heo', ['Cá ngừ', 'Cá kiếm', 'Cá đuối']),
        qItem('gs4', 'Rạn san hô lớn nhất thế giới nằm ở quốc gia nào?', 'Úc', ['Nhật Bản', 'Brazil', 'Na Uy']),
      ],
    },
  }),
  makeActivity({
    index: 38,
    owner: 'standard',
    title: 'English Grammar Showdown',
    instruction: 'Beat the countdown clock and use lifelines wisely!',
    defaultTemplateKey: 'gameshow-quiz',
    defaultVisualStyleKey: 'clouds',
    locale: 'en',
    likeCount: 210,
    playCount: 1140,
    tagSlugs: ['thcs', 'tieng-anh-esl', 'ngu-phap'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('eg1', 'Choose the correct past tense: "Yesterday we ___ to the museum."', 'went', ['go', 'gone', 'going']),
        qItem('eg2', 'Which sentence uses the comparative correctly?', 'This river is wider than that stream.', ['This river is more wide than that stream.', 'This river is widest than that stream.', 'This river is wide than that stream.']),
        qItem('eg3', 'Complete: "If it rains tomorrow, we ___ stay indoors."', 'will', ['would', 'were', 'did']),
        qItem('eg4', 'Choose the right article: "She adopted ___ honest guide dog."', 'an', ['a', 'the', 'no article']),
      ],
    },
  }),
  makeActivity({
    index: 39,
    owner: 'pro',
    title: 'Gameshow Toán học: Phân số & Tỉ số phần trăm',
    instruction: 'Chọn đáp án chính xác trong thời gian nhanh nhất.',
    defaultTemplateKey: 'gameshow-quiz',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 179,
    playCount: 920,
    tagSlugs: ['tieu-hoc', 'lop-5', 'toan-hoc', 'phep-tinh'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('gm1', 'Phân số 3/4 viết dưới dạng tỉ số phần trăm là bao nhiêu?', '75%', ['25%', '50%', '80%']),
        qItem('gm2', '20% của 150 là bao nhiêu?', '30', ['15', '25', '35']),
        qItem('gm3', 'Phân số nào lớn hơn 1/2?', '5/8', ['2/5', '3/8', '1/3']),
        qItem('gm4', '1/5 + 2/5 bằng bao nhiêu?', '3/5', ['3/10', '2/5', '4/5']),
      ],
    },
  }),

  // ── 12. OPEN THE BOX (3 activities) ─────────────────────────────────────────
  makeActivity({
    index: 40,
    owner: 'pro',
    title: 'Hộp bí mật: Câu đố trí tuệ lớp học',
    instruction: 'Chạm mở từng hộp số bí mật và giải câu đố bên trong.',
    defaultTemplateKey: 'open-the-box',
    defaultVisualStyleKey: 'clouds',
    locale: 'vi',
    likeCount: 254,
    playCount: 1470,
    tagSlugs: ['tieu-hoc', 'lop-3', 'tieng-viet'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('ob1', 'Cái gì càng lau lại càng ướt?', 'Cái khăn lau', ['Cái bàn', 'Quyển vở', 'Cây bút']),
        qItem('ob2', 'Cây gì không có lá, không có hoa nhưng biết chỉ giờ?', 'Kim đồng hồ', ['Cây bàng', 'Cây thông', 'Cây thước']),
        qItem('ob3', 'Con gì sáng đi 4 chân, trưa đi 2 chân, tối đi 3 chân?', 'Con người', ['Con mèo', 'Con rùa', 'Con chim']),
        qItem('ob4', 'Tháng nào ngắn nhất trong năm?', 'Tháng Hai', ['Tháng Một', 'Tháng Tư', 'Tháng Mười']),
      ],
    },
  }),
  makeActivity({
    index: 41,
    owner: 'standard',
    title: 'Mystery Box: Science Warm-up',
    instruction: 'Open each numbered box to reveal a science question.',
    defaultTemplateKey: 'open-the-box',
    defaultVisualStyleKey: 'underwater',
    locale: 'en',
    likeCount: 148,
    playCount: 770,
    tagSlugs: ['tieu-hoc', 'lop-5', 'khoa-hoc'],
    content: {
      schemaType: 'QUESTION_SET',
      items: [
        qItem('sb1', 'Which gas do plants absorb during photosynthesis?', 'Carbon dioxide', ['Nitrogen', 'Helium', 'Argon']),
        qItem('sb2', 'What force keeps planets orbiting around the Sun?', 'Gravity', ['Friction', 'Magnetism', 'Buoyancy']),
        qItem('sb3', 'Which organ pumps blood throughout the human body?', 'Heart', ['Lungs', 'Stomach', 'Kidney']),
        qItem('sb4', 'How many states of matter are commonly taught first (solid, liquid, ...)?', 'Gas', ['Plasma only', 'Crystal', 'Vapor only']),
      ],
    },
  }),
  makeActivity({
    index: 42,
    owner: 'pro',
    title: 'Mở hộp từ vựng Chủ đề Âm nhạc & Nhịp điệu',
    instruction: 'Mở các hộp bất ngờ để ôn thuật ngữ âm nhạc cơ bản.',
    defaultTemplateKey: 'open-the-box',
    defaultVisualStyleKey: 'classic',
    locale: 'vi',
    likeCount: 119,
    playCount: 560,
    tagSlugs: ['tieu-hoc', 'thcs', 'am-nhac', 'tu-vung'],
    content: {
      schemaType: 'PAIR_SET',
      items: [
        pair('mb1', 'Nốt Đen (Quarter note)', '1 phách'),
        pair('mb2', 'Nốt Trắng (Half note)', '2 phách'),
        pair('mb3', 'Nốt Tròn (Whole note)', '4 phách'),
        pair('mb4', 'Khóa Sol', 'Đặt ở dòng kẻ thứ 2 trên khuông nhạc'),
      ],
    },
  }),
] as const;

export const SAMPLE_ASSIGNMENT_IDS = {
  demo1: '40000000-0000-4000-8000-000000000001',
  demo2: '40000000-0000-4000-8000-000000000002',
} as const;

export const SAMPLE_ASSIGNMENTS: readonly SampleAssignment[] = [
  {
    id: SAMPLE_ASSIGNMENT_IDS.demo1,
    activityId: activityId(1),
    teacherId: SAMPLE_TEACHER_IDS.pro,
    accessCode: 'DEMO1001',
    title: 'Class 3A — Prepositions IN, ON, UNDER',
    templateKey: 'quiz',
    visualStyleKey: 'clouds',
    fontKey: 'default',
    lockedSettings: {
      ...DEFAULT_ACTIVITY_SETTINGS,
      timerMode: 'count_up',
      showAnswersAtEnd: true,
      shuffleQuestions: false,
    },
    registrationMode: 'enter_name',
    deadlineAt: null,
    showAnswers: true,
    showLeaderboard: true,
    allowRestart: true,
    status: 'active',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: SAMPLE_ASSIGNMENT_IDS.demo2,
    activityId: activityId(2),
    teacherId: SAMPLE_TEACHER_IDS.standard,
    accessCode: 'DEMO1002',
    title: 'Lớp 3B — Luyện Bảng cửu chương 6 & 7',
    templateKey: 'quiz',
    visualStyleKey: 'classic',
    fontKey: 'primary',
    lockedSettings: {
      ...DEFAULT_ACTIVITY_SETTINGS,
      timerMode: 'count_up',
      showAnswersAtEnd: true,
    },
    registrationMode: 'anonymous',
    deadlineAt: null,
    showAnswers: true,
    showLeaderboard: true,
    allowRestart: true,
    status: 'active',
    createdAt: '2026-12-02T09:00:00.000Z',
  },
] as const;

function makeSubmission(
  idx: number,
  assignmentId: string,
  studentName: string,
  score: number,
  maxScore: number,
  durationMs: number,
  answers: readonly { id: string; prompt: string; expected: string; actual: string; ok: boolean; ms: number }[]
): SampleSubmission {
  return {
    id: `50000000-0000-4000-8000-${idx.toString().padStart(12, '0')}`,
    assignmentId,
    studentName,
    score,
    maxScore,
    durationMs,
    itemResponses: answers.map((a) => ({
      itemId: a.id,
      promptText: a.prompt,
      expectedText: a.expected,
      actualText: a.actual,
      isCorrect: a.ok,
      timeMs: a.ms,
    })),
    submittedAt: `2026-12-06T10:${String(idx * 4).padStart(2, '0')}:00.000Z`,
  };
}

export const SAMPLE_SUBMISSIONS: readonly SampleSubmission[] = [
  makeSubmission(1, SAMPLE_ASSIGNMENT_IDS.demo1, 'Nguyễn Gia Bảo', 5, 5, 28400, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'on', ok: true, ms: 5100 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'in', ok: true, ms: 4900 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'under', ok: true, ms: 5800 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'above', ok: true, ms: 6200 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 6400 },
  ]),
  makeSubmission(2, SAMPLE_ASSIGNMENT_IDS.demo1, 'Trần Khánh Linh', 5, 5, 31200, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'on', ok: true, ms: 6000 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'in', ok: true, ms: 5500 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'under', ok: true, ms: 6500 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'above', ok: true, ms: 6800 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 6400 },
  ]),
  makeSubmission(3, SAMPLE_ASSIGNMENT_IDS.demo1, 'Lê Hoàng Nam', 4, 5, 35600, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'on', ok: true, ms: 6400 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'in', ok: true, ms: 7100 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'under', ok: true, ms: 7200 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'under', ok: false, ms: 7900 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 7000 },
  ]),
  makeSubmission(4, SAMPLE_ASSIGNMENT_IDS.demo1, 'Phạm Thảo Vy', 4, 5, 39800, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'on', ok: true, ms: 7500 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'in', ok: true, ms: 7800 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'in', ok: false, ms: 8900 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'above', ok: true, ms: 8100 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 7500 },
  ]),
  makeSubmission(5, SAMPLE_ASSIGNMENT_IDS.demo1, 'Đỗ Minh Khang', 3, 5, 44100, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'on', ok: true, ms: 8200 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'under', ok: false, ms: 9400 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'under', ok: true, ms: 8500 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'inside', ok: false, ms: 9200 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 8800 },
  ]),
  makeSubmission(6, SAMPLE_ASSIGNMENT_IDS.demo1, 'Vũ Ngọc Hân', 5, 5, 26900, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'on', ok: true, ms: 4900 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'in', ok: true, ms: 5200 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'under', ok: true, ms: 5600 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'above', ok: true, ms: 5700 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 5500 },
  ]),
  makeSubmission(7, SAMPLE_ASSIGNMENT_IDS.demo1, 'Bùi Tuấn Kiệt', 2, 5, 51300, [
    { id: 'q1', prompt: 'The red notebook is ___ the wooden desk.', expected: 'on', actual: 'under', ok: false, ms: 10200 },
    { id: 'q2', prompt: 'The pencils are kept ___ the pencil case.', expected: 'in', actual: 'in', ok: true, ms: 9800 },
    { id: 'q3', prompt: 'The sleeping cat is hiding ___ the chair.', expected: 'under', actual: 'on', ok: false, ms: 10900 },
    { id: 'q4', prompt: 'Our school clock hangs ___ the whiteboard.', expected: 'above', actual: 'between', ok: false, ms: 10500 },
    { id: 'q5', prompt: 'Lan sits right ___ Minh and Hoa.', expected: 'between', actual: 'between', ok: true, ms: 9900 },
  ]),
  makeSubmission(8, SAMPLE_ASSIGNMENT_IDS.demo2, 'Anonymous', 5, 5, 24500, [
    { id: 'm1', prompt: '6 × 4 = ?', expected: '24', actual: '24', ok: true, ms: 4500 },
    { id: 'm2', prompt: '7 × 5 = ?', expected: '35', actual: '35', ok: true, ms: 4800 },
    { id: 'm3', prompt: '6 × 8 = ?', expected: '48', actual: '48', ok: true, ms: 5100 },
    { id: 'm4', prompt: '7 × 9 = ?', expected: '63', actual: '63', ok: true, ms: 5200 },
    { id: 'm5', prompt: '7 × 7 = ?', expected: '49', actual: '49', ok: true, ms: 4900 },
  ]),
  makeSubmission(9, SAMPLE_ASSIGNMENT_IDS.demo2, 'Anonymous', 4, 5, 29700, [
    { id: 'm1', prompt: '6 × 4 = ?', expected: '24', actual: '24', ok: true, ms: 5200 },
    { id: 'm2', prompt: '7 × 5 = ?', expected: '35', actual: '35', ok: true, ms: 5600 },
    { id: 'm3', prompt: '6 × 8 = ?', expected: '48', actual: '42', ok: false, ms: 6800 },
    { id: 'm4', prompt: '7 × 9 = ?', expected: '63', actual: '63', ok: true, ms: 6100 },
    { id: 'm5', prompt: '7 × 7 = ?', expected: '49', actual: '49', ok: true, ms: 6000 },
  ]),
  makeSubmission(10, SAMPLE_ASSIGNMENT_IDS.demo2, 'Anonymous', 3, 5, 36400, [
    { id: 'm1', prompt: '6 × 4 = ?', expected: '24', actual: '24', ok: true, ms: 6400 },
    { id: 'm2', prompt: '7 × 5 = ?', expected: '35', actual: '30', ok: false, ms: 7900 },
    { id: 'm3', prompt: '6 × 8 = ?', expected: '48', actual: '48', ok: true, ms: 7100 },
    { id: 'm4', prompt: '7 × 9 = ?', expected: '63', actual: '56', ok: false, ms: 7800 },
    { id: 'm5', prompt: '7 × 7 = ?', expected: '49', actual: '49', ok: true, ms: 7200 },
  ]),
  makeSubmission(11, SAMPLE_ASSIGNMENT_IDS.demo2, 'Anonymous', 5, 5, 22100, [
    { id: 'm1', prompt: '6 × 4 = ?', expected: '24', actual: '24', ok: true, ms: 4100 },
    { id: 'm2', prompt: '7 × 5 = ?', expected: '35', actual: '35', ok: true, ms: 4400 },
    { id: 'm3', prompt: '6 × 8 = ?', expected: '48', actual: '48', ok: true, ms: 4500 },
    { id: 'm4', prompt: '7 × 9 = ?', expected: '63', actual: '63', ok: true, ms: 4600 },
    { id: 'm5', prompt: '7 × 7 = ?', expected: '49', actual: '49', ok: true, ms: 4500 },
  ]),
  makeSubmission(12, SAMPLE_ASSIGNMENT_IDS.demo2, 'Anonymous', 4, 5, 33100, [
    { id: 'm1', prompt: '6 × 4 = ?', expected: '24', actual: '24', ok: true, ms: 5900 },
    { id: 'm2', prompt: '7 × 5 = ?', expected: '35', actual: '35', ok: true, ms: 6200 },
    { id: 'm3', prompt: '6 × 8 = ?', expected: '48', actual: '48', ok: true, ms: 6500 },
    { id: 'm4', prompt: '7 × 9 = ?', expected: '63', actual: '63', ok: true, ms: 6900 },
    { id: 'm5', prompt: '7 × 7 = ?', expected: '49', actual: '48', ok: false, ms: 7600 },
  ]),
] as const;

export function getPublicSampleActivities(): readonly SampleActivity[] {
  return SAMPLE_ACTIVITIES.filter((a) => a.visibility === 'public');
}

export function getSampleActivityById(id: string): SampleActivity | undefined {
  return SAMPLE_ACTIVITIES.find((a) => a.id === id);
}

export function getSampleTeacherById(id: string): SampleTeacher | undefined {
  return SAMPLE_TEACHERS.find((t) => t.id === id);
}

export function getSampleAssignmentByCode(code: string): SampleAssignment | undefined {
  const normalized = code.trim().toUpperCase();
  return SAMPLE_ASSIGNMENTS.find((a) => a.accessCode === normalized);
}

export function getSampleLeaderboardForActivity(activityIdValue: string): readonly SampleSubmission[] {
  const assignmentIds = new Set(
    SAMPLE_ASSIGNMENTS.filter((a) => a.activityId === activityIdValue && a.showLeaderboard).map(
      (a) => a.id
    )
  );
  if (assignmentIds.size === 0) {
    return [];
  }
  return SAMPLE_SUBMISSIONS.filter((s) => assignmentIds.has(s.assignmentId)).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.durationMs - b.durationMs;
  });
}
