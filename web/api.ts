import type {
  AdminOverview,
  Assignment,
  CallTurnRequest,
  CallTurnResponse,
  CertificateData,
  CompleteResponse,
  DemoStats,
  InquiryInput,
  InquiryRecord,
  Job,
  JobDraft,
  JobOffer,
  JobParseResponse,
  Lang,
  NoShowResponse,
  Analytics,
  CrewLeadSummary,
  CrewLeadView,
  CrewWorker,
  FillResponse,
  Invoice,
  Skill,
  WageSlip,
  Workday,
  WorkerRecord,
} from '../shared/types.ts';

export interface WorkerSummary {
  id: string;
  name: string;
  phone: string;
  lang: Lang;
}

export interface ContractorSummary {
  id: string;
  name: string;
  paid_on_time_rate: number;
}

export interface HealthResponse {
  ok: boolean;
  counts: Record<string, number>;
  keys: Record<string, string>;
}

export interface CreateJobsResponse {
  jobs: Job[];
  held_amount: number; // wages
  fee_pct: number;
  fee_amount: number;
  total_charged: number; // wages + fee, held before the day starts
}

const MOCK_FEE_PCT = 12;

export function isMockMode(): boolean {
  const viteMock = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_MOCK;
  if (viteMock === '1') return true;
  if (typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('mock') === '1';
  }
  return false;
}

