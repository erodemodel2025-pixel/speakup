import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  LogOut,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
  BarChart3,
  Trophy,
  AlertTriangle,
  FileQuestion,
  Inbox,
  Settings as SettingsIcon,
  MessageSquarePlus,
} from 'lucide-react';
import { BUDDIES } from '../constants/buddies';
import { apiFetch } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import type {
  CustomQuestion,
  InterviewSession,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  Report,
  StudentLevel,
  TeacherNote,
  User,
} from '../types';

type AdminTab =
  | 'overview'
  | 'users'
  | 'performers'
  | 'weak'
  | 'quizzes'
  | 'questions'
  | 'inbox'
  | 'settings';

interface OverviewPayload {
  users: User[];
  interviews: InterviewSession[];
  reports: Report[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  customQuestions: CustomQuestion[];
  notes: TeacherNote[];
  settings: {
    videoEnabled: boolean;
    liveVoiceEnabled: boolean;
    defaultLength: number;
    aiModel: string;
    fastModel: string;
    customBuddyImages: Record<string, string>;
    geminiConfigured: boolean;
    envPasscodeSet: boolean;
  };
}

export function AdminPage() {
  const logoutAdmin = useAppStore((s) => s.logoutAdmin);
  const pushToast = useAppStore((s) => s.pushToast);
  const fetchPublicSettings = useAppStore((s) => s.fetchPublicSettings);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  // Weak areas AI summary
  const [aiSummary, setAiSummary] = useState<{ summary: string; focusTopics: string[] } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Quiz builder state
  const [qTitle, setQTitle] = useState('');
  const [qTopic, setQTopic] = useState('Grammar');
  const [qLevel, setQLevel] = useState<StudentLevel | 'all'>('all');
  const [qQuestions, setQQuestions] = useState<QuizQuestion[]>([]);
  const [aiQuizTopic, setAiQuizTopic] = useState('Prepositions and tenses');

  // Custom question state
  const [cqText, setCqText] = useState('');
  const [cqSubject, setCqSubject] = useState('General');
  const [cqLevel, setCqLevel] = useState<StudentLevel | 'all'>('all');
  const [cqNote, setCqNote] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    const res = await apiFetch<{ ok: boolean } & OverviewPayload>('/api/admin/overview', {
      isAdmin: true,
    });
    if (res.ok) {
      setData(res.data);
    } else if (res.status === 401) {
      await logoutAdmin();
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const userMetrics = useMemo(() => {
    if (!data) return [];
    return data.users.map((u) => {
      const uReports = data.reports.filter((r) => r.userId === u.id);
      const uAttempts = data.quizAttempts.filter((a) => a.userId === u.id);
      const avgScore =
        uReports.length > 0
          ? Math.round(uReports.reduce((a, r) => a + r.overallScore, 0) / uReports.length)
          : 0;
      const quizAcc =
        uAttempts.length > 0
          ? Math.round(uAttempts.reduce((a, q) => a + q.percentage, 0) / uAttempts.length)
          : 0;
      return { user: u, interviews: uReports.length, avgScore, quizAcc };
    });
  }, [data]);

  const filteredUsers = userMetrics.filter((m) =>
    m.user.displayName.toLowerCase().includes(search.toLowerCase()),
  );

  const exportCsv = () => {
    const header = 'Name,Level,Goal,Interviews,AvgScore,QuizAccuracy,Streak,XP\n';
    const rows = userMetrics
      .map(
        (m) =>
          `"${m.user.displayName}",${m.user.level || ''},"${m.user.goal || ''}",${m.interviews},${m.avgScore},${m.quizAcc},${m.user.streak},${m.user.xp}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'speakup-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendNote = async () => {
    if (!selectedUserId || !noteText.trim()) return;
    const res = await apiFetch('/api/admin/notes', {
      method: 'POST',
      isAdmin: true,
      body: JSON.stringify({ userId: selectedUserId, message: noteText.trim() }),
    });
    if (res.ok) {
      pushToast('Encouragement note sent!');
      setNoteText('');
      void loadOverview();
    }
  };

  const handleGenerateAiQuiz = async () => {
    setAiLoading(true);
    const res = await apiFetch<{ ok: boolean; questions?: Array<Omit<QuizQuestion, 'id' | 'level'>> }>(
      '/api/gemini/generate-quiz',
      {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({ topic: aiQuizTopic, level: qLevel, count: 4 }),
      },
    );
    setAiLoading(false);
    if (res.ok && res.data?.questions?.length) {
      setQQuestions((prev) => [
        ...prev,
        ...res.data.questions!.map((q, i) => ({
          ...q,
          id: `gen-${Date.now()}-${i}`,
          level: qLevel,
        })),
      ]);
      pushToast(`Drafted ${res.data.questions.length} questions!`);
    } else {
      pushToast(res.error || 'Could not generate AI questions.', 'error');
    }
  };

  const handleSaveQuiz = async (status: 'draft' | 'published') => {
    if (!qTitle.trim() || qQuestions.length === 0) {
      pushToast('Add a quiz title and at least one question.', 'warning');
      return;
    }
    const res = await apiFetch('/api/admin/quizzes', {
      method: 'POST',
      isAdmin: true,
      body: JSON.stringify({
        title: qTitle.trim(),
        topic: qTopic,
        level: qLevel,
        audience: qLevel === 'all' ? 'all' : 'level',
        status,
        questions: qQuestions,
      }),
    });
    if (res.ok) {
      pushToast(status === 'published' ? 'Quiz published to students!' : 'Quiz saved as draft.');
      setQTitle('');
      setQQuestions([]);
      void loadOverview();
    }
  };

  const handleAddCustomQuestion = async () => {
    if (!cqText.trim()) return;
    const res = await apiFetch('/api/admin/custom-questions', {
      method: 'POST',
      isAdmin: true,
      body: JSON.stringify({
        question: cqText.trim(),
        subject: cqSubject,
        level: cqLevel,
        idealNote: cqNote.trim(),
      }),
    });
    if (res.ok) {
      pushToast('Custom interview question added.');
      setCqText('');
      setCqNote('');
      void loadOverview();
    }
  };

  const handleBuddyImageUpload = (buddyId: string, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 1_200_000) {
      pushToast('Use an image under 1.2 MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const res = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify({ customBuddyImage: { buddyId, dataUrl } }),
      });
      if (res.ok) {
        pushToast('Custom buddy image updated.');
        void loadOverview();
        void fetchPublicSettings();
      }
    };
    reader.readAsDataURL(file);
  };

  const mistakeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of data?.reports ?? []) {
      for (const m of r.mistakes) {
        map[m.type] = (map[m.type] || 0) + 1;
      }
    }
    return map;
  }, [data]);

  const mistakeChartData = Object.entries(mistakeCounts).map(([type, count]) => ({ type, count }));

  const navTabs: Array<{ id: AdminTab; label: string; icon: typeof Users }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Students', icon: Users },
    { id: 'performers', label: 'Top Performers', icon: Trophy },
    { id: 'weak', label: 'Weak Areas', icon: AlertTriangle },
    { id: 'quizzes', label: 'Quiz Builder', icon: FileQuestion },
    { id: 'questions', label: 'Custom Qs', icon: MessageSquarePlus },
    { id: 'inbox', label: 'Shared Reports', icon: Inbox },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-dvh flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sticky top-0 h-dvh">
        <p className="text-lg font-bold px-2 mb-6">Teacher / Admin</p>
        <nav className="flex flex-col gap-1 flex-1">
          {navTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-11 px-3 rounded-xl flex items-center gap-2.5 text-sm font-semibold cursor-pointer ${
                  tab === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => void logoutAdmin()}
          className="h-11 px-3 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Mobile tab strip */}
        <div className="md:hidden flex items-center gap-2 overflow-x-auto pb-2">
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void logoutAdmin()}
            className="px-3 py-2 rounded-xl text-xs font-bold text-red-600 whitespace-nowrap cursor-pointer"
          >
            Sign Out
          </button>
        </div>

        {loading || !data ? (
          <div className="py-20 text-center text-slate-500">Loading real student data...</div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                <h1 className="text-2xl font-bold">Overview</h1>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500">Total Students</p>
                    <p className="text-3xl font-bold mt-1 tabular-nums">{data.users.length}</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500">Interviews Done</p>
                    <p className="text-3xl font-bold mt-1 tabular-nums">{data.reports.length}</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500">Avg Interview Score</p>
                    <p className="text-3xl font-bold mt-1 tabular-nums">
                      {data.reports.length
                        ? Math.round(data.reports.reduce((a, r) => a + r.overallScore, 0) / data.reports.length)
                        : '—'}
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500">Quizzes Taken</p>
                    <p className="text-3xl font-bold mt-1 tabular-nums">{data.quizAttempts.length}</p>
                  </div>
                </div>

                {data.users.length === 0 ? (
                  <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-slate-500">
                    No students have signed in yet. Real progress appears here automatically once students join.
                  </div>
                ) : (
                  <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <h2 className="text-lg font-bold mb-3">Streak Leaderboard</h2>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {[...data.users]
                        .sort((a, b) => b.streak - a.streak)
                        .slice(0, 8)
                        .map((u) => (
                          <div key={u.id} className="py-2.5 flex items-center justify-between">
                            <span className="font-semibold">{u.displayName}</span>
                            <span className="text-sm font-bold text-orange-600 tabular-nums">
                              {u.streak} day streak
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'users' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-2xl font-bold">All Students</h1>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search student..."
                    className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                {filteredUsers.length === 0 ? (
                  <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-slate-500">
                    No matching students yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                        <tr>
                          <th className="p-3.5">Name</th>
                          <th className="p-3.5">Level</th>
                          <th className="p-3.5">Goal</th>
                          <th className="p-3.5">Interviews</th>
                          <th className="p-3.5">Avg Score</th>
                          <th className="p-3.5">Quiz %</th>
                          <th className="p-3.5">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredUsers.map((m) => (
                          <tr key={m.user.id}>
                            <td className="p-3.5 font-bold">{m.user.displayName}</td>
                            <td className="p-3.5 capitalize">{m.user.level || '—'}</td>
                            <td className="p-3.5">{m.user.goal || '—'}</td>
                            <td className="p-3.5 tabular-nums">{m.interviews}</td>
                            <td className="p-3.5 tabular-nums">{m.avgScore || '—'}</td>
                            <td className="p-3.5 tabular-nums">{m.quizAcc ? `${m.quizAcc}%` : '—'}</td>
                            <td className="p-3.5">
                              <button
                                type="button"
                                onClick={() => setSelectedUserId(m.user.id)}
                                className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                              >
                                Send Note
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {selectedUserId && (
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 space-y-3">
                    <p className="font-bold">
                      Send Encouragement Note to{' '}
                      {data.users.find((u) => u.id === selectedUserId)?.displayName}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Great progress on your introduction!"
                        className="flex-1 h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={sendNote}
                        className="px-4 rounded-xl bg-indigo-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        Send
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'performers' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-bold">Best Performers</h1>
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 divide-y divide-slate-100 dark:divide-slate-800">
                  {userMetrics.length === 0 ? (
                    <p className="text-slate-500 text-center py-6">No completed interviews yet.</p>
                  ) : (
                    [...userMetrics]
                      .sort((a, b) => b.avgScore - a.avgScore)
                      .slice(0, 10)
                      .map((m, idx) => (
                        <div key={m.user.id} className="py-3 flex items-center justify-between">
                          <span className="font-bold">
                            {idx + 1}. {m.user.displayName}
                          </span>
                          <span className="text-sm font-bold text-indigo-600 tabular-nums">
                            {m.avgScore}/100 avg · {m.interviews} interviews
                          </span>
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}

            {tab === 'weak' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-2xl font-bold">Weak Areas Report</h1>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={async () => {
                      setAiLoading(true);
                      const res = await apiFetch<{ ok: boolean; result?: { summary: string; focusTopics: string[] } }>(
                        '/api/gemini/weak-areas-summary',
                        {
                          method: 'POST',
                          isAdmin: true,
                          body: JSON.stringify({ mistakeCounts }),
                        },
                      );
                      setAiLoading(false);
                      if (res.ok && res.data?.result) setAiSummary(res.data.result);
                      else pushToast(res.error || 'Summary unavailable.', 'warning');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {aiLoading ? 'Summarising...' : 'Summarise with AI'}
                  </button>
                </div>

                {aiSummary && (
                  <div className="p-5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2">
                    <p className="font-medium">{aiSummary.summary}</p>
                    <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                      Focus topics: {aiSummary.focusTopics.join(' · ')}
                    </p>
                  </div>
                )}

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <h2 className="text-lg font-bold mb-4">Most Common Mistake Types</h2>
                  {mistakeChartData.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">No mistakes logged yet.</p>
                  ) : (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={mistakeChartData}>
                          <XAxis dataKey="type" fontSize={12} />
                          <YAxis allowDecimals={false} fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#ef4444" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'quizzes' && (
              <div className="space-y-6">
                <h1 className="text-2xl font-bold">Custom Quiz Builder</h1>
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      value={qTitle}
                      onChange={(e) => setQTitle(e.target.value)}
                      placeholder="Quiz title"
                      className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <input
                      value={qTopic}
                      onChange={(e) => setQTopic(e.target.value)}
                      placeholder="Topic"
                      className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <select
                      value={qLevel}
                      onChange={(e) => setQLevel(e.target.value as StudentLevel | 'all')}
                      className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="all">All Levels</option>
                      <option value="junior">Junior</option>
                      <option value="school">School</option>
                      <option value="college">College</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      value={aiQuizTopic}
                      onChange={(e) => setAiQuizTopic(e.target.value)}
                      placeholder="AI generation topic..."
                      className="flex-1 min-w-[200px] h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={handleGenerateAiQuiz}
                      className="px-4 h-11 rounded-xl bg-teal-600 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      {aiLoading ? 'Drafting...' : 'AI Generate Questions'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setQQuestions((prev) => [
                          ...prev,
                          {
                            id: `m-${Date.now()}`,
                            prompt: '',
                            format: 'Multiple Choice',
                            topic: qTopic,
                            options: ['', '', '', ''],
                            correctIndex: 0,
                            explanation: '',
                            level: qLevel,
                          },
                        ])
                      }
                      className="px-4 h-11 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add Blank
                    </button>
                  </div>

                  {qQuestions.map((qq, idx) => (
                    <div key={qq.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold">Question {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setQQuestions((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        value={qq.prompt}
                        onChange={(e) => {
                          const next = [...qQuestions];
                          next[idx] = { ...qq, prompt: e.target.value };
                          setQQuestions(next);
                        }}
                        placeholder="Question prompt"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {qq.options.map((opt, oi) => (
                          <input
                            key={oi}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...qq.options] as [string, string, string, string];
                              nextOpts[oi] = e.target.value;
                              const next = [...qQuestions];
                              next[idx] = { ...qq, options: nextOpts };
                              setQQuestions(next);
                            }}
                            placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                          />
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => handleSaveQuiz('published')}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm cursor-pointer"
                    >
                      Publish Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveQuiz('draft')}
                      className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-sm cursor-pointer"
                    >
                      Save Draft
                    </button>
                  </div>
                </div>

                {data.quizzes.length > 0 && (
                  <div className="space-y-2">
                    {data.quizzes.map((qz) => (
                      <div key={qz.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="font-bold">{qz.title}</p>
                          <p className="text-xs text-slate-500">
                            {qz.status} · {qz.questions.length} questions · {qz.level}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/quizzes/${qz.id}`, { method: 'DELETE', isAdmin: true });
                            void loadOverview();
                          }}
                          className="text-red-500 p-2 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'questions' && (
              <div className="space-y-5">
                <h1 className="text-2xl font-bold">Custom Interview Questions</h1>
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <input
                    value={cqText}
                    onChange={(e) => setCqText(e.target.value)}
                    placeholder="Enter custom interview question..."
                    className="w-full h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={cqSubject}
                      onChange={(e) => setCqSubject(e.target.value)}
                      placeholder="Subject / theme"
                      className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <select
                      value={cqLevel}
                      onChange={(e) => setCqLevel(e.target.value as StudentLevel | 'all')}
                      className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="all">All Levels</option>
                      <option value="junior">Junior</option>
                      <option value="school">School</option>
                      <option value="college">College</option>
                    </select>
                  </div>
                  <input
                    value={cqNote}
                    onChange={(e) => setCqNote(e.target.value)}
                    placeholder="Ideal answer hint (optional)"
                    className="w-full h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomQuestion}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm cursor-pointer"
                  >
                    Add Question
                  </button>
                </div>

                {data.customQuestions.map((cq) => (
                  <div key={cq.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{cq.question}</p>
                      <p className="text-xs text-slate-500">{cq.subject} · {cq.level}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/custom-questions/${cq.id}`, { method: 'DELETE', isAdmin: true });
                        void loadOverview();
                      }}
                      className="text-red-500 p-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tab === 'inbox' && (
              <div className="space-y-4">
                <h1 className="text-2xl font-bold">Shared Reports Inbox</h1>
                {data.reports.filter((r) => r.sharedWithTeacher).length === 0 ? (
                  <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-slate-500">
                    No students have shared a report yet.
                  </div>
                ) : (
                  data.reports
                    .filter((r) => r.sharedWithTeacher)
                    .map((r) => {
                      const student = data.users.find((u) => u.id === r.userId);
                      return (
                        <div key={r.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="flex justify-between font-bold">
                            <span>{student?.displayName || 'Student'}</span>
                            <span className="tabular-nums text-indigo-600">{r.overallScore}/100</span>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{r.coachSummary}</p>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            {tab === 'settings' && (
              <div className="space-y-6">
                <h1 className="text-2xl font-bold">Settings</h1>
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <label className="flex items-center justify-between gap-4">
                    <span className="font-semibold">Enable Camera / Body Language Analysis</span>
                    <input
                      type="checkbox"
                      checked={data.settings.videoEnabled}
                      onChange={async (e) => {
                        await apiFetch('/api/admin/settings', {
                          method: 'PUT',
                          isAdmin: true,
                          body: JSON.stringify({ videoEnabled: e.target.checked }),
                        });
                        void loadOverview();
                        void fetchPublicSettings();
                      }}
                      className="w-5 h-5"
                    />
                  </label>
                  <p className="text-xs text-slate-500">
                    Active AI models: {data.settings.aiModel} (standard) · {data.settings.fastModel} (fast evaluation)
                  </p>
                  <p className="text-xs text-slate-500">
                    Gemini key status: {data.settings.geminiConfigured ? 'Configured on server' : 'Not configured yet (local analysis fallback active)'}
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h2 className="text-lg font-bold">Custom Buddy Images</h2>
                  <p className="text-xs text-slate-500">
                    Optional: upload your own artwork for any buddy. You are responsible for holding rights to uploaded images.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BUDDIES.map((b) => (
                      <div key={b.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{b.name}</span>
                        <label className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer">
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => handleBuddyImageUpload(b.id, e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
