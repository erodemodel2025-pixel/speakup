import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  Share2,
  Star,
  Volume2,
  Wrench,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { BuddyAvatar } from '../components/BuddyAvatar';
import { getBuddyById } from '../constants/buddies';
import { apiFetch } from '../services/api';
import { buildLocalReport, downloadReportPdf } from '../services/analysisService';
import { speakText } from '../services/speechService';
import { useAppStore } from '../store/useAppStore';
import type { BadgeRecord, Report, User } from '../types';

export function ReportPage() {
  const user = useAppStore((s) => s.user);
  const interviews = useAppStore((s) => s.interviews);
  const reports = useAppStore((s) => s.reports);
  const activeReportId = useAppStore((s) => s.activeReportId);
  const upsertReport = useAppStore((s) => s.upsertReport);
  const setUser = useAppStore((s) => s.setUser);
  const setBadges = useAppStore((s) => s.setBadges);
  const setRoute = useAppStore((s) => s.setRoute);
  const setActiveGrammarReportId = useAppStore((s) => s.setActiveGrammarReportId);
  const pushToast = useAppStore((s) => s.pushToast);

  const [report, setReport] = useState<Report | null>(null);
  const [statusStep, setStatusStep] = useState('Calculating speaking stats...');
  const [enriching, setEnriching] = useState(false);
  const [openQaIdx, setOpenQaIdx] = useState<number | null>(0);

  const buddy = getBuddyById(user?.buddyId);
  const isJunior = user?.level === 'junior';

  useEffect(() => {
    let active = true;
    const loadOrBuild = async () => {
      if (!activeReportId) return;
      // Direct cached report match
      const existing = reports.find((r) => r.id === activeReportId || r.interviewId === activeReportId);
      if (existing) {
        setReport(existing);
        return;
      }

      const interview = interviews.find((i) => i.id === activeReportId);
      if (!interview) return;

      // Step 1: Instant local + incremental report (< 1 second!)
      setStatusStep('Checking grammar and pace...');
      const localDraft = buildLocalReport(interview, user?.level ?? null, user?.goal ?? null, buddy.name);
      const saveRes = await apiFetch<{
        ok: boolean;
        report: Report;
        user?: User;
        badges?: BadgeRecord[];
      }>('/api/reports', {
        method: 'POST',
        body: JSON.stringify(localDraft),
      });

      if (!active) return;
      const baseReport: Report = saveRes.ok && saveRes.data?.report
        ? saveRes.data.report
        : {
            ...localDraft,
            id: `local-${interview.id}`,
            sharedWithTeacher: false,
            createdAt: new Date().toISOString(),
          };
      setReport(baseReport);
      upsertReport(baseReport);
      if (saveRes.data?.user) setUser(saveRes.data.user);
      if (saveRes.data?.badges) setBadges(saveRes.data.badges);

      if (baseReport.overallScore >= 75) {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      }

      // Step 2: Single fast final Gemini summary enrichment (10s timeout fallback)
      setEnriching(true);
      setStatusStep('Finding personalised coaching tips...');
      const mistakeTypes: Record<string, number> = {};
      for (const m of baseReport.mistakes) {
        mistakeTypes[m.type] = (mistakeTypes[m.type] || 0) + 1;
      }

      const aiRes = await apiFetch<{
        ok: boolean;
        result?: {
          strengths: string[];
          weaknesses: string[];
          tips: Array<{ title: string; detail: string; exercise: string }>;
          coachSummary: string;
          nextPractice: string[];
        };
      }>('/api/gemini/report-summary', {
        method: 'POST',
        body: JSON.stringify({
          level: user?.level,
          goal: user?.goal,
          statsSummary: {
            overallScore: baseReport.overallScore,
            wpm: baseReport.wpm,
            avgAnswerWords: baseReport.avgAnswerWords,
            pauses: baseReport.pauses,
            scores: baseReport.scores,
          },
          mistakeTypes,
          sampleQA: baseReport.modelAnswers.slice(0, 4).map((m) => ({ q: m.question, score: m.score })),
        }),
      });

      if (!active) return;
      if (aiRes.ok && aiRes.data?.result) {
        const enriched: Report = {
          ...baseReport,
          strengths: aiRes.data.result.strengths?.length ? aiRes.data.result.strengths : baseReport.strengths,
          weaknesses: aiRes.data.result.weaknesses?.length ? aiRes.data.result.weaknesses : baseReport.weaknesses,
          tips: aiRes.data.result.tips?.length === 5 ? aiRes.data.result.tips : baseReport.tips,
          coachSummary: aiRes.data.result.coachSummary || baseReport.coachSummary,
          nextPractice: aiRes.data.result.nextPractice?.length ? aiRes.data.result.nextPractice : baseReport.nextPractice,
        };
        setReport(enriched);
        upsertReport(enriched);
        void apiFetch('/api/reports', {
          method: 'POST',
          body: JSON.stringify(enriched),
        });
      }
      setEnriching(false);
    };
    void loadOrBuild();
    return () => {
      active = false;
    };
  }, [activeReportId]);

  if (!report) {
    return (
      <div className="py-16 text-center space-y-4">
        <BuddyAvatar buddyId={user?.buddyId} size={110} mood="think" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Preparing your report...
        </h1>
        <p className="text-slate-600 dark:text-slate-400">{statusStep}</p>
        <div className="max-w-xs mx-auto h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full w-2/3 bg-indigo-600 animate-pulse rounded-full" />
        </div>
      </div>
    );
  }

  const scoreCards = [
    { label: 'Grammar', value: report.scores.grammar },
    { label: 'Vocabulary', value: report.scores.vocabulary },
    { label: 'Fluency', value: report.scores.fluency },
    { label: 'Clarity', value: report.scores.clarity },
    { label: 'Confidence', value: report.scores.confidence },
    { label: 'Structure', value: report.scores.structure },
    { label: 'Time Mgmt', value: report.scores.timeManagement },
    ...(report.scores.bodyLanguage !== null ? [{ label: 'Body Language', value: report.scores.bodyLanguage }] : []),
  ];

  const fillerChartData = Object.entries(report.fillerWords).map(([word, count]) => ({
    word,
    count,
  }));

  const starCount = Math.max(1, Math.min(5, Math.round(report.overallScore / 20)));

  const handleShare = async () => {
    const res = await apiFetch<{ ok: boolean; report: Report }>(`/api/reports/${report.id}/share`, {
      method: 'PUT',
    });
    if (res.ok && res.data?.report) {
      setReport(res.data.report);
      upsertReport(res.data.report);
      pushToast('Report shared with your teacher!');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between no-print">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Home
        </button>
        {enriching && (
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {statusStep}
          </span>
        )}
      </div>

      {/* Header Score Card */}
      <section className="print-card rounded-3xl bg-gradient-to-br from-indigo-600 to-slate-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="text-center sm:text-left">
          <p className="text-sm font-medium text-indigo-200">
            Interview Report · {new Date(report.createdAt).toLocaleDateString()}
          </p>
          <h1 className="mt-1 text-4xl sm:text-5xl font-bold tabular-nums">
            {report.overallScore}
            <span className="text-2xl text-indigo-200 font-semibold"> / 100</span>
          </h1>
          <div className="mt-3 flex items-center justify-center sm:justify-start gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-6 h-6 ${s <= starCount ? 'fill-amber-400 text-amber-400' : 'text-white/30'}`}
              />
            ))}
          </div>
          {isJunior && (
            <p className="mt-2 text-base font-semibold text-amber-200">
              Wonderful effort! Let us polish a couple of spots together.
            </p>
          )}
        </div>

        <BuddyAvatar buddyId={user?.buddyId} size={112} mood={report.overallScore >= 70 ? 'cheer' : 'happy'} />
      </section>

      {/* Primary Action Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 no-print">
        <button
          type="button"
          onClick={() => {
            setActiveGrammarReportId(report.id);
            setRoute('grammar-fix');
          }}
          className="min-h-[54px] px-4 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Wrench className="w-4 h-4" />
          <span>Fix My Mistakes</span>
        </button>

        <button
          type="button"
          onClick={() => setRoute('interview-setup')}
          className="min-h-[54px] px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Try Again</span>
        </button>

        <button
          type="button"
          onClick={() => downloadReportPdf(report, user?.displayName || 'Student', user?.goal ?? null)}
          className="min-h-[54px] px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download PDF</span>
        </button>

        <button
          type="button"
          disabled={report.sharedWithTeacher}
          onClick={handleShare}
          className="min-h-[54px] px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {report.sharedWithTeacher ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          <span>{report.sharedWithTeacher ? 'Shared' : 'Share Teacher'}</span>
        </button>
      </div>

      {/* Skill Breakdown (0-10) */}
      <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-4">Skill Scores (out of 10)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {scoreCards.map((c) => (
            <div key={c.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span className="text-slate-600 dark:text-slate-400">{c.label}</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{c.value}</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${c.value >= 7.5 ? 'bg-emerald-500' : c.value >= 5.5 ? 'bg-indigo-500' : 'bg-amber-500'}`}
                  style={{ width: `${Math.min(100, c.value * 10)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coach Summary */}
      <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-2">Web Coach Summary</h2>
        <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
          {report.coachSummary}
        </p>
      </section>

      {/* Speaking Stats & Filler Chart */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-bold">Speaking Pace & Stats</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <p className="text-2xl font-bold tabular-nums">{report.wpm}</p>
              <p className="text-xs font-semibold text-slate-500">Words / min</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <p className="text-2xl font-bold tabular-nums">{report.avgAnswerWords}</p>
              <p className="text-xs font-semibold text-slate-500">Avg words</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <p className="text-2xl font-bold tabular-nums">{report.pauses}</p>
              <p className="text-xs font-semibold text-slate-500">Pauses</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ideal interview pace: {isJunior ? '85–135' : '110–155'} words per minute.
          </p>
        </section>

        <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
          <h2 className="text-xl font-bold mb-3">Filler Words</h2>
          {fillerChartData.length === 0 ? (
            <p className="text-base text-emerald-700 dark:text-emerald-400 font-medium py-8 text-center">
              Zero filler words detected. Very crisp delivery!
            </p>
          ) : (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fillerChartData}>
                  <XAxis dataKey="word" stroke="#64748b" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Mistakes Found (Red / Green) */}
      <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-xl font-bold">
            {isJunior ? "Let's polish these sentences!" : 'Mistakes & Corrections'}
          </h2>
          <span className="text-sm font-semibold text-slate-500 tabular-nums">
            {report.mistakes.length} found
          </span>
        </div>

        {report.mistakes.length === 0 ? (
          <p className="text-base text-slate-600 dark:text-slate-400 py-4">
            No major grammar slips spotted in this round. Keep challenging yourself with harder questions!
          </p>
        ) : (
          <div className="space-y-3">
            {report.mistakes.map((m, idx) => (
              <div key={idx} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {m.type} · Question {m.questionIndex + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(m.corrected)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer no-print"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hear it correctly
                  </button>
                </div>
                <p className="text-base font-medium text-red-700 dark:text-red-400 line-through decoration-red-400">
                  {m.original}
                </p>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                  {m.corrected}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{m.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5 Improvement Tips */}
      <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-4">Your 5 Improvement Tips</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {report.tips.slice(0, 5).map((tip, i) => (
            <div key={i} className="py-3.5 flex gap-4">
              <span className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                {i + 1}
              </span>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{tip.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{tip.detail}</p>
                <p className="text-sm font-medium text-teal-700 dark:text-teal-400 mt-1">
                  Try: {tip.exercise}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Per-Question Model Answers */}
      <section className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <h2 className="text-xl font-bold mb-4">Question-by-Question Review</h2>
        <div className="space-y-2.5">
          {report.modelAnswers.map((qa, i) => {
            const isOpen = openQaIdx === i;
            return (
              <div key={i} className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenQaIdx(isOpen ? null : i)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                >
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {i + 1}. {qa.question}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {qa.score}/10
                    </span>
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-500">Your answer</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">{qa.userAnswer}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                      <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                        Better Answer Example
                      </p>
                      <p className="text-sm text-emerald-900 dark:text-emerald-100 mt-0.5">{qa.answer}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
