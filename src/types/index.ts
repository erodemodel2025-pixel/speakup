export type StudentLevel = 'junior' | 'school' | 'college';

export type AppRoute =
  | 'login'
  | 'admin-login'
  | 'onboarding'
  | 'home'
  | 'interview-setup'
  | 'interview-check'
  | 'interview-room'
  | 'report'
  | 'grammar-fix'
  | 'practice'
  | 'progress'
  | 'profile'
  | 'help'
  | 'admin';

export interface User {
  id: string;
  displayName: string;
  usernameNormalized: string;
  level: StudentLevel | null;
  goal: string | null;
  buddyId: string | null;
  profileComplete: boolean;
  xp: number;
  streak: number;
  streakFreeze: number;
  lastActiveDate: string | null;
  weeklyGoal: number;
  theme: 'light' | 'dark';
  createdAt: string;
  updatedAt: string;
}

export interface Mistake {
  id?: string;
  original: string;
  corrected: string;
  explanation: string;
  type: string;
  questionIndex: number;
}

export interface TurnEvaluation {
  score: number;
  mistakes: Mistake[];
  corrected: string;
  fillerCount: number;
  note: string;
  modelAnswer: string;
}

export interface Turn {
  id: string;
  questionIndex: number;
  question: string;
  answer: string;
  reaction?: string;
  durationSec: number;
  wpm: number;
  pauseCount: number;
  fillerWords: Record<string, number>;
  confidenceAvg?: number;
  timestamp: string;
  evaluation?: TurnEvaluation;
}

export interface CameraObservation {
  eyeContact: string;
  posture: string;
  smile: string;
  fidgeting: string;
  lighting: string;
  notes: string;
  timestamp: string;
}

export interface InterviewSession {
  id: string;
  userId: string;
  category: 'general' | 'subject' | 'pyq' | 'custom';
  subject?: string;
  targetLength: number | null;
  judgeVariant: number;
  status: 'in_progress' | 'completed';
  currentQuestionIndex: number;
  turns: Turn[];
  cameraUsed: boolean;
  cameraNotes: CameraObservation[];
  elapsedSec: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  reportId?: string;
}

export interface ReportScores {
  grammar: number;
  vocabulary: number;
  fluency: number;
  clarity: number;
  confidence: number;
  structure: number;
  bodyLanguage: number | null;
  timeManagement: number;
}

export interface Report {
  id: string;
  interviewId: string;
  userId: string;
  overallScore: number;
  scores: ReportScores;
  mistakes: Mistake[];
  fillerWords: Record<string, number>;
  wpm: number;
  pauses: number;
  avgAnswerWords: number;
  strengths: string[];
  weaknesses: string[];
  tips: Array<{ title: string; detail: string; exercise: string }>;
  modelAnswers: Array<{ question: string; userAnswer: string; answer: string; score: number }>;
  coachSummary: string;
  nextPractice: string[];
  sources: Array<{ title: string; url: string }>;
  sharedWithTeacher: boolean;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  format: string;
  topic: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  level: StudentLevel | 'all';
}

export interface Quiz {
  id: string;
  title: string;
  level: StudentLevel | 'all';
  topic: string;
  dueDate: string | null;
  audience: 'all' | 'level' | 'selected';
  targetUserIds: string[];
  status: 'draft' | 'published';
  questions: QuizQuestion[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  quizTitle: string;
  isDaily: boolean;
  score: number;
  total: number;
  percentage: number;
  topicResults: Record<string, { correct: number; total: number }>;
  answers: Array<{ questionId: string; selectedIndex: number; correctIndex: number; topic: string }>;
  completedAt: string;
}

export interface CustomQuestion {
  id: string;
  level: StudentLevel | 'all';
  subject: string;
  question: string;
  followUp: string;
  idealNote: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GrammarReviewItem {
  key: string;
  original: string;
  corrected: string;
  explanation: string;
  type: string;
  wrongCount: number;
  lastSeen: string;
}

export interface GrammarProgress {
  userId: string;
  topicMastery: Record<string, { fixed: number; attempted: number }>;
  fixedMistakeKeys: string[];
  reviewQueue: GrammarReviewItem[];
  updatedAt: string;
}

export interface BadgeRecord {
  id: string;
  userId: string;
  badgeKey: string;
  earnedAt: string;
}

export interface TeacherNote {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface PublicSettings {
  videoEnabled: boolean;
  liveVoiceEnabled: boolean;
  defaultLength: number;
  customBuddyImages: Record<string, string>;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
}
