import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import {
  loadDb,
  saveDb,
  sanitizeUser,
  type DbUser,
  type DbInterview,
  type DbReport,
  type DbQuiz,
  type DbQuizAttempt,
  type DbCustomQuestion,
  type StudentLevel,
} from './server/db.ts';
import {
  STUDENT_COOKIE_NAME,
  ADMIN_COOKIE_NAME,
  normalizeUsername,
  cleanDisplayName,
  hashSecret,
  verifySecret,
  createSession,
  revokeSession,
  extractAuth,
  setSessionCookie,
  clearSessionCookie,
  isValidCsrfForCookie,
} from './server/auth.ts';
import {
  allowAiRequest,
  generateStructuredJson,
  isGeminiConfigured,
} from './server/gemini.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '4mb' }));

// Security headers (no X-Frame-Options so AI Studio preview iframe works, explicit Permissions-Policy)
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self)');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Helper: today YYYY-MM-DD in UTC
function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function bumpStreak(user: DbUser): void {
  const today = todayKey();
  if (user.lastActiveDate === today) return;
  if (user.lastActiveDate === yesterdayKey()) {
    user.streak += 1;
  } else if (user.lastActiveDate && user.streakFreeze > 0) {
    user.streakFreeze -= 1;
    user.streak += 1;
  } else {
    user.streak = 1;
  }
  user.lastActiveDate = today;
  if (user.streak > 0 && user.streak % 7 === 0 && user.streakFreeze < 1) {
    user.streakFreeze = 1;
  }
}

function awardBadgeIfMissing(userId: string, badgeKey: string): boolean {
  const db = loadDb();
  const exists = db.badges.some((b) => b.userId === userId && b.badgeKey === badgeKey);
  if (exists) return false;
  db.badges.push({
    id: crypto.randomUUID(),
    userId,
    badgeKey,
    earnedAt: new Date().toISOString(),
  });
  return true;
}

function buildUserBundle(user: DbUser) {
  const db = loadDb();
  const interviews = db.interviews
    .filter((i) => i.userId === user.id)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const reports = db.reports
    .filter((r) => r.userId === user.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const quizAttempts = db.quizAttempts
    .filter((a) => a.userId === user.id)
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const grammarProgress =
    db.grammarProgress.find((g) => g.userId === user.id) ?? {
      userId: user.id,
      topicMastery: {},
      fixedMistakeKeys: [],
      reviewQueue: [],
      updatedAt: user.updatedAt,
    };
  const badges = db.badges.filter((b) => b.userId === user.id);
  const notes = db.notes
    .filter((n) => n.userId === user.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return {
    user: sanitizeUser(user),
    interviews,
    reports,
    quizAttempts,
    grammarProgress,
    badges,
    notes,
  };
}

// Middleware: Require authenticated student (Bearer OR cookie)
interface StudentRequest extends Request {
  authUser?: DbUser;
  authToken?: string;
}

function requireStudent(req: StudentRequest, res: Response, next: NextFunction): void {
  const auth = extractAuth(req, STUDENT_COOKIE_NAME, 'student');
  if (!auth) {
    res.status(401).json({ ok: false, error: 'Please sign in again.' });
    return;
  }
  if (auth.source === 'cookie' && !isValidCsrfForCookie(req)) {
    res.status(403).json({ ok: false, error: 'Invalid request origin.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === auth.session.userId);
  if (!user) {
    res.status(401).json({ ok: false, error: 'Account not found.' });
    return;
  }
  req.authUser = user;
  req.authToken = auth.token;
  next();
}

// Middleware: Require authenticated admin (Bearer OR cookie)
function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = extractAuth(req, ADMIN_COOKIE_NAME, 'admin');
  if (!auth) {
    res.status(401).json({ ok: false, error: 'Admin sign-in required.' });
    return;
  }
  if (auth.source === 'cookie' && !isValidCsrfForCookie(req)) {
    res.status(403).json({ ok: false, error: 'Invalid request origin.' });
    return;
  }
  next();
}

// Validate safe URL for source links
function sanitizeImageDataUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val)) return null;
  if (val.length > 2_000_000) return null;
  return val;
}

// =====================================================================
// HEALTH & PUBLIC SETTINGS
// =====================================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, geminiConfigured: isGeminiConfigured() });
});

app.get('/api/public/settings', (_req, res) => {
  const { settings } = loadDb();
  res.json({
    ok: true,
    settings: {
      videoEnabled: settings.videoEnabled,
      liveVoiceEnabled: settings.liveVoiceEnabled,
      defaultLength: settings.defaultLength,
      customBuddyImages: settings.customBuddyImages,
    },
  });
});

