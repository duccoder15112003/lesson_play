import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import enCommon from '../../../../messages/en/common.json';
import enEditor from '../../../../messages/en/editor.json';
import { ActivityEditor } from '../ActivityEditor';
import { TemplatePicker } from '../TemplatePicker';

const mockPush = vi.fn();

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
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider
      locale="en"
      messages={{ common: enCommon, editor: enEditor }}
    >
      {ui}
    </NextIntlClientProvider>
  );
}

beforeEach(() => {
  mockPush.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('TemplatePicker', () => {
  it('renders the 12 playable templates, hides unimplemented Pro templates, and filters by search', () => {
    const onSelectTemplate = vi.fn();
    const onOpenAiModal = vi.fn();
    const onRequireUpgrade = vi.fn();

    renderWithIntl(
      <TemplatePicker
        planTier="basic"
        onSelectTemplate={onSelectTemplate}
        onOpenAiModal={onOpenAiModal}
        onRequireUpgrade={onRequireUpgrade}
      />
    );

    expect(screen.getByText('Standard (12)')).toBeInTheDocument();
    expect(screen.queryByTestId('template-card-maze-chase')).not.toBeInTheDocument();

    // Selecting a template succeeds directly without upgrade prompts
    fireEvent.click(screen.getByTestId('template-card-quiz'));
    expect(onSelectTemplate).toHaveBeenCalledWith('quiz');
    expect(onRequireUpgrade).not.toHaveBeenCalled();

    // Search narrows down visible templates
    fireEvent.change(screen.getByTestId('template-search-input'), {
      target: { value: 'anagram' },
    });
    expect(screen.getByTestId('template-card-anagram')).toBeInTheDocument();
    expect(screen.queryByTestId('template-card-quiz')).not.toBeInTheDocument();
  });
});

describe('ActivityEditor', () => {
  it('supports Move Up, Move Down, Duplicate, Delete, unlimited creation, and Done submission redirect', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        id: 'act-new-123',
        slug: 'my-vocab-pairs',
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <ActivityEditor
        mode="create"
        planTier="basic"
        currentActivityCount={2}
        templateKey="match-up"
        initialTitle="My Vocab Pairs"
        initialContent={{
          schemaType: 'PAIR_SET',
          items: [
            { id: 'p-1', left: { text: 'Alpha' }, right: { text: 'First' } },
            { id: 'p-2', left: { text: 'Beta' }, right: { text: 'Second' } },
            { id: 'p-3', left: { text: 'Gamma' }, right: { text: 'Third' } },
          ],
        }}
        onOpenAiModal={vi.fn()}
        onRequireUpgrade={vi.fn()}
      />
    );

    // No Basic quota banner shown
    expect(screen.queryByTestId('basic-quota-banner')).not.toBeInTheDocument();

    // Move item #1 ("Alpha") down to #2
    fireEvent.click(screen.getByTestId('item-move-down-0'));
    const leftInputsAfterMoveDown = screen.getAllByPlaceholderText(
      enEditor.editor.fields.leftPlaceholder
    ) as HTMLInputElement[];
    expect(leftInputsAfterMoveDown[0]?.value).toBe('Beta');
    expect(leftInputsAfterMoveDown[1]?.value).toBe('Alpha');

    // Move item #2 ("Alpha") back up to #1
    fireEvent.click(screen.getByTestId('item-move-up-1'));
    const leftInputsAfterMoveUp = screen.getAllByPlaceholderText(
      enEditor.editor.fields.leftPlaceholder
    ) as HTMLInputElement[];
    expect(leftInputsAfterMoveUp[0]?.value).toBe('Alpha');

    // Duplicate item #1
    fireEvent.click(screen.getByTestId('item-duplicate-0'));
    const leftInputsAfterDup = screen.getAllByPlaceholderText(
      enEditor.editor.fields.leftPlaceholder
    ) as HTMLInputElement[];
    expect(leftInputsAfterDup).toHaveLength(4);
    expect(leftInputsAfterDup[1]?.value).toBe('Alpha');

    // Delete duplicated item #2
    fireEvent.click(screen.getByTestId('item-delete-1'));
    const leftInputsAfterDelete = screen.getAllByPlaceholderText(
      enEditor.editor.fields.leftPlaceholder
    ) as HTMLInputElement[];
    expect(leftInputsAfterDelete).toHaveLength(3);

    // Submit via Done button
    fireEvent.click(screen.getByTestId('editor-done-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/v1/activities',
        expect.objectContaining({ method: 'POST' })
      );
      expect(mockPush).toHaveBeenCalledWith(
        '/resource/act-new-123/my-vocab-pairs'
      );
    });
  });

  it('allows creating even when user already has 3 or more activities', () => {
    renderWithIntl(
      <ActivityEditor
        mode="create"
        planTier="basic"
        currentActivityCount={10}
        templateKey="quiz"
        initialTitle="Unlimited Quiz"
        initialContent={{
          schemaType: 'QUESTION_SET',
          items: [
            {
              id: 'q-1',
              prompt: { text: '2 + 2?' },
              options: [
                { id: 'o-1', text: '4', isCorrect: true },
                { id: 'o-2', text: '5', isCorrect: false },
              ],
            },
          ],
        }}
        onOpenAiModal={vi.fn()}
        onRequireUpgrade={vi.fn()}
      />
    );

    expect(screen.queryByTestId('basic-quota-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('editor-done-btn')).not.toBeDisabled();
  });
});
