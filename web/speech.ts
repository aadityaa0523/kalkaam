import type { Lang } from '../shared/types.ts';

interface SpeechAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechAlternativeLike;
}

interface SpeechResultListLike {
  length: number;
  [index: number]: SpeechResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function toBcp47(lang: Lang): 'hi-IN' | 'bn-IN' | 'en-IN' {
  if (lang === 'bn') return 'bn-IN';
  if (lang === 'en') return 'en-IN';
  return 'hi-IN';
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function getSpeechErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'माइक की अनुमति नहीं मिली। नीचे बॉक्स में लिखकर भेजें। / Microphone permission denied. Use the text box below.';
    case 'no-speech':
      return 'आवाज़ सुनाई नहीं दी। फिर से माइक दबाकर बोलें। / No speech heard. Tap the mic and speak again.';
    case 'audio-capture':
      return 'माइक नहीं मिला। नीचे बॉक्स में लिखें। / No microphone found. Use the text box below.';
    case 'network':
      return 'नेटवर्क के कारण आवाज़ पहचान नहीं हो पाई। / Speech recognition network error.';
    default:
      return 'आवाज़ सुनने में समस्या आई। फिर प्रयास करें या लिखकर भेजें। / Voice input error. Try again or type below.';
  }
}

function pickVoice(bcp47: string): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const prefix = bcp47.split('-')[0].toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
    null
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore synthesis cancel errors
  }
}

export interface SpeakOptions {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

/**
 * Speaks `text` in the requested language using browser speechSynthesis.
 * Returns a cancel function. Calls `onEnd` safely even when speechSynthesis is unavailable.
 */
export function speakText(text: string, lang: Lang, options: SpeakOptions = {}): () => void {
  const { rate = 0.96, onStart, onEnd } = options;
  if (!text.trim() || !isSpeechSynthesisSupported()) {
    onEnd?.();
    return () => {};
  }

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onEnd?.();
  };

  try {
    window.speechSynthesis.cancel();
    const bcp47 = toBcp47(lang);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = bcp47;
    utterance.rate = rate;
    const voice = pickVoice(bcp47);
    if (voice) utterance.voice = voice;

    utterance.onstart = () => onStart?.();
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);

    return () => {
      stopSpeaking();
      finish();
    };
  } catch {
    finish();
    return () => {};
  }
}

export interface SpeechSessionOptions {
  lang: Lang;
  continuous?: boolean;
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal?: (transcript: string) => void;
  onError?: (errorCode: string, bilingualMessage: string) => void;
  onEnd?: () => void;
}

export interface SpeechController {
  start: () => boolean;
  stop: () => void;
  abort: () => void;
  isListening: () => boolean;
}

/**
 * Creates a controllable speech-to-text session using SpeechRecognition / webkitSpeechRecognition.
 */
export function createSpeechSession(options: SpeechSessionOptions): SpeechController {
  const Ctor = getSpeechRecognitionCtor();
  let recognition: SpeechRecognitionLike | null = null;
  let listening = false;
  let finalBuffer = '';
  let emittedFinal = false;

  function emitFinalOnce(text: string) {
    const clean = text.trim();
    if (!emittedFinal && clean) {
      emittedFinal = true;
      options.onFinal?.(clean);
    }
  }

  function start(): boolean {
    if (!Ctor) {
      options.onError?.('unsupported', 'ब्राउज़र में माइक सपोर्ट नहीं है। / Speech recognition not supported.');
      return false;
    }
    if (listening && recognition) {
      return true;
    }

    finalBuffer = '';
    emittedFinal = false;

    const rec = new Ctor();
    rec.lang = toBcp47(options.lang);
    rec.continuous = Boolean(options.continuous);
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      listening = true;
      options.onStart?.();
    };

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalBuffer = `${finalBuffer} ${piece}`.trim();
        } else {
          interim = `${interim} ${piece}`.trim();
        }
      }

      const combined = `${finalBuffer} ${interim}`.trim();
      if (combined) {
        options.onInterim?.(combined);
      }

      if (!options.continuous && finalBuffer) {
        emitFinalOnce(finalBuffer);
      }
    };

    rec.onerror = (event) => {
      listening = false;
      const code = event.error || 'unknown';
      if (code === 'aborted') return;
      options.onError?.(code, getSpeechErrorMessage(code));
    };

    rec.onend = () => {
      listening = false;
      recognition = null;
      if (finalBuffer && !emittedFinal) {
        emitFinalOnce(finalBuffer);
      }
      options.onEnd?.();
    };

    recognition = rec;
    try {
      rec.start();
      return true;
    } catch {
      listening = false;
      recognition = null;
      options.onError?.('start-failed', getSpeechErrorMessage('unknown'));
      return false;
    }
  }

  function stop() {
    if (!recognition) return;
    try {
      recognition.stop();
    } catch {
      listening = false;
    }
  }

  function abort() {
    if (!recognition) return;
    try {
      recognition.abort();
    } catch {
      // ignore abort errors
    } finally {
      listening = false;
      recognition = null;
    }
  }

  return {
    start,
    stop,
    abort,
    isListening: () => listening,
  };
}
