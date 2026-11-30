// The worker's phone call as a state machine. The browser screen and the real phone line
// both send one recognised sentence per turn and speak back `say`.
import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { getLangMeta } from '../shared/languages.ts';
import type { CallState, CallTurnRequest, CallTurnResponse, JobOffer, Lang, Skill } from '../shared/types.ts';
import { CALL_MESSAGES, SKILL_NAME } from './callpacks.ts';
import { addDays } from './dates.ts';
import { HttpError } from './db.ts';
import { accept, decline } from './jobs.ts';
import { areas, offersFor } from './match.ts';
import { parseTurn } from './parse.ts';
import { NEEDED_DAYS, record } from './workdays.ts';

type Key = keyof typeof CALL_MESSAGES;
const packOf = (lang: Lang) => getLangMeta(lang).pack;
const fill = (lang: Lang, key: Key, v: Record<string, string | number> = {}) =>
  CALL_MESSAGES[key][packOf(lang)].replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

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
  return { skill: s.profile.skill ? SKILL_NAME[packOf(s.lang)][s.profile.skill] : '', area, rate: s.profile.rate ?? '' };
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
  const p = packOf(lang);
  if (date === today) return CALL_MESSAGES.today[p];
  if (date === addDays(today, 1)) return CALL_MESSAGES.tomorrow[p];
  return date;
}

function daysVars(db: DatabaseSync, s: Session, today: string) {
  const days = record(db, s.worker_id, today).verified_days_12m;
  const next = days >= NEEDED_DAYS ? fill(s.lang, 'cert_ready') : fill(s.lang, 'cert_left', { left: NEEDED_DAYS - days });
  return { days, next };
}