// =====================================================================
// STUDENT AUTH (HYBRID: JSON TOKEN + COOKIE)
// =====================================================================
app.post('/api/auth/login', (req, res) => {
  const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
  const rawPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

  const displayName = cleanDisplayName(rawName);
  const usernameNormalized = normalizeUsername(rawName);

  if (displayName.length < 2) {
    res.status(400).json({ ok: false, error: 'Please enter at least 2 letters for your name.' });
    return;
  }
  if (!/^\d{4}$/.test(rawPin)) {
    res.status(400).json({ ok: false, error: 'Please enter a 4-digit PIN.' });
    return;
  }

  const db = loadDb();
  let user = db.users.find((u) => u.usernameNormalized === usernameNormalized);
  let isNewUser = false;

  if (!user) {
    // Create brand-new account
    const { salt, hash } = hashSecret(rawPin);
    const now = new Date().toISOString();
    user = {
      id: crypto.randomUUID(),
      usernameNormalized,
      displayName,
      pinSalt: salt,
      pinHash: hash,
      level: null,
      goal: null,
      buddyId: null,
      profileComplete: false,
      xp: 0,
      streak: 0,
      streakFreeze: 0,
      lastActiveDate: null,
      weeklyGoal: 3,
      theme: 'light',
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    isNewUser = true;
    saveDb();
  } else {
    // Verify PIN
    if (!verifySecret(rawPin, user.pinSalt, user.pinHash)) {
      res.status(401).json({ ok: false, error: 'Wrong PIN, try again' });
      return;
    }
    user.updatedAt = new Date().toISOString();
    saveDb();
  }

  const { token } = createSession(user.id, 'student');
  setSessionCookie(req, res, STUDENT_COOKIE_NAME, token);

  const bundle = buildUserBundle(user);
  res.json({
    ok: true,
    token,
    user: bundle.user,
    isNewUser,
    profileComplete: user.profileComplete,
    data: bundle,
  });
});

app.post('/api/auth/logout', (req, res) => {
  const auth = extractAuth(req, STUDENT_COOKIE_NAME, 'student');
  if (auth) {
    revokeSession(auth.token);
  }
  clearSessionCookie(req, res, STUDENT_COOKIE_NAME);
  res.json({ ok: true });
});

app.get('/api/me', requireStudent, (req: StudentRequest, res) => {
  const user = req.authUser!;
  const bundle = buildUserBundle(user);
  res.json({
    ok: true,
    user: bundle.user,
    profileComplete: user.profileComplete,
    data: bundle,
  });
});

// =====================================================================
// PROFILE & AUTOSAVE
// =====================================================================
app.put('/api/profile', requireStudent, (req: StudentRequest, res) => {
  const user = req.authUser!;
  const body = req.body ?? {};
  const validLevels: StudentLevel[] = ['junior', 'school', 'college'];

  if (body.level !== undefined && validLevels.includes(body.level)) {
    user.level = body.level;
  }
  if (typeof body.goal === 'string' && body.goal.trim().length > 0) {
    user.goal = body.goal.trim().slice(0, 60);
  }
  if (typeof body.buddyId === 'string' && body.buddyId.trim().length > 0) {
    user.buddyId = body.buddyId.trim().slice(0, 40);
  }
  if (typeof body.weeklyGoal === 'number' && body.weeklyGoal >= 1 && body.weeklyGoal <= 20) {
    user.weeklyGoal = Math.round(body.weeklyGoal);
  }
  if (body.theme === 'light' || body.theme === 'dark') {
    user.theme = body.theme;
  }
  if (body.profileComplete === true && user.level && user.goal && user.buddyId) {
    user.profileComplete = true;
  }
  if (user.level && user.goal && user.buddyId && body.completeOnboarding === true) {
    user.profileComplete = true;
  }
  user.updatedAt = new Date().toISOString();
  saveDb();

  res.json({
    ok: true,
    user: sanitizeUser(user),
    profileComplete: user.profileComplete,
  });
});

// Mark teacher notes as read
app.post('/api/notes/mark-read', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const userId = req.authUser!.id;
  for (const n of db.notes) {
    if (n.userId === userId) n.read = true;
  }
  saveDb();
  res.json({ ok: true });
});

// =====================================================================
// INTERVIEWS
// =====================================================================
app.get('/api/interviews', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const interviews = db.interviews
    .filter((i) => i.userId === req.authUser!.id)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  res.json({ ok: true, interviews });
});

app.post('/api/interviews', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const body = req.body ?? {};
  const validCats = ['general', 'subject', 'pyq', 'custom'];
  const category = validCats.includes(body.category) ? body.category : 'general';
  const targetLength =
    body.targetLength === null || body.targetLength === undefined
      ? null
      : [5, 8, 12].includes(Number(body.targetLength))
        ? Number(body.targetLength)
        : 8;

  const existingCount = db.interviews.filter((i) => i.userId === user.id).length;
  const now = new Date().toISOString();
  const interview: DbInterview = {
    id: crypto.randomUUID(),
    userId: user.id,
    category,
    subject: typeof body.subject === 'string' ? body.subject.slice(0, 60) : undefined,
    targetLength,
    judgeVariant: existingCount % 3,
    status: 'in_progress',
    currentQuestionIndex: 0,
    turns: [],
    cameraUsed: Boolean(body.cameraUsed),
    cameraNotes: [],
    elapsedSec: 0,
    startedAt: now,
    updatedAt: now,
  };
  db.interviews.push(interview);
  bumpStreak(user);
  saveDb();
  res.json({ ok: true, interview, user: sanitizeUser(user) });
});

