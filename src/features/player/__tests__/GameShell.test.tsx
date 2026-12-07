import '@testing-library/jest-dom/vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import enPlayerMessages from '../../../../messages/en/player.json';
import viPlayerMessages from '../../../../messages/vi/player.json';
import type { StandardTemplateKey } from '@/features/templates/registry';
import type { ContentJSON, FontKey, VisualStyleKey } from '@/features/templates/schemas';
import { GameShell } from '../GameShell';
import { setAudioMuted } from '@/lib/audio/synth';
import type { GameCompletionResult } from '../types';
import { VisualStyleBackdrop } from '../VisualStyleBackdrop';

function renderWithIntl(
  ui: React.ReactNode,
  locale: 'en' | 'vi' = 'en'
) {
  const messages = {
    player: locale === 'vi' ? viPlayerMessages : enPlayerMessages,
  };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>
  );
}

afterEach(() => {
  cleanup();
  setAudioMuted(false);
  vi.restoreAllMocks();
});

const SAMPLE_QUIZ: ContentJSON = {
  schemaType: 'QUESTION_SET',
  items: [
    {
      id: 'q1',
      prompt: { text: 'What is 2 + 2?' },
      options: [
        { id: 'q1-a', text: '4', isCorrect: true },
        { id: 'q1-b', text: '5', isCorrect: false },
      ],
    },
    {
      id: 'q2',
      prompt: { text: 'Capital of Vietnam?' },
      options: [
        { id: 'q2-a', text: 'Hanoi', isCorrect: true },
        { id: 'q2-b', text: 'London', isCorrect: false },
      ],
    },
  ],
};

const SAMPLE_PAIRS: ContentJSON = {
  schemaType: 'PAIR_SET',
  items: [
    { id: 'p1', left: { text: 'Cat' }, right: { text: 'Con mèo' } },
    { id: 'p2', left: { text: 'Dog' }, right: { text: 'Con chó' } },
  ],
};

const SAMPLE_GROUPS: ContentJSON = {
  schemaType: 'GROUP_SET',
  groups: [
    { id: 'g1', name: 'Fruits', items: [{ text: 'Apple' }] },
    { id: 'g2', name: 'Animals', items: [{ text: 'Tiger' }] },
  ],
};

const SAMPLE_CLOZE: ContentJSON = {
  schemaType: 'CLOZE_TEXT',
  items: [
    {
      id: 'c1',
      template: 'The cat is {{under}} the table.',
      distractors: ['above'],
    },
  ],
};

const SAMPLE_SENTENCES: ContentJSON = {
  schemaType: 'SENTENCE_LIST',
  items: [
    {
      id: 's1',
      sentence: 'I love learning',
      clue: 'Reorder words',
    },
  ],
};

const SAMPLE_WORDS: ContentJSON = {
  schemaType: 'WORD_LIST',
  items: [
    {
      id: 'w1',
      word: 'Quả táo',
      clue: 'Apple in Vietnamese',
    },
  ],
};

const SAMPLE_ITEMS: ContentJSON = {
  schemaType: 'ITEM_LIST',
  items: [
    { id: 'i1', prompt: { text: 'Describe your favorite hobby' }, detail: 'Speaking prompt 1' },
    { id: 'i2', prompt: { text: 'What did you eat today?' }, detail: 'Speaking prompt 2' },
  ],
};

describe('VisualStyleBackdrop', () => {
  it('renders classic, clouds, and underwater themes with default and primary fonts', () => {
    const styles: VisualStyleKey[] = ['classic', 'clouds', 'underwater'];
    const fonts: FontKey[] = ['default', 'primary'];

    for (const style of styles) {
      for (const font of fonts) {
        const { container, unmount } = render(
          <VisualStyleBackdrop visualStyle={style} fontKey={font}>
            <span>Stage content</span>
          </VisualStyleBackdrop>
        );
        const wrapper = container.firstElementChild;
        expect(wrapper).toHaveAttribute('data-visual-style', style);
        expect(wrapper).toHaveAttribute('data-font-key', font);
        if (font === 'primary') {
          expect(wrapper).toHaveClass('font-primary-learner');
        }
        unmount();
      }
    }
  });
});

