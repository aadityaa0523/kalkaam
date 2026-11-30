// Crew leads (mukadams): register their workers, fill open crew requests with them, and earn a
// commission on every paid worker-day (paid out of Kal Kaam's fee, see jobs.complete).
import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { isSupportedLang } from '../shared/languages.ts';
import type { CrewLeadSummary, CrewLeadView, CrewRequest, CrewWorker, FillResponse, Lang, Skill } from '../shared/types.ts';
import { HttpError, tx } from './db.ts';
import { newOtp } from './jobs.ts';

const SKILLS: Skill[] = ['mistri', 'helper', 'beldar', 'painter', 'plumber', 'electrician', 'loading', 'carpenter', 'welder'];
const PHONE = /^\+91[6-9]\d{9}$|^\+910000\d{6}$/; // real Indian mobiles, plus the +910000… demo range

function lead(db: DatabaseSync, id: string): CrewLeadSummary {
  const l = db.prepare(`SELECT l.id, l.name, l.chowk, c.name AS chowk_name, l.commission_pct
                        FROM crew_lead l JOIN chowk c ON c.id = l.chowk WHERE l.id = ?`).get(id) as unknown as CrewLeadSummary | undefined;
  if (!l) throw new HttpError(404, 'Unknown crew lead');
  return l;
}

export function listLeads(db: DatabaseSync): CrewLeadSummary[] {
  return db.prepare(`SELECT l.id, l.name, l.chowk, c.name AS chowk_name, l.commission_pct
                     FROM crew_lead l JOIN chowk c ON c.id = l.chowk ORDER BY l.name`).all() as unknown as CrewLeadSummary[];
}

interface WorkerRow { id: string; name: string; phone: string; skills: string; min_rate: number; showup_rate: number; id_checked: number; avg_rating: number | null }

function crewWorkers(db: DatabaseSync, leadId: string): CrewWorker[] {
  const rows = db.prepare(`SELECT w.id, w.name, w.phone, w.skills, w.min_rate, w.showup_rate, w.id_checked,
                                  (SELECT ROUND(AVG(rating), 1) FROM workday d WHERE d.worker_id = w.id AND d.rating IS NOT NULL) AS avg_rating
                           FROM worker w WHERE w.crew_lead_id = ? ORDER BY w.name`).all(leadId) as unknown as WorkerRow[];
  return rows.map((r) => ({ ...r, skills: JSON.parse(r.skills) as Skill[], id_checked: r.id_checked === 1 }));
}

export function leadView(db: DatabaseSync, leadId: string, today: string): CrewLeadView {
  const l = lead(db, leadId);
  const workers = crewWorkers(db, leadId);
  const skills = [...new Set(workers.flatMap((w) => w.skills))];
  const requests = (db.prepare(`
    SELECT j.id AS job_id, c.name AS contractor_name, j.site, ch.name AS chowk_name, j.date, j.start_time, j.skill, j.rate,
           j.count - (SELECT COUNT(*) FROM assignment a WHERE a.job_id = j.id AND a.status NOT IN ('offered','declined')) AS spots_left
    FROM job j JOIN contractor c ON c.id = j.contractor_id JOIN chowk ch ON ch.id = j.chowk
    WHERE j.status = 'open' AND j.date >= ? ORDER BY j.date, j.rate DESC`).all(today) as unknown as CrewRequest[])
    .filter((r) => r.spots_left > 0 && skills.includes(r.skill));
  const earnings = db.prepare(`SELECT p.date, w.name AS worker_name, p.amount FROM payout p JOIN worker w ON w.id = p.worker_id
                               WHERE p.crew_lead_id = ? ORDER BY p.date DESC`).all(leadId) as unknown as CrewLeadView['earnings'];
  return { lead: l, workers, requests, earnings_total: earnings.reduce((s, e) => s + e.amount, 0), earnings };
}

