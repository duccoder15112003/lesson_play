import type { StandardTemplateKey, TemplateKey } from '@/features/templates/registry';
import type {
  ActivitySettings,
  ContentJSON,
  FontKey,
  VisualStyleKey,
} from '@/features/templates/schemas';
import type { ItemResponseRecord } from '@/features/templates/scoring';

export type GamePhase = 'loading' | 'start' | 'playing' | 'end';

export type GameEndReason = 'completed' | 'out_of_lives' | 'time_up' | 'finished_early';

export interface GameCompletionResult {
  activityId: string;
  templateKey: StandardTemplateKey;
  score: number;
  maxScore: number;
  correctCount: number;
  totalItems: number;
  accuracyPct: number;
  bestStreak: number;
  bonusPoints: number;
  durationMs: number;
  itemResponses: readonly ItemResponseRecord[];
  endedReason: GameEndReason;
  isPreviewMode: boolean;
}

export interface GameShellProps {
  activityId: string;
  title: string;
  instruction?: string;
  content: ContentJSON;
  templateKey: TemplateKey;
  visualStyle: VisualStyleKey;
  fontKey: FontKey;
  settings: Partial<ActivitySettings>;
  isPreviewMode?: boolean;
  onComplete?: (result: GameCompletionResult) => void;
  onViewLeaderboard?: () => void;
  allowRestart?: boolean;
  showAnswersAtEndOverride?: boolean;
}

export interface TemplateGameProps<TContent extends ContentJSON = ContentJSON> {
  content: TContent;
  settings: ActivitySettings;
  visualStyle: VisualStyleKey;
  fontKey: FontKey;
  isPreviewMode: boolean;
  soundEnabled: boolean;
  runId: number;
  currentIndex: number;
  onNavigate: (nextIndex: number) => void;
  onProgressChange: (current: number, total: number, canNavigate: boolean) => void;
  onRecordResponse: (
    response: ItemResponseRecord,
    pointsDelta: number,
    deductLife?: boolean
  ) => void;
  onDeductLife?: () => void;
  onAnnounce: (message: string) => void;
  onFinishGame: (overrideResponses?: readonly ItemResponseRecord[]) => void;
}
