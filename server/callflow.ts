// The worker's phone call as a state machine. The browser screen and the real phone line
// both send one recognised sentence per turn and speak back `say`.
import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import type { CallState, CallTurnRequest, CallTurnResponse, JobOffer, Lang, Skill } from '../shared/types.ts';
import { addDays } from './dates.ts';
import { HttpError } from './db.ts';
import { accept, decline } from './jobs.ts';
import { areas, offersFor } from './match.ts';
import { parseTurn } from './parse.ts';
import { NEEDED_DAYS, record } from './workdays.ts';

// ---------- what the agent says ----------

const SKILL_NAME: Record<Lang, Record<Skill, string>> = {
  hi: { mistri: 'मिस्त्री', helper: 'हेल्पर', beldar: 'बेलदार', painter: 'पेंटर', plumber: 'प्लंबर', electrician: 'बिजली मिस्त्री', loading: 'लोडिंग', carpenter: 'बढ़ई', welder: 'वेल्डर' },
  bn: { mistri: 'রাজমিস্ত্রি', helper: 'হেল্পার', beldar: 'মজুর', painter: 'রংমিস্ত্রি', plumber: 'প্লাম্বার', electrician: 'ইলেকট্রিশিয়ান', loading: 'লোডিং', carpenter: 'ছুতোর মিস্ত্রি', welder: 'ওয়েল্ডার' },
  en: { mistri: 'mason', helper: 'helper', beldar: 'labourer', painter: 'painter', plumber: 'plumber', electrician: 'electrician', loading: 'loading worker', carpenter: 'carpenter', welder: 'welder' },
};

