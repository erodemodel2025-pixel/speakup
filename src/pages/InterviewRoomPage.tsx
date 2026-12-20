import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Keyboard,
  Lightbulb,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
} from 'lucide-react';
import { InterviewRoomScene } from '../components/InterviewRoomScene';
import { JudgeAvatar, type JudgeState } from '../components/JudgeAvatar';
import { buildQuestionPool } from '../constants/questionBanks';
import { apiFetch } from '../services/api';
import { analyzeAnswerLocally } from '../services/analysisService';
import {
  isSpeechRecognitionSupported,
  speakText,
  startListening,
  stopSpeaking,
  type RecognitionController,
} from '../services/speechService';
import { useAppStore } from '../store/useAppStore';
import type { CameraObservation, InterviewSession, Turn } from '../types';
import { JUDGE_LOOKS } from '../constants/buddies';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function InterviewRoomPage() {
  const user = useAppStore((s) => s.user);
  const interviewConfig = useAppStore((s) => s.interviewConfig);
  const interviews = useAppStore((s) => s.interviews);
  const customQuestions = useAppStore((s) => s.customQuestions);
  const upsertInterview = useAppStore((s) => s.upsertInterview);
  const setUser = useAppStore((s) => s.setUser);
  const setRoute = useAppStore((s) => s.setRoute);
  const setActiveReportId = useAppStore((s) => s.setActiveReportId);
  const pushToast = useAppStore((s) => s.pushToast);

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [judgeState, setJudgeState] = useState<JudgeState>('idle');
  const [caption, setCaption] = useState('Preparing the interview room...');
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [currentHint, setCurrentHint] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [highlightRepeat, setHighlightRepeat] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [visemeTick, setVisemeTick] = useState(0);
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [showTypeBox, setShowTypeBox] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [unlimitedPrompt, setUnlimitedPrompt] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);

  const sessionRef = useRef<InterviewSession | null>(null);
  const qStartRef = useRef<number>(Date.now());
  const silenceTimerRef = useRef<number | null>(null);
  const recRef = useRef<RecognitionController | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const cancelSpeakRef = useRef<(() => void) | null>(null);
  const initDoneRef = useRef(false);
  const lastNudgeRef = useRef(0);
  const pendingEvalPromises = useRef<Array<Promise<void>>>([]);

  const questionPool = useMemo(
    () =>
      buildQuestionPool(
        interviewConfig.category,
        user?.level || 'school',
        user?.goal || null,
        interviewConfig.subject,
        customQuestions,
      ),
    [interviewConfig.category, interviewConfig.subject, user?.level, user?.goal, customQuestions],
  );

  const judgeLook = JUDGE_LOOKS[(session?.judgeVariant ?? 0) % JUDGE_LOOKS.length];

  const stopAllMedia = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    cancelSpeakRef.current?.();
    stopSpeaking();
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  // Speak helper for judge
  const judgeSpeak = useCallback(
    (text: string, onDone?: () => void) => {
      cancelSpeakRef.current?.();
      setCaption(text);
      setJudgeState('speaking');
      cancelSpeakRef.current = speakText(text, {
        gender: judgeLook.gender,
        rate: user?.level === 'junior' ? 0.9 : 0.96,
        pitch: judgeLook.gender === 'female' ? 1.04 : 0.92,
        onBoundary: () => setVisemeTick((v) => v + 1),
        onEnd: () => {
          setJudgeState('listening');
          qStartRef.current = Date.now();
          onDone?.();
        },
      });
    },
    [judgeLook.gender, user?.level],
  );

  const startMicListener = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setShowTypeBox(true);
      setIsMicOn(false);
      return;
    }
    recRef.current?.stop();
    const ctrl = startListening({
      onInterim: (txt) => {
        setInterimTranscript(txt);
        setHighlightRepeat(false);
      },
      onFinalChunk: (txt) => {
        if (!txt) return;
        setFinalTranscript((prev) => (prev ? `${prev} ${txt}` : txt));
        setInterimTranscript('');
        setHighlightRepeat(false);
      },
      onError: () => {
        setIsMicOn(false);
      },
      onEnd: () => {
        setIsMicOn(false);
      },
    });
    if (ctrl) {
      recRef.current = ctrl;
      setIsMicOn(true);
    }
  }, []);

  const stopMicListener = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    setIsMicOn(false);
  }, []);

  // Attach optional live camera & mic volume analyser
  const initLiveMedia = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const wantCam = interviewConfig.cameraStreamReady;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: wantCam ? { width: 320, height: 240, facingMode: 'user' } : false,
      });
      streamRef.current = stream;
      const hasCam = stream.getVideoTracks().length > 0;
      setCameraActive(hasCam);
      if (hasCam && camVideoRef.current) {
        camVideoRef.current.srcObject = stream;
      }

      // Live mic level drives judge attentive nods!
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const arr = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(arr);
        const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
        setMicLevel(Math.min(1, avg / 72));
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      setCameraActive(false);
    }
  }, [interviewConfig.cameraStreamReady]);

  // Create or resume session on mount
  useEffect(() => {
    if (initDoneRef.current) return;
    initDoneRef.current = true;

    const boot = async () => {
      await initLiveMedia();

      let activeSession: InterviewSession | null = null;
      if (interviewConfig.resumeInterviewId) {
        activeSession = interviews.find((i) => i.id === interviewConfig.resumeInterviewId) ?? null;
      }

      if (!activeSession) {
        const res = await apiFetch<{ ok: boolean; interview: InterviewSession; user?: typeof user }>('/api/interviews', {
          method: 'POST',
          body: JSON.stringify({
            category: interviewConfig.category,
            subject: interviewConfig.category === 'subject' ? interviewConfig.subject : undefined,
            targetLength: interviewConfig.targetLength,
            cameraUsed: interviewConfig.cameraStreamReady,
          }),
        });
        if (!res.ok || !res.data?.interview) {
          pushToast('Could not start interview session. Please retry.', 'error');
          setRoute('interview-setup');
          return;
        }
        activeSession = res.data.interview;
        if (res.data.user) setUser(res.data.user);
      }

      sessionRef.current = activeSession;
      setSession(activeSession);
      setElapsedSec(activeSession.elapsedSec || 0);
      upsertInterview(activeSession);

      const qIdx = activeSession.currentQuestionIndex % questionPool.length;
      const qObj = questionPool[qIdx];
      setCurrentQuestion(qObj.question);
      setCurrentHint(qObj.hint);

      const opening =
        activeSession.turns.length === 0
          ? `${getGreeting()}, please have a seat. ${qObj.question}`
          : `Welcome back. Let us continue. ${qObj.question}`;

      judgeSpeak(opening, () => {
        startMicListener();
      });
    };

    void boot();
    return () => stopAllMedia();
  }, []);

  // Quiet timer
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!finishing) setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [finishing]);

  // 8s silence gentle prompt
  useEffect(() => {
    if (judgeState !== 'listening' || finishing || unlimitedPrompt) return;
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    const hasSpoken = Boolean(finalTranscript.trim() || interimTranscript.trim() || typedText.trim());
    if (hasSpoken) return;

    silenceTimerRef.current = window.setTimeout(() => {
      setJudgeState('patient');
      setHighlightRepeat(true);
      judgeSpeak('Please take your time. Would you like me to repeat the question?');
    }, 8500);

    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    };
  }, [judgeState, finalTranscript, interimTranscript, typedText, finishing, unlimitedPrompt, judgeSpeak]);

  // Background camera observation every 8s (in-memory frame only, text note saved!)
  useEffect(() => {
    if (!cameraActive || finishing) return;
    const id = window.setInterval(async () => {
      if (document.hidden || !camVideoRef.current || !sessionRef.current) return;
      try {
        const video = camVideoRef.current;
        if (video.videoWidth === 0) return;
        const canvas = document.createElement('canvas');
        const scale = 320 / video.videoWidth;
        canvas.width = 320;
        canvas.height = Math.round(video.videoHeight * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const jpeg = canvas.toDataURL('image/jpeg', 0.55);
        const res = await apiFetch<{
          ok: boolean;
          result?: Omit<CameraObservation, 'timestamp'>;
        }>('/api/gemini/camera-observe', {
          method: 'POST',
          body: JSON.stringify({ imageBase64: jpeg }),
        });
        if (res.ok && res.data?.result && sessionRef.current) {
          const obs: CameraObservation = {
            ...res.data.result,
            timestamp: new Date().toISOString(),
          };
          const updated: InterviewSession = {
            ...sessionRef.current,
            cameraNotes: [...sessionRef.current.cameraNotes, obs].slice(-25),
          };
          sessionRef.current = updated;
          setSession(updated);
          if (
            /needs focus|low|poor/i.test(obs.eyeContact) &&
            Date.now() - lastNudgeRef.current > 60_000
          ) {
            lastNudgeRef.current = Date.now();
            setNudge('Try looking gently toward the camera lens.');
            setTimeout(() => setNudge(null), 5000);
          }
        }
      } catch {
        // Silently skip frame if rate-limited or offline
      }
    }, 9000);
    return () => clearInterval(id);
  }, [cameraActive, finishing]);

  const finishInterview = useCallback(async () => {
    const s = sessionRef.current;
    if (!s || finishing) return;
    setFinishing(true);
    setConfirmEnd(false);
    setUnlimitedPrompt(false);
    stopMicListener();
    setJudgeState('idle');

    // Close ritual
    await new Promise<void>((resolve) => {
      judgeSpeak('Thank you. That concludes the interview.', resolve);
    });
    stopAllMedia();

    // Wait briefly (max 2.5s) for any pending incremental evaluations
    await Promise.race([
      Promise.allSettled(pendingEvalPromises.current),
      new Promise((r) => setTimeout(r, 2500)),
    ]);

    const finalSession: InterviewSession = {
      ...sessionRef.current!,
      status: 'completed',
      elapsedSec,
      completedAt: new Date().toISOString(),
    };

    const res = await apiFetch<{
      ok: boolean;
      interview: InterviewSession;
      user?: typeof user;
      badges?: typeof useAppStore extends () => infer _ ? never : never;
    }>(`/api/interviews/${finalSession.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        turns: finalSession.turns,
        currentQuestionIndex: finalSession.currentQuestionIndex,
        elapsedSec: finalSession.elapsedSec,
        cameraNotes: finalSession.cameraNotes,
        cameraUsed: cameraActive || finalSession.cameraUsed,
        status: 'completed',
      }),
    });

    if (res.ok && res.data?.interview) {
      upsertInterview(res.data.interview);
      if (res.data.user) setUser(res.data.user);
    } else {
      upsertInterview(finalSession);
    }

    setActiveReportId(finalSession.id);
    setRoute('report');
  }, [finishing, stopMicListener, judgeSpeak, stopAllMedia, elapsedSec, cameraActive, upsertInterview, setUser, setActiveReportId, setRoute]);

  const submitAnswer = async () => {
    const s = sessionRef.current;
    if (!s || finishing) return;
    const rawAnswer = (showTypeBox ? typedText : `${finalTranscript} ${interimTranscript}`).trim();
    if (!rawAnswer) {
      pushToast('Please speak or type a brief answer first.', 'warning');
      return;
    }

    stopMicListener();
    setJudgeState('thinking');
    setCaption('Noting your answer...');
    setShowHint(false);
    setHighlightRepeat(false);

    const durationSec = Math.max(2, Math.round((Date.now() - qStartRef.current) / 1000));
    const local = analyzeAnswerLocally(rawAnswer, durationSec);

    const turnId = `${Date.now()}-${s.currentQuestionIndex}`;
    const newTurn: Turn = {
      id: turnId,
      questionIndex: s.currentQuestionIndex,
      question: currentQuestion,
      answer: rawAnswer,
      durationSec,
      wpm: local.wpm,
      pauseCount: local.pauseCount,
      fillerWords: local.fillerWords,
      timestamp: new Date().toISOString(),
    };

    const nextTurns = [...s.turns, newTurn];
    const nextIdx = s.currentQuestionIndex + 1;

    setFinalTranscript('');
    setInterimTranscript('');
    setTypedText('');
    setShowTypeBox(false);

    // Autosave immediately so nothing is lost
    const savedLocal: InterviewSession = {
      ...s,
      turns: nextTurns,
      currentQuestionIndex: nextIdx,
      elapsedSec,
    };
    sessionRef.current = savedLocal;
    setSession(savedLocal);
    upsertInterview(savedLocal);
    void apiFetch(`/api/interviews/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        turns: nextTurns,
        currentQuestionIndex: nextIdx,
        elapsedSec,
        cameraNotes: savedLocal.cameraNotes,
        cameraUsed: cameraActive || savedLocal.cameraUsed,
      }),
    });

    // Incremental background Gemini evaluation for this single turn (keeps report under 15s!)
    const evalPromise = apiFetch<{ ok: boolean; result?: Turn['evaluation'] }>('/api/gemini/evaluate-answer', {
      method: 'POST',
      body: JSON.stringify({
        question: currentQuestion,
        answer: rawAnswer,
        level: user?.level,
        goal: user?.goal,
        questionIndex: newTurn.questionIndex,
      }),
    }).then((evRes) => {
      if (evRes.ok && evRes.data?.result && sessionRef.current) {
        const updatedTurns = sessionRef.current.turns.map((t) =>
          t.id === turnId ? { ...t, evaluation: evRes.data.result } : t,
        );
        const updatedSession = { ...sessionRef.current, turns: updatedTurns };
        sessionRef.current = updatedSession;
        setSession(updatedSession);
        upsertInterview(updatedSession);
      }
    });
    pendingEvalPromises.current.push(evalPromise);

    // Check target length completion
    if (s.targetLength !== null && nextIdx >= s.targetLength) {
      await finishInterview();
      return;
    }

    // Unlimited check-in every 10 questions
    if (s.targetLength === null && nextIdx > 0 && nextIdx % 10 === 0) {
      setUnlimitedPrompt(true);
      judgeSpeak('You have completed another ten questions. Would you like to continue?');
      return;
    }

    // Ask Gemini for brief reaction + follow-up or next bank question
    const bankNext = questionPool[nextIdx % questionPool.length];
    let reaction = 'Thank you.';
    let nextQ = bankNext.question;
    let nextHint = bankNext.hint;

    const aiTurn = await apiFetch<{
      ok: boolean;
      result?: { reaction: string; question: string; hint: string };
    }>('/api/gemini/interview-turn', {
      method: 'POST',
      body: JSON.stringify({
        level: user?.level,
        goal: user?.goal,
        category: s.category,
        subject: s.subject,
        nextBankQuestion: bankNext.question,
        studentAnswer: rawAnswer,
        lastTurns: nextTurns.slice(-3).map((t) => ({ question: t.question, answer: t.answer })),
        questionIndex: nextIdx,
        targetLength: s.targetLength,
      }),
    });

    if (aiTurn.ok && aiTurn.data?.result?.question) {
      reaction = aiTurn.data.result.reaction || 'Thank you.';
      nextQ = aiTurn.data.result.question;
      nextHint = aiTurn.data.result.hint || bankNext.hint;
    }

    setCurrentQuestion(nextQ);
    setCurrentHint(nextHint);
    judgeSpeak(`${reaction} ${nextQ}`, () => {
      startMicListener();
    });
  };

  const handleToggleMic = () => {
    if (judgeState === 'speaking') {
      cancelSpeakRef.current?.();
      stopSpeaking();
      setJudgeState('listening');
    }
    if (isMicOn) {
      stopMicListener();
    } else {
      startMicListener();
    }
  };

  const continueUnlimited = () => {
    setUnlimitedPrompt(false);
    const nextIdx = sessionRef.current?.currentQuestionIndex ?? 0;
    const bankNext = questionPool[nextIdx % questionPool.length];
    setCurrentQuestion(bankNext.question);
    setCurrentHint(bankNext.hint);
    judgeSpeak(`Very well. ${bankNext.question}`, () => startMicListener());
  };

  const qDisplayNum = (session?.currentQuestionIndex ?? 0) + 1;
  const totalLen = session?.targetLength ?? interviewConfig.targetLength;
  const progressPct = totalLen ? Math.min(100, Math.round((qDisplayNum / totalLen) * 100)) : 50;

  return (
    <div className="fixed inset-0 z-50 bg-stone-950 flex flex-col">
      <InterviewRoomScene judgeVariant={session?.judgeVariant ?? 0}>
        <JudgeAvatar
          variant={session?.judgeVariant ?? 0}
          state={judgeState}
          micLevel={micLevel}
          visemeTick={visemeTick}
        />
      </InterviewRoomScene>

      {/* Minimal Top Bar */}
      <div className="fixed top-0 inset-x-0 z-30 bg-gradient-to-b from-black/75 via-black/40 to-transparent px-4 sm:px-6 pt-3 pb-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 text-stone-100">
          <div className="text-sm font-semibold tabular-nums whitespace-nowrap">
            {totalLen ? `Question ${Math.min(qDisplayNum, totalLen)} of ${totalLen}` : `Question ${qDisplayNum} · Unlimited`}
          </div>
          <div className="hidden sm:block flex-1 max-w-xs h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full bg-amber-400 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="text-sm font-mono tabular-nums text-stone-200 whitespace-nowrap">
            {formatTimer(elapsedSec)}
          </div>
        </div>
      </div>

      {/* Gentle eye-contact nudge (max once / 60s) */}
      {nudge && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-black/75 text-amber-200 text-xs font-semibold backdrop-blur">
          {nudge}
        </div>
      )}

      {/* Candidate small camera tile */}
      {cameraActive && (
        <div className="fixed bottom-32 right-4 sm:right-6 z-30 w-28 sm:w-36 aspect-video rounded-2xl overflow-hidden border-2 border-white/25 bg-black shadow-2xl">
          <video ref={camVideoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
          <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[10px] font-semibold text-white flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Camera on
          </div>
        </div>
      )}

      {/* Subtitles, Hint & Live Transcript */}
      <div className="fixed bottom-20 sm:bottom-22 inset-x-0 z-30 px-4 pointer-events-none">
        <div className="max-w-3xl mx-auto space-y-2 pointer-events-auto">
          {showHint && currentHint && (
            <div className="mx-auto max-w-xl px-4 py-2 rounded-xl bg-amber-950/90 border border-amber-500/40 text-amber-100 text-sm text-center backdrop-blur">
              Hint: {currentHint}
            </div>
          )}

          {/* Judge Formal Caption */}
          <div
            aria-live="polite"
            className="px-5 py-3 rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 text-white text-center text-base sm:text-lg font-medium shadow-xl"
          >
            {caption}
          </div>

          {/* Live student transcript */}
          {(finalTranscript || interimTranscript) && !showTypeBox && (
            <div className="px-4 py-2 rounded-xl bg-white/95 text-slate-900 text-sm shadow-lg max-h-20 overflow-y-auto">
              <span>{finalTranscript} </span>
              <span className="text-slate-500 italic">{interimTranscript}</span>
            </div>
          )}

          {/* Typed answer fallback */}
          {showTypeBox && (
            <div className="flex gap-2 bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-2xl border border-slate-300">
              <textarea
                rows={2}
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Type your answer clearly..."
                className="flex-1 px-3 py-2 text-base text-slate-900 dark:text-white bg-transparent resize-none focus:outline-none"
              />
              <button
                type="button"
                onClick={submitAnswer}
                className="px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Minimal Formal Bottom Control Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-stone-950/92 border-t border-white/10 px-3 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleToggleMic}
            className={`h-12 px-4 rounded-xl font-semibold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors ${
              isMicOn
                ? 'bg-emerald-600 text-white'
                : 'bg-white/10 text-stone-100 hover:bg-white/20'
            }`}
          >
            {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span className="hidden sm:inline">{isMicOn ? 'Listening' : 'Mic'}</span>
          </button>

          <button
            type="button"
            onClick={() => judgeSpeak(currentQuestion, () => startMicListener())}
            className={`h-12 px-4 rounded-xl font-semibold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors ${
              highlightRepeat
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-stone-100 hover:bg-white/20'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Repeat</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTypeBox((v) => !v)}
            className="h-12 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-stone-100 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Keyboard className="w-4 h-4" />
            <span className="hidden sm:inline">Type</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="h-12 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-stone-100 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Lightbulb className="w-4 h-4" />
            <span className="hidden sm:inline">Hint</span>
          </button>

          <button
            type="button"
            disabled={finishing}
            onClick={submitAnswer}
            className="h-12 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>Done</span>
          </button>

          <button
            type="button"
            disabled={finishing}
            onClick={() => setConfirmEnd(true)}
            className="h-12 px-4 rounded-xl bg-red-600/85 hover:bg-red-600 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span className="hidden sm:inline">End</span>
          </button>
        </div>
      </div>

      {/* Confirm End Dialog */}
      {confirmEnd && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Finish and see your report?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {session?.turns.length
                ? `You have answered ${session.turns.length} question${session.turns.length === 1 ? '' : 's'}.`
                : 'Answer at least one question for detailed feedback.'}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmEnd(false)}
                className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white font-bold cursor-pointer"
              >
                Keep Going
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!session?.turns.length) {
                    stopAllMedia();
                    setRoute('home');
                  } else {
                    void finishInterview();
                  }
                }}
                className="h-12 rounded-2xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                {session?.turns.length ? 'See Report' : 'Leave'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlimited 10-question Check-in */}
      {unlimitedPrompt && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              10 more questions completed
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Would you like to continue practising or finish and view your report?
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={continueUnlimited}
                className="h-12 rounded-2xl bg-indigo-600 text-white font-bold cursor-pointer"
              >
                Yes, Continue
              </button>
              <button
                type="button"
                onClick={() => void finishInterview()}
                className="h-12 rounded-2xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                End & Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
