import * as React from 'react';
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import enCommon from '../../../../messages/en/common.json';
import enPlayer from '../../../../messages/en/player.json';
import type { ActivityDto } from '@/features/activities/service';
import type { StandardTemplateKey } from '@/features/templates/registry';
import {
  DEFAULT_ACTIVITY_SETTINGS,
  type ContentJSON,
} from '@/features/templates/schemas';
import { PrintableSheet } from '../PrintableSheet';

vi.mock('@/i18n/routing', () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider
      locale="en"
      messages={{ common: enCommon, player: enPlayer }}
    >
      {ui}
    </NextIntlClientProvider>
  );
}

function makeActivity(
  templateKey: StandardTemplateKey,
  content: ContentJSON
): ActivityDto {
  return {
    id: `act-${templateKey}`,
    ownerId: 'owner-1',
    folderId: null,
    forkedFromId: null,
    title: `Printable ${templateKey}`,
    slug: `printable-${templateKey}`,
    instruction: 'Follow worksheet instructions.',
    schemaType: content.schemaType,
    content,
    defaultTemplateKey: templateKey,
    defaultVisualStyleKey: 'classic',
    fontKey: 'default',
    settings: { ...DEFAULT_ACTIVITY_SETTINGS },
    visibility: 'public',
    locale: 'en',
    likeCount: 0,
    playCount: 0,
    tags: [],
    author: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

const QUESTION_CONTENT: ContentJSON = {
  schemaType: 'QUESTION_SET',
  items: [
    {
      id: 'q1',
      prompt: { text: '2 + 2 = ?' },
      options: [
        { id: 'q1-a', text: '4', isCorrect: true },
        { id: 'q1-b', text: '5', isCorrect: false },
      ],
    },
  ],
};

const PAIR_CONTENT: ContentJSON = {
  schemaType: 'PAIR_SET',
  items: [
    { id: 'p1', left: { text: 'Cat' }, right: { text: 'Con mèo' } },
    { id: 'p2', left: { text: 'Dog' }, right: { text: 'Con chó' } },
  ],
};

const ITEM_CONTENT: ContentJSON = {
  schemaType: 'ITEM_LIST',
  items: [
    { id: 'i1', prompt: { text: 'Talk about your hobby' }, detail: 'Use 3 sentences' },
    { id: 'i2', prompt: { text: 'Describe your school' }, detail: 'Mention favorite class' },
  ],
};

const GROUP_CONTENT: ContentJSON = {
  schemaType: 'GROUP_SET',
  groups: [
    { id: 'g1', name: 'Fruits', items: [{ text: 'Apple' }] },
    { id: 'g2', name: 'Animals', items: [{ text: 'Tiger' }] },
  ],
};

const CLOZE_CONTENT: ContentJSON = {
  schemaType: 'CLOZE_TEXT',
  items: [
    {
      id: 'c1',
      template: 'The cat sits {{under}} the chair.',
      distractors: ['above'],
    },
  ],
};

const SENTENCE_CONTENT: ContentJSON = {
  schemaType: 'SENTENCE_LIST',
  items: [{ id: 's1', sentence: 'We love learning math' }],
};

const WORD_CONTENT: ContentJSON = {
  schemaType: 'WORD_LIST',
  items: [{ id: 'w1', word: 'Quả táo', clue: 'Sweet fruit' }],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PrintableSheet', () => {
  it('allows Guest and Basic users to render printable worksheets directly without upsell gate', () => {
    const quizActivity = makeActivity('quiz', QUESTION_CONTENT);
    const { unmount } = renderWithIntl(
      <PrintableSheet activity={quizActivity} planTier="basic" />
    );
    expect(screen.queryByTestId('print-upsell-gate')).not.toBeInTheDocument();
    expect(screen.getByTestId('printable-sheet-canvas')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Back to activity/i })
    ).toHaveAttribute('href', `/resource/${quizActivity.id}/${quizActivity.slug}`);
    unmount();

    renderWithIntl(
      <PrintableSheet activity={quizActivity} planTier="guest" />
    );
    expect(screen.queryByTestId('print-upsell-gate')).not.toBeInTheDocument();
    expect(screen.getByTestId('printable-sheet-canvas')).toBeInTheDocument();
  });

  it('shows clear unsupported notice with LessonPlay header and Back link for spin-the-wheel and open-the-box', () => {
    const wheel = makeActivity('spin-the-wheel', ITEM_CONTENT);
    const { unmount } = renderWithIntl(
      <PrintableSheet activity={wheel} planTier="standard" />
    );
    expect(screen.getByTestId('print-unsupported-notice')).toBeInTheDocument();
    expect(screen.getByText('LessonPlay')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Back to activity/i })
    ).toHaveAttribute('href', `/resource/${wheel.id}/${wheel.slug}`);
    unmount();

    const box = makeActivity('open-the-box', ITEM_CONTENT);
    renderWithIntl(<PrintableSheet activity={box} planTier="pro" />);
    expect(screen.getByTestId('print-unsupported-notice')).toBeInTheDocument();
    expect(screen.getByText('LessonPlay')).toBeInTheDocument();
  });

  it('supports font switching, copies per page, answer key toggle, and window.print()', () => {
    const printSpy = vi.fn();
    vi.stubGlobal('print', printSpy);

    const quiz = makeActivity('quiz', QUESTION_CONTENT);
    renderWithIntl(<PrintableSheet activity={quiz} planTier="standard" />);

    const canvas = screen.getByTestId('printable-sheet-canvas');
    expect(canvas).toHaveAttribute('data-font-key', 'default');
    expect(canvas).toHaveAttribute('data-copies', '1');
    expect(screen.getAllByTestId('print-answer-key')).toHaveLength(1);

    fireEvent.click(screen.getByTestId('print-font-primary'));
    expect(canvas).toHaveAttribute('data-font-key', 'primary');

    fireEvent.click(screen.getByTestId('print-copies-4'));
    expect(canvas).toHaveAttribute('data-copies', '4');
    expect(screen.getAllByTestId('print-answer-key')).toHaveLength(4);

    fireEvent.click(screen.getByTestId('print-answer-key-toggle'));
    expect(screen.queryByTestId('print-answer-key')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('print-trigger-btn'));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  const printableCases: readonly {
    templateKey: StandardTemplateKey;
    content: ContentJSON;
    expectedText: string;
  }[] = [
    { templateKey: 'match-up', content: PAIR_CONTENT, expectedText: 'Con mèo' },
    { templateKey: 'quiz', content: QUESTION_CONTENT, expectedText: '2 + 2 = ?' },
    { templateKey: 'flash-cards', content: PAIR_CONTENT, expectedText: 'Cat' },
    { templateKey: 'speaking-cards', content: ITEM_CONTENT, expectedText: 'Talk about your hobby' },
    { templateKey: 'group-sort', content: GROUP_CONTENT, expectedText: 'Fruits' },
    { templateKey: 'complete-the-sentence', content: CLOZE_CONTENT, expectedText: 'Word bank' },
    { templateKey: 'unjumble', content: SENTENCE_CONTENT, expectedText: 'We love learning math' },
    { templateKey: 'find-the-match', content: PAIR_CONTENT, expectedText: 'Dog' },
    { templateKey: 'anagram', content: WORD_CONTENT, expectedText: 'Sweet fruit' },
    { templateKey: 'gameshow-quiz', content: QUESTION_CONTENT, expectedText: '2 + 2 = ?' },
  ];

  it.each(printableCases)(
    'renders printable worksheet cleanly for $templateKey',
    ({ templateKey, content, expectedText }) => {
      const activity = makeActivity(templateKey, content);
      renderWithIntl(<PrintableSheet activity={activity} planTier="standard" />);
      expect(screen.getByTestId('printable-sheet-canvas')).toHaveTextContent(
        expectedText
      );
    }
  );
});