// ---------- Real HTTP client ----------

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      if (body.error) msg = body.error;
      else if (body.message) msg = body.message;
    } catch {
      // ignore JSON parse failure on error body
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

// ---------- Mock database & state (only used when ?mock=1 or VITE_MOCK=1) ----------

const MOCK_CHOWKS = [
  { id: 'ch-noida-62', name: 'Sector 62 chowk', areaWords: ['62', 'sector 62', 'बासठ', 'সেক্টর ৬২'] },
  { id: 'ch-noida-63', name: 'Sector 63 chowk', areaWords: ['63', 'sector 63', 'तिरेसठ', 'সেক্টর ৬৩'] },
  { id: 'ch-laxmi', name: 'Laxmi Nagar chowk', areaWords: ['laxmi', 'lakshmi', 'लक्ष्मी', 'লক্ষ্মী'] },
] as const;

interface MockWorkerInternal extends WorkerSummary {
  skills: Skill[];
  chowk: string;
  min_rate: number;
  showup_rate: number;
  days: Workday[];
}

function buildDays(count: number, startDate: string, rate: number): Workday[] {
  const start = new Date(startDate);
  const days: Workday[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const day = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    days.push({
      date: day,
      contractor_name: i % 3 === 0 ? 'Gupta Interiors' : 'Sharma Builders',
      hours: 8,
      wage: rate,
      verified_by: 'otp+contractor',
    });
  }
  return days;
}

const mockWorkers: MockWorkerInternal[] = [
  {
    id: 'w-ramesh',
    name: 'Ramesh Kumar',
    phone: '+910000000001',
    lang: 'hi',
    skills: ['mistri'],
    chowk: 'ch-noida-62',
    min_rate: 750,
    showup_rate: 0.96,
    days: buildDays(63, '2026-08-01', 750),
  },
  {
    id: 'w-sunita',
    name: 'Sunita Devi',
    phone: '+910000000002',
    lang: 'hi',
    skills: ['helper'],
    chowk: 'ch-noida-62',
    min_rate: 550,
    showup_rate: 0.92,
    days: buildDays(91, '2026-07-01', 550),
  },
  {
    id: 'w-abdul',
    name: 'Abdul Rahman',
    phone: '+910000000003',
    lang: 'hi',
    skills: ['beldar', 'helper'],
    chowk: 'ch-noida-63',
    min_rate: 500,
    showup_rate: 0.88,
    days: buildDays(42, '2026-09-10', 550),
  },
  {
    id: 'w-mithun',
    name: 'Mithun Das',
    phone: '+910000000004',
    lang: 'bn',
    skills: ['painter'],
    chowk: 'ch-laxmi',
    min_rate: 700,
    showup_rate: 0.9,
    days: buildDays(28, '2026-10-01', 720),
  },
  {
    id: 'w-pappu',
    name: 'Pappu Yadav',
    phone: '+910000000005',
    lang: 'hi',
    skills: ['helper', 'loading'],
    chowk: 'ch-noida-63',
    min_rate: 520,
    showup_rate: 0.85,
    days: buildDays(15, '2026-10-20', 550),
  },
];

const mockContractors: ContractorSummary[] = [
  { id: 'c-sharma', name: 'Sharma Builders', paid_on_time_rate: 0.98 },
  { id: 'c-gupta', name: 'Gupta Interiors', paid_on_time_rate: 0.81 },
];

const todayIso = new Date().toISOString().slice(0, 10);
const tomorrowIso = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

const mockJobs: Job[] = [
  {
    id: 'job-demo-1',
    contractor_id: 'c-sharma',
    skill: 'mistri',
    count: 2,
    rate: 800,
    chowk: 'ch-noida-62',
    site: 'B-14 Sector 62 Metro Site',
    date: tomorrowIso,
    start_time: '08:00',
    status: 'filled',
    assignments: [
      {
        id: 'asg-demo-1',
        worker_id: 'w-ramesh',
        worker_name: 'Ramesh Kumar',
        worker_showup_rate: 0.96,
        status: 'accepted',
      },
      {
        id: 'asg-demo-2',
        worker_id: 'w-abdul',
        worker_name: 'Abdul Rahman',
        worker_showup_rate: 0.88,
        status: 'checked_in',
      },
    ],
  },
  {
    id: 'job-demo-2',
    contractor_id: 'c-gupta',
    skill: 'painter',
    count: 1,
    rate: 750,
    chowk: 'ch-laxmi',
    site: 'Vikas Marg Office Block C',
    date: tomorrowIso,
    start_time: '09:00',
    status: 'open',
    assignments: [
      {
        id: 'asg-demo-3',
        worker_id: 'w-mithun',
        worker_name: 'Mithun Das',
        worker_showup_rate: 0.9,
        status: 'offered',
      },
    ],
  },
];

const mockOtps = new Map<string, string>([
  ['asg-demo-1', '4829'],
  ['asg-demo-2', '4829'],
  ['asg-demo-3', '4829'],
]);

interface MockSession {
  id: string;
  worker: MockWorkerInternal;
  lang: Lang;
  state: CallTurnResponse['state'];
  skill: Skill | null;
  area: string | null;
  rate: number | null;
  offer: JobOffer | null;
  otp: string;
}

const mockSessions = new Map<string, MockSession>();

const SKILL_KEYWORDS: Record<Skill, string[]> = {
  mistri: ['mistri', 'mason', 'rajmistri', 'मिस्त्री', 'राजमिस्त्री', 'মিস্ত্রি'],
  helper: ['helper', 'majdoor', 'mazdoor', 'हेल्पर', 'मजदूर', 'मज़दूर', 'হেল্পার', 'সাহায্যকারী'],
  beldar: ['beldar', 'बेलदार', 'বেলদার'],
  painter: ['painter', 'paint', 'पेंटर', 'पुताई', 'পেইন্টার', 'রং'],
  plumber: ['plumber', 'pipe', 'प्लंबर', 'नल', 'প্লাম্বার'],
  electrician: ['electrician', 'bijli', 'बिजली', 'इलेक्ट्रीशियन', 'ইলেকট্রিশিয়ান'],
  loading: ['loading', 'loader', 'लोडिंग', 'माल', 'লোডিং'],
  carpenter: ['carpenter', 'badhai', 'बढ़ई', 'बढई', 'ছুতোর'],
  welder: ['welder', 'welding', 'वेल्डर', 'ওয়েল্ডার'],
};

function detectSkill(text: string): Skill | null {
  const lower = text.toLowerCase();
  for (const [skill, words] of Object.entries(SKILL_KEYWORDS) as [Skill, string[]][]) {
    if (words.some((w) => lower.includes(w))) return skill;
  }
  return null;
}

function detectArea(text: string): string | null {
  const lower = text.toLowerCase();
  for (const ch of MOCK_CHOWKS) {
    if (ch.areaWords.some((w) => lower.includes(w))) return ch.id;
  }
  return null;
}

function detectNumbers(text: string): number[] {
  const matches = text.match(/\d+/g);
  if (!matches) return [];
  return matches.map((n) => Number(n));
}

function isYes(text: string): boolean {
  const lower = text.toLowerCase();
  return ['haan', 'han', 'ha', 'yes', 'ok', 'theek', 'thik', 'karunga', 'ready', 'हाँ', 'हां', 'जी', 'ठीक', 'হ্যাঁ', 'ঠিক আছে'].some((w) =>
    lower.includes(w),
  );
}

function isNo(text: string): boolean {
  const lower = text.toLowerCase();
  return ['nahi', 'naa', 'no', 'cancel', 'mat', 'नहीं', 'ना', 'না'].some((w) => lower.includes(w));
}

function isRepeat(text: string): boolean {
  const lower = text.toLowerCase();
  return ['phir', 'fir', 'dobara', 'repeat', 'again', 'फिर', 'दोबारा', 'আবার'].some((w) => lower.includes(w));
}

function chowkLabel(chowkId: string): string {
  return MOCK_CHOWKS.find((c) => c.id === chowkId)?.name ?? chowkId;
}

function sayInLang(lang: Lang, hi: string, bn: string, en: string): string {
  if (lang === 'bn') return bn;
  if (lang === 'en') return en;
  return hi;
}

function makeMockOffer(session: MockSession): JobOffer {
  const skill = session.skill ?? session.worker.skills[0] ?? 'helper';
  const rate = Math.max(session.rate ?? session.worker.min_rate, 750);
  const chowkId = session.area ?? session.worker.chowk;
  return {
    assignment_id: `asg-call-${session.id}`,
    job_id: 'job-demo-1',
    site: chowkId === 'ch-laxmi' ? 'Vikas Marg Block C' : 'B-14 Sector 62 Metro Site',
    chowk_name: chowkLabel(chowkId),
    date: tomorrowIso,
    start_time: '08:00',
    rate,
    contractor_name: 'Sharma Builders',
    contractor_paid_on_time: 0.98,
    wages_held: true,
  };
}

function mockCallTurn(req: CallTurnRequest): CallTurnResponse {
  const worker = mockWorkers.find((w) => w.phone === req.worker_phone) ?? mockWorkers[0];
  let session = req.session_id ? mockSessions.get(req.session_id) : undefined;

  if (!session) {
    const id = `sess-${Math.random().toString(36).slice(2, 8)}`;
    const lang = req.lang ?? worker.lang;
    session = {
      id,
      worker,
      lang,
      state: 'greet',
      skill: null,
      area: null,
      rate: null,
      offer: null,
      otp: '4829',
    };
    mockSessions.set(id, session);
    return {
      session_id: id,
      lang,
      state: 'greet',
      done: false,
      say: sayInLang(
        lang,
        `नमस्ते ${worker.name} जी, कल काम में आपका स्वागत है। क्या आपको कल काम चाहिए? अपना काम और चौक बताएं।`,
        `নমস্কার ${worker.name}, কাল কাম-এ স্বাগতম। কাল কি কাজ লাগবে? আপনার কাজ ও চকের নাম বলুন।`,
        `Namaste ${worker.name}, welcome to Kal Kaam. Do you want work tomorrow? Tell me your skill and chowk.`,
      ),
    };
  }

  const lang = req.lang ?? session.lang;
  session.lang = lang;
  const text = req.text.trim();

  if (isRepeat(text)) {
    return {
      session_id: session.id,
      lang,
      state: session.state,
      done: false,
      heard: { intent: 'repeat', skill: session.skill, area: session.area, rate: session.rate, number: null, confidence: 'ok' },
      offer: session.offer ?? undefined,
      say: sayInLang(
        lang,
        'ठीक है, फिर से सुनिए। आपको कल किस काम की जरूरत है और कितने रुपये रोज़ चाहिए?',
        'ঠিক আছে, আবার শুনুন। আপনার কী কাজ লাগবে এবং দৈনিক কত টাকা চাই?',
        'Okay, let me repeat. What work do you want tomorrow and at what daily rate?',
      ),
    };
  }

  const skill = detectSkill(text);
  const area = detectArea(text);
  const nums = detectNumbers(text);
  const rateNum = nums.find((n) => n >= 200) ?? null;
  const hourNum = nums.find((n) => n > 0 && n <= 16) ?? null;

  if (skill) session.skill = skill;
  if (area) session.area = area;
  if (rateNum) session.rate = rateNum;

  if (session.state === 'greet' || session.state === 'ask_profile') {
    if (!text) {
      session.state = 'ask_profile';
      return {
        session_id: session.id,
        lang,
        state: 'ask_profile',
        done: false,
        heard: { intent: null, skill: null, area: null, rate: null, number: null, confidence: 'unsure' },
        say: sayInLang(
          lang,
          'आवाज़ साफ़ नहीं आई। कृपया बोलें — जैसे "मैं मिस्त्री हूँ, सेक्टर 62, 750 रुपये"।',
          'স্পষ্ট শোনা যায়নি। বলুন — যেমন "আমি মিস্ত্রি, সেক্টর ৬২, ৭৫০ টাকা"।',
          'I did not catch that clearly. Please say your skill, area, and daily rate.',
        ),
      };
    }

    const wantWork = isYes(text) || Boolean(skill) || Boolean(area) || Boolean(rateNum) || text.toLowerCase().includes('kaam') || text.includes('काम');
    if (isNo(text) && !skill && !area) {
      session.state = 'end';
      return {
        session_id: session.id,
        lang,
        state: 'end',
        done: true,
        heard: { intent: 'no', skill: null, area: null, rate: null, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          'ठीक है, जब भी काम चाहिए हो तो कल काम पर फिर कॉल करें। नमस्ते।',
          'ঠিক আছে, যখন কাজ লাগবে তখন আবার কল করবেন। নমস্কার।',
          'No problem. Call Kal Kaam anytime you need work. Goodbye.',
        ),
      };
    }

    if (!wantWork) {
      session.state = 'ask_profile';
      return {
        session_id: session.id,
        lang,
        state: 'ask_profile',
        done: false,
        heard: { intent: null, skill, area, rate: rateNum, number: null, confidence: 'unsure' },
        say: sayInLang(
          lang,
          'समझ नहीं आया। कृपया अपना काम, चौक और रोज़ का रेट बताएं।',
          'বুঝতে পারিনি। আপনার কাজ, চক এবং দৈনিক মজুরি বলুন।',
          'Sorry, I could not understand. Please tell me your skill, chowk, and daily rate.',
        ),
      };
    }

    session.skill = session.skill ?? session.worker.skills[0] ?? 'helper';
    session.area = session.area ?? session.worker.chowk;
    session.rate = session.rate ?? session.worker.min_rate;
    session.state = 'confirm_profile';
    return {
      session_id: session.id,
      lang,
      state: 'confirm_profile',
      done: false,
      heard: { intent: 'want_work', skill: session.skill, area: session.area, rate: session.rate, number: null, confidence: 'ok' },
      say: sayInLang(
        lang,
        `समझा: ${session.skill}, ${chowkLabel(session.area)}, कम से कम ₹${session.rate} रोज़। क्या यह सही है? हाँ या नहीं बोलें।`,
        `বুঝেছি: ${session.skill}, ${chowkLabel(session.area)}, কমপক্ষে ₹${session.rate}। এটা কি ঠিক? হ্যাঁ বা না বলুন।`,
        `Got it: ${session.skill} near ${chowkLabel(session.area)}, minimum ₹${session.rate} per day. Is that right? Say yes or no.`,
      ),
    };
  }

  if (session.state === 'confirm_profile') {
    if (isNo(text)) {
      session.state = 'ask_profile';
      session.skill = null;
      session.area = null;
      session.rate = null;
      return {
        session_id: session.id,
        lang,
        state: 'ask_profile',
        done: false,
        heard: { intent: 'no', skill: null, area: null, rate: null, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          'ठीक है, फिर से बताएं — आपका काम, चौक और कम से कम रेट क्या है?',
          'ঠিক আছে, আবার বলুন — আপনার কাজ, চক এবং কমপক্ষে কত টাকা?',
          'Okay, please tell me again: your skill, chowk, and minimum rate.',
        ),
      };
    }
    if (isYes(text) || skill || area || rateNum) {
      const offer = makeMockOffer(session);
      session.offer = offer;
      session.state = 'offer';
      return {
        session_id: session.id,
        lang,
        state: 'offer',
        done: false,
        offer,
        heard: { intent: 'yes', skill: session.skill, area: session.area, rate: session.rate, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          `कल का काम मिला है: ${offer.site}, ${offer.chowk_name}, ₹${offer.rate} रोज़। ठेकेदार ${offer.contractor_name} का समय पर भुगतान ${Math.round(offer.contractor_paid_on_time * 100)}% है और मजदूरी जमा है। क्या आप हाँ बोलते हैं?`,
          `কালকের কাজ পাওয়া গেছে: ${offer.site}, ${offer.chowk_name}, ₹${offer.rate} দৈনিক। ঠিকাদার ${offer.contractor_name}-এর সময়মতো পেমেন্ট ${Math.round(offer.contractor_paid_on_time * 100)}% এবং মজুরি জমা আছে। আপনি কি রাজি? হ্যাঁ বলুন।`,
          `Job found for tomorrow: ${offer.site} near ${offer.chowk_name} at ₹${offer.rate}/day. Contractor ${offer.contractor_name} pays on time ${Math.round(offer.contractor_paid_on_time * 100)}% and wages are held. Say yes to accept.`,
        ),
      };
    }
    return {
      session_id: session.id,
      lang,
      state: 'confirm_profile',
      done: false,
      heard: { intent: null, skill: session.skill, area: session.area, rate: session.rate, number: null, confidence: 'unsure' },
      say: sayInLang(lang, 'कृपया "हाँ" या "नहीं" बोलें।', 'অনুগ্রহ করে "হ্যাঁ" বা "না" বলুন।', 'Please say yes or no.'),
    };
  }

  if (session.state === 'offer') {
    if (isYes(text)) {
      session.state = 'confirmed';
      const otp = session.otp;
      return {
        session_id: session.id,
        lang,
        state: 'confirmed',
        done: false,
        offer: session.offer ?? undefined,
        otp,
        heard: { intent: 'yes', skill: session.skill, area: session.area, rate: session.rate, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          `बढ़िया! काम पक्का हो गया। आपका ओटीपी ${otp.split('').join(' ')} है। साइट पर ठेकेदार को यह ओटीपी बताएं। शाम को काम पूरा होने पर कितने घंटे काम किया बताएं।`,
          `দারুণ! কাজ পাকা হয়েছে। আপনার ওটিপি ${otp.split('').join(' ')}। সাইটে ঠিকাদারকে এই ওটিপি বলবেন। সন্ধ্যায় কাজ শেষে কত ঘণ্টা কাজ করলেন বলবেন।`,
          `Confirmed! Your OTP is ${otp}. Share this OTP at the site. After work, tell us how many hours you worked.`,
        ),
      };
    }
    if (isNo(text)) {
      session.state = 'end';
      return {
        session_id: session.id,
        lang,
        state: 'end',
        done: true,
        heard: { intent: 'no', skill: null, area: null, rate: null, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          'ठीक है, यह काम छोड़ दिया गया है। दूसरा काम आने पर हम कॉल करेंगे। नमस्ते।',
          'ঠিক আছে, এই কাজটি বাদ দেওয়া হলো। অন্য কাজ এলে আমরা কল করবো। নমস্কার।',
          'Okay, declined. We will call when another job matches. Goodbye.',
        ),
      };
    }
    return {
      session_id: session.id,
      lang,
      state: 'offer',
      done: false,
      offer: session.offer ?? undefined,
      heard: { intent: null, skill: null, area: null, rate: null, number: null, confidence: 'unsure' },
      say: sayInLang(
        lang,
        'क्या आप यह काम लेंगे? कृपया "हाँ" या "नहीं" बोलें।',
        'আপনি কি এই কাজটি নেবেন? "হ্যাঁ" বা "না" বলুন।',
        'Will you take this job? Please say yes or no.',
      ),
    };
  }

  if (session.state === 'confirmed') {
    session.state = 'checkin';
    if (hourNum) {
      session.state = 'paid_check';
      return {
        session_id: session.id,
        lang,
        state: 'paid_check',
        done: false,
        offer: session.offer ?? undefined,
        otp: session.otp,
        heard: { intent: 'hours', skill: null, area: null, rate: null, number: hourNum, confidence: 'ok' },
        say: sayInLang(
          lang,
          `ठीक है, ${hourNum} घंटे दर्ज किए। क्या आपको आज की मजदूरी मिल गई?`,
          `ঠিক আছে, ${hourNum} ঘণ্টা লেখা হলো। আপনি কি আজকের মজুরি পেয়েছেন?`,
          `Recorded ${hourNum} hours. Did you receive your wages today?`,
        ),
      };
    }
    return {
      session_id: session.id,
      lang,
      state: 'checkin',
      done: false,
      offer: session.offer ?? undefined,
      otp: session.otp,
      heard: { intent: 'yes', skill: null, area: null, rate: null, number: null, confidence: 'ok' },
      say: sayInLang(
        lang,
        'शाम की जांच: आज आपने साइट पर कितने घंटे काम किया?',
        'সন্ধ্যার চেক-ইন: আজ আপনি সাইটে কত ঘণ্টা কাজ করেছেন?',
        'Evening check-in: how many hours did you work today?',
      ),
    };
  }

  if (session.state === 'checkin') {
    if (hourNum || isYes(text)) {
      const hrs = hourNum ?? 8;
      session.state = 'paid_check';
      return {
        session_id: session.id,
        lang,
        state: 'paid_check',
        done: false,
        offer: session.offer ?? undefined,
        heard: { intent: 'hours', skill: null, area: null, rate: null, number: hrs, confidence: 'ok' },
        say: sayInLang(
          lang,
          `${hrs} घंटे दर्ज हो गए। क्या आपको पूरी मजदूरी मिल गई? हाँ या नहीं बोलें।`,
          `${hrs} ঘণ্টা নথিভুক্ত হয়েছে। আপনি কি পুরো মজুরি পেয়েছেন? হ্যাঁ বা না বলুন।`,
          `Logged ${hrs} hours. Did you get paid in full? Say yes or no.`,
        ),
      };
    }
    return {
      session_id: session.id,
      lang,
      state: 'checkin',
      done: false,
      heard: { intent: null, skill: null, area: null, rate: null, number: null, confidence: 'unsure' },
      say: sayInLang(
        lang,
        'कृपया बताएं आज कितने घंटे काम किया — जैसे "8 घंटे"।',
        'আজ কত ঘণ্টা কাজ করেছেন বলুন — যেমন "৮ ঘণ্টা"।',
        'Please say how many hours you worked today, e.g. "8 hours".',
      ),
    };
  }

  if (session.state === 'paid_check') {
    const paid = isYes(text) || text.toLowerCase().includes('mil') || text.includes('मिल');
    const unpaid = isNo(text) || text.toLowerCase().includes('nahi') || text.includes('नहीं');
    if (paid && !unpaid) {
      session.state = 'end';
      const offerRate = session.offer?.rate ?? session.worker.min_rate;
      session.worker.days.unshift({
        date: todayIso,
        contractor_name: session.offer?.contractor_name ?? 'Sharma Builders',
        hours: 8,
        wage: offerRate,
        verified_by: 'otp+contractor',
      });
      return {
        session_id: session.id,
        lang,
        state: 'end',
        done: true,
        heard: { intent: 'paid', skill: null, area: null, rate: offerRate, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          `बहुत बढ़िया! आज का दिन आपके 90-दिन के रिकॉर्ड में जुड़ गया (कुल ${session.worker.days.length} दिन)। नमस्ते!`,
          `খুব ভালো! আজকের দিন আপনার ৯০-দিনের রেকর্ডে যুক্ত হয়েছে (মোট ${session.worker.days.length} দিন)। নমস্কার!`,
          `Great! Today is added to your 90-day verified record (${session.worker.days.length} total days). Goodbye!`,
        ),
      };
    }
    if (unpaid) {
      session.state = 'end';
      return {
        session_id: session.id,
        lang,
        state: 'end',
        done: true,
        heard: { intent: 'not_paid', skill: null, area: null, rate: null, number: null, confidence: 'ok' },
        say: sayInLang(
          lang,
          'चिंता न करें, जमा मजदूरी रोक कर रखी गई है और टीम इसकी जांच करेगी। धन्यवाद।',
          'চিন্তা করবেন না, জমা মজুরি আটকে রাখা আছে এবং আমাদের দল তা যাচাই করবে। ধন্যবাদ।',
          'Do not worry, held wages are flagged for release review. Thank you.',
        ),
      };
    }
    return {
      session_id: session.id,
      lang,
      state: 'paid_check',
      done: false,
      heard: { intent: null, skill: null, area: null, rate: null, number: null, confidence: 'unsure' },
      say: sayInLang(lang, 'क्या मजदूरी मिली? "हाँ" या "नहीं" बोलें।', 'মজুরি কি পেয়েছেন? "হ্যাঁ" বা "না" বলুন।', 'Did you get paid? Say yes or no.'),
    };
  }

  return {
    session_id: session.id,
    lang,
    state: 'end',
    done: true,
    say: sayInLang(lang, 'कॉल समाप्त हुई। नया कॉल शुरू करें।', 'কল শেষ হয়েছে। নতুন কল শুরু করুন।', 'Call finished. Start a new call.'),
  };
}

function mockParseJobs(text: string): JobParseResponse {
  const parts = text
    .split(/,|aur|और|এবং|and/i)
    .map((p) => p.trim())
    .filter(Boolean);
  const jobs: JobDraft[] = [];
  const unclear: string[] = [];

  for (const part of parts.length ? parts : [text]) {
    const skill = detectSkill(part);
    const chowk = detectArea(part) ?? detectArea(text) ?? 'ch-noida-62';
    const nums = detectNumbers(part);
    const rate = nums.find((n) => n >= 200) ?? 750;
    const count = nums.find((n) => n >= 1 && n <= 30) ?? 2;

    if (skill) {
      jobs.push({
        skill,
        count,
        rate,
        chowk,
        site: `${chowkLabel(chowk)} Site`,
        date: tomorrowIso,
        start_time: '08:00',
      });
    } else {
      unclear.push(part);
    }
  }

  if (jobs.length === 0 && text.trim()) {
    jobs.push({
      skill: 'helper',
      count: 2,
      rate: 600,
      chowk: detectArea(text) ?? 'ch-noida-62',
      site: 'Sector 62 Site',
      date: tomorrowIso,
      start_time: '08:00',
    });
  }

  return { jobs, unclear };
}

function mockCreateJobs(contractorId: string, drafts: JobDraft[]): CreateJobsResponse {
  const created: Job[] = drafts.map((d, idx) => {
    const id = `job-mock-${Date.now()}-${idx}`;
    const matchingWorkers = mockWorkers.filter((w) => w.skills.includes(d.skill)).slice(0, d.count);
    const fallbackWorkers = matchingWorkers.length ? matchingWorkers : mockWorkers.slice(0, d.count);
    const assignments: Assignment[] = fallbackWorkers.map((w, wIdx) => {
      const asgId = `asg-${id}-${wIdx}`;
      mockOtps.set(asgId, '4829');
      return {
        id: asgId,
        worker_id: w.id,
        worker_name: w.name,
        worker_showup_rate: w.showup_rate,
        status: wIdx === 0 ? 'accepted' : 'offered',
      };
    });
    const job: Job = {
      ...d,
      id,
      contractor_id: contractorId,
      status: 'open',
      assignments,
    };
    mockJobs.unshift(job);
    return job;
  });

  const held_amount = drafts.reduce((sum, d) => sum + d.count * d.rate, 0);
  const fee_amount = Math.round((held_amount * MOCK_FEE_PCT) / 100);
  return { jobs: created, held_amount, fee_pct: MOCK_FEE_PCT, fee_amount, total_charged: held_amount + fee_amount };
}

function mockCheckinAssignment(assignmentId: string, otp: string): Assignment {
  for (const job of mockJobs) {
    const found = job.assignments.find((a) => a.id === assignmentId);
    if (found) {
      const expected = mockOtps.get(assignmentId) ?? '4829';
      if (otp.trim() !== expected) {
        throw new Error(`गलत ओटीपी / Invalid OTP (demo OTP: ${expected})`);
      }
      found.status = 'checked_in';
      return { ...found };
    }
  }
  throw new Error('Assignment not found');
}

function mockCompleteJob(jobId: string, attendance: { assignment_id: string; hours: number }[]): CompleteResponse {
  const job = mockJobs.find((j) => j.id === jobId);
  if (!job) throw new Error('Job not found');
  const contractor = mockContractors.find((c) => c.id === job.contractor_id);
  const slips: WageSlip[] = [];
  let released_total = 0;

  for (const item of attendance) {
    const asg = job.assignments.find((a) => a.id === item.assignment_id);
    if (!asg) continue;
    const hours = Math.max(0, item.hours);
    const wage = Math.round((job.rate * hours) / 8);
    released_total += wage;
    asg.status = 'paid';
    const slipNo = `SLIP-${Math.floor(2000 + Math.random() * 8000)}`;
    slips.push({
      slip_no: slipNo,
      worker_name: asg.worker_name,
      date: job.date,
      hours,
      wage,
    });
    const worker = mockWorkers.find((w) => w.id === asg.worker_id);
    if (worker && hours > 0) {
      worker.days.unshift({
        date: job.date,
        contractor_name: contractor?.name ?? 'Contractor',
        hours,
        wage,
        verified_by: 'otp+contractor',
      });
    }
  }
  job.status = 'done';
  return { released_total, fee_earned: Math.round((released_total * MOCK_FEE_PCT) / 100), crew_lead_commission: 0, slips };
}

function mockWorkerRecord(workerId: string): WorkerRecord {
  const w = mockWorkers.find((item) => item.id === workerId) ?? mockWorkers[0];
  const counts = new Map<string, { contractor_id: string; name: string; days: number }>();
  for (const d of w.days) {
    const contractor = mockContractors.find((c) => c.name === d.contractor_name);
    const cid = contractor?.id ?? 'c-other';
    const cur = counts.get(cid) ?? { contractor_id: cid, name: d.contractor_name, days: 0 };
    cur.days += 1;
    counts.set(cid, cur);
  }
  return {
    worker: {
      id: w.id,
      name: w.name,
      phone: w.phone,
      lang: w.lang,
      skills: w.skills,
      showup_rate: w.showup_rate,
    },
    verified_days_12m: w.days.length,
    needed_days: 90,
    certificate_ready: w.days.length >= 90,
    days: w.days,
    by_contractor: Array.from(counts.values()),
  };
}

function mockWorkerCertificate(workerId: string): CertificateData {
  const w = mockWorkers.find((item) => item.id === workerId) ?? mockWorkers[0];
  const sortedDates = [...w.days].map((d) => d.date).sort();
  const byContractor = new Map<string, { contractor_name: string; from: string; to: string; days: number }>();

  for (const d of w.days) {
    const existing = byContractor.get(d.contractor_name);
    if (!existing) {
      byContractor.set(d.contractor_name, {
        contractor_name: d.contractor_name,
        from: d.date,
        to: d.date,
        days: 1,
      });
    } else {
      existing.days += 1;
      if (d.date < existing.from) existing.from = d.date;
      if (d.date > existing.to) existing.to = d.date;
    }
  }

  return {
    worker_name: w.name,
    worker_phone: w.phone,
    period_from: sortedDates[0] ?? todayIso,
    period_to: sortedDates[sortedDates.length - 1] ?? todayIso,
    total_days: w.days.length,
    entries: Array.from(byContractor.values()),
    status: 'draft_unsigned',
    note: 'Draft. Check your state Building & Other Construction Workers (BOCW) board rules and get contractor / union verification before submission.',
  };
}

// ---------- Public typed API ----------

export const api = {
  async getHealth(): Promise<HealthResponse> {
    if (isMockMode()) {
      return {
        ok: true,
        counts: {
          chowks: MOCK_CHOWKS.length,
          workers: mockWorkers.length,
          contractors: mockContractors.length,
          workdays: mockWorkers.reduce((s, w) => s + w.days.length, 0),
        },
        keys: { speech: 'browser', phone: 'mock' },
      };
    }
    return requestJson<HealthResponse>('/api/health');
  },

  async resetDemo(): Promise<void> {
    if (isMockMode()) return; // mock data resets on page reload
    await requestJson<{ ok: boolean }>('/api/demo/reset', { method: 'POST', body: '{}' });
  },

  async getStats(): Promise<DemoStats> {
    if (isMockMode()) {
      return {
        workers: mockWorkers.length, contractors: mockContractors.length, chowks: MOCK_CHOWKS.length,
        open_jobs: mockJobs.filter((j) => j.status === 'open').length,
        matches: mockJobs.reduce((s, j) => s + j.assignments.length, 0),
        verified_days: mockWorkers.reduce((s, w) => s + w.days.length, 0),
        wages_recorded: mockWorkers.reduce((s, w) => s + w.days.reduce((t, d) => t + d.wage, 0), 0),
      };
    }
    return requestJson<DemoStats>('/api/stats');
  },

  async listWorkers(): Promise<WorkerSummary[]> {
    if (isMockMode()) {
      return mockWorkers.map(({ id, name, phone, lang }) => ({ id, name, phone, lang }));
    }
    return requestJson<WorkerSummary[]>('/api/workers');
  },

  async listContractors(): Promise<ContractorSummary[]> {
    if (isMockMode()) {
      return [...mockContractors];
    }
    return requestJson<ContractorSummary[]>('/api/contractors');
  },

  async callTurn(body: CallTurnRequest): Promise<CallTurnResponse> {
    if (isMockMode()) {
      return mockCallTurn(body);
    }
    return requestJson<CallTurnResponse>('/api/call/turn', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async parseJobs(text: string): Promise<JobParseResponse> {
    if (isMockMode()) {
      return mockParseJobs(text);
    }
    return requestJson<JobParseResponse>('/api/jobs/parse', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  async createJobs(contractorId: string, jobs: JobDraft[]): Promise<CreateJobsResponse> {
    if (isMockMode()) {
      return mockCreateJobs(contractorId, jobs);
    }
    return requestJson<CreateJobsResponse>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify({ contractor_id: contractorId, jobs }),
    });
  },

  async listContractorJobs(contractorId: string): Promise<Job[]> {
    if (isMockMode()) {
      return mockJobs.filter((j) => j.contractor_id === contractorId).map((j) => ({
        ...j,
        assignments: j.assignments.map((a) => ({ ...a })),
      }));
    }
    return requestJson<Job[]>(`/api/contractors/${encodeURIComponent(contractorId)}/jobs`);
  },

  async checkinAssignment(assignmentId: string, otp: string): Promise<Assignment> {
    if (isMockMode()) {
      return mockCheckinAssignment(assignmentId, otp);
    }
    return requestJson<Assignment>(`/api/assignments/${encodeURIComponent(assignmentId)}/checkin`, {
      method: 'POST',
      body: JSON.stringify({ otp }),
    });
  },

  // ---- Crew leads, analytics, invoices (server only; mock mode shows a message) ----
  async listCrewLeads(): Promise<CrewLeadSummary[]> {
    if (isMockMode()) return [];
    return requestJson<CrewLeadSummary[]>('/api/crew-leads');
  },

  async getCrewLead(id: string): Promise<CrewLeadView> {
    if (isMockMode()) throw new Error('Crew leads need the server (open without ?mock=1)');
    return requestJson<CrewLeadView>(`/api/crew-leads/${encodeURIComponent(id)}`);
  },

  async registerCrewWorker(
    leadId: string,
    body: { name: string; phone: string; skills: Skill[]; min_rate: number; lang: Lang; id_checked: boolean },
  ): Promise<CrewWorker> {
    return requestJson<CrewWorker>(`/api/crew-leads/${encodeURIComponent(leadId)}/workers`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async fillCrew(leadId: string, jobId: string, workerIds: string[]): Promise<FillResponse> {
    return requestJson<FillResponse>(`/api/crew-leads/${encodeURIComponent(leadId)}/fill`, {
      method: 'POST',
      body: JSON.stringify({ job_id: jobId, worker_ids: workerIds }),
    });
  },

  async getAnalytics(contractorId: string): Promise<Analytics | null> {
    if (isMockMode()) return null;
    return requestJson<Analytics>(`/api/contractors/${encodeURIComponent(contractorId)}/analytics`);
  },

  async getInvoice(jobId: string): Promise<Invoice> {
    if (isMockMode()) throw new Error('Invoices need the server (open without ?mock=1)');
    return requestJson<Invoice>(`/api/jobs/${encodeURIComponent(jobId)}/invoice`);
  },

  async markNoShow(assignmentId: string): Promise<NoShowResponse> {
    if (isMockMode()) return { freed: true, standby: 2 };
    return requestJson<NoShowResponse>(`/api/assignments/${encodeURIComponent(assignmentId)}/no-show`, {
      method: 'POST',
      body: '{}',
    });
  },

  // Plain link: the browser downloads the CSV. Not available in mock mode.
  wageRegisterUrl(contractorId: string): string | null {
    return isMockMode() ? null : `/api/contractors/${encodeURIComponent(contractorId)}/register.csv`;
  },

  async completeJob(
    jobId: string,
    attendance: { assignment_id: string; hours: number; rating?: number }[],
  ): Promise<CompleteResponse> {
    if (isMockMode()) {
      return mockCompleteJob(jobId, attendance);
    }
    return requestJson<CompleteResponse>(`/api/jobs/${encodeURIComponent(jobId)}/complete`, {
      method: 'POST',
      body: JSON.stringify({ attendance }),
    });
  },

  async getWorkerRecord(workerId: string): Promise<WorkerRecord> {
    if (isMockMode()) {
      return mockWorkerRecord(workerId);
    }
    return requestJson<WorkerRecord>(`/api/workers/${encodeURIComponent(workerId)}/record`);
  },

  async getWorkerCertificate(workerId: string): Promise<CertificateData> {
    if (isMockMode()) {
      return mockWorkerCertificate(workerId);
    }
    return requestJson<CertificateData>(`/api/workers/${encodeURIComponent(workerId)}/certificate`);
  },

  async createInquiry(body: InquiryInput): Promise<InquiryRecord> {
    if (isMockMode()) {
      return {
        ...body,
        id: `INQ-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        status: 'new',
        created_at: new Date().toISOString(),
      };
    }
    return requestJson<InquiryRecord>('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async getAdminOverview(): Promise<AdminOverview> {
    if (isMockMode()) {
      return {
        stats: {
          workers: mockWorkers.length,
          contractors: mockContractors.length,
          chowks: MOCK_CHOWKS.length,
          open_jobs: mockJobs.filter((j) => j.status === 'open').length,
          matches: 2,
          verified_days: mockWorkers.reduce((s, w) => s + w.days.length, 0),
          wages_recorded: mockWorkers.reduce((s, w) => s + w.days.reduce((a, b) => a + b.wage, 0), 0),
        },
        escrow_held: 2350,
        fees_earned: 8100,
        inquiries: [],
        workers: mockWorkers.map((w) => ({
          id: w.id,
          name: w.name,
          phone: w.phone,
          lang: w.lang,
          skills: w.skills,
          chowk_name: chowkLabel(w.chowk),
          min_rate: w.min_rate,
          showup_rate: w.showup_rate,
          id_checked: true,
          verified_days: w.days.length,
        })),
        contractors: mockContractors.map((c) => ({
          ...c,
          phone: '+910000000101',
          open_jobs: 1,
        })),
      };
    }
    return requestJson<AdminOverview>('/api/admin/overview');
  },
};
