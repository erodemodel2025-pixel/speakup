import { useState, useRef, type FormEvent } from 'react';
import { Delete, Loader2, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { BuddyAvatar } from '../components/BuddyAvatar';

export function LoginPage() {
  const loginStudent = useAppStore((s) => s.loginStudent);
  const authLoading = useAppStore((s) => s.authLoading);
  const setRoute = useAppStore((s) => s.setRoute);

  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const canSubmit = name.trim().length >= 2 && pin.length === 4 && !authLoading;

  const appendDigit = (digit: string) => {
    if (authLoading) return;
    setError(null);
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const removeDigit = () => {
    if (authLoading) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setError(null);

    try {
      const res = await loginStudent(name.trim(), pin);
      if (!res.ok) {
        setError(res.error || 'Something went wrong, tap Continue again');
        if (res.wrongPin) {
          setPin('');
        }
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-center items-center px-4 py-8 bg-gradient-to-br from-slate-50 via-indigo-50/40 to-teal-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <BuddyAvatar buddyId="robo-buddy" size={92} mood={error ? 'think' : 'happy'} />
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            SpeakUp Interview Academy
          </h1>
          <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
            Practice English and real mock interviews
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="student-name"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Your name (username)
            </label>
            <input
              id="student-name"
              type="text"
              autoComplete="username"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Rahul"
              maxLength={40}
              className="w-full h-14 px-4 text-lg rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-900 transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="pin-input"
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                4-digit PIN
              </label>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                New names create an account
              </span>
            </div>

            {/* PIN Dots indicator (and keyboard input synced behind) */}
            <div className="relative mb-3">
              <div className="flex justify-center gap-4 py-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all ${
                      pin.length > idx
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 scale-105'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                    }`}
                  >
                    {pin.length > idx && (
                      <div className="w-3.5 h-3.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                  </div>
                ))}
              </div>
              <input
                id="pin-input"
                type="password"
                inputMode="numeric"
                maxLength={4}
                aria-label="Enter 4-digit PIN"
                value={pin}
                onChange={(e) => {
                  const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setPin(clean);
                  setError(null);
                }}
                className="sr-only"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mb-3 text-center text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl py-2 px-3"
              >
                {error}
              </p>
            )}

            {/* Big Number Pad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => appendDigit(d)}
                  disabled={authLoading}
                  className="h-14 rounded-2xl text-xl font-bold tabular-nums bg-slate-100 hover:bg-slate-200 active:scale-[0.97] dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError(null);
                }}
                disabled={authLoading || pin.length === 0}
                className="h-14 rounded-2xl text-sm font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all cursor-pointer disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => appendDigit('0')}
                disabled={authLoading}
                className="h-14 rounded-2xl text-xl font-bold tabular-nums bg-slate-100 hover:bg-slate-200 active:scale-[0.97] dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-50"
              >
                0
              </button>
              <button
                type="button"
                onClick={removeDigit}
                disabled={authLoading || pin.length === 0}
                aria-label="Delete last digit"
                className="h-14 rounded-2xl flex items-center justify-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer disabled:opacity-40"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-15 py-4 rounded-2xl text-lg font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 dark:disabled:text-slate-400 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-sm"
          >
            {authLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Continue</span>
            )}
          </button>
        </form>

        <div className="mt-5 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3">
          <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
          <span>
            We only save your name and practice results. Your camera video is never saved.
          </span>
        </div>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setRoute('admin-login')}
            className="text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 underline underline-offset-4 cursor-pointer"
          >
            Teacher / Admin
          </button>
        </div>
      </div>
    </div>
  );
}
