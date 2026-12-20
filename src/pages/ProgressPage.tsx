import {
  Bar,
  BarChart,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Flame, Mic } from 'lucide-react';
import { BADGE_DEFS } from '../constants/buddies';
import { useAppStore } from '../store/useAppStore';

export function ProgressPage() {
  const user = useAppStore((s) => s.user);
  const reports = useAppStore((s) => s.reports);
  const quizAttempts = useAppStore((s) => s.quizAttempts);
  const grammarProgress = useAppStore((s) => s.grammarProgress);
  const badges = useAppStore((s) => s.badges);
  const setActiveReportId = useAppStore((s) => s.setActiveReportId);
  const setRoute = useAppStore((s) => s.setRoute);

  if (!user) return null;

  const earnedKeys = new Set(badges.map((b) => b.badgeKey));

  const trendData = [...reports]
    .reverse()
    .map((r, i) => ({
      name: `#${i + 1}`,
      score: r.overallScore,
      date: new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    }));

  const latest = reports[0];
  const radarData = latest
    ? [
        { skill: 'Grammar', score: latest.scores.grammar },
        { skill: 'Vocab', score: latest.scores.vocabulary },
        { skill: 'Fluency', score: latest.scores.fluency },
        { skill: 'Clarity', score: latest.scores.clarity },
        { skill: 'Confidence', score: latest.scores.confidence },
        { skill: 'Structure', score: latest.scores.structure },
      ]
    : [];

  const topicMap: Record<string, { c: number; t: number }> = {};
  for (const a of quizAttempts) {
    for (const [k, v] of Object.entries(a.topicResults || {})) {
      topicMap[k] = { c: (topicMap[k]?.c || 0) + v.correct, t: (topicMap[k]?.t || 0) + v.total };
    }
  }
  const quizTopicData = Object.entries(topicMap).map(([topic, v]) => ({
    topic,
    accuracy: Math.round((v.c / Math.max(1, v.t)) * 100),
  }));

  const readiness =
    reports.length > 0
      ? Math.round(reports.slice(0, 3).reduce((acc, r) => acc + r.overallScore, 0) / Math.min(3, reports.length))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">My Progress</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Real stats saved to your account across sessions.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 font-bold text-orange-600 dark:text-orange-400 tabular-nums">
          <Flame className="w-5 h-5" />
          {user.streak} day streak · {user.xp} XP
        </div>
      </div>

      {/* Top Readiness Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-sm font-semibold text-slate-500">Interview Readiness</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{readiness}%</p>
          <div className="mt-3 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-indigo-600 transition-all" style={{ width: `${readiness}%` }} />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-sm font-semibold text-slate-500">Interviews Completed</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{reports.length}</p>
          <p className="mt-2 text-xs text-slate-500">Weekly goal: {user.weeklyGoal} / week</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-sm font-semibold text-slate-500">Quizzes Taken</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{quizAttempts.length}</p>
          <p className="mt-2 text-xs text-slate-500">
            Grammar fixes done: {grammarProgress?.fixedMistakeKeys.length ?? 0}
          </p>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center space-y-4">
          <h2 className="text-xl font-bold">No interviews recorded yet</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Complete your first mock interview to unlock your real score chart and skill radar.
          </p>
          <button
            type="button"
            onClick={() => setRoute('interview-setup')}
            className="min-h-[54px] px-7 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Mic className="w-5 h-5" />
            Do your first interview
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
            <h2 className="text-lg font-bold mb-4">Interview Score Trend</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
            <h2 className="text-lg font-bold mb-4">Latest Skill Radar</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#cbd5e1" />
                  <PolarAngleAxis dataKey="skill" fontSize={12} />
                  <Radar dataKey="score" stroke="#0d9488" fill="#14b8a6" fillOpacity={0.35} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Quiz Accuracy by Topic */}
      {quizTopicData.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
          <h2 className="text-lg font-bold mb-4">Quiz Accuracy by Topic (%)</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={quizTopicData}>
                <XAxis dataKey="topic" stroke="#64748b" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Badges Shelf */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <h2 className="text-lg font-bold mb-4">Badges Shelf</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BADGE_DEFS.map((b) => {
            const unlocked = earnedKeys.has(b.key);
            return (
              <div
                key={b.key}
                className={`p-4 rounded-2xl border transition-all ${
                  unlocked
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/25'
                    : 'border-slate-200 dark:border-slate-800 opacity-50'
                }`}
              >
                <Award className={`w-6 h-6 mb-2 ${unlocked ? b.accent : 'text-slate-400'}`} />
                <p className="font-bold text-sm">{b.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Past Interviews */}
      {reports.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
          <h2 className="text-lg font-bold mb-3">Past Reports</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-bold tabular-nums">{r.overallScore} / 100</p>
                  <p className="text-xs text-slate-500">
                    {new Date(r.createdAt).toLocaleString()} · {r.wpm} WPM
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveReportId(r.id);
                    setRoute('report');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-sm font-bold cursor-pointer"
                >
                  View Report
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
