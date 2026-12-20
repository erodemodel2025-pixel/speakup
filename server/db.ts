import fs from 'node:fs';
import path from 'node:path';

export type StudentLevel = 'junior' | 'school' | 'college';

export interface DbUser {
  id: string;
  usernameNormalized: string;
  displayName: string;
  pinSalt: string;
  pinHash: string;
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

export interface DbAuthSession {
  tokenHash: string;
  userId: string;
  role: 'student' | 'admin';
  createdAt: string;
  expiresAt: string;
}

export interface DbTurn {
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
  evaluation?: {
    score: number;
    mistakes: DbMistake[];
    corrected: string;
    fillerCount: number;
    note: string;
    modelAnswer: string;
  };
}

export interface DbMistake {
  id?: string;
  original: string;
  corrected: string;
  explanation: string;
  type: string;
  questionIndex: number;
}

export interface DbInterview {
  id: string;
  userId: string;
  category: 'general' | 'subject' | 'pyq' | 'custom';
  subject?: string;
  targetLength: number | null; // null = unlimited
  judgeVariant: number;
  status: 'in_progress' | 'completed';
  currentQuestionIndex: number;
  turns: DbTurn[];
  cameraUsed: boolean;
  cameraNotes: Array<{
    eyeContact: string;
    posture: string;
    smile: string;
    fidgeting: string;
    lighting: string;
    notes: string;
    timestamp: string;
  }>;
  elapsedSec: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  reportId?: string;
}

export interface DbReport {
  id: string;
  interviewId: string;
  userId: string;
  overallScore: number;
  scores: {
    grammar: number;
    vocabulary: number;
    fluency: number;
    clarity: number;
    confidence: number;
    structure: number;
    bodyLanguage: number | null;
    timeManagement: number;
  };
  mistakes: DbMistake[];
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

export interface DbQuizQuestion {
  id: string;
  prompt: string;
  format: string;
  topic: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  level: StudentLevel | 'all';
}

export interface DbQuiz {
  id: string;
  title: string;
  level: StudentLevel | 'all';
  topic: string;
  dueDate: string | null;
  audience: 'all' | 'level' | 'selected';
  targetUserIds: string[];
  status: 'draft' | 'published';
  questions: DbQuizQuestion[];
  createdAt: string;
  updatedAt: string;
}

export interface DbQuizAttempt {
  id: string;
  userId: string;
  quizId: string; // 'daily-YYYY-MM-DD-level' or custom quiz id
  quizTitle: string;
  isDaily: boolean;
  score: number;
  total: number;
  percentage: number;
  topicResults: Record<string, { correct: number; total: number }>;
  answers: Array<{ questionId: string; selectedIndex: number; correctIndex: number; topic: string }>;
  completedAt: string;
}

export interface DbCustomQuestion {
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

export interface DbGrammarProgress {
  userId: string;
  topicMastery: Record<string, { fixed: number; attempted: number }>;
  fixedMistakeKeys: string[];
  reviewQueue: Array<{
    key: string;
    original: string;
    corrected: string;
    explanation: string;
    type: string;
    wrongCount: number;
    lastSeen: string;
  }>;
  updatedAt: string;
}

export interface DbBadge {
  id: string;
  userId: string;
  badgeKey: string;
  earnedAt: string;
}

export interface DbNote {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface DbSettings {
  videoEnabled: boolean;
  liveVoiceEnabled: boolean;
  defaultLength: number;
  aiModel: string;
  fastModel: string;
  customBuddyImages: Record<string, string>;
  adminPasscodeSalt?: string;
  adminPasscodeHash?: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: DbUser[];
  sessionsAuth: DbAuthSession[];
  interviews: DbInterview[];
  reports: DbReport[];
  quizzes: DbQuiz[];
  quizAttempts: DbQuizAttempt[];
  customQuestions: DbCustomQuestion[];
  grammarProgress: DbGrammarProgress[];
  badges: DbBadge[];
  notes: DbNote[];
  settings: DbSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'speakup-db.json');

const DEFAULT_SETTINGS: DbSettings = {
  videoEnabled: true,
  liveVoiceEnabled: false,
  defaultLength: 8,
  aiModel: 'gemini-helium',
  fastModel: 'gemini-3.5-flash-lite',
  customBuddyImages: {},
  updatedAt: new Date().toISOString(),
};

function createEmptyDb(): DatabaseSchema {
  return {
    users: [],
    sessionsAuth: [],
    interviews: [],
    reports: [],
    quizzes: [],
    quizAttempts: [],
    customQuestions: [],
    grammarProgress: [],
    badges: [],
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

let cachedDb: DatabaseSchema | null = null;

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    cachedDb = createEmptyDb();
    persistDb(cachedDb);
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    cachedDb = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessionsAuth: Array.isArray(parsed.sessionsAuth) ? parsed.sessionsAuth : [],
      interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      grammarProgress: Array.isArray(parsed.grammarProgress) ? parsed.grammarProgress : [],
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        customBuddyImages: parsed.settings?.customBuddyImages ?? {},
      },
    };
    // Prune expired sessions on boot
    const now = Date.now();
    const before = cachedDb.sessionsAuth.length;
    cachedDb.sessionsAuth = cachedDb.sessionsAuth.filter((s) => Date.parse(s.expiresAt) > now);
    if (cachedDb.sessionsAuth.length !== before) {
      persistDb(cachedDb);
    }
    return cachedDb;
  } catch {
    cachedDb = createEmptyDb();
    persistDb(cachedDb);
    return cachedDb;
  }
}

export function persistDb(db: DatabaseSchema): void {
  ensureDir();
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function saveDb(): void {
  if (cachedDb) {
    persistDb(cachedDb);
  }
}

export function sanitizeUser(user: DbUser) {
  return {
    id: user.id,
    displayName: user.displayName,
    usernameNormalized: user.usernameNormalized,
    level: user.level,
    goal: user.goal,
    buddyId: user.buddyId,
    profileComplete: user.profileComplete,
    xp: user.xp,
    streak: user.streak,
    streakFreeze: user.streakFreeze,
    lastActiveDate: user.lastActiveDate,
    weeklyGoal: user.weeklyGoal,
    theme: user.theme,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