app.put('/api/interviews/:id', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const interview = db.interviews.find((i) => i.id === req.params.id && i.userId === user.id);
  if (!interview) {
    res.status(404).json({ ok: false, error: 'Interview not found.' });
    return;
  }
  const body = req.body ?? {};
  if (Array.isArray(body.turns)) interview.turns = body.turns;
  if (typeof body.currentQuestionIndex === 'number') interview.currentQuestionIndex = body.currentQuestionIndex;
  if (typeof body.elapsedSec === 'number') interview.elapsedSec = Math.max(0, Math.round(body.elapsedSec));
  if (typeof body.cameraUsed === 'boolean') interview.cameraUsed = body.cameraUsed;
  if (Array.isArray(body.cameraNotes)) interview.cameraNotes = body.cameraNotes.slice(-30);
  if (body.status === 'completed' || body.status === 'in_progress') {
    interview.status = body.status;
    if (body.status === 'completed' && !interview.completedAt) {
      interview.completedAt = new Date().toISOString();
      user.xp += 60 + Math.min(100, interview.turns.length * 10);
      bumpStreak(user);
      awardBadgeIfMissing(user.id, 'first_interview');
      if (interview.turns.length >= 20) awardBadgeIfMissing(user.id, 'marathon');
      if (user.streak >= 7) awardBadgeIfMissing(user.id, 'streak_7');
    }
  }
  if (typeof body.reportId === 'string') interview.reportId = body.reportId;
  interview.updatedAt = new Date().toISOString();
  user.updatedAt = interview.updatedAt;
  saveDb();
  res.json({ ok: true, interview, user: sanitizeUser(user), badges: db.badges.filter((b) => b.userId === user.id) });
});

// =====================================================================
// REPORTS
// =====================================================================
app.get('/api/reports', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const reports = db.reports
    .filter((r) => r.userId === req.authUser!.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  res.json({ ok: true, reports });
});

app.post('/api/reports', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const body = req.body ?? {};
  if (!body.interviewId) {
    res.status(400).json({ ok: false, error: 'Missing interviewId.' });
    return;
  }
  const interview = db.interviews.find((i) => i.id === body.interviewId && i.userId === user.id);
  if (!interview) {
    res.status(404).json({ ok: false, error: 'Interview not found.' });
    return;
  }
  const existing = db.reports.find((r) => r.interviewId === interview.id && r.userId === user.id);
  if (existing) {
    // Update existing report
    Object.assign(existing, {
      overallScore: clamp(Number(body.overallScore) || 0, 0, 100),
      scores: body.scores ?? existing.scores,
      mistakes: Array.isArray(body.mistakes) ? body.mistakes : existing.mistakes,
      fillerWords: body.fillerWords ?? existing.fillerWords,
      wpm: Number(body.wpm) || existing.wpm,
      pauses: Number(body.pauses) || existing.pauses,
      avgAnswerWords: Number(body.avgAnswerWords) || existing.avgAnswerWords,
      strengths: Array.isArray(body.strengths) ? body.strengths : existing.strengths,
      weaknesses: Array.isArray(body.weaknesses) ? body.weaknesses : existing.weaknesses,
      tips: Array.isArray(body.tips) ? body.tips : existing.tips,
      modelAnswers: Array.isArray(body.modelAnswers) ? body.modelAnswers : existing.modelAnswers,
      coachSummary: typeof body.coachSummary === 'string' ? body.coachSummary : existing.coachSummary,
      nextPractice: Array.isArray(body.nextPractice) ? body.nextPractice : existing.nextPractice,
      sources: Array.isArray(body.sources) ? body.sources : existing.sources,
    });
    saveDb();
    res.json({ ok: true, report: existing, user: sanitizeUser(user), badges: db.badges.filter((b) => b.userId === user.id) });
    return;
  }

  const report: DbReport = {
    id: crypto.randomUUID(),
    interviewId: interview.id,
    userId: user.id,
    overallScore: clamp(Number(body.overallScore) || 0, 0, 100),
    scores: {
      grammar: clamp(Number(body.scores?.grammar) || 0, 0, 10),
      vocabulary: clamp(Number(body.scores?.vocabulary) || 0, 0, 10),
      fluency: clamp(Number(body.scores?.fluency) || 0, 0, 10),
      clarity: clamp(Number(body.scores?.clarity) || 0, 0, 10),
      confidence: clamp(Number(body.scores?.confidence) || 0, 0, 10),
      structure: clamp(Number(body.scores?.structure) || 0, 0, 10),
      bodyLanguage:
        body.scores?.bodyLanguage === null || body.scores?.bodyLanguage === undefined
          ? null
          : clamp(Number(body.scores.bodyLanguage), 0, 10),
      timeManagement: clamp(Number(body.scores?.timeManagement) || 0, 0, 10),
    },
    mistakes: Array.isArray(body.mistakes) ? body.mistakes : [],
    fillerWords: body.fillerWords && typeof body.fillerWords === 'object' ? body.fillerWords : {},
    wpm: Number(body.wpm) || 0,
    pauses: Number(body.pauses) || 0,
    avgAnswerWords: Number(body.avgAnswerWords) || 0,
    strengths: Array.isArray(body.strengths) ? body.strengths : [],
    weaknesses: Array.isArray(body.weaknesses) ? body.weaknesses : [],
    tips: Array.isArray(body.tips) ? body.tips.slice(0, 5) : [],
    modelAnswers: Array.isArray(body.modelAnswers) ? body.modelAnswers : [],
    coachSummary: typeof body.coachSummary === 'string' ? body.coachSummary : '',
    nextPractice: Array.isArray(body.nextPractice) ? body.nextPractice : [],
    sources: Array.isArray(body.sources) ? body.sources : [],
    sharedWithTeacher: false,
    createdAt: new Date().toISOString(),
  };

  db.reports.push(report);
  interview.reportId = report.id;
  interview.status = 'completed';
  if (!interview.completedAt) interview.completedAt = report.createdAt;

  // Badge checks
  awardBadgeIfMissing(user.id, 'first_interview');
  if (report.scores.fluency >= 8) awardBadgeIfMissing(user.id, 'fluent_speaker');
  if (report.scores.confidence >= 8) awardBadgeIfMissing(user.id, 'confidence_star');
  if (report.overallScore >= 80) awardBadgeIfMissing(user.id, 'interview_ready');
  const prevReports = db.reports.filter((r) => r.userId === user.id && r.id !== report.id);
  if (prevReports.length > 0) {
    const prevBest = Math.max(...prevReports.map((r) => r.overallScore));
    if (report.overallScore >= prevBest + 10) {
      awardBadgeIfMissing(user.id, 'comeback_kid');
    }
  }

  saveDb();
  res.json({ ok: true, report, user: sanitizeUser(user), badges: db.badges.filter((b) => b.userId === user.id) });
});