const M = {
  unknown: {
    hi: 'यह नंबर अभी कल काम पर नहीं है। जुड़ने के लिए अपने चौक के साथी से बात करें।',
    bn: 'এই নম্বরটি এখনও কাল কাম-এ নেই। যোগ দিতে আপনার চকের সাথীর সঙ্গে কথা বলুন।',
    en: 'This number is not on Kal Kaam yet. Please ask your chowk partner to add you.',
  },
  greet: {
    hi: 'नमस्ते {name} जी। कल का काम ढूँढें? आप {skill} हैं, {area} के पास, कम से कम {rate} रुपये। सही है? हाँ या नहीं बोलिए।',
    bn: 'নমস্কার {name}। কালকের কাজ খুঁজব? আপনি {skill}, {area} এর কাছে, কমপক্ষে {rate} টাকা। ঠিক আছে? হ্যাঁ বা না বলুন।',
    en: 'Hello {name}. Shall I find work for tomorrow? You are a {skill}, near {area}, at least {rate} rupees. Is that right? Say yes or no.',
  },
  ask_profile: {
    hi: 'बताइए, आप क्या काम करते हैं, किस चौक के पास, और रोज़ का कम से कम कितना रेट?',
    bn: 'বলুন, আপনি কী কাজ করেন, কোন চকের কাছে, আর দিনে কমপক্ষে কত টাকা?',
    en: 'Tell me what work you do, near which chowk, and your minimum daily rate.',
  },
  ask_skill: { hi: 'आप क्या काम करते हैं? जैसे मिस्त्री, हेल्पर, पेंटर।', bn: 'আপনি কী কাজ করেন? যেমন রাজমিস্ত্রি, হেল্পার, রংমিস্ত্রি।', en: 'What work do you do? For example mason, helper, painter.' },
  ask_area: { hi: 'किस चौक या सेक्टर के पास?', bn: 'কোন চক বা সেক্টরের কাছে?', en: 'Near which chowk or sector?' },
  ask_rate: { hi: 'रोज़ का कम से कम कितना रेट चाहिए?', bn: 'দিনে কমপক্ষে কত টাকা চাই?', en: 'What is your minimum daily rate?' },
  confirm_profile: {
    hi: 'ठीक है। {skill}, {area} के पास, कम से कम {rate} रुपये। सही है?',
    bn: 'ঠিক আছে। {skill}, {area} এর কাছে, কমপক্ষে {rate} টাকা। ঠিক তো?',
    en: 'Okay. {skill}, near {area}, at least {rate} rupees. Is that right?',
  },
  offer: {
    hi: '{day} {time} बजे, {contractor} की साइट, {site}। {rate} रुपये रोज़। पैसा पहले से जमा है। यह ठेकेदार {paid} प्रतिशत बार समय पर पैसा देता है। पक्का करें? हाँ या नहीं।',
    bn: '{day} {time} টায়, {contractor} এর সাইট, {site}। দিনে {rate} টাকা। টাকা আগে থেকেই জমা আছে। এই ঠিকাদার {paid} শতাংশ বার সময়ে টাকা দেন। পাকা করব? হ্যাঁ বা না।',
    en: '{day} at {time}, {contractor} site, {site}. {rate} rupees a day. The money is already held. This contractor pays on time {paid} percent of the time. Shall I confirm? Yes or no.',
  },
  no_offer: {
    hi: 'अभी आपके रेट पर काम नहीं मिला। काम मिलते ही हम आपको कॉल करेंगे।',
    bn: 'এখন আপনার রেটে কাজ পাওয়া যায়নি। কাজ পেলেই আমরা ফোন করব।',
    en: 'No work at your rate right now. We will call you as soon as we find some.',
  },
  confirmed: {
    hi: 'पक्का हो गया। {day} {time} बजे {site} पहुँचिए। आपका कोड है {otp}। फिर से: {otp}। साइट पर यह कोड बताइए।',
    bn: 'পাকা হয়ে গেল। {day} {time} টায় {site} পৌঁছান। আপনার কোড {otp}। আবার বলছি: {otp}। সাইটে এই কোড বলবেন।',
    en: 'Confirmed. Reach {site} {day} at {time}. Your code is {otp}. Again: {otp}. Tell this code at the site.',
  },
  checkin_ask: {
    hi: 'नमस्ते {name} जी। {site} पर काम हुआ? हाँ या नहीं।',
    bn: 'নমস্কার {name}। {site} এ কাজ হয়েছে? হ্যাঁ বা না।',
    en: 'Hello {name}. Did you work at {site}? Yes or no.',
  },
  checkin_hours: { hi: 'कितने घंटे काम किया?', bn: 'কত ঘণ্টা কাজ করেছেন?', en: 'How many hours did you work?' },
  checkin_no: {
    hi: 'ठीक है, दर्ज कर लिया। कोई दिक्कत हो तो फिर से कॉल करें।',
    bn: 'ঠিক আছে, লিখে রাখলাম। কোনো সমস্যা হলে আবার ফোন করুন।',
    en: 'Okay, noted. Call again if there is any problem.',
  },
  paid_ask: { hi: '{hours} घंटे दर्ज किए। क्या ठेकेदार ने पैसा दे दिया?', bn: '{hours} ঘণ্টা লেখা হল। ঠিকাদার কি টাকা দিয়েছেন?', en: '{hours} hours noted. Did the contractor pay you?' },
  paid_done: {
    hi: '{hours} घंटे दर्ज किए। आपके {wage} रुपये भेज दिए गए हैं। अब आपके {days} दिन पक्के हैं। {next}',
    bn: '{hours} ঘণ্টা লেখা হল। আপনার {wage} টাকা পাঠানো হয়েছে। এখন আপনার {days} দিন পাকা। {next}',
    en: '{hours} hours noted. Your {wage} rupees have been sent. You now have {days} verified days. {next}',
  },
  paid_yes: { hi: 'बढ़िया। अब आपके {days} दिन पक्के हैं। {next}', bn: 'খুব ভালো। এখন আপনার {days} দিন পাকা। {next}', en: 'Great. You now have {days} verified days. {next}' },
  paid_no: {
    hi: 'हम ठेकेदार से बात करेंगे। आपका पैसा जमा है, रुकेगा नहीं।',
    bn: 'আমরা ঠিকাদারের সঙ্গে কথা বলব। আপনার টাকা জমা আছে, আটকাবে না।',
    en: 'We will talk to the contractor. Your money is held and will not be stopped.',
  },
  cert_ready: {
    hi: 'आपके 90 दिन पूरे हो गए। लेबर कार्ड के लिए आपका सर्टिफिकेट तैयार है।',
    bn: 'আপনার ৯০ দিন পূর্ণ হয়েছে। লেবার কার্ডের জন্য আপনার সার্টিফিকেট তৈরি।',
    en: 'You have completed 90 days. Your certificate for the labour card is ready.',
  },
  cert_left: { hi: '{left} दिन और, फिर लेबर कार्ड का सर्टिफिकेट।', bn: 'আর {left} দিন, তারপর লেবার কার্ডের সার্টিফিকেট।', en: '{left} more days, then your labour card certificate.' },
  sorry: { hi: 'माफ़ कीजिए, समझ नहीं आया। {q}', bn: 'দুঃখিত, বুঝতে পারিনি। {q}', en: 'Sorry, I did not understand. {q}' },
  bye: { hi: 'धन्यवाद। फिर मिलेंगे।', bn: 'ধন্যবাদ। আবার কথা হবে।', en: 'Thank you. Talk soon.' },
  tomorrow: { hi: 'कल', bn: 'কাল', en: 'tomorrow' },
  today: { hi: 'आज', bn: 'আজ', en: 'today' },
} satisfies Record<string, Record<Lang, string>>;

type Key = keyof typeof M;
const fill = (lang: Lang, key: Key, v: Record<string, string | number> = {}) =>
  M[key][lang].replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

