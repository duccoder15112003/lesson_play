-- 0001_extensions_and_references.sql
-- Idempotent extensions and reference catalog tables (templates, visual_styles).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE IF NOT EXISTS public.templates (
  key text PRIMARY KEY,
  name_en text NOT NULL,
  name_vi text NOT NULL,
  tier_required text NOT NULL CHECK (tier_required IN ('basic', 'pro')),
  category text NOT NULL,
  supported_schemas text[] NOT NULL,
  supports_assignment boolean NOT NULL DEFAULT true,
  supports_printable boolean NOT NULL DEFAULT true,
  supports_leaderboard boolean NOT NULL DEFAULT true,
  min_items integer NOT NULL DEFAULT 2,
  constraints_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.visual_styles (
  key text PRIMARY KEY,
  name_en text NOT NULL,
  name_vi text NOT NULL,
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0
);

-- Seed all 34 templates (12 Standard + 22 Pro) idempotently
INSERT INTO public.templates (
  key,
  name_en,
  name_vi,
  tier_required,
  category,
  supported_schemas,
  supports_assignment,
  supports_printable,
  supports_leaderboard,
  min_items,
  constraints_json,
  sort_order
)
VALUES
  -- 12 Standard Templates (tier_required = 'basic')
  ('match-up', 'Match up', 'Nối cặp', 'basic', 'matching', ARRAY['PAIR_SET','QUESTION_SET','GROUP_SET','WORD_LIST'], true, true, true, 2, '{}'::jsonb, 1),
  ('quiz', 'Quiz', 'Trắc nghiệm', 'basic', 'quiz', ARRAY['QUESTION_SET','PAIR_SET','GROUP_SET'], true, true, true, 1, '{}'::jsonb, 2),
  ('flash-cards', 'Flash cards', 'Thẻ ghi nhớ', 'basic', 'cards_classroom', ARRAY['PAIR_SET','ITEM_LIST','QUESTION_SET','GROUP_SET','CLOZE_TEXT','SENTENCE_LIST','WORD_LIST'], false, true, false, 1, '{}'::jsonb, 3),
  ('speaking-cards', 'Speaking cards', 'Thẻ luyện nói', 'basic', 'cards_classroom', ARRAY['ITEM_LIST','PAIR_SET','QUESTION_SET','GROUP_SET','SENTENCE_LIST','WORD_LIST'], false, true, false, 1, '{}'::jsonb, 4),
  ('group-sort', 'Group sort', 'Phân loại nhóm', 'basic', 'sorting', ARRAY['GROUP_SET'], true, true, true, 2, '{}'::jsonb, 5),
  ('complete-the-sentence', 'Complete the sentence', 'Điền vào chỗ trống', 'basic', 'word_language', ARRAY['CLOZE_TEXT'], true, true, true, 1, '{}'::jsonb, 6),
  ('spin-the-wheel', 'Spin the wheel', 'Vòng quay may mắn', 'basic', 'cards_classroom', ARRAY['ITEM_LIST','PAIR_SET','QUESTION_SET','GROUP_SET','SENTENCE_LIST','WORD_LIST'], false, false, false, 2, '{}'::jsonb, 7),
  ('unjumble', 'Unjumble', 'Sắp xếp câu', 'basic', 'word_language', ARRAY['SENTENCE_LIST','CLOZE_TEXT'], true, true, true, 1, '{}'::jsonb, 8),
  ('find-the-match', 'Find the match', 'Tìm cặp đúng', 'basic', 'matching', ARRAY['PAIR_SET','QUESTION_SET'], true, true, true, 2, '{}'::jsonb, 9),
  ('anagram', 'Anagram', 'Đảo chữ', 'basic', 'word_language', ARRAY['WORD_LIST','PAIR_SET','QUESTION_SET'], true, true, true, 1, '{}'::jsonb, 10),
  ('gameshow-quiz', 'Gameshow quiz', 'Đố vui truyền hình', 'basic', 'quiz', ARRAY['QUESTION_SET','PAIR_SET'], true, true, true, 1, '{}'::jsonb, 11),
  ('open-the-box', 'Open the box', 'Mở hộp bí mật', 'basic', 'cards_classroom', ARRAY['ITEM_LIST','QUESTION_SET','PAIR_SET'], true, false, true, 2, '{}'::jsonb, 12),

  -- 22 Pro Templates (tier_required = 'pro')
  ('type-the-answer', 'Type the answer', 'Nhập đáp án', 'pro', 'quiz', ARRAY['PAIR_SET','QUESTION_SET'], true, true, true, 2, '{}'::jsonb, 13),
  ('spell-the-word', 'Spell the word', 'Đánh vần từ', 'pro', 'word_language', ARRAY['WORD_LIST','PAIR_SET'], true, true, true, 2, '{}'::jsonb, 14),
  ('image-quiz', 'Image quiz', 'Trắc nghiệm hình ảnh', 'pro', 'quiz', ARRAY['QUESTION_SET'], true, false, true, 2, '{}'::jsonb, 15),
  ('true-or-false', 'True or false', 'Đúng hay sai', 'pro', 'quiz', ARRAY['QUESTION_SET','PAIR_SET'], true, true, true, 3, '{}'::jsonb, 16),
  ('hangman', 'Hangman', 'Đoán chữ treo cổ', 'pro', 'word_language', ARRAY['WORD_LIST','PAIR_SET'], true, true, true, 2, '{}'::jsonb, 17),
  ('crossword', 'Crossword', 'Ô chữ', 'pro', 'word_language', ARRAY['WORD_LIST','PAIR_SET'], true, true, true, 3, '{}'::jsonb, 18),
  ('wordsearch', 'Wordsearch', 'Tìm từ ẩn', 'pro', 'word_language', ARRAY['WORD_LIST','PAIR_SET'], true, true, true, 3, '{}'::jsonb, 19),
  ('win-or-lose-quiz', 'Win or lose quiz', 'Đố vui đặt cược', 'pro', 'quiz', ARRAY['QUESTION_SET'], true, false, true, 3, '{}'::jsonb, 20),
  ('maze-chase', 'Maze chase', 'Mê cung rượt đuổi', 'pro', 'arcade', ARRAY['QUESTION_SET'], true, false, true, 3, '{}'::jsonb, 21),
  ('airplane', 'Airplane', 'Phi cơ đáp án', 'pro', 'arcade', ARRAY['QUESTION_SET'], true, false, true, 3, '{}'::jsonb, 22),
  ('balloon-pop', 'Balloon pop', 'Bắn bóng bay', 'pro', 'arcade', ARRAY['PAIR_SET','GROUP_SET'], true, false, true, 3, '{}'::jsonb, 23),
  ('whack-a-mole', 'Whack-a-mole', 'Đập chuột đáp án', 'pro', 'arcade', ARRAY['GROUP_SET','QUESTION_SET'], true, false, true, 5, '{}'::jsonb, 24),
  ('flying-fruit', 'Flying fruit', 'Chém hoa quả đáp án', 'pro', 'arcade', ARRAY['QUESTION_SET'], true, false, true, 3, '{}'::jsonb, 25),
  ('matching-pairs', 'Matching pairs', 'Lật cặp giống nhau', 'pro', 'matching', ARRAY['PAIR_SET','ITEM_LIST'], true, true, true, 3, '{}'::jsonb, 26),
  ('labelled-diagram', 'Labelled diagram', 'Gắn nhãn sơ đồ', 'pro', 'matching', ARRAY['PAIR_SET'], true, true, true, 2, '{}'::jsonb, 27),
  ('flip-tiles', 'Flip tiles', 'Lật ô hai mặt', 'pro', 'cards_classroom', ARRAY['PAIR_SET','ITEM_LIST'], false, true, false, 2, '{}'::jsonb, 28),
  ('watch-and-memorize', 'Watch and memorize', 'Quan sát và ghi nhớ', 'pro', 'cards_classroom', ARRAY['ITEM_LIST','PAIR_SET'], true, false, true, 3, '{}'::jsonb, 29),
  ('pair-or-no-pair', 'Pair or No Pair', 'Đúng cặp hay không', 'pro', 'matching', ARRAY['PAIR_SET'], true, false, true, 3, '{}'::jsonb, 30),
  ('speed-sorting', 'Speed sorting', 'Phân loại tốc độ', 'pro', 'sorting', ARRAY['GROUP_SET'], true, false, true, 2, '{}'::jsonb, 31),
  ('rank-order', 'Rank order', 'Xếp thứ tự', 'pro', 'sorting', ARRAY['ITEM_LIST','SENTENCE_LIST'], true, true, true, 3, '{}'::jsonb, 32),
  ('word-magnets', 'Word magnets', 'Nam châm ghép từ', 'pro', 'word_language', ARRAY['SENTENCE_LIST','WORD_LIST'], false, true, false, 1, '{}'::jsonb, 33),
  ('maths-generator', 'Maths generator', 'Trình tạo bài toán', 'pro', 'generator', ARRAY['QUESTION_SET','PAIR_SET'], true, true, true, 2, '{}'::jsonb, 34)
ON CONFLICT (key) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_vi = EXCLUDED.name_vi,
  tier_required = EXCLUDED.tier_required,
  category = EXCLUDED.category,
  supported_schemas = EXCLUDED.supported_schemas,
  supports_assignment = EXCLUDED.supports_assignment,
  supports_printable = EXCLUDED.supports_printable,
  supports_leaderboard = EXCLUDED.supports_leaderboard,
  min_items = EXCLUDED.min_items,
  constraints_json = EXCLUDED.constraints_json,
  sort_order = EXCLUDED.sort_order;

-- Seed all 3 visual styles idempotently
INSERT INTO public.visual_styles (key, name_en, name_vi, config_json, sort_order)
VALUES
  ('classic', 'Classic', 'Cổ điển', '{"surface":"#F8FAFC","accent":"#03ABF2","radiusPx":4}'::jsonb, 1),
  ('clouds', 'Clouds', 'Mây trời', '{"gradientStart":"#BAE6FD","gradientEnd":"#E0F2FE","radiusPx":16}'::jsonb, 2),
  ('underwater', 'Underwater', 'Đại dương', '{"gradientStart":"#0E7490","gradientEnd":"#164E63","radiusPx":12}'::jsonb, 3)
ON CONFLICT (key) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_vi = EXCLUDED.name_vi,
  config_json = EXCLUDED.config_json,
  sort_order = EXCLUDED.sort_order;
