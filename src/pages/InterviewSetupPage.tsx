import { useState } from 'react';
import { ArrowLeft, BookOpen, Briefcase, FileText, Infinity as InfinityIcon, Sparkles } from 'lucide-react';
import { SUBJECTS } from '../constants/buddies';
import { useAppStore } from '../store/useAppStore';

export function InterviewSetupPage() {
  const user = useAppStore((s) => s.user);
  const customQuestions = useAppStore((s) => s.customQuestions);
  const interviewConfig = useAppStore((s) => s.interviewConfig);
  const setInterviewConfig = useAppStore((s) => s.setInterviewConfig);
  const setRoute = useAppStore((s) => s.setRoute);

  const [step, setStep] = useState<1 | 2>(1);
  const [pickingSubject, setPickingSubject] = useState(false);

  const selectCategory = (cat: 'general' | 'subject' | 'pyq' | 'custom') => {
    setInterviewConfig({ category: cat, resumeInterviewId: null });
    if (cat === 'subject') {
      setPickingSubject(true);
      return;
    }
    setPickingSubject(false);
    setStep(2);
  };

  const selectSubject = (sub: string) => {
    setInterviewConfig({ category: 'subject', subject: sub, resumeInterviewId: null });
    setPickingSubject(false);
    setStep(2);
  };

  const selectLength = (len: number | null) => {
    setInterviewConfig({ targetLength: len, resumeInterviewId: null });
    setRoute('interview-check');
  };

  return (
    <div className="max-w-2xl mx-auto py-4">
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => {
            if (pickingSubject) {
              setPickingSubject(false);
            } else if (step === 2) {
              setStep(1);
            } else {
              setRoute('home');
            }
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((dot) => (
            <div
              key={dot}
              className={`h-2.5 rounded-full transition-all ${
                dot === step ? 'w-7 bg-indigo-600' : dot < step ? 'w-2.5 bg-teal-500' : 'w-2.5 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Step {step} of 3
        </span>
      </div>

      {step === 1 && !pickingSubject && (
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              What would you like to practise?
            </h1>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
              One formal interviewer, tailored to {user?.goal || 'your goal'}.
            </p>
          </div>

          <div className="grid gap-3.5">
            <button
              type="button"
              onClick={() => selectCategory('general')}
              className="min-h-[82px] px-5 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-500 bg-white dark:bg-slate-900 flex items-center gap-4 text-left transition-all cursor-pointer active:scale-[0.99]"
            >
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">General Interview</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Introduction, personal strengths, goals, and everyday situations.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectCategory('subject')}
              className="min-h-[82px] px-5 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-500 bg-white dark:bg-slate-900 flex items-center gap-4 text-left transition-all cursor-pointer active:scale-[0.99]"
            >
              <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">Subject Interview</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Explain concepts aloud in Maths, Science, English, CS, or Commerce.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectCategory('pyq')}
              className="min-h-[82px] px-5 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-500 bg-white dark:bg-slate-900 flex items-center gap-4 text-left transition-all cursor-pointer active:scale-[0.99]"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  Previous-Year Style Questions
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  PYQ-style themes frequently asked for {user?.goal || 'premier institutes'}.
                </p>
              </div>
            </button>

            {customQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => selectCategory('custom')}
                className="min-h-[82px] px-5 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-500 bg-white dark:bg-slate-900 flex items-center gap-4 text-left transition-all cursor-pointer active:scale-[0.99]"
              >
                <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">
                    Teacher’s Custom Questions
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {customQuestions.length} question{customQuestions.length === 1 ? '' : 's'} added by your teacher.
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {step === 1 && pickingSubject && (
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Choose a subject
            </h1>
            <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
              Questions focus on explaining ideas clearly aloud.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUBJECTS.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => selectSubject(sub)}
                className={`min-h-[64px] px-5 rounded-2xl border-2 text-base font-bold transition-all cursor-pointer ${
                  interviewConfig.subject === sub
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 text-slate-900 dark:text-white'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              How many questions?
            </h1>
            <p className="mt-1.5 text-base text-slate-600 dark:text-slate-400">
              Every answer autosaves so you can resume anytime.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[5, 8, 12].map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => selectLength(count)}
                className="min-h-[112px] rounded-3xl border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-600 bg-white dark:bg-slate-900 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-[0.98]"
              >
                <span className="text-4xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {count}
                </span>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  questions
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => selectLength(null)}
              className="min-h-[112px] rounded-3xl border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-600 bg-white dark:bg-slate-900 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
            >
              <InfinityIcon className="w-9 h-9 text-teal-600 dark:text-teal-400" />
              <span className="text-base font-bold text-slate-900 dark:text-white">Unlimited</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