app.put('/api/reports/:id/share', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const report = db.reports.find((r) => r.id === req.params.id && r.userId === req.authUser!.id);
  if (!report) {
    res.status(404).json({ ok: false, error: 'Report not found.' });
    return;
  }
  report.sharedWithTeacher = true;
  saveDb();
  res.json({ ok: true, report });
});

// =====================================================================
// QUIZZES & ATTEMPTS
// =====================================================================
app.get('/api/quizzes', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const quizzes = db.quizzes.filter((q) => {
    if (q.status !== 'published') return false;
    if (q.audience === 'all') return true;
    if (q.audience === 'level') return q.level === 'all' || q.level === user.level;
    if (q.audience === 'selected') return q.targetUserIds.includes(user.id);
    return true;
  });
  res.json({ ok: true, quizzes });
});

app.get('/api/custom-questions', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const questions = db.customQuestions.filter(
    (q) => q.active && (q.level === 'all' || q.level === user.level),
  );
  res.json({ ok: true, questions });
});

app.post('/api/quiz-attempts', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const body = req.body ?? {};
  const score = Math.max(0, Number(body.score) || 0);
  const total = Math.max(1, Number(body.total) || 1);
  const percentage = Math.round((score / total) * 100);

  const attempt: DbQuizAttempt = {
    id: crypto.randomUUID(),
    userId: user.id,
    quizId: String(body.quizId || 'daily'),
    quizTitle: String(body.quizTitle || 'Daily Quiz').slice(0, 120),
    isDaily: Boolean(body.isDaily),
    score,
    total,
    percentage,
    topicResults: body.topicResults && typeof body.topicResults === 'object' ? body.topicResults : {},
    answers: Array.isArray(body.answers) ? body.answers : [],
    completedAt: new Date().toISOString(),
  };

  db.quizAttempts.push(attempt);
  user.xp += score * 10 + 20;
  bumpStreak(user);
  if (user.streak >= 7) awardBadgeIfMissing(user.id, 'streak_7');
  if (percentage >= 90) awardBadgeIfMissing(user.id, 'quiz_master');
  user.updatedAt = attempt.completedAt;
  saveDb();

  res.json({
    ok: true,
    attempt,
    user: sanitizeUser(user),
    badges: db.badges.filter((b) => b.userId === user.id),
  });
});

// =====================================================================
// GRAMMAR PROGRESS
// =====================================================================
app.put('/api/grammar-progress', requireStudent, (req: StudentRequest, res) => {
  const db = loadDb();
  const user = req.authUser!;
  const body = req.body ?? {};
  let gp = db.grammarProgress.find((g) => g.userId === user.id);
  const now = new Date().toISOString();
  if (!gp) {
    gp = {
      userId: user.id,
      topicMastery: {},
      fixedMistakeKeys: [],
      reviewQueue: [],
      updatedAt: now,
    };
    db.grammarProgress.push(gp);
  }
  if (body.topicMastery && typeof body.topicMastery === 'object') {
    gp.topicMastery = body.topicMastery;
  }
  if (Array.isArray(body.fixedMistakeKeys)) {
    const keys: string[] = body.fixedMistakeKeys.map((k: unknown) => String(k));
    gp.fixedMistakeKeys = Array.from(new Set(keys)).slice(-500);
  }
  if (Array.isArray(body.reviewQueue)) {
    gp.reviewQueue = body.reviewQueue.slice(-100);
  }
  gp.updatedAt = now;
  const xpBonus = Math.min(40, Math.max(0, Number(body.xpBonus) || 0));
  if (xpBonus > 0) {
    user.xp += xpBonus;
    bumpStreak(user);
  }
  if (gp.fixedMistakeKeys.length >= 10) {
    awardBadgeIfMissing(user.id, 'grammar_hero');
  }
  saveDb();
  res.json({
    ok: true,
    grammarProgress: gp,
    user: sanitizeUser(user),
    badges: db.badges.filter((b) => b.userId === user.id),
  });
});

