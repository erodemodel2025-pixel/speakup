import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  Mic,
  RefreshCw,
  ShieldCheck,
  Volume2,
  AlertTriangle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { isSpeechRecognitionSupported, speakText } from '../services/speechService';

type PermState = 'prompt' | 'granted' | 'denied' | 'unknown';

export function InterviewCheckPage() {
  const setRoute = useAppStore((s) => s.setRoute);
  const interviewConfig = useAppStore((s) => s.interviewConfig);
  const setInterviewConfig = useAppStore((s) => s.setInterviewConfig);
  const publicSettings = useAppStore((s) => s.publicSettings);

  const [inIframe, setInIframe] = useState(false);
  const [micPerm, setMicPerm] = useState<PermState>('prompt');
  const [camPerm, setCamPerm] = useState<PermState>('prompt');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [volume, setVolume] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const speechSupported = isSpeechRecognitionSupported();

  const stopPreview = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const checkPermissionStates = async () => {
    if (!navigator.permissions?.query) return;
    try {
      const mic = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      setMicPerm(mic.state);
    } catch {
      setMicPerm('unknown');
    }
    try {
      const cam = await navigator.permissions.query({ name: 'camera' as PermissionName });
      setCamPerm(cam.state);
    } catch {
      setCamPerm('unknown');
    }
  };

  useEffect(() => {
    try {
      setInIframe(window.self !== window.top);
    } catch {
      setInIframe(true);
    }
    void checkPermissionStates();
    return () => stopPreview();
  }, []);

  const attachAudioMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setVolume(Math.min(100, Math.round((avg / 90) * 100)));
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      // Ignore analyser failures on older browsers
    }
  };

  // ONLY called inside a direct click handler (never on mount!)
  const handleAllowDevices = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatusMessage('This browser does not support microphone access. You can still type your answers.');
      return;
    }
    setRequesting(true);
    setStatusMessage(null);
    stopPreview();

    const wantVideo = publicSettings.videoEnabled;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: wantVideo ? { width: 320, height: 240, facingMode: 'user' } : false,
      });
      streamRef.current = stream;
      setHasAudio(true);
      setHasVideo(stream.getVideoTracks().length > 0);
      setMicPerm('granted');
      if (stream.getVideoTracks().length > 0) setCamPerm('granted');
      if (videoRef.current && stream.getVideoTracks().length > 0) {
        videoRef.current.srcObject = stream;
      }
      attachAudioMeter(stream);
      setRequesting(false);
      return;
    } catch (err: unknown) {
      const errName = (err as { name?: string })?.name || '';
      // Retry audio-only if camera failed or was busy
      if (wantVideo) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          streamRef.current = audioStream;
          setHasAudio(true);
          setHasVideo(false);
          setMicPerm('granted');
          attachAudioMeter(audioStream);
          setStatusMessage('Camera unavailable — continuing cleanly in voice-only mode.');
          setRequesting(false);
          return;
        } catch (audioErr: unknown) {
          const aName = (audioErr as { name?: string })?.name || errName;
          handleMediaError(aName);
        }
      } else {
        handleMediaError(errName);
      }
    }
    setRequesting(false);
    void checkPermissionStates();
  };

  const handleMediaError = (name: string) => {
    switch (name) {
      case 'NotAllowedError':
        setMicPerm('denied');
        setCamPerm('denied');
        setStatusMessage('Permission was blocked. Tap the lock icon next to the web address, allow Camera and Microphone, then tap Retry. You can also continue by typing.');
        break;
      case 'NotFoundError':
        setStatusMessage('No microphone or camera was found. You can continue using typed answers.');
        break;
      case 'NotReadableError':
        setStatusMessage('Your camera or microphone is being used by another app. Close it and tap Retry, or continue by typing.');
        break;
      case 'OverconstrainedError':
        setStatusMessage('Could not match camera settings. Continuing in voice or typed mode.');
        break;
      case 'SecurityError':
        setStatusMessage('Browser security blocked media in this embedded frame. Open in a new tab or continue by typing.');
        break;
      default:
        setStatusMessage('Could not start camera or microphone. You can still enter the interview room and type your answers.');
    }
  };

  const handleEnterRoom = () => {
    const camReady = hasVideo;
    stopPreview(); // Interview room re-acquires cleanly inside user session
    setInterviewConfig({ cameraStreamReady: camReady });
    setRoute('interview-room');
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            stopPreview();
            setRoute('interview-setup');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Step 3 of 3
        </span>
      </div>

      {inIframe && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Camera and mic work best in a full browser tab when previewed inside an embedded frame.
            </span>
          </div>
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open in New Tab</span>
          </a>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Quick Sound & Camera Check
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            So the judge can hear and see you. Your video is never saved.
          </p>
        </div>

        {/* Camera preview or friendly visual */}
        <div className="relative mx-auto w-full max-w-sm aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-300 dark:border-slate-700 flex items-center justify-center">
          {hasVideo ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                Camera on
              </div>
            </>
          ) : (
            <div className="text-center px-4 text-slate-300">
              <Camera className="w-10 h-10 mx-auto mb-2 opacity-60" />
              <p className="text-sm font-medium">
                {hasAudio ? 'Voice-only ready' : 'Camera preview appears here'}
              </p>
            </div>
          )}
        </div>

        {/* Mic Volume Meter */}
        {hasAudio && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-teal-600 dark:text-teal-400">
                <CheckCircle2 className="w-4 h-4" />
                Microphone connected
              </span>
              <span className="tabular-nums">{volume}% level</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all duration-75"
                style={{ width: `${Math.max(4, volume)}%` }}
              />
            </div>
          </div>
        )}

        {/* Action buttons for device access + speaker test */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={requesting}
            onClick={handleAllowDevices}
            className="min-h-[56px] px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {micPerm === 'denied' || camPerm === 'denied' ? (
              <RefreshCw className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
            <span>
              {requesting
                ? 'Requesting...'
                : hasAudio
                  ? 'Re-check Devices'
                  : micPerm === 'denied'
                    ? 'Retry Camera & Mic'
                    : 'Allow Camera & Microphone'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => speakText('Good morning. Can you hear me clearly?')}
            className="min-h-[56px] px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-900 dark:text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>Test sound</span>
          </button>
        </div>

        {/* Status or picture guide */}
        {statusMessage && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 text-sm text-slate-700 dark:text-slate-200">
            <p className="font-semibold">{statusMessage}</p>
            {(micPerm === 'denied' || camPerm === 'denied') && (
              <ol className="mt-2 list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-400">
                <li>Tap the lock or site-info icon beside the web address.</li>
                <li>Set Microphone and Camera to Allow.</li>
                <li>Tap Retry Camera & Mic above.</li>
              </ol>
            )}
          </div>
        )}

        {!speechSupported && (
          <p className="text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 rounded-xl p-3">
            Tip: Live voice recognition works best in Chrome. You can type every answer smoothly in this browser.
          </p>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
          <span>Your video is analysed only in memory and never saved.</span>
        </div>

        <button
          type="button"
          onClick={handleEnterRoom}
          className="w-full min-h-[62px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-lg font-bold transition-all cursor-pointer shadow-sm"
        >
          Enter Interview Room ({interviewConfig.targetLength ? `${interviewConfig.targetLength} Questions` : 'Unlimited'})
        </button>
      </div>
    </div>
  );
}
