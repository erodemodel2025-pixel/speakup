import { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { BuddyAvatar } from '../components/BuddyAvatar';
import { apiFetch } from '../services/api';
import { speakText } from '../services/speechService';
import { useAppStore } from '../store/useAppStore';
import type { BadgeRecord, GrammarProgress, Mistake, User } from '../types';

const FALLBACK_EXERCISES: Mistake[] = [
  {
    original: 'Myself Rahul from Chennai.',
    corrected: 'I am Rahul from Chennai.',
    explanation: 'Never introduce yourself with "Myself"; use "I am".',
    type: 'grammar',
    questionIndex: 0,
  },
  {
    original: 'She is good in mathematics.',
    corrected: 'She is good at mathematics.',
    explanation: 'Use "good at" when referring to a subject or skill.',
    type: 'preposition',
    questionIndex: 0,
  },
  {
    original: 'Please return back my notebook.',
    corrected: 'Please return my notebook.',
    explanation: '"Return" already means give back.',
    type: 'word choice',
    questionIndex: 0,
  },
];

export function GrammarFixPage() {
  const user = useAppStore((s) => s.user);
  const reports = useAppStore((s) => s.reports);
  const activeGrammarReportId = useAppStore((s) => s.activeGrammarReportId);
  const grammarProgress = useAppStore((s) => s.grammarProgress);
  const setGrammarProgress = useAppStore((s) => s.setGrammarProgress);
  const setUser = useAppStore((s) => s.setUser);
  const setBadges = useAppStore((s) => s.setBadges);
  const setRoute = useAppStore((s) => s.setRoute);

  const items = useMemo(() => {
    const targetReport = activeGrammarReportId
      ? reports.find((r) => r.id === activeGrammarReportId)
      : reports[0];
    const fromReports = targetReport?.mistakes?.length
      ? targetReport.mistakes
      : reports.flatMap((r) => r.mistakes).slice(0, 8);
    return fromReports.length > 0 ? fromReports : FALLBACK_EXERCISES;
  }, [activeGrammarReportId, reports]);

  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [fixedCount, setFixedCount] = useState(0);
  const [done, setDone] = useState(false);

  const current = items[idx];
  const progressPct = Math.round(((done ? items.length : idx) / Math.max(1, items.length)) * 100);

  const saveProgress = async (topic: string, ok: boolean, mistakeKey: string) => {
    const prevMastery = { ...(grammarProgress?.topicMastery ?? {}) };
    const tEntry = prevMastery[topic] ?? { fixed: 0, attempted: 0 };
    prevMastery[topic] = {
      fixed: tEntry.fixed + (ok ? 1 : 0),
      attempted: tEntry.attempted + 1,
    };
    const nextFixedKeys = Array.from(
      new Set([...(grammarProgress?.fixedMistakeKeys ?? []), ...(ok ? [mistakeKey] : [])]),
    );
    const res = await apiFetch<{
      ok: boolean;
      grammarProgress: GrammarProgress;
      user?: User;
      badges?: BadgeRecord[];
    }>('/api/grammar-progress', {
      method: 'PUT',
      body: JSON.stringify({
        topicMastery: prevMastery,
        fixedMistakeKeys: nextFixedKeys,
        xpBonus: ok ? 10 : 0,
      }),
    });
    if (res.ok && res.data?.grammarProgress) {
      setGrammarProgress(res.data.grammarProgress);
      if (res.data.user) setUser(res.data.user);
      if (res.data.badges) setBadges(res.data.badges);
    }
  };

  const checkAnswer = async (val: string) => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    const isCorrect = norm(val) === norm(current.corrected);
    setStatus(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) setFixedCount((c) => c + 1);
    const key = `${current.original.toLowerCase()}->${current.corrected.toLowerCase()}`;
    await saveProgress(current.type || 'grammar', isCorrect, key);
  };

  const handleNext = () => {
    if (idx + 1 >= items.length) {
      setDone(true);
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
      return;
    }
    setIdx((i) => i + 1);
    setTyped('');
    setStatus('idle');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-sm font-semibold text-slate-500 tabular-nums">
          {done ? items.length : idx + 1} of {items.length}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="h-full bg-teal-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
      </div>

      {done ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-5">
          <BuddyAvatar buddyId={user?.buddyId} size={120} mood="cheer" />
          <h1 className="text-3xl font-bold">Session Complete!</h1>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            You polished {fixedCount} of {items.length} sentences. Your grammar mastery bars have been updated.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRoute('progress')}
              className="min-h-[54px] px-6 rounded-2xl bg-indigo-600 text-white font-bold cursor-pointer"
            >
              View Progress
            </button>
            <button
              type="button"
              onClick={() => setRoute('home')}
              className="min-h-[54px] px-6 rounded-2xl border-2 border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                Fix My Mistake · {current.type}
              </p>
              <h1 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Polish this sentence
              </h1>
            </div>
            <BuddyAvatar
              buddyId={user?.buddyId}
              size={64}
              mood={status === 'correct' ? 'cheer' : status === 'wrong' ? 'think' : 'happy'}
            />
          </div>

          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900">
            <p className="text-xs font-bold uppercase text-red-700 dark:text-red-400 mb-1">Original</p>
            <p className="text-lg font-medium text-red-900 dark:text-red-200">{current.original}</p>
          </div>

          {/* Quick Pick Choices OR Retype */}
          {status === 'idle' && (
            <div className="space-y-4">
              <div className="grid gap-2.5">
                {[current.corrected, current.original].map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => void checkAnswer(opt)}
                    className="min-h-[56px] px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-teal-500 text-left text-base font-semibold cursor-pointer transition-colors"
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <label htmlFor="retype-fix" className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  Or type the corrected sentence yourself:
                </label>
                <div className="flex gap-2">
                  <input
                    id="retype-fix"
                    type="text"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder="Type corrected sentence..."
                    className="flex-1 h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    disabled={!typed.trim()}
                    onClick={() => void checkAnswer(typed)}
                    className="px-5 rounded-xl bg-indigo-600 text-white font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Check
                  </button>
                </div>
              </div>
            </div>
          )}

          {status !== 'idle' && (
            <div
              className={`p-5 rounded-2xl border space-y-2 ${
                status === 'correct'
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-900'
                  : 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-bold text-base">
                  {status === 'correct' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      Spot on!
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-amber-600" />
                      Here is the polished version:
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => speakText(current.corrected)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Hear it
                </button>
              </div>
              <p className="text-lg font-bold text-emerald-800 dark:text-emerald-300">
                {current.corrected}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300">{current.explanation}</p>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full min-h-[54px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {idx + 1 >= items.length ? 'Finish Session' : 'Next Sentence'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