// =====================================================================
// GEMINI SERVER PROXY ROUTES (NO KEY IN CLIENT)
// =====================================================================
app.post('/api/gemini/interview-turn', requireStudent, async (req: StudentRequest, res) => {
  const user = req.authUser!;
  if (!allowAiRequest(user.id)) {
    res.status(429).json({ ok: false, error: 'Too many requests, please wait a moment.' });
    return;
  }
  const { level, goal, category, subject, nextBankQuestion, studentAnswer, lastTurns, questionIndex, targetLength } = req.body ?? {};
  const db = loadDb();
  if (!isGeminiConfigured()) {
    res.status(503).json({ ok: false, code: 'GEMINI_NOT_CONFIGURED' });
    return;
  }
  try {
    const sys = `You are a formal, courteous senior interviewer at a premier institution, interviewing a candidate at level "${level || user.level || 'school'}" for "${goal || user.goal || 'Premier Institute'}" on "${category}${subject ? ` - ${subject}` : ''}".
Ask exactly ONE question at a time, clear and concise. Use formal, respectful language ("Thank you.", "I see.", "Could you elaborate?").
React in at most ONE short sentence. Ask either a brief answer-aware follow-up OR smoothly move to the next question.
Never reveal scores or mistakes during the interview. Never be rude or humiliating.
For Junior level (ages 8-12), remain formal yet warm with simple words.
Keep total spoken reply (reaction + question) under 35 words. Never ask for personal data beyond the first name.`;

    const recent = Array.isArray(lastTurns)
      ? lastTurns
          .slice(-3)
          .map((t: { question?: string; answer?: string }) => `Q: ${t.question}\nA: ${t.answer}`)
          .join('\n')
      : '';
    const prompt = `Turn ${Number(questionIndex) + 1}${targetLength ? ` of ${targetLength}` : ' (Unlimited)'}.
Recent exchange:
${recent || '(opening turn)'}

Latest candidate answer: "${String(studentAnswer || '').slice(0, 700)}"
Suggested next bank question (use or adapt naturally if moving forward, or ask a sharp 1-sentence follow-up): "${String(nextBankQuestion || '').slice(0, 300)}"

Return JSON with:
- reaction: brief formal acknowledgment (max 10 words, e.g. "Thank you for sharing that.")
- question: exactly one concise question (max 25 words)
- isFollowUp: boolean (true if probing the candidate's latest answer)
- hint: short sentence-starter hint (max 12 words, never the full answer)`;

    const result = await generateStructuredJson<{
      reaction: string;
      question: string;
      isFollowUp: boolean;
      hint: string;
    }>({
      prompt,
      systemInstruction: sys,
      model: db.settings.fastModel || 'gemini-3.5-flash-lite',
      thinkingLevel: 'minimal',
      timeoutMs: 8000,
      schema: {
        type: 'object',
        properties: {
          reaction: { type: 'string' },
          question: { type: 'string' },
          isFollowUp: { type: 'boolean' },
          hint: { type: 'string' },
        },
        required: ['reaction', 'question', 'isFollowUp', 'hint'],
      },
    });
    res.json({ ok: true, result });
  } catch (err) {
    console.error('[gemini/interview-turn]', err instanceof Error ? err.message : err);
    res.status(502).json({ ok: false, error: 'Coach is taking a moment — using next planned question.' });
  }
});

app.post('/api/gemini/evaluate-answer', requireStudent, async (req: StudentRequest, res) => {
  const user = req.authUser!;
  if (!allowAiRequest(user.id)) {
    res.status(429).json({ ok: false, error: 'Rate limit reached.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({ ok: false, code: 'GEMINI_NOT_CONFIGURED' });
    return;
  }
  const { question, answer, level, goal, questionIndex } = req.body ?? {};
  const db = loadDb();
  try {
    const prompt = `Evaluate this single mock-interview answer for a "${level || user.level || 'school'}" student aiming for "${goal || user.goal || 'admission'}".
Question: "${String(question || '').slice(0, 300)}"
Answer: "${String(answer || '').slice(0, 800)}"

Be concise, encouraging, accurate. Identify up to 3 genuine English/structure mistakes (skip trivial punctuation). For Junior level use encouraging simple wording.
Return JSON: score (0-10), mistakes ([{original, corrected, explanation, type}]), corrected (improved version of answer), note (one short tip), modelAnswer (concise model answer, max 50 words).`;

    const result = await generateStructuredJson<{
      score: number;
      mistakes: Array<{ original: string; corrected: string; explanation: string; type: string }>;
      corrected: string;
      note: string;
      modelAnswer: string;
    }>({
      prompt,
      model: db.settings.fastModel || 'gemini-3.5-flash-lite',
      thinkingLevel: 'minimal',
      timeoutMs: 9000,
      schema: {
        type: 'object',
        properties: {
          score: { type: 'number' },
          mistakes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                corrected: { type: 'string' },
                explanation: { type: 'string' },
                type: { type: 'string' },
              },
              required: ['original', 'corrected', 'explanation', 'type'],
            },
          },
          corrected: { type: 'string' },
          note: { type: 'string' },
          modelAnswer: { type: 'string' },
        },
        required: ['score', 'mistakes', 'corrected', 'note', 'modelAnswer'],
      },
    });
    res.json({
      ok: true,
      result: {
        score: clamp(Number(result.score) || 6, 0, 10),
        mistakes: (result.mistakes || []).slice(0, 4).map((m) => ({
          ...m,
          questionIndex: Number(questionIndex) || 0,
        })),
        corrected: result.corrected || '',
        note: result.note || '',
        modelAnswer: result.modelAnswer || '',
      },
    });
  } catch (err) {
    console.error('[gemini/evaluate-answer]', err instanceof Error ? err.message : err);
    res.status(502).json({ ok: false, error: 'Incremental evaluation unavailable.' });
  }
});