// ---------- sessions ----------

interface Session {
  id: string;
  worker_id: string;
  name: string;
  lang: Lang;
  state: CallState;
  step: 'answer' | 'hours';
  profile: { skill: Skill | null; area: string | null; rate: number | null };
  declined: string[];
  offer?: JobOffer;
  checkin?: { assignment_id: string; status: string; site: string };
  last_q: string;
}

// shortcut: sessions live in memory and are lost on restart. Move them to SQLite when the
// real phone line runs on more than one server process.
const sessions = new Map<string, Session>();

interface WorkerRow { id: string; name: string; lang: Lang; skills: string; home_chowk: string; min_rate: number }

export function turn(db: DatabaseSync, req: CallTurnRequest, today: string): CallTurnResponse {
  if (typeof req.text !== 'string' || req.text.length > 500) throw new HttpError(400, 'text must be a string up to 500 characters');
  const s = req.session_id ? sessions.get(req.session_id) : undefined;
  if (!s) return start(db, req, today);
  if (req.lang) s.lang = req.lang;
  const heard = parseTurn(req.text, areas(db));
  const out = step(db, s, heard, today);
  return { ...out, heard };
}

function start(db: DatabaseSync, req: CallTurnRequest, today: string): CallTurnResponse {
  if (typeof req.worker_phone !== 'string') throw new HttpError(400, 'worker_phone is required');
  const w = db.prepare('SELECT * FROM worker WHERE phone = ?').get(req.worker_phone) as WorkerRow | undefined;
  const lang = req.lang ?? w?.lang ?? 'hi';
  if (!w) return { session_id: '', say: fill(lang, 'unknown'), lang, state: 'end', done: true };

  const s: Session = {
    id: randomUUID(), worker_id: w.id, name: w.name.split(' ')[0], lang, state: 'greet', step: 'answer',
    profile: { skill: (JSON.parse(w.skills) as Skill[])[0] ?? null, area: w.home_chowk, rate: w.min_rate },
    declined: [], last_q: '',
  };
  sessions.set(s.id, s);

  // A worker who has worked (checked in) but not reported back gets the end-of-day check-in.
  const due = db.prepare(`
    SELECT a.id, a.status, j.site FROM assignment a JOIN job j ON j.id = a.job_id
    WHERE a.worker_id = ? AND a.reported_hours IS NULL AND a.status IN ('checked_in','done','paid')
    ORDER BY j.date DESC LIMIT 1`).get(w.id) as { id: string; status: string; site: string } | undefined;
  if (due) {
    s.checkin = { assignment_id: due.id, status: due.status, site: due.site };
    return ask(s, 'checkin', fill(lang, 'checkin_ask', { name: s.name, site: due.site }));
  }
  return ask(s, 'confirm_profile', fill(lang, 'greet', { name: s.name, ...profileVars(db, s) }));
}

function profileVars(db: DatabaseSync, s: Session) {
  const area = areas(db).find((a) => a.id === s.profile.area)?.name ?? '';
  return { skill: s.profile.skill ? SKILL_NAME[s.lang][s.profile.skill] : '', area, rate: s.profile.rate ?? '' };
}

function ask(s: Session, state: CallState, say: string): CallTurnResponse {
  s.state = state;
  s.last_q = say;
  return { session_id: s.id, say, lang: s.lang, state, done: false, offer: state === 'offer' ? s.offer : undefined };
}

function end(s: Session, say: string, extra: Partial<CallTurnResponse> = {}): CallTurnResponse {
  sessions.delete(s.id);
  s.state = 'end';
  return { session_id: s.id, say, lang: s.lang, state: 'end', done: true, ...extra };
}

const reask = (s: Session) => ({ ...ask(s, s.state, s.last_q), say: fill(s.lang, 'sorry', { q: s.last_q }) });

