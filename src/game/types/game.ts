export type LevelId = 'level-1' | 'level-2' | 'level-3' | 'level-4';
export type Difficulty = 'easy' | 'medium';

export enum MissionState {
  INACTIVE = 'INACTIVE',
  QUESTION_ACTIVATED = 'QUESTION_ACTIVATED',
  SEARCHING_ANSWER = 'SEARCHING_ANSWER',
  CARRYING_ANSWER = 'CARRYING_ANSWER',
  ANSWER_SUBMITTED = 'ANSWER_SUBMITTED',
  CORRECT_FEEDBACK = 'CORRECT_FEEDBACK',
  INCORRECT_FEEDBACK = 'INCORRECT_FEEDBACK',
  MISSION_COMPLETED = 'MISSION_COMPLETED',
  LEVEL_COMPLETED = 'LEVEL_COMPLETED',
}

export interface AnswerOption { id: string; text: string }

export interface Question {
  id: string;
  levelId: LevelId;
  textbookReference: string;
  content: string;
  answers: [AnswerOption, AnswerOption, AnswerOption];
  correctAnswerId: string;
  explanation: string;
  realLifeExample?: string;
  hint: string;
  difficulty: Difficulty;
}

export interface PlatformSpec { x: number; y: number; width: number }
export interface MovingPlatformSpec extends PlatformSpec { axis: 'x' | 'y'; distance: number; duration: number }
export interface PointSpec { x: number; y: number }

export interface LevelDefinition {
  id: LevelId;
  index: number;
  name: string;
  subtitle: string;
  backgroundKey: string;
  accent: number;
  accentCss: string;
  worldWidth: number;
  platforms: PlatformSpec[];
  movingPlatforms?: MovingPlatformSpec[];
  barriers?: PointSpec[];
  spawn: PointSpec;
  terminal: PointSpec;
  checkpoint: PointSpec;
  portal: PointSpec;
  capsuleSpawns: [PointSpec, PointSpec, PointSpec];
  questionIds: string[];
  summary: string;
  musicNotes: number[];
}

export interface Mission {
  questionId: string;
  state: MissionState;
  carriedAnswerId: string | null;
  hintUsed: boolean;
  attempts: number;
}

export interface AnswerAttempt {
  questionId: string;
  answerId: string;
  correct: boolean;
  usedHint: boolean;
  attemptedAtActiveSeconds: number;
}

export interface GameSession {
  mode?: 'practice' | 'ranked';
  id: string;
  nickname: string;
  startedAt: string;
  activeSeconds: number;
  pausedSeconds: number;
  score: number;
  correctAnswers: number;
  incorrectAttempts: number;
  hintsUsed: number;
  completedQuestionIds: string[];
  completedLevelIds: LevelId[];
  attempts: AnswerAttempt[];
  completed: boolean;
}

export interface GameResult {
  mode?: 'practice' | 'ranked';
  completionTimeMs?: number;
  sessionId: string;
  nickname: string;
  score: number;
  completionSeconds: number;
  questionsCompleted: number;
  incorrectAttempts: number;
  hintsUsed: number;
  rating: string;
  completedAt: string;
}

export interface FeedbackState {
  kind: 'success' | 'error' | 'info';
  message: string;
  explanation?: string;
  example?: string;
}

export interface HudState {
  visible: boolean;
  nickname: string;
  mission: string;
  missionState: MissionState;
  score: number;
  elapsed: number;
  level: string;
  levelIndex: number;
  completedLevels: number;
  questionProgress: string;
  carried: string | null;
  nearbyAnswer: string | null;
  prompt: string | null;
  interaction?: string;
  dashReady: number;
  feedback: FeedbackState | null;
  questionOpen: boolean;
  question: Pick<Question, 'id' | 'content' | 'textbookReference'> | null;
  hintAvailable: boolean;
  hintText: string | null;
  portalUnlocked: boolean;
  online?: 'ready' | 'pending' | 'retry';
}
