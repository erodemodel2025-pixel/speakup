import {
  ArrowRight,
  BookOpen,
  Flame,
  MessageSquareHeart,
  Mic,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { BuddyAvatar } from '../components/BuddyAvatar';
import { getBuddyById } from '../constants/buddies';
import { useAppStore } from '../store/useAppStore';

export function HomePage() {
  const user = useAppStore((s) => s.user);
  const interviews = useAppStore((s) => s.interviews);
  const reports = useAppStore((s) => s.reports);
  const quizAttempts = useAppStore((s) => s.quizAttempts);
  const quizzes = useAppStore((s) => s.quizzes);
  const notes = useAppStore((s) => s.notes);
  const markNotesRead = useAppStore((s) => s.markNotesRead);
  const setRoute = useAppStore((s) => s.setRoute);
  const setInterviewConfig = useAppStore((s) => s.setInterviewConfig);
  const setActiveTeacherQuizId = useAppStore((s) => s.setActiveTeacherQuizId);

  if (!user) return null;

  const buddy = getBuddyById(user.buddyId);
  const levelNum = Math.floor(user.xp / 200) + 1;
  const xpIntoLevel = user.xp % 200;
  const xpPct = Math.round((xpIntoLevel / 200) * 100);

  const unfinished = interviews.find((i) => i.status === 'in_progress');
  const latestReport = reports[0];
  const avgScore =
    reports.length > 0
      ? Math.round(reports.reduce((acc, r) => acc + r.overallScore, 0) / reports.length)
      : null;

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklyDone = interviews.filter(
    (i) => i.status === 'completed' && Date.parse(i.completedAt || i.updatedAt) >= weekAgo,
  ).length;
  const weeklyPct = Math.min(100, Math.round((weeklyDone / Math.max(1, user.weeklyGoal)) * 100));

  const today = new Date().toISOString().slice(0, 10);
  const dailyDoneToday = quizAttempts.some((a) => a.isDaily && a.completedAt.startsWith(today));

  const unreadNotes = notes.filter((n) => !n.read);

  const resumeInterview = () => {
    if (!unfinished) return;
    setInterviewConfig({
      category: unfinished.category,
      subject: unfinished.subject || 'Maths',
      targetLength: unfinished.targetLength,
      resumeInterviewId: unfinished.id,
    });
    setRoute('interview-check');
  };

  return (
    <div className="space-y-6">
      {/* Top XP & Streak Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-[200px] flex-1">
          <div className="text-sm font-bold text-indigo-700 dark:text-indigo-400 whitespace-nowrap tabular-nums">
            Level {levelNum}
          </div>
          <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
            {user.xp} XP
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Flame className="w-4 h-4 text-orange-500" />
            {user.streak} day streak
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span>Goal: {user.goal || 'General'}</span>
        </div>
      </div>

      {/* Teacher Encouragement Notes */}
      {unreadNotes.length > 0 && (
        <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <MessageSquareHeart className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-teal-900 dark:text-teal-200">
                Note from your teacher
              </p>
              <p className="text-base text-teal-800 dark:text-teal-100 mt-0.5">
                {unreadNotes[0].message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={markNotesRead}
            className="text-xs font-bold text-teal-700 dark:text-teal-300 underline cursor-pointer shrink-0"
          >
            Got it
          </button>
        </div>
      )}

      {/* 1. HERO: INTERVIEW (BIGGEST & FIRST) */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 sm:p-8 lg:p-10 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm font-medium text-indigo-200">
              {buddy.name} says: {buddy.catchphrase}
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              Hello, {user.displayName}
            </h1>
            <p className="mt-2 text-lg text-indigo-100">
              Practice like the real thing inside our formal interview room.
            </p>

            <div className="mt-6 flex flex-wrap justify-center sm:justify-start gap-3">
              <button
                type="button"
                onClick={() => {
                  setInterviewConfig({ resumeInterviewId: null });
                  setRoute('interview-setup');
                }}
                className="min-h-[60px] px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 text-lg font-bold inline-flex items-center gap-2.5 transition-all cursor-pointer shadow-md"
              >
                <Mic className="w-5 h-5" />
                <span>Start Interview</span>
              </button>
            </div>
          </div>

          <div className="shrink-0">
            <BuddyAvatar buddyId={user.buddyId} size={142} mood="happy" />
          </div>
        </div>
      </section>

      {/* 2. CONTINUE WHERE YOU LEFT OFF (if any) */}
      {unfinished && (
        <section className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Continue where you left off
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {unfinished.category.toUpperCase()} interview · Question {unfinished.currentQuestionIndex + 1}
              {unfinished.targetLength ? ` of ${unfinished.targetLength}` : ' · Unlimited'}
            </p>
          </div>
          <button
            type="button"
            onClick={resumeInterview}
            className="min-h-[52px] px-6 rounded-2xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            <span>Resume Interview</span>
          </button>
        </section>
      )}

      {/* 3. DAILY QUIZ + 4. MY PROGRESS STRIP */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Daily Quiz Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {dailyDoneToday ? 'Completed today' : '10 questions · ~5 min'}
              </span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Daily English Quiz
            </h2>
            <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
              {dailyDoneToday
                ? 'Nice work today! Come back tomorrow or try a grammar fix session.'
                : 'Exam-style error spotting, idioms, and everyday vocabulary.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTeacherQuizId(null);
              setRoute('practice');
            }}
            className="min-h-[54px] w-full rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>{dailyDoneToday ? 'Open Practice' : 'Start Quiz'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* My Progress Strip */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {reports.length} report{reports.length === 1 ? '' : 's'}
              </span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              My Progress
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Average Score</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {avgScore !== null ? `${avgScore}/100` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Weekly Goal</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {weeklyDone}/{user.weeklyGoal}
                </p>
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-teal-500 transition-all duration-300"
                style={{ width: `${weeklyPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="min-h-[54px] w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-900 dark:text-white font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>{latestReport ? 'View Full Progress' : 'Open Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>

      {/* Assigned by Teacher (only when teacher created published quizzes) */}
      {quizzes.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Assigned by your teacher
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {quizzes.slice(0, 3).map((q) => (
              <div key={q.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{q.title}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {q.topic} · {q.questions.length} questions
                    {q.dueDate ? ` · Due ${new Date(q.dueDate).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTeacherQuizId(q.id);
                    setRoute('practice');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