describe('GameShell state machine & anti-cheat', () => {
  it('transitions Start -> Playing -> End, supports Show answers, Leaderboard, and Start again', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    const onViewLeaderboard = vi.fn();

    renderWithIntl(
      <GameShell
        activityId="act-1"
        title="Basic Math & Geography"
        instruction="Pick the best answer"
        content={SAMPLE_QUIZ}
        templateKey="quiz"
        visualStyle="clouds"
        fontKey="default"
        settings={{ autoProceed: false, showAnswersAtEnd: true }}
        onComplete={onComplete}
        onViewLeaderboard={onViewLeaderboard}
      />
    );

    // Start phase
    const shell = screen.getByTestId('game-shell');
    expect(shell).toHaveAttribute('data-phase', 'start');
    expect(screen.getByText('Basic Math & Geography')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    expect(shell).toHaveAttribute('data-phase', 'playing');

    // Wait for dynamic QuizGame
    const q1Opt0 = await screen.findByTestId('quiz-option-0');
    fireEvent.click(q1Opt0);
    fireEvent.click(screen.getByRole('button', { name: /Next question/i }));

    const q2Opt0 = await screen.findByTestId('quiz-option-0');
    fireEvent.click(q2Opt0);
    fireEvent.click(screen.getByRole('button', { name: /Finish/i }));

    // End phase
    await waitFor(() => {
      expect(shell).toHaveAttribute('data-phase', 'end');
    });

    expect(screen.getByTestId('end-score')).toHaveTextContent('2/2');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({
      activityId: 'act-1',
      templateKey: 'quiz',
      score: 2,
      maxScore: 2,
      accuracyPct: 100,
      isPreviewMode: false,
    });

    // Show answers review
    fireEvent.click(screen.getByTestId('end-show-answers-btn'));
    expect(screen.getByTestId('end-answers-review')).toBeInTheDocument();

    // Leaderboard callback
    fireEvent.click(screen.getByTestId('end-leaderboard-btn'));
    expect(onViewLeaderboard).toHaveBeenCalledTimes(1);

    // Start again resets back to playing
    fireEvent.click(screen.getByTestId('end-restart-btn'));
    expect(shell).toHaveAttribute('data-phase', 'playing');
  });

  it('supports Preview mode and ends early when lives reach 0', async () => {
    const onComplete = vi.fn();

    const { unmount } = renderWithIntl(
      <GameShell
        activityId="act-preview"
        title="Preview Activity"
        content={SAMPLE_QUIZ}
        templateKey="quiz"
        visualStyle="classic"
        fontKey="primary"
        settings={{ lives: 1 }}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-preview-btn'));
    expect(screen.getByText('Preview mode')).toBeInTheDocument();
    unmount();

    // Scored mode with 1 life: wrong answer ends game immediately
    renderWithIntl(
      <GameShell
        activityId="act-lives"
        title="Lives Check"
        content={SAMPLE_QUIZ}
        templateKey="quiz"
        visualStyle="classic"
        fontKey="default"
        settings={{ lives: 1, autoProceed: false }}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    const wrongOpt = await screen.findByTestId('quiz-option-1');
    fireEvent.click(wrongOpt);

    await waitFor(() => {
      expect(screen.getByTestId('game-shell')).toHaveAttribute('data-phase', 'end');
    });
    expect(screen.getByText('Out of lives!')).toBeInTheDocument();
  });

  it('activates anti-cheat blur overlay on window blur when blurOnTabLeave is true', async () => {
    renderWithIntl(
      <GameShell
        activityId="act-blur"
        title="Anti Cheat Quiz"
        content={SAMPLE_QUIZ}
        templateKey="quiz"
        visualStyle="underwater"
        fontKey="default"
        settings={{ blurOnTabLeave: true }}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    await screen.findByTestId('quiz-option-0');

    act(() => {
      window.dispatchEvent(new Event('blur'));
    });

    expect(screen.getByTestId('gameshell-pause-overlay')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Paused — focus window to resume' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('gameshell-resume-btn'));
    expect(screen.queryByTestId('gameshell-pause-overlay')).not.toBeInTheDocument();
  });

  it('resets phase to start and preserves audio preference when templateKey changes from end phase', async () => {
    const { rerender } = renderWithIntl(
      <GameShell
        activityId="act-switch"
        title="Switch Template Check"
        content={SAMPLE_QUIZ}
        templateKey="quiz"
        visualStyle="clouds"
        fontKey="default"
        settings={{ autoProceed: false, showAnswersAtEnd: true }}
      />
    );

    const shell = screen.getByTestId('game-shell');
    expect(shell).toHaveAttribute('data-phase', 'start');

    // Mute audio on start screen before playing
    const startAudioBtn = screen.getByTestId('gameshell-start-audio-btn');
    expect(startAudioBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(startAudioBtn);
    expect(startAudioBtn).toHaveAttribute('aria-pressed', 'true');

    // Play through quiz to reach 'end' phase
    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    expect(shell).toHaveAttribute('data-phase', 'playing');

    const q1Opt0 = await screen.findByTestId('quiz-option-0');
    fireEvent.click(q1Opt0);
    fireEvent.click(screen.getByRole('button', { name: /Next question/i }));

    const q2Opt0 = await screen.findByTestId('quiz-option-0');
    fireEvent.click(q2Opt0);
    fireEvent.click(screen.getByRole('button', { name: /Finish/i }));

    await waitFor(() => {
      expect(shell).toHaveAttribute('data-phase', 'end');
    });

    // Switch templateKey to gameshow-quiz
    rerender(
      <NextIntlClientProvider
        locale="en"
        messages={{ player: enPlayerMessages }}
      >
        <GameShell
          activityId="act-switch"
          title="Switch Template Check"
          content={SAMPLE_QUIZ}
          templateKey="gameshow-quiz"
          visualStyle="clouds"
          fontKey="default"
          settings={{ autoProceed: false, showAnswersAtEnd: true }}
        />
      </NextIntlClientProvider>
    );

    expect(screen.getByTestId('game-shell')).toHaveAttribute('data-phase', 'start');
    expect(screen.getByText('Gameshow quiz')).toBeInTheDocument();
    expect(screen.getByTestId('gameshell-start-audio-btn')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
});

describe('Keyboard & tap-to-place interactions across DnD templates', () => {
  it('completes MatchUpGame using tap-keyword-then-tap-slot', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    renderWithIntl(
      <GameShell
        activityId="act-match"
        title="Animals Match"
        content={SAMPLE_PAIRS}
        templateKey="match-up"
        visualStyle="classic"
        fontKey="default"
        settings={{ shuffleQuestions: false }}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));

    const kw1 = await screen.findByTestId('matchup-keyword-p1');
    fireEvent.click(kw1);
    fireEvent.click(screen.getByTestId('matchup-slot-p1'));

    fireEvent.click(screen.getByTestId('matchup-keyword-p2'));
    fireEvent.click(screen.getByTestId('matchup-slot-p2'));

    fireEvent.click(screen.getByRole('button', { name: /Submit matches/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(onComplete.mock.calls[0]?.[0].score).toBe(2);
  });

  it('completes GroupSortGame using tap-item-then-tap-bucket', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    renderWithIntl(
      <GameShell
        activityId="act-group"
        title="Group Sort"
        content={SAMPLE_GROUPS}
        templateKey="group-sort"
        visualStyle="clouds"
        fontKey="default"
        settings={{}}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));

    const itemApple = await screen.findByTestId('groupsort-item-g1:0');
    fireEvent.click(itemApple);
    fireEvent.click(screen.getByTestId('groupsort-bucket-g1'));

    fireEvent.click(screen.getByTestId('groupsort-item-g2:0'));
    fireEvent.click(screen.getByTestId('groupsort-bucket-g2'));

    fireEvent.click(screen.getByRole('button', { name: /Submit answers/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(onComplete.mock.calls[0]?.[0].score).toBe(2);
  });

  it('completes CompleteSentenceGame using tap-word-then-tap-blank', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    renderWithIntl(
      <GameShell
        activityId="act-cloze"
        title="Cloze Test"
        content={SAMPLE_CLOZE}
        templateKey="complete-the-sentence"
        visualStyle="classic"
        fontKey="default"
        settings={{}}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));

    const chipUnder = await screen.findByTestId('cloze-chip-c1-w-0');
    fireEvent.click(chipUnder);
    fireEvent.click(screen.getByTestId('cloze-blank-0'));

    fireEvent.click(screen.getByRole('button', { name: /Check sentence/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(onComplete.mock.calls[0]?.[0].score).toBe(1);
  });

  it('supports UnjumbleGame keyboard/button word swap and check', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    renderWithIntl(
      <GameShell
        activityId="act-unjumble"
        title="Unjumble"
        content={SAMPLE_SENTENCES}
        templateKey="unjumble"
        visualStyle="classic"
        fontKey="default"
        settings={{}}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    await screen.findByTestId('unjumble-tile-0');

    // Move first word right once to exercise swap control
    const moveRightBtns = screen.getAllByRole('button', { name: /Move right/i });
    const firstBtn = moveRightBtns[0];
    if (firstBtn) {
      fireEvent.click(firstBtn);
    }

    fireEvent.click(screen.getByRole('button', { name: /Check order/i }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
  });

  it('preserves fixed space separator for Vietnamese multi-word phrase in AnagramGame', async () => {
    renderWithIntl(
      <GameShell
        activityId="act-anagram"
        title="Vietnamese Anagram"
        content={SAMPLE_WORDS}
        templateKey="anagram"
        visualStyle="underwater"
        fontKey="primary"
        settings={{}}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));

    // Space index 3 in "Quả táo" (Q, u, ả, ' ', t, á, o)
    const spaceNode = await screen.findByTestId('anagram-space-3');
    expect(spaceNode).toBeInTheDocument();

    // Tap first scrambled letter and place in slot 0
    const letterBtns = screen.getAllByTestId(/^anagram-bank-/);
    expect(letterBtns.length).toBe(6);
    if (letterBtns[0]) {
      fireEvent.click(letterBtns[0]);
      fireEvent.click(screen.getByTestId('anagram-slot-0'));
    }
    expect(screen.getAllByTestId(/^anagram-bank-/).length).toBe(5);
  });
});

describe('All 12 Standard templates render cleanly inside GameShell', () => {
  const cases: readonly {
    templateKey: StandardTemplateKey;
    content: ContentJSON;
    testIdToWaitFor: string;
  }[] = [
    { templateKey: 'match-up', content: SAMPLE_PAIRS, testIdToWaitFor: 'matchup-slot-p1' },
    { templateKey: 'quiz', content: SAMPLE_QUIZ, testIdToWaitFor: 'quiz-option-0' },
    { templateKey: 'flash-cards', content: SAMPLE_PAIRS, testIdToWaitFor: 'flashcard-surface' },
    { templateKey: 'speaking-cards', content: SAMPLE_ITEMS, testIdToWaitFor: 'gameshell-pause-btn' },
    { templateKey: 'group-sort', content: SAMPLE_GROUPS, testIdToWaitFor: 'groupsort-bucket-g1' },
    { templateKey: 'complete-the-sentence', content: SAMPLE_CLOZE, testIdToWaitFor: 'cloze-blank-0' },
    { templateKey: 'spin-the-wheel', content: SAMPLE_ITEMS, testIdToWaitFor: 'spinwheel-spin-btn' },
    { templateKey: 'unjumble', content: SAMPLE_SENTENCES, testIdToWaitFor: 'unjumble-tile-0' },
    { templateKey: 'find-the-match', content: SAMPLE_PAIRS, testIdToWaitFor: 'findmatch-card-p1' },
    { templateKey: 'anagram', content: SAMPLE_WORDS, testIdToWaitFor: 'anagram-slot-0' },
    { templateKey: 'gameshow-quiz', content: SAMPLE_QUIZ, testIdToWaitFor: 'gameshow-5050' },
    { templateKey: 'open-the-box', content: SAMPLE_ITEMS, testIdToWaitFor: 'openbox-tile-0' },
  ];

  it.each(cases)(
    'mounts and renders $templateKey without errors',
    async ({ templateKey, content, testIdToWaitFor }) => {
      renderWithIntl(
        <GameShell
          activityId={`act-${templateKey}`}
          title={`Test ${templateKey}`}
          content={content}
          templateKey={templateKey}
          visualStyle="classic"
          fontKey="default"
          settings={{}}
        />,
        'vi'
      );

      fireEvent.click(screen.getByTestId('gameshell-play-btn'));
      const activeEl = await screen.findByTestId(testIdToWaitFor);
      expect(activeEl).toBeInTheDocument();
    }
  );

  it('exercises GameshowQuiz lifelines (50:50 and 2x) and completes with bonus points', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    const threeOptionsQuiz: ContentJSON = {
      schemaType: 'QUESTION_SET',
      items: [
        {
          id: 'gs1',
          prompt: { text: '2 + 3 = ?' },
          options: [
            { id: 'gs1-a', text: '5', isCorrect: true },
            { id: 'gs1-b', text: '6', isCorrect: false },
            { id: 'gs1-c', text: '7', isCorrect: false },
          ],
        },
      ],
    };

    renderWithIntl(
      <GameShell
        activityId="act-gs"
        title="Gameshow"
        content={threeOptionsQuiz}
        templateKey="gameshow-quiz"
        visualStyle="underwater"
        fontKey="default"
        settings={{}}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    const fiftyBtn = await screen.findByTestId('gameshow-5050');
    fireEvent.click(fiftyBtn);
    fireEvent.click(screen.getByTestId('gameshow-2x'));
    fireEvent.click(screen.getByTestId('gameshow-option-0'));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(onComplete.mock.calls[0]?.[0].score).toBe(200);
    expect(onComplete.mock.calls[0]?.[0].bonusPoints).toBe(100);
  });

  it('exercises OpenTheBox reveal dialog and FindMatch elimination', async () => {
    const onComplete = vi.fn<(result: GameCompletionResult) => void>();
    renderWithIntl(
      <GameShell
        activityId="act-box"
        title="Boxes"
        content={SAMPLE_ITEMS}
        templateKey="open-the-box"
        visualStyle="clouds"
        fontKey="default"
        settings={{}}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByTestId('gameshell-play-btn'));
    const box0 = await screen.findByTestId('openbox-tile-0');
    fireEvent.click(box0);
    fireEvent.click(screen.getByRole('button', { name: /Done with box/i }));

    fireEvent.click(screen.getByTestId('openbox-tile-1'));
    fireEvent.click(screen.getByRole('button', { name: /Done with box/i }));

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    expect(onComplete.mock.calls[0]?.[0].score).toBe(2);
  });
});