app.post('/api/gemini/report-summary', requireStudent, async (req: StudentRequest, res) => {
  const user = req.authUser!;
  if (!allowAiRequest(user.id)) {
    res.status(429).json({ ok: false, error: 'Rate limit reached.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({ ok: false, code: 'GEMINI_NOT_CONFIGURED' });
    return;
  }
  const { level, goal, statsSummary, mistakeTypes, sampleQA } = req.body ?? {};
  const db = loadDb();
  try {
    const prompt = `You are the friendly English Web Coach summarizing a mock interview for ${user.displayName} (level: ${level || user.level}, goal: ${goal || user.goal}).
Stats: ${JSON.stringify(statsSummary || {})}
Frequent mistake types: ${JSON.stringify(mistakeTypes || {})}
Sample Q&A scores: ${JSON.stringify(sampleQA || []).slice(0, 1200)}

Provide encouraging, specific, honest feedback.
Return JSON with:
- strengths: 2-3 short bullet strings
- weaknesses: 2-3 short bullet strings
- tips: EXACTLY 5 objects {title, detail, exercise} — practical, tailored to this student
- coachSummary: 1 warm paragraph (55-80 words) covering strengths, areas to polish, and what to practise tomorrow
- nextPractice: 2-3 short practice suggestions`;

    const result = await generateStructuredJson<{
      strengths: string[];
      weaknesses: string[];
      tips: Array<{ title: string; detail: string; exercise: string }>;
      coachSummary: string;
      nextPractice: string[];
    }>({
      prompt,
      model: db.settings.fastModel || 'gemini-3.5-flash-lite',
      thinkingLevel: 'minimal',
      timeoutMs: 9500,
      schema: {
        type: 'object',
        properties: {
          strengths: { type: 'array', items: { type: 'string' } },
          weaknesses: { type: 'array', items: { type: 'string' } },
          tips: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                detail: { type: 'string' },
                exercise: { type: 'string' },
              },
              required: ['title', 'detail', 'exercise'],
            },
          },
          coachSummary: { type: 'string' },
          nextPractice: { type: 'array', items: { type: 'string' } },
        },
        required: ['strengths', 'weaknesses', 'tips', 'coachSummary', 'nextPractice'],
      },
    });
    res.json({ ok: true, result });
  } catch (err) {
    console.error('[gemini/report-summary]', err instanceof Error ? err.message : err);
    res.status(502).json({ ok: false, error: 'Summary generation timed out.' });
  }
});

app.post('/api/gemini/camera-observe', requireStudent, async (req: StudentRequest, res) => {
  const user = req.authUser!;
  if (!allowAiRequest(user.id, 15)) {
    res.status(429).json({ ok: false, error: 'Skipping frame.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({ ok: false, code: 'GEMINI_NOT_CONFIGURED' });
    return;
  }
  const { imageBase64 } = req.body ?? {};
  if (typeof imageBase64 !== 'string' || imageBase64.length > 200_000) {
    res.status(400).json({ ok: false, error: 'Invalid frame.' });
    return;
  }
  const db = loadDb();
  try {
    const clean = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const result = await generateStructuredJson<{
      eyeContact: string;
      posture: string;
      smile: string;
      fidgeting: string;
      lighting: string;
      notes: string;
    }>({
      prompt: 'Briefly describe interview body language in this frame. Return concise labels (good/fair/needs focus) and one gentle 6-word note. Never store or identify the person.',
      image: { mimeType: 'image/jpeg', data: clean },
      model: db.settings.fastModel || 'gemini-3.5-flash-lite',
      thinkingLevel: 'minimal',
      timeoutMs: 7000,
      schema: {
        type: 'object',
        properties: {
          eyeContact: { type: 'string' },
          posture: { type: 'string' },
          smile: { type: 'string' },
          fidgeting: { type: 'string' },
          lighting: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['eyeContact', 'posture', 'smile', 'fidgeting', 'lighting', 'notes'],
      },
    });
    res.json({ ok: true, result });
  } catch {
    res.status(502).json({ ok: false, error: 'Skipped observation.' });
  }
});

// =====================================================================
// ADMIN AUTH & PANEL ROUTES
// =====================================================================
app.get('/api/admin/status', (req, res) => {
  const db = loadDb();
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const claimedHash = Boolean(db.settings.adminPasscodeHash && db.settings.adminPasscodeSalt);
  const auth = extractAuth(req, ADMIN_COOKIE_NAME, 'admin');
  res.json({
    ok: true,
    configured: envConfigured || claimedHash,
    authenticated: Boolean(auth),
  });
});

app.post('/api/admin/setup', (req, res) => {
  const db = loadDb();
  if (process.env.ADMIN_PASSCODE?.trim() || db.settings.adminPasscodeHash) {
    res.status(409).json({ ok: false, error: 'Admin passcode is already configured.' });
    return;
  }
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6) {
    res.status(400).json({ ok: false, error: 'Choose a passcode with at least 6 characters.' });
    return;
  }
  const { salt, hash } = hashSecret(passcode);
  db.settings.adminPasscodeSalt = salt;
  db.settings.adminPasscodeHash = hash;
  db.settings.updatedAt = new Date().toISOString();
  saveDb();

  const { token } = createSession('admin', 'admin');
  setSessionCookie(req, res, ADMIN_COOKIE_NAME, token);
  res.json({ ok: true, token });
});

app.post('/api/admin/login', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ ok: false, error: 'Please enter the admin passcode.' });
    return;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const db = loadDb();
  let valid = false;

  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length === b.length) {
      valid = crypto.timingSafeEqual(a, b);
    }
  } else if (db.settings.adminPasscodeSalt && db.settings.adminPasscodeHash) {
    valid = verifySecret(passcode, db.settings.adminPasscodeSalt, db.settings.adminPasscodeHash);
  } else {
    res.status(409).json({ ok: false, needsSetup: true, error: 'Set up the admin passcode first.' });
    return;
  }

  if (!valid) {
    res.status(401).json({ ok: false, error: 'Incorrect admin passcode.' });
    return;
  }
  const { token } = createSession('admin', 'admin');
  setSessionCookie(req, res, ADMIN_COOKIE_NAME, token);
  res.json({ ok: true, token });
});