function step(db: DatabaseSync, s: Session, h: ReturnType<typeof parseTurn>, today: string): CallTurnResponse {
  const yes = h.intent === 'yes' || h.intent === 'paid';
  const no = h.intent === 'no' || h.intent === 'not_paid';
  if (h.intent === 'repeat') return ask(s, s.state, s.last_q);

  switch (s.state) {
    case 'confirm_profile':
      if (yes) return saveProfileAndOffer(db, s, today);
      if (no) return ask(s, 'ask_profile', fill(s.lang, 'ask_profile'));
      return reask(s);

    case 'ask_profile': {
      if (h.skill) s.profile.skill = h.skill;
      if (h.area) s.profile.area = h.area;
      if (h.rate) s.profile.rate = h.rate;
      if (!h.skill && !h.area && !h.rate) return reask(s);
      if (!s.profile.skill) return ask(s, 'ask_profile', fill(s.lang, 'ask_skill'));
      if (!s.profile.area) return ask(s, 'ask_profile', fill(s.lang, 'ask_area'));
      if (!s.profile.rate) return ask(s, 'ask_profile', fill(s.lang, 'ask_rate'));
      return ask(s, 'confirm_profile', fill(s.lang, 'confirm_profile', profileVars(db, s)));
    }

    case 'offer': {
      const o = s.offer!;
      if (yes) {
        try {
          const { assignment_id, otp } = accept(db, o.job_id, s.worker_id);
          s.offer = { ...o, assignment_id };
          const day = dayWord(s.lang, o.date, today);
          return end(s, fill(s.lang, 'confirmed', { day, time: spokenTime(o.start_time), site: o.site, otp: otp.split('').join(' ') }),
            { offer: s.offer, otp });
        } catch (e) {
          if (e instanceof HttpError && e.status === 409) return nextOffer(db, s, today); // filled meanwhile
          throw e;
        }
      }
      if (no) {
        decline(db, o.job_id, s.worker_id);
        s.declined.push(o.job_id);
        return nextOffer(db, s, today);
      }
      return reask(s);
    }

    case 'checkin': {
      const c = s.checkin!;
      if (s.step === 'answer') {
        if (yes) { s.step = 'hours'; return ask(s, 'checkin', fill(s.lang, 'checkin_hours')); }
        if (no) {
          db.prepare('UPDATE assignment SET reported_hours = 0 WHERE id = ?').run(c.assignment_id);
          return end(s, fill(s.lang, 'checkin_no'));
        }
        return reask(s);
      }
      const hours = h.number;
      if (hours === null || hours <= 0 || hours > 16) return reask(s);
      db.prepare('UPDATE assignment SET reported_hours = ? WHERE id = ?').run(hours, c.assignment_id);
      if (c.status === 'paid') {
        const wage = (db.prepare(`SELECT d.wage FROM workday d JOIN assignment a ON a.worker_id = d.worker_id
                                  JOIN job j ON j.id = a.job_id AND j.date = d.date WHERE a.id = ?`).get(c.assignment_id) as { wage: number } | undefined)?.wage ?? 0;
        return end(s, fill(s.lang, 'paid_done', { hours, wage, ...daysVars(db, s, today) }));
      }
      return ask(s, 'paid_check', fill(s.lang, 'paid_ask', { hours }));
    }

    case 'paid_check':
      if (yes) return end(s, fill(s.lang, 'paid_yes', daysVars(db, s, today)));
      if (no) {
        db.prepare('UPDATE assignment SET complaint = 1 WHERE id = ?').run(s.checkin!.assignment_id);
        return end(s, fill(s.lang, 'paid_no'));
      }
      return reask(s);

    default:
      return end(s, fill(s.lang, 'bye'));
  }
}

function saveProfileAndOffer(db: DatabaseSync, s: Session, today: string): CallTurnResponse {
  const { skill, area, rate } = s.profile;
  if (!skill || !area || !rate) return ask(s, 'ask_profile', fill(s.lang, 'ask_profile'));
  const w = db.prepare('SELECT skills FROM worker WHERE id = ?').get(s.worker_id) as { skills: string };
  const skills = [skill, ...(JSON.parse(w.skills) as Skill[]).filter((x) => x !== skill)];
  db.prepare('UPDATE worker SET skills = ?, home_chowk = ?, min_rate = ? WHERE id = ?').run(JSON.stringify(skills), area, rate, s.worker_id);
  return nextOffer(db, s, today);
}

function nextOffer(db: DatabaseSync, s: Session, today: string): CallTurnResponse {
  const { skill, area, rate } = s.profile;
  const [o] = offersFor(db, s.worker_id, { skill: skill!, area: area!, rate: rate! }, today, s.declined);
  if (!o) return end(s, fill(s.lang, 'no_offer'));
  s.offer = o;
  return ask(s, 'offer', fill(s.lang, 'offer', {
    day: dayWord(s.lang, o.date, today), time: spokenTime(o.start_time), contractor: o.contractor_name,
    site: o.site, rate: o.rate, paid: Math.round(o.contractor_paid_on_time * 100),
  }));
}

// "09:00" → "9", "14:30" → "2:30": speech engines read this naturally ("9 बजे").
function spokenTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, '0')}` : String(h12);
}

function dayWord(lang: Lang, date: string, today: string): string {
  if (date === today) return M.today[lang];
  if (date === addDays(today, 1)) return M.tomorrow[lang];
  return date;
}

function daysVars(db: DatabaseSync, s: Session, today: string) {
  const days = record(db, s.worker_id, today).verified_days_12m;
  const next = days >= NEEDED_DAYS ? fill(s.lang, 'cert_ready') : fill(s.lang, 'cert_left', { left: NEEDED_DAYS - days });
  return { days, next };
}
