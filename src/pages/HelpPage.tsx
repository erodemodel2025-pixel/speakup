import { ArrowLeft, Camera, FileText, Mic } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function HelpPage() {
  const setRoute = useAppStore((s) => s.setRoute);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => setRoute('home')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </button>

      <h1 className="text-2xl sm:text-3xl font-bold">How to Use SpeakUp</h1>

      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex gap-4">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">1. Start a Mock Interview in 3 Taps</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Choose General, Subject, or Previous-Year Style questions, pick 5, 8, 12, or Unlimited questions, and enter the formal room. Every answer saves automatically so you can resume anytime.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex gap-4">
          <div className="w-11 h-11 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">2. Allow Camera & Microphone</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Tap "Allow Camera & Microphone" on the check screen. If blocked inside an embedded preview, tap "Open in New Tab" or allow permissions from the lock icon beside the URL. If you prefer not to use a mic, tap "Type" inside the interview room.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex gap-4">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">3. Read Your Report & Fix Mistakes</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              After the interview, view your scores, speaking pace, filler words, and red/green corrections. Tap "Fix My Mistakes" to practise correcting your own sentences and track grammar mastery.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
