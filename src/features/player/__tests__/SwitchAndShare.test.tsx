import * as React from 'react';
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
import enCommon from '../../../../messages/en/common.json';
import enPlayer from '../../../../messages/en/player.json';
import viCommon from '../../../../messages/vi/common.json';
import viPlayer from '../../../../messages/vi/player.json';
import type { ActivityDto } from '@/features/activities/service';
import {
  DEFAULT_ACTIVITY_SETTINGS,
  type ContentJSON,
} from '@/features/templates/schemas';
import { EmbedModal } from '../EmbedModal';
import { PlayerWorkspace } from '../PlayerWorkspace';
import { SetAssignmentModal } from '../SetAssignmentModal';
import { ShareModal } from '../ShareModal';
import { SwitchTemplateSidebar } from '../SwitchTemplateSidebar';

const pushMock = vi.fn();

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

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
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/resource/act-1/sample-quiz',
}));

function renderWithIntl(ui: React.ReactElement, locale: 'en' | 'vi' = 'en') {
  const messages = {
    common: locale === 'vi' ? viCommon : enCommon,
    player: locale === 'vi' ? viPlayer : enPlayer,
  };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>
  );
}

const QUIZ_CONTENT: ContentJSON = {
  schemaType: 'QUESTION_SET',
  instruction: 'Pick the correct preposition.',
  items: [
    {
      id: 'q1',
      prompt: { text: 'The book is ___ the desk.' },
      options: [
        { id: 'q1-a', text: 'on', isCorrect: true },
        { id: 'q1-b', text: 'under', isCorrect: false },
      ],
    },
    {
      id: 'q2',
      prompt: { text: 'The cat is ___ the chair.' },
      options: [
        { id: 'q2-a', text: 'under', isCorrect: true },
        { id: 'q2-b', text: 'above', isCorrect: false },
      ],
    },
    {
      id: 'q3',
      prompt: { text: 'The clock hangs ___ the board.' },
      options: [
        { id: 'q3-a', text: 'above', isCorrect: true },
        { id: 'q3-b', text: 'inside', isCorrect: false },
      ],
    },
  ],
};

