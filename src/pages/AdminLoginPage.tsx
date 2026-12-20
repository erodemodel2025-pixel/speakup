import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAppStore } from '../store/useAppStore';

export function AdminLoginPage() {
  const setRoute = useAppStore((s) => s.setRoute);
  const setAdminAuth = useAppStore((s) => s.setAdminAuth);
  const pushToast = useAppStore((s) => s.pushToast);

  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ ok: boolean; configured: boolean; authenticated: boolean }>('/api/admin/status', {
      isAdmin: true,
    }).then((res) => {
      if (!active) return;
      if (res.ok) {
        if (res.data.authenticated) {
          setRoute('admin');
          return;
        }
        setConfigured(res.data.configured);
      }
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [setRoute]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      if (passcode.trim().length < 6) {
        setError('Use at least 6 characters for the admin passcode.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setError('Passcodes do not match.');
        return;
      }
      setLoading(true);
      const res = await apiFetch<{ ok: boolean; token: string }>('/api/admin/setup', {
        method: 'POST',
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      setLoading(false);
      if (!res.ok || !res.data?.token) {
        setError(res.error || 'Could not save passcode.');
        return;
      }
      setAdminAuth(res.data.token);
      pushToast('Admin passcode saved!');
      setRoute('admin');
      return;
    }

    setLoading(true);
    const res = await apiFetch<{ ok: boolean; token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode: passcode.trim() }),
    });
    setLoading(false);
    if (!res.ok || !res.data?.token) {
      setError(res.error || 'Incorrect admin passcode.');
      return;
    }
    setAdminAuth(res.data.token);
    setRoute('admin');
  };

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 py-10 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 shadow-sm">
        <button
          type="button"
          onClick={() => setRoute('login')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Student Login
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {configured ? 'Teacher / Admin Sign In' : 'First-Time Admin Setup'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {configured
                ? 'Enter your passcode to view student progress.'
                : 'Choose a passcode to lock the Teacher / Admin panel.'}
            </p>
          </div>
        </div>

        {checking ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-pass"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {configured ? 'Admin passcode' : 'Create passcode (min 6 characters)'}
              </label>
              <input
                id="admin-pass"
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError(null);
                }}
                placeholder="Enter passcode"
                className="w-full h-14 px-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base"
              />
            </div>

            {!configured && (
              <div>
                <label
                  htmlFor="admin-pass-confirm"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm passcode
                </label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => {
                    setConfirmPasscode(e.target.value);
                    setError(null);
                  }}
                  placeholder="Re-enter passcode"
                  className="w-full h-14 px-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base"
                />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Tip: For Cloudflare or production hosting, set the <code>ADMIN_PASSCODE</code> secret in environment settings to override this passcode.
                </p>
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm font-semibold text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !passcode.trim()}
              className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>{configured ? 'Enter Admin Panel' : 'Save Passcode & Enter'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