app.post('/api/admin/logout', (req, res) => {
  const auth = extractAuth(req, ADMIN_COOKIE_NAME, 'admin');
  if (auth) revokeSession(auth.token);
  clearSessionCookie(req, res, ADMIN_COOKIE_NAME);
  res.json({ ok: true });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({
    ok: true,
    users: db.users.map(sanitizeUser),
    interviews: db.interviews,
    reports: db.reports,
    quizzes: db.quizzes,
    quizAttempts: db.quizAttempts,
    customQuestions: db.customQuestions,
    notes: db.notes,
    badges: db.badges,
    settings: {
      videoEnabled: db.settings.videoEnabled,
      liveVoiceEnabled: db.settings.liveVoiceEnabled,
      defaultLength: db.settings.defaultLength,
      aiModel: db.settings.aiModel,
      fastModel: db.settings.fastModel,
      customBuddyImages: db.settings.customBuddyImages,
      updatedAt: db.settings.updatedAt,
      geminiConfigured: isGeminiConfigured(),
      envPasscodeSet: Boolean(process.env.ADMIN_PASSCODE?.trim()),
    },
  });
});

app.post('/api/admin/notes', requireAdmin, (req, res) => {
  const db = loadDb();
  const userId = String(req.body?.userId || '');
  const message = String(req.body?.message || '').trim().slice(0, 300);
  if (!db.users.some((u) => u.id === userId) || !message) {
    res.status(400).json({ ok: false, error: 'Select a student and write a note.' });
    return;
  }
  const note = {
    id: crypto.randomUUID(),
    userId,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notes.push(note);
  saveDb();
  res.json({ ok: true, note });
});

app.post('/api/admin/quizzes', requireAdmin, (req, res) => {
  const db = loadDb();
  const body = req.body ?? {};
  const now = new Date().toISOString();
  const quiz: DbQuiz = {
    id: crypto.randomUUID(),
    title: String(body.title || 'Untitled Quiz').trim().slice(0, 120),
    level: ['junior', 'school', 'college', 'all'].includes(body.level) ? body.level : 'all',
    topic: String(body.topic || 'General English').slice(0, 80),
    dueDate: typeof body.dueDate === 'string' && body.dueDate ? body.dueDate : null,
    audience: ['all', 'level', 'selected'].includes(body.audience) ? body.audience : 'all',
    targetUserIds: Array.isArray(body.targetUserIds) ? body.targetUserIds.map(String) : [],
    status: body.status === 'published' ? 'published' : 'draft',
    questions: Array.isArray(body.questions) ? body.questions : [],
    createdAt: now,
    updatedAt: now,
  };
  db.quizzes.push(quiz);
  saveDb();
  res.json({ ok: true, quiz });
});

app.put('/api/admin/quizzes/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const quiz = db.quizzes.find((q) => q.id === req.params.id);
  if (!quiz) {
    res.status(404).json({ ok: false, error: 'Quiz not found.' });
    return;
  }
  const body = req.body ?? {};
  if (typeof body.title === 'string') quiz.title = body.title.trim().slice(0, 120);
  if (['junior', 'school', 'college', 'all'].includes(body.level)) quiz.level = body.level;
  if (typeof body.topic === 'string') quiz.topic = body.topic.slice(0, 80);
  if (body.dueDate !== undefined) quiz.dueDate = body.dueDate || null;
  if (['all', 'level', 'selected'].includes(body.audience)) quiz.audience = body.audience;
  if (Array.isArray(body.targetUserIds)) quiz.targetUserIds = body.targetUserIds.map(String);
  if (body.status === 'published' || body.status === 'draft') quiz.status = body.status;
  if (Array.isArray(body.questions)) quiz.questions = body.questions;
  quiz.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ok: true, quiz });
});

app.delete('/api/admin/quizzes/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.quizzes = db.quizzes.filter((q) => q.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.post('/api/admin/custom-questions', requireAdmin, (req, res) => {
  const db = loadDb();
  const body = req.body ?? {};
  const now = new Date().toISOString();
  const q: DbCustomQuestion = {
    id: crypto.randomUUID(),
    level: ['junior', 'school', 'college', 'all'].includes(body.level) ? body.level : 'all',
    subject: String(body.subject || 'General').slice(0, 60),
    question: String(body.question || '').trim().slice(0, 300),
    followUp: String(body.followUp || '').trim().slice(0, 240),
    idealNote: String(body.idealNote || '').trim().slice(0, 400),
    active: body.active !== false,
    createdAt: now,
    updatedAt: now,
  };
  if (!q.question) {
    res.status(400).json({ ok: false, error: 'Question text is required.' });
    return;
  }
  db.customQuestions.push(q);
  saveDb();
  res.json({ ok: true, question: q });
});

