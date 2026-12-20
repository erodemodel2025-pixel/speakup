import type { ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  HelpCircle,
  Home,
  Mic,
  Moon,
  Sun,
  UserCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { AppRoute } from '../types';

const NAV_ITEMS: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'interview-setup', label: 'Interview', icon: Mic },
  { route: 'practice', label: 'Practice', icon: BookOpen },
  { route: 'progress', label: 'Progress', icon: BarChart3 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const route = useAppStore((s) => s.route);
  const setRoute = useAppStore((s) => s.setRoute);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const user = useAppStore((s) => s.user);
  const syncError = useAppStore((s) => s.syncError);
  const setSyncError = useAppStore((s) => s.setSyncError);

  const activeNav =
    route === 'interview-check' || route === 'report' || route === 'grammar-fix'
      ? 'interview-setup'
      : route;

  return (
    <div className="min-h-dvh flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sticky top-0 h-dvh">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="text-left text-xl font-bold tracking-tight text-slate-900 dark:text-white mb-8 cursor-pointer whitespace-nowrap"
        >
          SpeakUp Academy
        </button>

        <nav className="flex flex-col gap-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setRoute(item.route)}
                className={`h-12 px-4 rounded-xl flex items-center gap-3 text-base font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          <button
            type="button"
            onClick={() => setRoute('help')}
            className={`w-full h-11 px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
              route === 'help'
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Help Guide</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('profile')}
            className={`w-full h-11 px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
              route === 'profile'
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <UserCircle2 className="w-4 h-4" />
            <span className="truncate">{user?.displayName || 'Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="w-full h-11 px-4 rounded-xl flex items-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Mobile/Tablet compact top bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            SpeakUp
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>
            <button
              type="button"
              aria-label="Open Help"
              onClick={() => setRoute('help')}
              className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Open Profile"
              onClick={() => setRoute('profile')}
              className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <UserCircle2 className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Visible sync error banner */}
        {syncError && (
          <div
            role="alert"
            className="mx-4 mt-4 lg:mx-8 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm font-medium"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{syncError}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setSyncError(null)}
              className="p-1 hover:bg-amber-200/50 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (4 big icons) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 no-print"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => setRoute(item.route)}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold cursor-pointer ${
                active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
