import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, GraduationCap, Loader2, Sparkles, BookOpen } from 'lucide-react';
import { BUDDIES, GOAL_INSTITUTES, LEVELS } from '../constants/buddies';
import { BuddyAvatar } from '../components/BuddyAvatar';
import { useAppStore } from '../store/useAppStore';
import type { StudentLevel } from '../types';

export function OnboardingPage() {
  const user = useAppStore((s) => s.user);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setRoute = useAppStore((s) => s.setRoute);
  const pushToast = useAppStore((s) => s.pushToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [level, setLevel] = useState<StudentLevel | null>(user?.level ?? null);
  const [goal, setGoal] = useState<string>(user?.goal ?? '');
  const [buddyIdx, setBuddyIdx] = useState<number>(() => {
    const found = BUDDIES.findIndex((b) => b.id === user?.buddyId);
    return found >= 0 ? found : 0;
  });
  const [saving, setSaving] = useState(false);

  const currentBuddy = BUDDIES[buddyIdx];

  const handleSelectLevel = async (nextLevel: StudentLevel) => {
    setLevel(nextLevel);
    setSaving(true);
    await updateProfile({ level: nextLevel });
    setSaving(false);
    setStep(2);
  };

  const handleSelectGoal = async (nextGoal: string) => {
    setGoal(nextGoal);
    setSaving(true);
    await updateProfile({ goal: nextGoal });
    setSaving(false);
    setStep(3);
  };

  const handleChooseBuddy = async () => {
    setSaving(true);
    const ok = await updateProfile({
      level: level ?? 'school',
      goal: goal || 'IIT',
      buddyId: currentBuddy.id,
      completeOnboarding: true,
    });
    setSaving(false);
    if (ok) {
      pushToast(`You and ${currentBuddy.name} are ready to begin!`);
      setRoute('home');
    } else {
      pushToast('Could not save your profile. Please tap again.', 'error');
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-br from-slate-50 via-indigo-50/40 to-amber-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-9 shadow-sm">
        {/* Top bar: Back + Progress Dots */}
        <div className="flex items-center justify-between mb-8">
          <div className="w-24">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5" aria-label={`Step ${step} of 3`}>
            {[1, 2, 3].map((dot) => (
              <div
                key={dot}
                className={`h-2.5 rounded-full transition-all duration-200 ${
                  dot === step
                    ? 'w-8 bg-indigo-600'
                    : dot < step
                      ? 'w-2.5 bg-teal-500'
                      : 'w-2.5 bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="w-24 text-right text-sm font-medium text-slate-500 dark:text-slate-400">
            Step {step} of 3
          </div>
        </div>

        {/* STEP 1: LEVEL */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Hi {user?.displayName}, which level fits you best?
              </h1>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
                This sets question difficulty and wording style.
              </p>
            </div>

            <div className="grid gap-3.5">
              {LEVELS.map((item) => {
                const active = level === item.id;
                const Icon =
                  item.id === 'junior' ? Sparkles : item.id === 'school' ? BookOpen : GraduationCap;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={saving}
                    onClick={() => handleSelectLevel(item.id)}
                    className={`w-full min-h-[82px] px-5 py-4 rounded-2xl border-2 text-left flex items-center gap-4 transition-all cursor-pointer active:scale-[0.99] ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-slate-900 dark:text-white">
                        {item.title} · {item.subtitle}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{item.note}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: GOAL INSTITUTE */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Which institute are you aiming for?
              </h1>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
                We tailor interview questions to match your target.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GOAL_INSTITUTES.map((inst) => {
                const active = goal === inst;
                return (
                  <button
                    key={inst}
                    type="button"
                    disabled={saving}
                    onClick={() => handleSelectGoal(inst)}
                    className={`min-h-[64px] px-4 py-3 rounded-2xl border-2 text-base font-bold transition-all cursor-pointer active:scale-[0.98] ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                    }`}
                  >
                    {inst}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSelectGoal('Other')}
                className={`min-h-[64px] px-4 py-3 rounded-2xl border-2 text-base font-bold transition-all cursor-pointer active:scale-[0.98] ${
                  goal === 'Other'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                }`}
              >
                Other
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: BUDDY CAROUSEL */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Pick your practice buddy
              </h1>
              <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
                Your buddy cheers you on outside the formal interview room.
              </p>
            </div>

            <div className={`rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center border border-slate-200 dark:border-slate-700 ${currentBuddy.bgClass}`}>
              <div className="w-full flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="Previous buddy"
                  onClick={() => setBuddyIdx((i) => (i - 1 + BUDDIES.length) % BUDDIES.length)}
                  className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>

                <BuddyAvatar buddyId={currentBuddy.id} size={146} mood="cheer" />

                <button
                  type="button"
                  aria-label="Next buddy"
                  onClick={() => setBuddyIdx((i) => (i + 1) % BUDDIES.length)}
                  className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>

              <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                {currentBuddy.name}
              </h2>
              <p className={`text-sm font-semibold ${currentBuddy.textClass}`}>
                {currentBuddy.tagline}
              </p>
              <p className="mt-2 text-base text-slate-700 dark:text-slate-300 max-w-sm">
                “{currentBuddy.catchphrase}”
              </p>

              <div className="mt-4 flex items-center gap-1.5">
                {BUDDIES.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`View ${b.name}`}
                    onClick={() => setBuddyIdx(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === buddyIdx ? 'w-6 bg-indigo-600' : 'w-2 bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleChooseBuddy}
              className="w-full h-16 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-lg font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>Choose me!</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
