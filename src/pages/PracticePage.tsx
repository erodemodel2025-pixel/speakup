import { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Flame, Wrench, XCircle } from 'lucide-react';
import { BuddyAvatar } from '../components/BuddyAvatar';
import { getDailyQuizQuestions } from '../constants/quizBank';
import { apiFetch } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import type { BadgeRecord, QuizAttempt, QuizQuestion, User } from '../types';

export function PracticePage() {
  const user = useAppStore((s) => s.user);
  const quizzes = useAppStore((s) => s.quizzes);
  const quizAttempts = useAppStore((s) => s.quizAttempts);
  const activeTeacherQuizId = useAppStore((s) => s.activeTeacherQuizId);
  const setActiveTeacherQuizId = useAppStore((s) => s.setActiveTeacherQuizId);
  const addQuizAttempt = useAppStore((s) => s.addQuizAttempt);
  const setUser = useAppStore((s) => s.setUser);
  const setBadges = useAppStore((s) => s.setBadges);
  const setRoute = useAppStore((s) => s.setRoute);

  const [tab, setTab] = useState<'daily' | 'teacher'>(activeTeacherQuizId ? 'teacher' : 'daily');
  const [activeQuizId, setActiveQuizId] = useState<string | null>(activeTeacherQuizId);
  const [started, setStarted] = useState(Boolean(activeTeacherQuizId));
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<{ questionId: string; selectedIndex: number; correctIndex: number; topic: string }>>([]);
  const [finished, setFinished] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  // Weak topics computed from past attempts
  const weakTopics = useMemo(() => {
    const stats: Record<string, { c: number; t: number }> = {};
    for (const a of quizAttempts) {
      for (const [k, v] of Object.entries(a.topicResults || {})) {
        stats[k] = { c: (stats[k]?.c || 0) + v.correct, t: (stats[k]?.t || 0) + v.total };
      }
    }
    return Object.entries(stats)
      .filter(([, v]) => v.t >= 2 && v.c / v.t < 0.7)
      .map(([k]) => k);
  }, [quizAttempts]);

  const dailyQuestions = useMemo(
    () => getDailyQuizQuestions(today, user?.level ?? 'school', weakTopics),
    [today, user?.level, weakTopics],
  );

  const teacherQuiz = activeQuizId ? quizzes.find((q) => q.id === activeQuizId) : null;
  const activeQuestions: QuizQuestion[] = teacherQuiz ? teacherQuiz.questions : dailyQuestions;
  const currentQ = activeQuestions[qIdx];

  const startQuiz = (teacherId: string | null) => {
    setActiveQuizId(teacherId);
    setActiveTeacherQuizId(teacherId);
    setStarted(true);
    setQIdx(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
  };

  const handleSelectOption = (optIdx: number) => {
    if (selected !== null || !currentQ) return;
    setSelected(optIdx);
    setAnswers((prev) => [
      ...prev,
      {
        questionId: currentQ.id,
        selectedIndex: optIdx,
        correctIndex: currentQ.correctIndex,
        topic: currentQ.topic,
      },
    ]);
  };

  const handleNext = async () => {
    if (qIdx + 1 < activeQuestions.length) {
      setQIdx((i) => i + 1);
      setSelected(null);
      return;
    }

    // Complete & persist quiz attempt
    const allAnswers = answers;
    const score = allAnswers.filter((a) => a.selectedIndex === a.correctIndex).length;
    const total = activeQuestions.length;
    const topicResults: Record<string, { correct: number; total: number }> = {};
    for (const a of allAnswers) {
      topicResults[a.topic] = {
        correct: (topicResults[a.topic]?.correct || 0) + (a.selectedIndex === a.correctIndex ? 1 : 0),
        total: (topicResults[a.topic]?.total || 0) + 1,
      };
    }

    setFinished(true);
    if (score / Math.max(1, total) >= 0.7) {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    }

    const res = await apiFetch<{
      ok: boolean;
      attempt: QuizAttempt;
      user?: User;
      badges?: BadgeRecord[];
    }>('/api/quiz-attempts', {
      method: 'POST',
      body: JSON.stringify({
        quizId: teacherQuiz ? teacherQuiz.id : `daily-${today}-${user?.level || 'school'}`,
        quizTitle: teacherQuiz ? teacherQuiz.title : 'Daily English Quiz',
        isDaily: !teacherQuiz,
        score,
        total,
        topicResults,
        answers: allAnswers,
      }),
    });

    if (res.ok && res.data?.attempt) {
      addQuizAttempt(res.data.attempt);
      if (res.data.user) setUser(res.data.user);
      if (res.data.badges) setBadges(res.data.badges);
    }
  };

  // Active quiz playing view
  if (started && currentQ && !finished) {
    const pct = Math.round(((qIdx + (selected !== null ? 1 : 0)) / Math.max(1, activeQuestions.length)) * 100);
    const isCorrect = selected === currentQ.correctIndex;
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between text-sm font-semibold text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setStarted(false)}
            className="hover:text-indigo-600 cursor-pointer"
          >
            Exit Quiz
          </button>
          <span className="tabular-nums">
            Question {qIdx + 1} of {activeQuestions.length}
          </span>
        </div>

        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full bg-teal-500 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-teal-600 dark:text-teal-400">
                {currentQ.format} · {currentQ.topic}
              </p>
              <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                {currentQ.prompt}
              </h2>
            </div>
            <BuddyAvatar
              buddyId={user?.buddyId}
              size={58}
              mood={selected === null ? 'happy' : isCorrect ? 'cheer' : 'think'}
            />
          </div>

          <div className="grid gap-3">
            {currentQ.options.map((opt, i) => {
              let style = 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50 dark:bg-slate-800';
              if (selected !== null) {
                if (i === currentQ.correctIndex) {
                  style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                } else if (i === selected) {
                  style = 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                } else {
                  style = 'border-slate-200 dark:border-slate-800 opacity-60';
                }
              }
              return (
                <button
                  key={i}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handleSelectOption(i)}
                  className={`min-h-[60px] px-5 py-3 rounded-2xl border-2 text-left text-base font-semibold flex items-center gap-3 transition-all cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sm font-bold shrink-0">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {selected !== null && i === currentQ.correctIndex && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {selected !== null && i === selected && i !== currentQ.correctIndex && <XCircle className="w-5 h-5 text-red-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="pt-2 space-y-4">
              <div className={`p-4 rounded-2xl text-sm font-medium ${isCorrect ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200' : 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'}`}>
                <span className="font-bold">{isCorrect ? 'Correct! ' : 'Good try — '}</span>
                {currentQ.explanation}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="w-full min-h-[56px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base cursor-pointer"
              >
                {qIdx + 1 < activeQuestions.length ? 'Next Question' : 'See My Score'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Finished view
  if (finished) {
    const score = answers.filter((a) => a.selectedIndex === a.correctIndex).length;
    const total = activeQuestions.length;
    const missed = answers
      .map((a) => ({ a, q: activeQuestions.find((qq) => qq.id === a.questionId) }))
      .filter((item) => item.q && item.a.selectedIndex !== item.a.correctIndex);

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4">
          <BuddyAvatar buddyId={user?.buddyId} size={118} mood="cheer" />
          <h1 className="text-3xl font-bold tabular-nums">
            {score} / {total} Correct
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400">
            +{score * 10 + 20} XP added · Keep that streak glowing!
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStarted(false)}
              className="min-h-[52px] px-6 rounded-2xl bg-indigo-600 text-white font-bold cursor-pointer"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => setRoute('progress')}
              className="min-h-[52px] px-6 rounded-2xl border-2 border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
            >
              View Progress
            </button>
          </div>
        </div>

        {missed.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-bold">Review Mistakes</h2>
            {missed.map(({ q, a }, i) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 space-y-1 text-sm">
                <p className="font-semibold text-slate-900 dark:text-white">{q!.prompt}</p>
                <p className="text-red-600 dark:text-red-400">Your choice: {q!.options[a.selectedIndex]}</p>
                <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  Correct: {q!.options[q!.correctIndex]}
                </p>
                <p className="text-slate-600 dark:text-slate-400">{q!.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Landing hub
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Practice</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Daily teacher-style quizzes and grammar fix drills.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400 tabular-nums">
          <Flame className="w-5 h-5" />
          {user?.streak || 0} day streak
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setTab('daily')}
          className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer ${
            tab === 'daily' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Daily Quiz
        </button>
        <button
          type="button"
          onClick={() => setTab('teacher')}
          className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer ${
            tab === 'teacher' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          From My Teacher ({quizzes.length})
        </button>
      </div>

      {tab === 'daily' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 className="text-xl font-bold">Today’s 10-Question Set</h2>
              <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
                Mixes error spotting, idioms, synonyms, spelling, and everyday reading passages for your level.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startQuiz(null)}
              className="min-h-[56px] w-full rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-base cursor-pointer"
            >
              Start Daily Quiz
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                <Wrench className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold">Fix My Mistakes</h2>
              <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
                Guided drill built straight from sentences caught in your interviews.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('grammar-fix')}
              className="min-h-[56px] w-full rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base cursor-pointer"
            >
              Open Grammar Session
            </button>
          </div>
        </div>
      ) : quizzes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-slate-500 dark:text-slate-400">
          No quizzes assigned by your teacher yet. Try Today’s Daily Quiz while you wait!
        </div>
      ) : (
        <div className="grid gap-3">
          {quizzes.map((q) => (
            <div key={q.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-lg">{q.title}</h3>
                <p className="text-sm text-slate-500">
                  {q.topic} · {q.questions.length} questions
                  {q.dueDate ? ` · Due ${new Date(q.dueDate).toLocaleDateString()}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => startQuiz(q.id)}
                className="px-5 py-3 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
              >
                Start
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
