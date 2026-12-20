import { useState } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { BuddyAvatar } from '../components/BuddyAvatar';
import { BUDDIES, GOAL_INSTITUTES, LEVELS } from '../constants/buddies';
import { useAppStore } from '../store/useAppStore';
import type { StudentLevel } from '../types';

export function ProfilePage() {
  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const logoutStudent = useAppStore((s) => s.logoutStudent);
  const pushToast = useAppStore((s) => s.pushToast);

  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const save = async (partial: {
    level?: StudentLevel;
    goal?: string;
    buddyId?: string;
    weeklyGoal?: number;
  }) => {
    setSaving(true);
    const ok = await updateProfile(partial);
    setSaving(false);
    if (ok) pushToast('Profile saved');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold">Profile & Preferences</h1>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BuddyAvatar buddyId={user.buddyId} size={74} />
          <div>
            <h2 className="text-xl font-bold">{user.displayName}</h2>
            <p className="text-sm text-slate-500">
              {user.level} · Goal: {user.goal}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          {theme === 'light' ? 'Dark' : 'Light'}
        </button>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4">
        <h3 className="font-bold">Level</h3>
        <div className="grid grid-cols-3 gap-2.5">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              disabled={saving}
              onClick={() => save({ level: l.id })}
              className={`h-12 rounded-xl text-sm font-bold border-2 cursor-pointer ${
                user.level === l.id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              {l.title}
            </button>
          ))}
        </div>

        <h3 className="font-bold pt-2">Goal Institute</h3>
        <div className="flex flex-wrap gap-2">
          {[...GOAL_INSTITUTES, 'Other'].map((g) => (
            <button
              key={g}
              type="button"
              disabled={saving}
              onClick={() => save({ goal: g })}
              className={`px-4 py-2 rounded-xl text-sm font-bold border-2 cursor-pointer ${
                user.goal === g ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <h3 className="font-bold pt-2">Weekly Interview Goal</h3>
        <div className="grid grid-cols-4 gap-2.5">
          {[2, 3, 5, 7].map((n) => (
            <button
              key={n}
              type="button"
              disabled={saving}
              onClick={() => save({ weeklyGoal: n })}
              className={`h-11 rounded-xl text-sm font-bold border-2 cursor-pointer tabular-nums ${
                user.weeklyGoal === n ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              {n} / wk
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-3">
        <h3 className="font-bold">Switch Buddy</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BUDDIES.map((b) => (
            <button
              key={b.id}
              type="button"
              disabled={saving}
              onClick={() => save({ buddyId: b.id })}
              className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1.5 cursor-pointer ${
                user.buddyId === b.id ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/30' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <BuddyAvatar buddyId={b.id} size={56} />
              <span className="text-xs font-bold">{b.name}</span>
            </button>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={() => void logoutStudent()}
        className="w-full min-h-[54px] rounded-2xl border-2 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-5 h-5" />
        Log out
      </button>
    </div>
  );
}