export function registerWorker(
  db: DatabaseSync, leadId: string,
  body: { name?: unknown; phone?: unknown; skills?: unknown; min_rate?: unknown; lang?: unknown; id_checked?: unknown },
): CrewWorker {
  const l = lead(db, leadId);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.replace(/\s+/g, '') : '';
  const skills = Array.isArray(body.skills) ? body.skills : [];
  const min_rate = body.min_rate;
  const lang: Lang = isSupportedLang(body.lang) ? body.lang : 'hi';
  if (!name || name.length > 60) throw new HttpError(400, 'Name is required (up to 60 characters)');
  if (!PHONE.test(phone)) throw new HttpError(400, 'Phone must be an Indian mobile like +919876543210');
  if (!skills.length || !skills.every((s): s is Skill => SKILLS.includes(s as Skill))) throw new HttpError(400, 'Pick at least one valid skill');
  if (!(typeof min_rate === 'number' && Number.isInteger(min_rate) && min_rate >= 100 && min_rate <= 5000))
    throw new HttpError(400, 'Minimum rate must be between ₹100 and ₹5000');
  if (db.prepare('SELECT 1 FROM worker WHERE phone = ?').get(phone)) throw new HttpError(409, 'This phone number is already registered');

  const id = `w-${randomUUID().slice(0, 8)}`;
  db.prepare(`INSERT INTO worker (id, name, phone, lang, skills, home_chowk, min_rate, showup_rate, crew_lead_id, id_checked)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`)
    .run(id, name, phone, lang, JSON.stringify([...new Set(skills)]), l.chowk, min_rate, leadId, body.id_checked === true ? 1 : 0);
  return crewWorkers(db, leadId).find((w) => w.id === id)!;
}

// The mukadam books named workers from their crew onto an open job. Each worker gets an OTP for check-in.
export function fillCrew(db: DatabaseSync, leadId: string, body: { job_id?: unknown; worker_ids?: unknown }): FillResponse {
  lead(db, leadId);
  const jobId = typeof body.job_id === 'string' ? body.job_id : '';
  const ids = Array.isArray(body.worker_ids) ? [...new Set(body.worker_ids.filter((x): x is string => typeof x === 'string'))] : [];
  if (!ids.length) throw new HttpError(400, 'Choose at least one worker');

  return tx(db, () => {
    const job = db.prepare(`SELECT id, skill, rate, date, count, status,
                              (SELECT COUNT(*) FROM assignment a WHERE a.job_id = job.id AND a.status NOT IN ('offered','declined')) AS taken
                            FROM job WHERE id = ?`).get(jobId) as
      { id: string; skill: Skill; rate: number; date: string; count: number; status: string; taken: number } | undefined;
    if (!job || job.status !== 'open') throw new HttpError(409, 'This request is no longer open');
    if (job.taken + ids.length > job.count) throw new HttpError(409, `Only ${job.count - job.taken} spot(s) left`);

    const filled: FillResponse['filled'] = [];
    for (const wid of ids) {
      const w = db.prepare('SELECT id, name, skills, min_rate, crew_lead_id FROM worker WHERE id = ?').get(wid) as
        { id: string; name: string; skills: string; min_rate: number; crew_lead_id: string | null } | undefined;
      if (!w || w.crew_lead_id !== leadId) throw new HttpError(403, 'You can only book workers in your own crew');
      if (!(JSON.parse(w.skills) as Skill[]).includes(job.skill)) throw new HttpError(400, `${w.name} is not a ${job.skill}`);
      if (w.min_rate > job.rate) throw new HttpError(400, `${w.name}'s minimum rate is above this job's rate`);
      const busy = db.prepare(`SELECT 1 FROM assignment a JOIN job j ON j.id = a.job_id
                               WHERE a.worker_id = ? AND j.date = ? AND a.status NOT IN ('offered','declined')`).get(w.id, job.date);
      if (busy) throw new HttpError(409, `${w.name} is already booked that day`);
      if (db.prepare('SELECT 1 FROM assignment WHERE job_id = ? AND worker_id = ?').get(job.id, w.id))
        throw new HttpError(409, `${w.name} already turned this job down or was replaced on it`);
      const otp = newOtp();
      db.prepare("INSERT INTO assignment (id, job_id, worker_id, status, otp) VALUES (?, ?, ?, 'accepted', ?)").run(randomUUID(), job.id, w.id, otp);
      filled.push({ worker_id: w.id, worker_name: w.name, otp });
    }
    if (job.taken + filled.length >= job.count) db.prepare("UPDATE job SET status = 'filled' WHERE id = ?").run(job.id);
    return { filled };
  });
}
