// Web Speech API utilities (voice output + speech recognition)

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function pickBestEnglishVoice(preferredGender?: 'male' | 'female'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const langPref = (navigator.language || 'en-IN').toLowerCase();
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (!enVoices.length) return voices[0];

  const matchRegion =
    enVoices.filter((v) => v.lang.toLowerCase().startsWith(langPref.slice(0, 5))) ||
    enVoices.filter((v) => v.lang.toLowerCase().startsWith('en-in'));
  const pool = matchRegion.length ? matchRegion : enVoices;

  if (preferredGender === 'female') {
    const f = pool.find((v) => /female|veena|samantha|victoria|karen|zira|heera|neerja/i.test(v.name));
    if (f) return f;
  } else if (preferredGender === 'male') {
    const m = pool.find((v) => /male|rishi|prabhat|david|daniel|alex|george/i.test(v.name));
    if (m) return m;
  }
  return pool[0];
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function speakText(
  text: string,
  opts: {
    rate?: number;
    pitch?: number;
    gender?: 'male' | 'female';
    onBoundary?: () => void;
    onEnd?: () => void;
  } = {},
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    const timer = setTimeout(() => opts.onEnd?.(), Math.min(3500, Math.max(900, text.length * 45)));
    return () => clearTimeout(timer);
  }
  stopSpeaking();
  const utter = new SpeechSynthesisUtterance(text);
  const voice = pickBestEnglishVoice(opts.gender);
  if (voice) utter.voice = voice;
  utter.lang = voice?.lang || 'en-IN';
  utter.rate = opts.rate ?? 0.96;
  utter.pitch = opts.pitch ?? 1.0;

  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    opts.onEnd?.();
  };

  utter.onboundary = () => opts.onBoundary?.();
  utter.onend = done;
  utter.onerror = done;

  // Safety timeout in case a browser swallows onend
  const fallbackMs = Math.max(2500, text.length * 85);
  const safety = setTimeout(done, fallbackMs);

  try {
    window.speechSynthesis.speak(utter);
  } catch {
    clearTimeout(safety);
    done();
  }

  return () => {
    clearTimeout(safety);
    stopSpeaking();
  };
}

export interface RecognitionController {
  stop: () => void;
}

export function startListening(opts: {
  onInterim: (text: string) => void;
  onFinalChunk: (text: string, confidence: number) => void;
  onError: (msg: string) => void;
  onEnd: () => void;
}): RecognitionController | null {
  if (!isSpeechRecognitionSupported()) return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  let active = true;
  const rec = new Ctor();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = navigator.language?.startsWith('en') ? navigator.language : 'en-IN';

  rec.onresult = (event: SpeechRecognitionEventLike) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const alt = res[0];
      if (!alt) continue;
      if (res.isFinal) {
        opts.onFinalChunk(alt.transcript.trim(), alt.confidence ?? 0.85);
      } else {
        interim += alt.transcript;
      }
    }
    opts.onInterim(interim.trim());
  };

  rec.onerror = (ev: { error?: string }) => {
    if (!active) return;
    if (ev.error === 'no-speech' || ev.error === 'aborted') return;
    opts.onError(ev.error || 'Speech recognition interrupted.');
  };

  rec.onend = () => {
    if (active) {
      try {
        rec.start();
      } catch {
        active = false;
        opts.onEnd();
      }
    } else {
      opts.onEnd();
    }
  };

  try {
    rec.start();
  } catch {
    return null;
  }

  return {
    stop: () => {
      active = false;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    },
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    [idx: number]: { transcript: string; confidence?: number } | undefined;
  }>;
}
