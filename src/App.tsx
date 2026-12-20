/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Component, useEffect, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { InterviewSetupPage } from './pages/InterviewSetupPage';
import { InterviewCheckPage } from './pages/InterviewCheckPage';
import { InterviewRoomPage } from './pages/InterviewRoomPage';
import { ReportPage } from './pages/ReportPage';
import { GrammarFixPage } from './pages/GrammarFixPage';
import { PracticePage } from './pages/PracticePage';
import { ProgressPage } from './pages/ProgressPage';
import { ProfilePage } from './pages/ProfilePage';
import { HelpPage } from './pages/HelpPage';
import { AdminPage } from './pages/AdminPage';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-slate-950">
          <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
          <p className="text-slate-600 dark:text-slate-400 mb-5">
            Your progress is saved safely. Tap below to reload.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold cursor-pointer"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ToastStack() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none no-print"
    >
      {toasts.map((t) => {
        const bg =
          t.tone === 'error'
            ? 'bg-red-600 text-white'
            : t.tone === 'warning'
              ? 'bg-amber-500 text-slate-950'
              : t.tone === 'info'
                ? 'bg-slate-800 text-white'
                : 'bg-emerald-600 text-white';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-lg text-sm font-semibold flex items-center justify-between gap-2 ${bg}`}
          >
            <span>{t.text}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(t.id)}
              className="opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function AppRouter() {
  const authReady = useAppStore((s) => s.authReady);
  const user = useAppStore((s) => s.user);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const profileComplete = useAppStore((s) => s.profileComplete);
  const route = useAppStore((s) => s.route);
  const bootstrapSession = useAppStore((s) => s.bootstrapSession);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  // Always scroll to top on every screen change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  // Wait for initial /api/me check before deciding route (prevents redirect flicker)
  if (!authReady) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-semibold">Loading SpeakUp...</p>
      </div>
    );
  }

  // Admin route guard
  if (isAdmin && route === 'admin') {
    return <AdminPage />;
  }

  // Unauthenticated view (ONLY when user is null!)
  if (!user) {
    if (route === 'admin-login') return <AdminLoginPage />;
    return <LoginPage />;
  }

  // Authenticated student with incomplete profile -> ALWAYS show Onboarding
  if (!profileComplete) {
    return <OnboardingPage />;
  }

  // Authenticated student inside the full-screen formal Interview Room
  if (route === 'interview-room') {
    return <InterviewRoomPage />;
  }

  // Normal authenticated student pages wrapped in AppShell
  const renderPage = () => {
    switch (route) {
      case 'interview-setup':
        return <InterviewSetupPage />;
      case 'interview-check':
        return <InterviewCheckPage />;
      case 'report':
        return <ReportPage />;
      case 'grammar-fix':
        return <GrammarFixPage />;
      case 'practice':
        return <PracticePage />;
      case 'progress':
        return <ProgressPage />;
      case 'profile':
        return <ProfilePage />;
      case 'help':
        return <HelpPage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastStack />
      <AppRouter />
    </ErrorBoundary>
  );
}
