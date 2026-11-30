import { useCallback, useEffect, useRef, useState } from 'react';
import { getLangMeta, LANGUAGES, type CallPack } from '../shared/languages.ts';
import type { CallState, CallTurnResponse, JobOffer, Lang } from '../shared/types.ts';
import { api, type WorkerSummary } from './api.ts';
import {
  createSpeechSession,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
  type SpeechController,
} from './speech.ts';

interface WorkerCallProps {
  worker: WorkerSummary;
  initialLang?: Lang;
  onTurnComplete?: () => void;
}

const QUICK_REPLIES: Record<CallState, Record<CallPack, string[]>> = {
  greet: {
    hi: ['मैं मिस्त्री हूँ, सेक्टर 62, 750 रुपये', 'हाँ, काम चाहिए'],
    bn: ['আমি মিস্ত্রি, সেক্টর ৬২, ৭৫০ টাকা', 'হ্যাঁ, কাজ চাই'],
    en: ['I am a mason, Sector 62, 750 rupees', 'Yes, I want work'],
    mr: ['मी गवंडी आहे, सेक्टर 62, 750 रुपये', 'हो, काम पाहिजे'],
    te: ['నేను మేస్త్రీని, సెక్టార్ 62, 750 రూపాయలు', 'అవును, పని కావాలి'],
    ta: ['நான் மேஸ்திரி, செக்டர் 62, 750 ரூபாய்', 'ஆம், வேலை வேண்டும்'],
    gu: ['હું કડિયો છું, સેક્ટર 62, 750 રૂપિયા', 'હા, કામ જોઈએ'],
    kn: ['ನಾನು ಮೇಸ್ತ್ರಿ, ಸೆಕ್ಟರ್ 62, 750 ರೂಪಾಯಿ', 'ಹೌದು, ಕೆಲಸ ಬೇಕು'],
    ml: ['ഞാൻ മേസ്തിരിയാണ്, സെക്ടർ 62, 750 രൂപ', 'അതെ, ജോലി വേണം'],
    pa: ['ਮੈਂ ਮਿਸਤਰੀ ਹਾਂ, ਸੈਕਟਰ 62, 750 ਰੁਪਏ', 'ਹਾਂ, ਕੰਮ ਚਾਹੀਦਾ'],
    or: ['ମୁଁ ମିସ୍ତ୍ରୀ, ସେକ୍ଟର 62, 750 ଟଙ୍କା', 'ହଁ, କାମ ଦରକାର'],
    ur: ['میں مستری ہوں، سیکٹر 62، 750 روپے', 'ہاں، کام چاہیے'],
    bho: ['हम मिस्त्री बानी, सेक्टर 62, 750 रुपिया', 'हँ, काम चाहीं'],
    hinglish: ['Main mistri hoon, Sector 62, 750 rupaye', 'Haan, kaam chahiye'],
  },
  ask_profile: {
    hi: ['मैं मिस्त्री हूँ, सेक्टर 62, 750 रुपये', 'हेल्पर, सेक्टर 63, 550 रुपये'],
    bn: ['আমি মিস্ত্রি, সেক্টর ৬২, ৭৫০ টাকা', 'হেল্পার, সেক্টর ৬৩, ৫৫০ টাকা'],
    en: ['Mason, Sector 62, 750 rupees', 'Helper, Sector 63, 550 rupees'],
    mr: ['गवंडी, सेक्टर 62, 750 रुपये', 'हेल्पर, सेक्टर 63, 550 रुपये'],
    te: ['మేస్త్రీ, సెక్టార్ 62, 750 రూపాయలు', 'హెల్పర్, సెక్టార్ 63, 550'],
    ta: ['மேஸ்திரி, செக்டர் 62, 750 ரூபாய்', 'உதவியாளர், செக்டர் 63, 550'],
    gu: ['કડિયો, સેક્ટર 62, 750 રૂપિયા', 'હેલ્પર, સેક્ટર 63, 550'],
    kn: ['ಮೇಸ್ತ್ರಿ, ಸೆಕ್ಟರ್ 62, 750 ರೂಪಾಯಿ', 'ಸಹಾಯಕ, ಸೆಕ್ಟರ್ 63, 550'],
    ml: ['മേസ്തിരി, സെക്ടർ 62, 750 രൂപ', 'ഹെൽപ്പർ, സെക്ടർ 63, 550'],
    pa: ['ਮਿਸਤਰੀ, ਸੈਕਟਰ 62, 750 ਰੁਪਏ', 'ਹੈਲਪਰ, ਸੈਕਟਰ 63, 550'],
    or: ['ମିସ୍ତ୍ରୀ, ସେକ୍ଟର 62, 750 ଟଙ୍କା', 'ହେଲ୍ପର, ସେକ୍ଟର 63, 550'],
    ur: ['مستری، سیکٹر 62، 750 روپے', 'ہیلپر، سیکٹر 63، 550'],
    bho: ['मिस्त्री, सेक्टर 62, 750 रुपिया', 'हेल्पर, सेक्टर 63, 550'],
    hinglish: ['Mistri, Sector 62, 750 rupaye', 'Helper, Sector 63, 550'],
  },
  confirm_profile: {
    hi: ['हाँ, सही है', 'नहीं, बदलें'],
    bn: ['হ্যাঁ, ঠিক আছে', 'না, বদলান'],
    en: ['Yes, that is right', 'No, change it'],
    mr: ['हो, बरोबर आहे', 'नाही, बदला'],
    te: ['అవును, సరే', 'కాదు'],
    ta: ['ஆம், சரி', 'இல்லை'],
    gu: ['હા, બરાબર', 'ના'],
    kn: ['ಹೌದು, ಸರಿ', 'ಇಲ್ಲ'],
    ml: ['അതെ, ശരി', 'അല്ല'],
    pa: ['ਹਾਂ, ਠੀਕ ਹੈ', 'ਨਹੀਂ'],
    or: ['ହଁ, ଠିକ୍', 'ନା'],
    ur: ['ہاں، صحیح ہے', 'نہیں'],
    bho: ['हँ, ठीक बा', 'नाहीं'],
    hinglish: ['Haan, sahi hai', 'Nahi'],
  },
  offer: {
    hi: ['हाँ', 'नहीं'],
    bn: ['হ্যাঁ', 'না'],
    en: ['Yes', 'No'],
    mr: ['हो', 'नाही'],
    te: ['అవును', 'కాదు'],
    ta: ['ஆம்', 'இல்லை'],
    gu: ['હા', 'ના'],
    kn: ['ಹೌದು', 'ಇಲ್ಲ'],
    ml: ['അതെ', 'അല്ല'],
    pa: ['ਹਾਂ', 'ਨਹੀਂ'],
    or: ['ହଁ', 'ନା'],
    ur: ['ہاں', 'نہیں'],
    bho: ['हँ', 'ना'],
    hinglish: ['Haan', 'Nahi'],
  },
  confirmed: {
    hi: ['8 घंटे काम किया', 'काम हो गया'],
    bn: ['৮ ঘণ্টা কাজ করেছি', 'কাজ শেষ'],
    en: ['Worked 8 hours', 'Work done'],
    mr: ['8 तास काम केले', 'हो'],
    te: ['8 గంటలు', 'అవును'],
    ta: ['8 மணி நேரம்', 'ஆம்'],
    gu: ['8 કલાક', 'હા'],
    kn: ['8 ಗಂಟೆ', 'ಹೌದು'],
    ml: ['8 മണിക്കൂർ', 'അതെ'],
    pa: ['8 ਘੰਟੇ', 'ਹਾਂ'],
    or: ['8 ଘଣ୍ଟା', 'ହଁ'],
    ur: ['8 گھنٹے', 'ہاں'],
    bho: ['8 घंटा', 'हँ'],
    hinglish: ['8 ghante kaam kiya', 'Haan'],
  },
  checkin: {
    hi: ['8 घंटे', '10 घंटे'],
    bn: ['৮ ঘণ্টা', '১০ ঘণ্টা'],
    en: ['8 hours', '10 hours'],
    mr: ['8 तास', '10 तास'],
    te: ['8 గంటలు', '10 గంటలు'],
    ta: ['8 மணி', '10 மணி'],
    gu: ['8 કલાક', '10 કલાક'],
    kn: ['8 ಗಂಟೆ', '10 ಗಂಟೆ'],
    ml: ['8 മണിക്കൂർ', '10 മണിക്കൂർ'],
    pa: ['8 ਘੰਟੇ', '10 ਘੰਟੇ'],
    or: ['8 ଘଣ୍ଟା', '10 ଘଣ୍ଟା'],
    ur: ['8 گھنٹے', '10 گھنٹے'],
    bho: ['8 घंटा', '10 घंटा'],
    hinglish: ['8 ghante', '10 ghante'],
  },
  paid_check: {
    hi: ['हाँ, मिल गई', 'नहीं मिली'],
    bn: ['হ্যাঁ, পেয়েছি', 'পাইনি'],
    en: ['Yes, paid', 'Not paid'],
    mr: ['हो, मिळाले', 'नाही मिळाले'],
    te: ['అవును, వచ్చింది', 'రాలేదు'],
    ta: ['ஆம், கிடைத்தது', 'கிடைக்கவில்லை'],
    gu: ['હા, મળ્યા', 'મળ્યા નથી'],
    kn: ['ಹೌದು, ಸಿಕ್ಕಿದೆ', 'ಸಿಕ್ಕಿಲ್ಲ'],
    ml: ['അതെ, കിട്ടി', 'കിട്ടിയില്ല'],
    pa: ['ਹਾਂ, ਮਿਲ ਗਏ', 'ਨਹੀਂ ਮਿਲੇ'],
    or: ['ହଁ, ମିଳିଲା', 'ମିଳିନାହିଁ'],
    ur: ['ہاں، مل گیا', 'نہیں ملا'],
    bho: ['हँ, मिल गइल', 'ना मिलल'],
    hinglish: ['Haan, mil gaya', 'Nahi mila'],
  },
  end: {
    hi: [], bn: [], en: [], mr: [], te: [], ta: [], gu: [], kn: [], ml: [], pa: [], or: [], ur: [], bho: [], hinglish: [],
  },
};

