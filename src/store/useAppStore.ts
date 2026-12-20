import { create } from 'zustand';
import type {
  AppRoute,
  BadgeRecord,
  CustomQuestion,
  GrammarProgress,
  InterviewSession,
  PublicSettings,
  Quiz,
  QuizAttempt,
  Report,
  StudentLevel,
  TeacherNote,
  ToastMessage,
  User,
} from '../types';
import {
  getStoredAdminToken,
  getStoredStudentToken,
  getStoredTheme,
  setStoredAdminToken,
  setStoredStudentToken,
  setStoredTheme,
} from '../utils/storage';
import { apiFetch } from '../services/api';

function debugLog(label: string, payload?: unknown) {
  if (import.meta.env.DEV) {
    console.debug(`[SpeakUp] ${label}`, payload ?? '');
  }
}

interface UserDataBundle {
  user: User;
  interviews: InterviewSession[];
  reports: Report[];
  quizAttempts: QuizAttempt[];
  grammarProgress: GrammarProgress;
  badges: BadgeRecord[];
  notes: TeacherNote[];
}

interface AppState {
  authReady: boolean;
  authLoading: boolean;
  syncError: string | null;
  token: string | null;
  adminToken: string | null;
  isAdmin: boolean;
  user: User | null;
  profileComplete: boolean;
  route: AppRoute;
  theme: 'light' | 'dark';
  interviews: InterviewSession[];
  reports: Report[];
  quizAttempts: QuizAttempt[];
  quizzes: Quiz[];
  customQuestions: CustomQuestion[];
  grammarProgress: GrammarProgress | null;
  badges: BadgeRecord[];
  notes: TeacherNote[];
  publicSettings: PublicSettings;
  toasts: ToastMessage[];

  // Active flow selections
  interviewConfig: {
    category: 'general' | 'subject' | 'pyq' | 'custom';
    subject: string;
    targetLength: number | null;
    resumeInterviewId: string | null;
    cameraStreamReady: boolean;
  };
  activeReportId: string | null;
  activeGrammarReportId: string | null;
  activeTeacherQuizId: string | null;

  // Actions
  setRoute: (route: AppRoute) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  setSyncError: (msg: string | null) => void;
  setInterviewConfig: (partial: Partial<AppState['interviewConfig']>) => void;
  setActiveReportId: (id: string | null) => void;
  setActiveGrammarReportId: (id: string | null) => void;
  setActiveTeacherQuizId: (id: string | null) => void;

  hydrateBundle: (bundle: UserDataBundle) => void;
  bootstrapSession: () => Promise<void>;
  loginStudent: (name: string, pin: string) => Promise<{ ok: boolean; error?: string; wrongPin?: boolean }>;
  logoutStudent: () => Promise<void>;
  updateProfile: (partial: {
    level?: StudentLevel;
    goal?: string;
    buddyId?: string;
    weeklyGoal?: number;
    theme?: 'light' | 'dark';
    completeOnboarding?: boolean;
  }) => Promise<boolean>;
  refreshExtras: () => Promise<void>;
  upsertInterview: (interview: InterviewSession) => void;
  upsertReport: (report: Report) => void;
  addQuizAttempt: (attempt: QuizAttempt) => void;
  setBadges: (badges: BadgeRecord[]) => void;
  setUser: (user: User) => void;
  setGrammarProgress: (gp: GrammarProgress) => void;
  markNotesRead: () => Promise<void>;

  setAdminAuth: (token: string | null) => void;
  logoutAdmin: () => Promise<void>;
  fetchPublicSettings: () => Promise<void>;
}