const SAMPLE_ACTIVITY: ActivityDto = {
  id: '30000000-0000-4000-8000-000000000001',
  ownerId: '10000000-0000-4000-8000-000000000003',
  folderId: null,
  forkedFromId: null,
  title: 'Prepositions of Place',
  slug: 'prepositions-of-place',
  instruction: 'Choose the right preposition.',
  schemaType: 'QUESTION_SET',
  content: QUIZ_CONTENT,
  defaultTemplateKey: 'quiz',
  defaultVisualStyleKey: 'clouds',
  fontKey: 'default',
  settings: { ...DEFAULT_ACTIVITY_SETTINGS },
  visibility: 'public',
  locale: 'en',
  likeCount: 18,
  playCount: 120,
  tags: [
    {
      id: 'tag-1',
      slug: 'tieng-anh-esl',
      category: 'subject',
      labelVi: 'Tiếng Anh ESL',
      labelEn: 'English ESL',
      sortOrder: 1,
    },
  ],
  author: {
    id: '10000000-0000-4000-8000-000000000003',
    displayName: 'Cô Hương (Pro)',
    avatarUrl: null,
    isVerifiedCreator: true,
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  createdAt: '2026-11-01T08:00:00.000Z',
  updatedAt: '2026-11-01T08:00:00.000Z',
};

afterEach(() => {
  cleanup();
  pushMock.mockReset();
  vi.restoreAllMocks();
});

describe('SwitchTemplateSidebar', () => {
  it('evaluates compatible templates, expands Show all with locked Pro items, and hides Visual Style on mobile', () => {
    const onSelectTemplate = vi.fn();
    const onSetAsDefault = vi.fn();
    const onSelectVisualStyle = vi.fn();
    const onSelectFont = vi.fn();
    const onRequireLogin = vi.fn();
    const onRequirePro = vi.fn();

    renderWithIntl(
      <SwitchTemplateSidebar
        content={QUIZ_CONTENT}
        activeTemplateKey="gameshow-quiz"
        defaultTemplateKey="quiz"
        visualStyle="clouds"
        fontKey="default"
        planTier="basic"
        isOwner={true}
        onSelectTemplate={onSelectTemplate}
        onSetAsDefault={onSetAsDefault}
        onSelectVisualStyle={onSelectVisualStyle}
        onSelectFont={onSelectFont}
        onRequireLogin={onRequireLogin}
        onRequirePro={onRequirePro}
      />
    );

    // Compatible Standard templates shown
    expect(screen.getByTestId('switch-template-quiz')).toBeInTheDocument();
    expect(screen.getByTestId('switch-template-gameshow-quiz')).toBeInTheDocument();
    expect(screen.getByTestId('switch-template-match-up')).toBeInTheDocument();

    // Owner sees Set as default when active differs from default
    fireEvent.click(screen.getByTestId('switch-set-default-btn'));
    expect(onSetAsDefault).toHaveBeenCalledWith('gameshow-quiz');

    // Clicking Standard template triggers switch
    fireEvent.click(screen.getByTestId('switch-template-match-up'));
    expect(onSelectTemplate).toHaveBeenCalledWith('match-up');

    // Visual style & Fonts container strictly hidden on mobile (< 768px)
    const visualPanel = screen.getByTestId('sidebar-visual-style-panel');
    expect(visualPanel).toHaveClass('hidden', 'md:block');

    // Locked Pro templates are hidden now that subscriptions are removed
    expect(screen.queryByTestId('switch-show-all-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('switch-template-maze-chase')).not.toBeInTheDocument();
  });

  it('allows guests to change Visual style directly without login prompt', () => {
    const onRequireLogin = vi.fn();
    const onSelectVisualStyle = vi.fn();
    renderWithIntl(
      <SwitchTemplateSidebar
        content={QUIZ_CONTENT}
        activeTemplateKey="quiz"
        defaultTemplateKey="quiz"
        visualStyle="classic"
        fontKey="default"
        planTier="guest"
        isOwner={false}
        onSelectTemplate={vi.fn()}
        onSetAsDefault={vi.fn()}
        onSelectVisualStyle={onSelectVisualStyle}
        onSelectFont={vi.fn()}
        onRequireLogin={onRequireLogin}
        onRequirePro={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('visual-style-underwater'));
    expect(onSelectVisualStyle).toHaveBeenCalledWith('underwater');
    expect(onRequireLogin).not.toHaveBeenCalled();
  });
});

describe('ShareModal', () => {
  it('copies link, renders local QR SVG, Classroom/FB/Pinterest links, and owner hint', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    renderWithIntl(
      <ShareModal
        open
        onOpenChange={vi.fn()}
        activityTitle="Prepositions of Place"
        shareUrl="https://lessonplay.app/resource/123/prepositions"
        visibility="private"
        isOwner={true}
      />
    );

    expect(screen.getByRole('img', { name: /QR code/i })).toBeInTheDocument();
    expect(screen.getByTestId('share-classroom-link')).toHaveAttribute(
      'href',
      expect.stringContaining('classroom.google.com')
    );
    expect(screen.getByTestId('share-facebook-link')).toHaveAttribute(
      'href',
      expect.stringContaining('facebook.com')
    );
    expect(screen.getByTestId('share-pinterest-link')).toHaveAttribute(
      'href',
      expect.stringContaining('pinterest.com')
    );
    expect(screen.getByTestId('share-owner-visibility-hint')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('share-copy-btn'));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        'https://lessonplay.app/resource/123/prepositions'
      );
    });
  });
});

describe('EmbedModal', () => {
  it('supports Small icon, Thumbnail, IFrame snippets and assignment code toggle', () => {
    renderWithIntl(
      <EmbedModal
        open
        onOpenChange={vi.fn()}
        activityId="act-1"
        activityTitle="Prepositions"
        resourceUrl="https://lessonplay.app/resource/act-1/prepositions"
        embedBaseUrl="https://lessonplay.app/embed/act-1"
        assignments={[
          { id: 'a1', title: 'Class 3A', accessCode: 'DEMO1001' },
        ]}
      />
    );

    const textarea = screen.getByTestId(
      'embed-snippet-textarea'
    ) as HTMLTextAreaElement;
    expect(textarea.value).toContain('<iframe');
    expect(textarea.value).toContain('width="958" height="556"');

    // Toggle assignment mode
    fireEvent.click(screen.getByTestId('embed-assignment-toggle'));
    expect(textarea.value).toContain('assignmentCode=DEMO1001');

    // Switch to Small icon
    fireEvent.click(screen.getByTestId('embed-style-icon'));
    expect(textarea.value).toContain('<a href=');
    expect(textarea.value).toContain('LessonPlay');

    // Switch to Thumbnail
    fireEvent.click(screen.getByTestId('embed-style-thumbnail'));
    expect(textarea.value).toContain('<div');
  });
});