app.put('/api/admin/custom-questions/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const q = db.customQuestions.find((item) => item.id === req.params.id);
  if (!q) {
    res.status(404).json({ ok: false, error: 'Question not found.' });
    return;
  }
  const body = req.body ?? {};
  if (['junior', 'school', 'college', 'all'].includes(body.level)) q.level = body.level;
  if (typeof body.subject === 'string') q.subject = body.subject.slice(0, 60);
  if (typeof body.question === 'string') q.question = body.question.trim().slice(0, 300);
  if (typeof body.followUp === 'string') q.followUp = body.followUp.trim().slice(0, 240);
  if (typeof body.idealNote === 'string') q.idealNote = body.idealNote.trim().slice(0, 400);
  if (typeof body.active === 'boolean') q.active = body.active;
  q.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ok: true, question: q });
});

app.delete('/api/admin/custom-questions/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.customQuestions = db.customQuestions.filter((q) => q.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = loadDb();
  const body = req.body ?? {};
  if (typeof body.videoEnabled === 'boolean') db.settings.videoEnabled = body.videoEnabled;
  if (typeof body.liveVoiceEnabled === 'boolean') db.settings.liveVoiceEnabled = body.liveVoiceEnabled;
  if ([5, 8, 12].includes(Number(body.defaultLength))) db.settings.defaultLength = Number(body.defaultLength);
  if (typeof body.aiModel === 'string' && body.aiModel.trim()) db.settings.aiModel = body.aiModel.trim().slice(0, 60);
  if (typeof body.fastModel === 'string' && body.fastModel.trim()) db.settings.fastModel = body.fastModel.trim().slice(0, 60);
  if (body.customBuddyImage && typeof body.customBuddyImage === 'object') {
    const { buddyId, dataUrl } = body.customBuddyImage;
    if (typeof buddyId === 'string') {
      if (dataUrl === null) {
        delete db.settings.customBuddyImages[buddyId];
      } else {
        const cleanUrl = sanitizeImageDataUrl(dataUrl);
        if (cleanUrl) {
          db.settings.customBuddyImages[buddyId] = cleanUrl;
        }
      }
    }
  }
  db.settings.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ok: true, settings: db.settings });
});

app.post('/api/gemini/generate-quiz', requireAdmin, async (req, res) => {
  if (!isGeminiConfigured()) {
    res.status(503).json({ ok: false, error: 'Gemini API key is not configured.' });
    return;
  }
  const { topic, level, count } = req.body ?? {};
  const n = Math.min(10, Math.max(1, Number(count) || 5));
  const db = loadDb();
  try {
    const prompt = `Write ${n} quiz questions about "${String(topic || 'English grammar').slice(0, 80)}" for level "${String(level || 'school')}".
Write like an experienced Indian school English teacher setting an exam paper.
Vary the format (error spotting, fill in the blank, sentence improvement, idiom, synonym/antonym) and topic.
Use realistic everyday Indian contexts (cricket, school, markets, monsoon, festivals, family, travel).
Avoid cliché AI phrasing (never use "delve", "tapestry", "realm", or repeated "Which of the following..." openers).
Distractors must reflect typical student mistakes. Keep explanations under 20 words.`;

    const result = await generateStructuredJson<{
      questions: Array<{
        prompt: string;
        format: string;
        topic: string;
        options: [string, string, string, string];
        correctIndex: number;
        explanation: string;
      }>;
    }>({
      prompt,
      model: db.settings.aiModel || 'gemini-helium',
      thinkingLevel: 'low',
      timeoutMs: 15000,
      schema: {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                prompt: { type: 'string' },
                format: { type: 'string' },
                topic: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                correctIndex: { type: 'integer' },
                explanation: { type: 'string' },
              },
              required: ['prompt', 'format', 'topic', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['questions'],
      },
    });
    res.json({ ok: true, questions: result.questions || [] });
  } catch (err) {
    console.error('[gemini/generate-quiz]', err);
    res.status(502).json({ ok: false, error: 'Could not generate questions right now.' });
  }
});

app.post('/api/gemini/weak-areas-summary', requireAdmin, async (req, res) => {
  if (!isGeminiConfigured()) {
    res.status(503).json({ ok: false, error: 'Gemini API key is not configured.' });
    return;
  }
  const { mistakeCounts, topicAccuracy, skillAverages } = req.body ?? {};
  const db = loadDb();
  try {
    const result = await generateStructuredJson<{
      summary: string;
      focusTopics: string[];
    }>({
      prompt: `Summarize class-wide weak areas for a teacher in plain English.
Mistake counts: ${JSON.stringify(mistakeCounts || {})}
Quiz topic accuracy: ${JSON.stringify(topicAccuracy || {})}
Average skill scores (0-10): ${JSON.stringify(skillAverages || {})}
Return a concise 60-word summary and 3 recommended class focus topics.`,
      model: db.settings.fastModel || 'gemini-3.5-flash-lite',
      thinkingLevel: 'minimal',
      timeoutMs: 10000,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          focusTopics: { type: 'array', items: { type: 'string' } },
        },
        required: ['summary', 'focusTopics'],
      },
    });
    res.json({ ok: true, result });
  } catch {
    res.status(502).json({ ok: false, error: 'Summary unavailable.' });
  }
});

app.get('/api/admin/export', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({
    ok: true,
    exportedAt: new Date().toISOString(),
    users: db.users.map(sanitizeUser),
    interviews: db.interviews,
    reports: db.reports,
    quizzes: db.quizzes,
    quizAttempts: db.quizAttempts,
    customQuestions: db.customQuestions,
    notes: db.notes,
  });
});

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

// =====================================================================
// FRONTEND SERVING (DEV VITE MIDDLEWARE / PROD DIST)
// =====================================================================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpeakUp Interview Academy listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