function applyThemeClass(theme: 'light' | 'dark') {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

const initialTheme: 'light' | 'dark' = getStoredTheme() ?? 'light';
applyThemeClass(initialTheme);

export const useAppStore = create<AppState>((set, get) => ({
  authReady: false,
  authLoading: false,
  syncError: null,
  token: getStoredStudentToken(),
  adminToken: getStoredAdminToken(),
  isAdmin: false,
  user: null,
  profileComplete: false,
  route: 'login',
  theme: initialTheme,
  interviews: [],
  reports: [],
  quizAttempts: [],
  quizzes: [],
  customQuestions: [],
  grammarProgress: null,
  badges: [],
  notes: [],
  publicSettings: {
    videoEnabled: true,
    liveVoiceEnabled: false,
    defaultLength: 8,
    customBuddyImages: {},
  },
  toasts: [],
  interviewConfig: {
    category: 'general',
    subject: 'Maths',
    targetLength: 8,
    resumeInterviewId: null,
    cameraStreamReady: false,
  },
  activeReportId: null,
  activeGrammarReportId: null,
  activeTeacherQuizId: null,

  setRoute: (route) => {
    debugLog('route changed', route);
    set({ route });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  },

  setTheme: (theme) => {
    applyThemeClass(theme);
    setStoredTheme(theme);
    set({ theme });
    const { user } = get();
    if (user) {
      void apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ theme }),
      });
    }
  },

  pushToast: (text, tone = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3600);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setSyncError: (msg) => set({ syncError: msg }),

  setInterviewConfig: (partial) =>
    set((s) => ({ interviewConfig: { ...s.interviewConfig, ...partial } })),

  setActiveReportId: (id) => set({ activeReportId: id }),
  setActiveGrammarReportId: (id) => set({ activeGrammarReportId: id }),
  setActiveTeacherQuizId: (id) => set({ activeTeacherQuizId: id }),

  hydrateBundle: (bundle) => {
    const nextTheme = bundle.user.theme || get().theme;
    applyThemeClass(nextTheme);
    setStoredTheme(nextTheme);
    set({
      user: bundle.user,
      profileComplete: bundle.user.profileComplete,
      theme: nextTheme,
      interviews: bundle.interviews ?? [],
      reports: bundle.reports ?? [],
      quizAttempts: bundle.quizAttempts ?? [],
      grammarProgress: bundle.grammarProgress ?? null,
      badges: bundle.badges ?? [],
      notes: bundle.notes ?? [],
    });
  },

  fetchPublicSettings: async () => {
    const res = await apiFetch<{ ok: boolean; settings: PublicSettings }>('/api/public/settings');
    if (res.ok && res.data?.settings) {
      set({ publicSettings: res.data.settings });
    }
  },

  bootstrapSession: async () => {
    void get().fetchPublicSettings();
    const storedStudentToken = getStoredStudentToken();
    const storedAdminToken = getStoredAdminToken();

    // Check student session first (via Bearer if present, or cookie)
    const meRes = await apiFetch<{
      ok: boolean;
      user: User;
      profileComplete: boolean;
      data: UserDataBundle;
    }>('/api/me', { token: storedStudentToken });

    debugLog('/me result', { ok: meRes.ok, status: meRes.status, hasUser: Boolean(meRes.data?.user) });

    if (meRes.ok && meRes.data?.user) {
      get().hydrateBundle(meRes.data.data ?? {
        user: meRes.data.user,
        interviews: [],
        reports: [],
        quizAttempts: [],
        grammarProgress: {
          userId: meRes.data.user.id,
          topicMastery: {},
          fixedMistakeKeys: [],
          reviewQueue: [],
          updatedAt: meRes.data.user.updatedAt,
        },
        badges: [],
        notes: [],
      });
      const nextRoute: AppRoute = meRes.data.profileComplete ? 'home' : 'onboarding';
      set({
        token: storedStudentToken,
        authReady: true,
        syncError: null,
        route: nextRoute,
      });
      debugLog('store updated from /me', { user: meRes.data.user.displayName, nextRoute });
      void get().refreshExtras();
      return;
    }

    if (meRes.status === 401 && storedStudentToken) {
      setStoredStudentToken(null);
      set({ token: null });
    }

    // Check admin session if student not logged in
    if (storedAdminToken) {
      const adminStatus = await apiFetch<{ ok: boolean; authenticated: boolean }>('/api/admin/status', {
        isAdmin: true,
        token: storedAdminToken,
      });
      if (adminStatus.ok && adminStatus.data?.authenticated) {
        set({ isAdmin: true, adminToken: storedAdminToken, route: 'admin', authReady: true });
        return;
      }
      if (adminStatus.status === 401) {
        setStoredAdminToken(null);
        set({ adminToken: null });
      }
    }

    if (meRes.status === 0) {
      set({ syncError: "Can't reach the server right now. Check your connection and try again." });
    }

    set({ authReady: true, user: null, profileComplete: false, route: 'login' });
  },

  loginStudent: async (name, pin) => {
    set({ authLoading: true, syncError: null });
    const res = await apiFetch<{
      ok: boolean;
      token: string;
      user: User;
      isNewUser: boolean;
      profileComplete: boolean;
      data: UserDataBundle;
      error?: string;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ name, pin }),
      retries: 1,
    });

    debugLog('login response received', {
      ok: res.ok,
      status: res.status,
      isNewUser: res.data?.isNewUser,
      profileComplete: res.data?.profileComplete,
      hasToken: Boolean(res.data?.token),
    });

    if (!res.ok || !res.data?.ok || !res.data?.user) {
      set({ authLoading: false });
      const isWrongPin = res.status === 401;
      const msg = isWrongPin
        ? 'Wrong PIN, try again'
        : res.status === 0
          ? "Can't reach the server, retrying..."
          : res.error || 'Something went wrong, tap Continue again';
      return { ok: false, error: msg, wrongPin: isWrongPin };
    }

    // Step A: Immediately store token, user, profile, and hydrated bundle (do NOT wait for a second /me call)
    setStoredStudentToken(res.data.token);
    get().hydrateBundle(
      res.data.data ?? {
        user: res.data.user,
        interviews: [],
        reports: [],
        quizAttempts: [],
        grammarProgress: {
          userId: res.data.user.id,
          topicMastery: {},
          fixedMistakeKeys: [],
          reviewQueue: [],
          updatedAt: res.data.user.updatedAt,
        },
        badges: [],
        notes: [],
      },
    );

    const needsOnboarding = res.data.isNewUser || res.data.profileComplete === false;
    const nextRoute: AppRoute = needsOnboarding ? 'onboarding' : 'home';

    // Step B: Set loading = false & authReady = true
    set({
      token: res.data.token,
      authLoading: false,
      authReady: true,
      isAdmin: false,
      profileComplete: !needsOnboarding,
      syncError: null,
    });

    debugLog('store updated', {
      user: res.data.user.displayName,
      profileComplete: !needsOnboarding,
      nextRoute,
    });

    // Step C: Navigate immediately
    get().setRoute(nextRoute);
    if (!needsOnboarding) {
      get().pushToast(`Welcome back, ${res.data.user.displayName}! Continue where you left off`);
    } else {
      get().pushToast(`Welcome, ${res.data.user.displayName}! Let's set up your profile.`);
    }

    // Background fetch of teacher quizzes / custom questions
    void get().refreshExtras();
    return { ok: true };
  },

  logoutStudent: async () => {
    const token = get().token;
    await apiFetch('/api/auth/logout', { method: 'POST', token });
    setStoredStudentToken(null);
    set({
      token: null,
      user: null,
      profileComplete: false,
      interviews: [],
      reports: [],
      quizAttempts: [],
      quizzes: [],
      customQuestions: [],
      grammarProgress: null,
      badges: [],
      notes: [],
      syncError: null,
      route: 'login',
    });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  },

  updateProfile: async (partial) => {
    const res = await apiFetch<{
      ok: boolean;
      user: User;
      profileComplete: boolean;
    }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(partial),
    });
    if (!res.ok || !res.data?.user) {
      set({ syncError: res.error || 'Could not save profile changes.' });
      return false;
    }
    set({
      user: res.data.user,
      profileComplete: res.data.profileComplete,
      syncError: null,
    });
    return true;
  },

  refreshExtras: async () => {
    const [qRes, cqRes] = await Promise.all([
      apiFetch<{ ok: boolean; quizzes: Quiz[] }>('/api/quizzes'),
      apiFetch<{ ok: boolean; questions: CustomQuestion[] }>('/api/custom-questions'),
    ]);
    if (qRes.ok) set({ quizzes: qRes.data.quizzes ?? [] });
    if (cqRes.ok) set({ customQuestions: cqRes.data.questions ?? [] });
  },

  upsertInterview: (interview) =>
    set((s) => {
      const idx = s.interviews.findIndex((i) => i.id === interview.id);
      if (idx === -1) return { interviews: [interview, ...s.interviews] };
      const next = [...s.interviews];
      next[idx] = interview;
      next.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
      return { interviews: next };
    }),

  upsertReport: (report) =>
    set((s) => {
      const idx = s.reports.findIndex((r) => r.id === report.id);
      if (idx === -1) return { reports: [report, ...s.reports] };
      const next = [...s.reports];
      next[idx] = report;
      return { reports: next };
    }),

  addQuizAttempt: (attempt) =>
    set((s) => ({ quizAttempts: [attempt, ...s.quizAttempts] })),

  setBadges: (badges) => set({ badges }),
  setUser: (user) => set({ user, profileComplete: user.profileComplete }),
  setGrammarProgress: (gp) => set({ grammarProgress: gp }),

  markNotesRead: async () => {
    set((s) => ({ notes: s.notes.map((n) => ({ ...n, read: true })) }));
    await apiFetch('/api/notes/mark-read', { method: 'POST' });
  },

  setAdminAuth: (token) => {
    setStoredAdminToken(token);
    set({ adminToken: token, isAdmin: Boolean(token) });
  },

  logoutAdmin: async () => {
    await apiFetch('/api/admin/logout', { method: 'POST', isAdmin: true });
    setStoredAdminToken(null);
    set({ adminToken: null, isAdmin: false, route: 'login' });
  },
}));