describe('SetAssignmentModal', () => {
  it('guards unsupported templates such as spin-the-wheel', () => {
    renderWithIntl(
      <SetAssignmentModal
        open
        onOpenChange={vi.fn()}
        activityId="act-wheel"
        activityTitle="Brain Break Wheel"
        templateKey="spin-the-wheel"
        visualStyleKey="classic"
        fontKey="default"
        settings={DEFAULT_ACTIVITY_SETTINGS}
      />
    );

    expect(
      screen.getByTestId('assignment-unsupported-notice')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('assignment-submit-btn')).not.toBeInTheDocument();
  });

  it('submits assignment and displays play link, access code, and QR SVG', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        assignment: {
          id: 'assign-1',
          accessCode: 'XYZ98765',
          title: 'Class 3A Quiz',
          registrationMode: 'enter_name',
          deadlineAt: null,
          showAnswers: true,
          showLeaderboard: true,
          allowRestart: true,
          status: 'active',
          createdAt: '2026-12-07T09:00:00.000Z',
        },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const onCreated = vi.fn();
    renderWithIntl(
      <SetAssignmentModal
        open
        onOpenChange={vi.fn()}
        activityId="act-quiz"
        activityTitle="Class 3A Quiz"
        templateKey="quiz"
        visualStyleKey="clouds"
        fontKey="default"
        settings={DEFAULT_ACTIVITY_SETTINGS}
        onCreated={onCreated}
      />
    );

    fireEvent.click(screen.getByTestId('assignment-reg-anonymous'));
    fireEvent.click(screen.getByTestId('assignment-submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('assignment-created-result')).toBeInTheDocument();
    });

    expect(screen.getByTestId('assignment-access-code')).toHaveTextContent(
      'XYZ98765'
    );
    expect(
      (screen.getByTestId('assignment-play-url') as HTMLInputElement).value
    ).toContain('/en/play/XYZ98765');
    expect(
      screen.getByRole('img', { name: /Student QR code/i })
    ).toBeInTheDocument();
    expect(onCreated).toHaveBeenCalledTimes(1);
  });
});

describe('PlayerWorkspace integration', () => {
  it('allows advanced settings for all users and supports Edit Content routing for owner vs fork', async () => {
    // 1. Non-owner visitor
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'forked-999', slug: 'prepositions-copy' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = renderWithIntl(
      <PlayerWorkspace
        activity={SAMPLE_ACTIVITY}
        planTier="basic"
        viewerUserId="user-other"
        initialLiked={false}
        initialBookmarked={false}
        initialAssignments={[]}
        initialLeaderboard={[]}
        appOrigin="https://lessonplay.app"
      />
    );

    // Clicking Countdown timer activates directly without any subscription modal
    const countdownBtn = screen.getByTestId('setting-timer-count_down');
    fireEvent.click(countdownBtn);
    expect(countdownBtn).toHaveAttribute('aria-pressed', 'true');

    // Edit Content for non-owner forks via POST /fork
    fireEvent.click(screen.getByTestId('workspace-edit-btn'));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/v1/activities/${SAMPLE_ACTIVITY.id}/fork`,
        { method: 'POST' }
      );
      expect(pushMock).toHaveBeenCalledWith('/create?edit=forked-999');
    });

    unmount();
    pushMock.mockReset();

    // 2. Owner clicking Edit Content navigates directly without forking
    renderWithIntl(
      <PlayerWorkspace
        activity={SAMPLE_ACTIVITY}
        planTier="pro"
        viewerUserId={SAMPLE_ACTIVITY.ownerId}
        initialLiked={false}
        initialBookmarked={false}
        initialAssignments={[]}
        initialLeaderboard={[]}
        appOrigin="https://lessonplay.app"
      />
    );

    fireEvent.click(screen.getByTestId('workspace-edit-btn'));
    expect(pushMock).toHaveBeenCalledWith(
      `/create?edit=${SAMPLE_ACTIVITY.id}`
    );
  });

  it('shows ProactiveSignupModal lightly once per session for guest visitors', async () => {
    vi.useFakeTimers();
    try {
      window.sessionStorage.clear();
      renderWithIntl(
        <PlayerWorkspace
          activity={SAMPLE_ACTIVITY}
          planTier="guest"
          viewerUserId={null}
          initialLiked={false}
          initialBookmarked={false}
          initialAssignments={[]}
          initialLeaderboard={[]}
          appOrigin="https://lessonplay.app"
        />
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1300);
      });
      expect(
        screen.getByText(enCommon.gating.proactive.title)
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});