const STATE_LABELS: Record<CallState, { hi: string; en: string }> = {
  greet: { hi: 'नमस्ते / शुरुआत', en: 'Greeting' },
  ask_profile: { hi: 'काम और रेट पूछ रहे हैं', en: 'Asking skill & rate' },
  confirm_profile: { hi: 'जानकारी पक्की कर रहे हैं', en: 'Confirming details' },
  offer: { hi: 'काम का प्रस्ताव', en: 'Job offer' },
  confirmed: { hi: 'काम पक्का · OTP तैयार', en: 'Confirmed · OTP ready' },
  checkin: { hi: 'शाम की हाज़िरी', en: 'Evening check-in' },
  paid_check: { hi: 'मजदूरी की जांच', en: 'Payment check' },
  end: { hi: 'कॉल समाप्त', en: 'Call ended' },
};

const QUICK_LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'mr', label: 'मराठी' },
  { code: 'en', label: 'English' },
];

export function WorkerCall({ worker, initialLang, onTurnComplete }: WorkerCallProps) {
  const speechSupported = isSpeechRecognitionSupported();
  const [lang, setLang] = useState<Lang>(initialLang ?? worker.lang);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [callState, setCallState] = useState<CallState>('greet');
  const [agentSay, setAgentSay] = useState<string>('');
  const [offer, setOffer] = useState<JobOffer | null>(null);
  const [otp, setOtp] = useState<string | null>(null);
  const [done, setDone] = useState<boolean>(false);
  const [lastTurn, setLastTurn] = useState<CallTurnResponse | null>(null);

  const [inCall, setInCall] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [listening, setListening] = useState<boolean>(false);
  const [speaking, setSpeaking] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [lastSpokenByUser, setLastSpokenByUser] = useState<string>('');
  const [fallbackText, setFallbackText] = useState<string>('');
  const [showTextFallback, setShowTextFallback] = useState<boolean>(false);
  const [speechNotice, setSpeechNotice] = useState<string>('');
  const [error, setError] = useState<string>('');

  const speechRef = useRef<SpeechController | null>(null);
  const cancelSpeakRef = useRef<(() => void) | null>(null);
  const sessionIdRef = useRef<string | undefined>(undefined);
  const langRef = useRef<Lang>(lang);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const cleanupAudio = useCallback(() => {
    speechRef.current?.abort();
    speechRef.current = null;
    cancelSpeakRef.current?.();
    cancelSpeakRef.current = null;
    stopSpeaking();
    setListening(false);
    setSpeaking(false);
  }, []);

  // Sync with site-wide language picker when idle
  useEffect(() => {
    if (initialLang && !inCall) setLang(initialLang);
  }, [initialLang, inCall]);

  // Reset call when demo worker changes
  useEffect(() => {
    cleanupAudio();
    setLang(initialLang ?? worker.lang);
    setSessionId(undefined);
    sessionIdRef.current = undefined;
    setCallState('greet');
    setAgentSay('');
    setOffer(null);
    setOtp(null);
    setDone(false);
    setLastTurn(null);
    setInCall(false);
    setTranscript('');
    setLastSpokenByUser('');
    setFallbackText('');
    setSpeechNotice('');
    setError('');
  }, [worker.id, worker.lang, initialLang, cleanupAudio]);

  useEffect(() => cleanupAudio, [cleanupAudio]);

  const playReply = useCallback((text: string, replyLang: Lang) => {
    cancelSpeakRef.current?.();
    setSpeaking(true);
    cancelSpeakRef.current = speakText(text, replyLang, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  }, []);

  const sendTurn = useCallback(
    async (text: string, forcedSessionId?: string) => {
      setBusy(true);
      setError('');
      try {
        const res = await api.callTurn({
          session_id: forcedSessionId ?? sessionIdRef.current,
          worker_phone: worker.phone,
          text,
          lang: langRef.current,
        });
        setSessionId(res.session_id);
        sessionIdRef.current = res.session_id;
        setCallState(res.state);
        setAgentSay(res.say);
        setDone(res.done);
        setLastTurn(res);
        if (res.offer) setOffer(res.offer);
        if (res.otp) setOtp(res.otp);
        setInCall(true);
        setSpeechNotice('');
        playReply(res.say, res.lang);
        onTurnComplete?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'कॉल में त्रुटि आई / Call request failed');
      } finally {
        setBusy(false);
      }
    },
    [worker.phone, playReply, onTurnComplete],
  );

  const startNewCall = () => {
    cleanupAudio();
    setSessionId(undefined);
    sessionIdRef.current = undefined;
    setOffer(null);
    setOtp(null);
    setDone(false);
    setLastTurn(null);
    setTranscript('');
    setLastSpokenByUser('');
    void sendTurn('', undefined);
  };

  const endCall = () => {
    cleanupAudio();
    setInCall(false);
    setDone(true);
  };

  const toggleMic = () => {
    if (busy) return;
    if (listening) {
      speechRef.current?.stop();
      return;
    }

    stopSpeaking();
    setSpeaking(false);
    setError('');
    setSpeechNotice('');
    setTranscript('');

    const controller = createSpeechSession({
      lang: langRef.current,
      continuous: false,
      onStart: () => setListening(true),
      onInterim: (live) => setTranscript(live),
      onFinal: (finalText) => {
        setListening(false);
        setTranscript(finalText);
        setLastSpokenByUser(finalText);
        void sendTurn(finalText);
      },
      onError: (_code, msg) => {
        setListening(false);
        setSpeechNotice(msg);
      },
      onEnd: () => {
        setListening(false);
      },
    });

    speechRef.current = controller;
    controller.start();
  };

  const handleFallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = fallbackText.trim();
    if (!clean || busy) return;
    setLastSpokenByUser(clean);
    setTranscript(clean);
    setFallbackText('');
    void sendTurn(clean);
  };

  const sendQuickReply = (phrase: string) => {
    if (busy) return;
    stopSpeaking();
    setSpeaking(false);
    setSpeechNotice('');
    setLastSpokenByUser(phrase);
    setTranscript(phrase);
    void sendTurn(phrase);
  };

  const stateInfo = STATE_LABELS[callState];
  const langMeta = getLangMeta(lang);
  const quickReplies = QUICK_REPLIES[callState]?.[langMeta.pack] ?? [];

  return (
    <div className="call-screen">
      {/* Full language switcher shown before call starts */}
      {!inCall && (
        <div className="card-muted" aria-label="Call language">
          <div className="lang-row">
            <div className="bilingual-stack">
              <span className="hi-main">भाषा चुनें (30 भाषाएँ)</span>
              <span className="en-sub">Voice Language · {langMeta.bcp47}</span>
            </div>
            <div className="lang-chips" role="group" aria-label="Popular languages">
              {QUICK_LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  className={`chip-btn ${lang === opt.code ? 'active' : ''}`}
                  onClick={() => setLang(opt.code)}
                  disabled={listening}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <label className="lang-select-wrap">
            <select
              className="input-control lang-select"
              aria-label="Choose from all 30 Indian languages"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              disabled={listening}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native} — {l.english} ({l.bcp47})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Start Call vs Active Call */}
      {!inCall ? (
        <div className="card call-start-card">
          <h1 className="bilingual-center" style={{ margin: 0, fontSize: 24 }}>
            <span className="hi-main">कल के काम के लिए कॉल करें</span>
            <span className="en-sub">Voice Job Call · {worker.name}</span>
          </h1>
          <p className="call-intro">
            बिना टाइप किए सिर्फ बोलकर कल का काम बुक करें।
            <br />
            <span className="en-sub">Speak in {langMeta.english} ({langMeta.native}). No typing needed.</span>
          </p>
          <button
            type="button"
            className="btn-success btn-block call-start-btn"
            onClick={startNewCall}
            disabled={busy}
          >
            <PhoneIcon />
            <span className="bilingual-center">
              <span className="hi-main">{busy ? 'जुड़ रहे हैं...' : 'कॉल शुरू करें'}</span>
              <span className="en-sub">{busy ? 'Connecting...' : 'Start Voice Call'}</span>
            </span>
          </button>
        </div>
      ) : (
        <>
          {/* Compact Call Status Header with inline language picker */}
          <div className="call-status-bar">
            <div className="bilingual-stack">
              <span className="hi-main">{stateInfo.hi}</span>
              <span className="en-sub">{stateInfo.en} · {langMeta.native}</span>
            </div>
            <div className="call-status-actions">
              <select
                className="call-lang-mini"
                aria-label="Switch voice language"
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                disabled={listening}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
              {agentSay && (
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={() => playReply(agentSay, lang)}
                  aria-label="Replay voice reply"
                >
                  <SpeakerIcon />
                  <span>Replay</span>
                </button>
              )}
              <button
                type="button"
                className={done ? 'btn-primary btn-compact' : 'btn-danger btn-compact'}
                onClick={done ? startNewCall : endCall}
              >
                {done ? 'New Call' : 'End'}
              </button>
            </div>
          </div>

          {/* Agent reply bubble */}
          <div className="agent-bubble" role="region" aria-live="polite" aria-label="Agent reply">
            <div className="agent-bubble-head">
              <span className="hi-main">कल काम आवाज़</span>
              <span className="en-sub">{speaking ? 'बोल रहे हैं... / Speaking...' : 'Kal Kaam Voice'}</span>
            </div>
            <p className="agent-say-text">{agentSay || '...'}</p>

            {lastTurn?.heard && (
              <div className="heard-chips">
                {lastTurn.heard.skill && <span className="heard-chip">काम: {lastTurn.heard.skill}</span>}
                {lastTurn.heard.area && <span className="heard-chip">चौक: {lastTurn.heard.area}</span>}
                {lastTurn.heard.rate !== null && <span className="heard-chip">रेट: ₹{lastTurn.heard.rate}</span>}
                {lastTurn.heard.number !== null && (
                  <span className="heard-chip">संख्या: {lastTurn.heard.number}</span>
                )}
                {lastTurn.heard.confidence === 'unsure' && (
                  <span className="heard-chip heard-unsure">दोबारा बोलें · Unsure</span>
                )}
              </div>
            )}
          </div>

          {/* Job Offer Card */}
          {offer && (
            <section className="card offer-card" aria-label="Job offer">
              <div className="offer-head">
                <div className="bilingual-stack">
                  <span className="hi-main" style={{ fontSize: 21 }}>
                    {offer.site}
                  </span>
                  <span className="en-sub">{offer.chowk_name}</span>
                </div>
                <div className="offer-rate">
                  <span>₹{offer.rate}</span>
                  <span className="en-sub">/ दिन · day</span>
                </div>
              </div>

              <div className="offer-meta">
                <div>
                  <strong>तारीख · Date:</strong> {offer.date} ({offer.start_time})
                </div>
                <div>
                  <strong>ठेकेदार · Contractor:</strong> {offer.contractor_name}
                </div>
              </div>

              <div className="trust-badges">
                {offer.wages_held && (
                  <span className="trust-badge trust-held">₹ मजदूरी जमा है · Wages Held</span>
                )}
                <span className="trust-badge trust-score">
                  समय पर भुगतान: {Math.round(offer.contractor_paid_on_time * 100)}% Paid on Time
                </span>
              </div>
            </section>
          )}

          {/* Confirmed OTP Card */}
          {otp && (
            <section className="card otp-card" aria-label="Confirmed OTP">
              <div className="bilingual-center">
                <span className="hi-main">आपका पक्का OTP कोड</span>
                <span className="en-sub">Show this OTP to contractor at site check-in</span>
              </div>
              <div className="otp-digits" aria-label={`OTP ${otp}`}>
                {otp}
              </div>
            </section>
          )}

          {/* Live transcript */}
          {(transcript || lastSpokenByUser) && (
            <div className="transcript-box" aria-live="polite">
              <div className="en-sub">आपने कहा · You said:</div>
              <div className="transcript-text">{transcript || lastSpokenByUser}</div>
            </div>
          )}

          {speechNotice && (
            <div className="alert alert-warn" role="status">
              <div>{speechNotice}</div>
              <div className="en-sub">नीचे 1-टैप बोलें या लिखकर भेजें · Use quick voice replies or type below.</div>
            </div>
          )}

          {error && (
            <div className="alert alert-err" role="alert">
              {error}
            </div>
          )}

          {/* 1-Tap Quick Voice Replies + Mic Button */}
          {!done && (
            <div className="mic-stage">
              {quickReplies.length > 0 && (
                <div className="quick-replies" role="group" aria-label="Quick voice replies">
                  <span className="quick-replies-label">1-टैप जवाब · Quick say:</span>
                  <div className="quick-replies-row">
                    {quickReplies.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        className="chip-btn quick-reply-btn"
                        onClick={() => sendQuickReply(phrase)}
                        disabled={busy || listening}
                      >
                        “{phrase}”
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {speechSupported && (
                <button
                  type="button"
                  className={`mic-huge-btn ${listening ? 'listening' : ''}`}
                  onClick={toggleMic}
                  disabled={busy}
                  aria-pressed={listening}
                >
                  <MicIcon />
                  <span className="bilingual-center">
                    <span className="hi-main">
                      {busy
                        ? 'जवाब आ रहा है...'
                        : listening
                          ? 'सुन रहे हैं... रोकें'
                          : 'बोलने के लिए दबाएं'}
                    </span>
                    <span className="en-sub">
                      {busy ? 'Sending...' : listening ? 'Listening... Tap to stop' : 'Tap to Speak'}
                    </span>
                  </span>
                </button>
              )}

              {!showTextFallback && (
                <button
                  type="button"
                  className="text-toggle-link"
                  onClick={() => setShowTextFallback(true)}
                >
                  माइक काम न करे तो टाइप करें · Type instead
                </button>
              )}

              {showTextFallback && (
                <form className="fallback-form" onSubmit={handleFallbackSubmit}>
                  <label className="bilingual-stack" htmlFor="worker-text-fallback">
                    <span className="hi-main">बोलने की जगह लिखें</span>
                    <span className="en-sub">Text fallback (e.g. "मैं मिस्त्री हूँ, सेक्टर 62, 800 रुपये" or "हाँ")</span>
                  </label>
                  <textarea
                    id="worker-text-fallback"
                    className="fallback-textarea"
                    rows={3}
                    value={fallbackText}
                    onChange={(e) => setFallbackText(e.target.value)}
                    placeholder="यहाँ लिखें... / Type here..."
                    disabled={busy}
                  />
                  <button type="submit" className="btn-primary btn-block" disabled={busy || !fallbackText.trim()}>
                    <span className="bilingual-center">
                      <span className="hi-main">भेजें</span>
                      <span className="en-sub">Send Reply</span>
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    </svg>
  );
}
