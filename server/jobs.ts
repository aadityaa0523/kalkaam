// Contractor side: post jobs (wages held), crew list, OTP check-in, attendance → wage release.
// Payments are a sample: "held" and "released" are records only. Real money needs a licensed partner.
import type { DatabaseSync } from 'node:sqlite';
import { randomInt, randomUUID } from 'node:crypto';
import type { Assignment, CompleteResponse, Job, JobDraft, NoShowResponse, Skill } from '../shared/types.ts';
import { HttpError, tx } from './db.ts';

// Kal Kaam's service fee on the wage bill (the Instawork/Wonolo model). Override with SERVICE_FEE_PCT.
export function feePct(): number {
  const v = Number(process.env.SERVICE_FEE_PCT ?? 12);
  return Number.isFinite(v) && v >= 0 && v <= 50 ? v : 12;
}
const fee = (wages: number) => Math.round((wages * feePct()) / 100);

const SKILLS: Skill[] = ['mistri', 'helper', 'beldar', 'painter', 'plumber', 'electrician', 'loading', 'carpenter', 'welder'];

export function validateDraft(d: JobDraft): void {
  const ok =
    SKILLS.includes(d.skill) && Number.isInteger(d.count) && d.count >= 1 && d.count <= 100 &&
    Number.isInteger(d.rate) && d.rate >= 100 && d.rate <= 5000 &&
    typeof d.chowk === 'string' && typeof d.site === 'string' && d.site.length <= 120 &&
    /^\d{4}-\d{2}-\d{2}$/.test(d.date) && /^\d{2}:\d{2}$/.test(d.start_time);
  if (!ok) throw new HttpError(400, `Invalid job: ${JSON.stringify(d)}`);
}

export function postJobs(db: DatabaseSync, contractorId: string, drafts: JobDraft[], today: string): { jobs: Job[]; held_amount: number; fee_pct: number; fee_amount: number; total_charged: number } {
  if (!db.prepare('SELECT 1 FROM contractor WHERE id = ?').get(contractorId)) throw new HttpError(404, 'Unknown contractor');
  if (!Array.isArray(drafts) || !drafts.length || drafts.length > 20) throw new HttpError(400, 'Send 1 to 20 jobs');
  drafts.forEach(validateDraft);
  const chowk = db.prepare('SELECT 1 FROM chowk WHERE id = ?');
  if (drafts.some((d) => !chowk.get(d.chowk))) throw new HttpError(400, 'Unknown chowk');
  if (drafts.some((d) => d.date < today)) throw new HttpError(400, 'Job date is in the past');
  const ins = db.prepare('INSERT INTO job VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const ids: string[] = tx(db, () =>
    drafts.map((d) => {
      const id = randomUUID();
      ins.run(id, contractorId, d.site, d.chowk, d.date, d.start_time, d.skill, d.count, d.rate, 'open');
      return id;
    }),
  );
  const byId = new Map(listJobs(db, contractorId).map((j) => [j.id, j]));
  const jobs = ids.map((id) => byId.get(id)!); // same order as the drafts sent
  const held_amount = drafts.reduce((s, d) => s + d.count * d.rate, 0);
  const fee_amount = fee(held_amount);
  return { jobs, held_amount, fee_pct: feePct(), fee_amount, total_charged: held_amount + fee_amount };
}

interface JobRow { id: string; contractor_id: string; site: string; chowk: string; date: string; start_time: string; skill: Skill; count: number; rate: number; status: Job['status'] }

export function listJobs(db: DatabaseSync, contractorId: string): Job[] {
  const jobs = db.prepare('SELECT * FROM job WHERE contractor_id = ? ORDER BY date DESC, skill').all(contractorId) as unknown as JobRow[];
  const crew = db.prepare(`
    SELECT a.id, a.worker_id, w.name AS worker_name, w.showup_rate AS worker_showup_rate, a.status
    FROM assignment a JOIN worker w ON w.id = a.worker_id
    WHERE a.job_id = ? AND a.status != 'declined' ORDER BY w.name`);
  return jobs.map((j) => ({ ...j, assignments: crew.all(j.id) as unknown as Assignment[] }));
}

export function newOtp(): string {
  return String(randomInt(1000, 10000));
}

// Called when a worker says "haan" on the call.
export function accept(db: DatabaseSync, jobId: string, workerId: string): { assignment_id: string; otp: string } {
  return tx(db, () => {
    const job = db.prepare(`SELECT count, (SELECT COUNT(*) FROM assignment WHERE job_id = ? AND status NOT IN ('offered','declined')) AS taken
                            FROM job WHERE id = ? AND status = 'open'`).get(jobId, jobId) as { count: number; taken: number } | undefined;
    if (!job || job.taken >= job.count) throw new HttpError(409, 'Job is full');
    const id = randomUUID(), otp = newOtp();
    db.prepare("INSERT INTO assignment (id, job_id, worker_id, status, otp) VALUES (?, ?, ?, 'accepted', ?)").run(id, jobId, workerId, otp);
    if (job.taken + 1 >= job.count) db.prepare("UPDATE job SET status = 'filled' WHERE id = ?").run(jobId);
    return { assignment_id: id, otp };
  });
}

export function decline(db: DatabaseSync, jobId: string, workerId: string): void {
  db.prepare("INSERT OR IGNORE INTO assignment (id, job_id, worker_id, status) VALUES (?, ?, ?, 'declined')").run(randomUUID(), jobId, workerId);
}

const crewRow = (db: DatabaseSync, id: string) =>
  db.prepare(`SELECT a.id, a.worker_id, w.name AS worker_name, w.showup_rate AS worker_showup_rate, a.status
              FROM assignment a JOIN worker w ON w.id = a.worker_id WHERE a.id = ?`).get(id) as unknown as Assignment;

export function checkin(db: DatabaseSync, assignmentId: string, otp: string): Assignment {
  const a = db.prepare('SELECT status, otp FROM assignment WHERE id = ?').get(assignmentId) as { status: string; otp: string } | undefined;
  if (!a) throw new HttpError(404, 'Unknown assignment');
  if (a.status !== 'accepted') throw new HttpError(409, `Cannot check in: status is ${a.status}`);
  if (String(otp).trim() !== a.otp) throw new HttpError(400, 'Wrong OTP');
  db.prepare("UPDATE assignment SET status = 'checked_in' WHERE id = ?").run(assignmentId);
  return crewRow(db, assignmentId);
}

// A day counts as verified only here: OTP check-in + contractor's attendance confirmation.
export function complete(
  db: DatabaseSync, jobId: string, attendance: { assignment_id: string; hours: number; rating?: number }[],
): CompleteResponse {
  const job = db.prepare('SELECT * FROM job WHERE id = ?').get(jobId) as unknown as JobRow | undefined;
  if (!job) throw new HttpError(404, 'Unknown job');
  if (job.status === 'done') throw new HttpError(409, 'Job already completed');
  if (!Array.isArray(attendance) || !attendance.length) throw new HttpError(400, 'Attendance is empty');
  for (const a of attendance) {
    if (typeof a.hours !== 'number' || a.hours <= 0 || a.hours > 16) throw new HttpError(400, 'Hours must be between 0 and 16');
    if (a.rating !== undefined && !(Number.isInteger(a.rating) && a.rating >= 1 && a.rating <= 5))
      throw new HttpError(400, 'Rating must be a whole number from 1 to 5');
  }

  return tx(db, () => {
    const slips: CompleteResponse['slips'] = [];
    let crew_lead_commission = 0;
    for (const { assignment_id, hours, rating } of attendance) {
      const a = db.prepare(`SELECT a.status, a.worker_id, w.name, w.crew_lead_id, l.commission_pct
                            FROM assignment a JOIN worker w ON w.id = a.worker_id LEFT JOIN crew_lead l ON l.id = w.crew_lead_id
                            WHERE a.id = ? AND a.job_id = ?`).get(assignment_id, jobId) as
        { status: string; worker_id: string; name: string; crew_lead_id: string | null; commission_pct: number | null } | undefined;
      if (!a) throw new HttpError(404, `Assignment ${assignment_id} is not on this job`);
      if (a.status !== 'checked_in') throw new HttpError(409, `${a.name} has not checked in with the OTP`);
      const wage = hours >= 8 ? job.rate : Math.round((job.rate * hours) / 8);
      const slip_no = `SLIP-${randomUUID().slice(0, 8).toUpperCase()}`; // unique across jobs and days
      db.prepare('INSERT INTO workday (id, worker_id, contractor_id, date, hours, verified_by, wage, slip_no, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(randomUUID(), a.worker_id, job.contractor_id, job.date, hours, 'otp+contractor', wage, slip_no, rating ?? null);
      db.prepare("UPDATE assignment SET status = 'paid' WHERE id = ?").run(assignment_id);
      if (a.crew_lead_id && a.commission_pct) {
        // The mukadam's cut comes out of Kal Kaam's fee, never out of the worker's wage.
        const amount = Math.round((wage * a.commission_pct) / 100);
        db.prepare('INSERT INTO payout VALUES (?, ?, ?, ?, ?, ?)').run(randomUUID(), a.crew_lead_id, a.worker_id, jobId, job.date, amount);
        crew_lead_commission += amount;
      }
      slips.push({ slip_no, worker_name: a.name, date: job.date, hours, wage });
    }
    db.prepare("UPDATE job SET status = 'done' WHERE id = ?").run(jobId);
    const released_total = slips.reduce((s, x) => s + x.wage, 0);
    return { released_total, fee_earned: fee(released_total), crew_lead_commission, slips };
  });
}

// Crew guarantee: a worker who accepted but did not check in frees their spot for a standby worker,
// and their show-up rate drops.
export function noShow(db: DatabaseSync, assignmentId: string): NoShowResponse {
  const a = db.prepare(`SELECT a.status, a.worker_id, a.job_id, j.skill, j.rate, j.date FROM assignment a JOIN job j ON j.id = a.job_id
                        WHERE a.id = ?`).get(assignmentId) as
    { status: string; worker_id: string; job_id: string; skill: string; rate: number; date: string } | undefined;
  if (!a) throw new HttpError(404, 'Unknown assignment');
  if (a.status !== 'accepted') throw new HttpError(409, `Only an accepted worker who has not checked in can be replaced (status is ${a.status})`);
  tx(db, () => {
    db.prepare("UPDATE assignment SET status = 'declined', no_show = 1 WHERE id = ?").run(assignmentId);
    db.prepare('UPDATE worker SET showup_rate = ROUND(showup_rate * 0.9, 3) WHERE id = ?').run(a.worker_id);
    db.prepare("UPDATE job SET status = 'open' WHERE id = ? AND status = 'filled'").run(a.job_id);
  });
  const standby = (db.prepare(`
    SELECT COUNT(*) AS n FROM worker w
    WHERE w.min_rate <= ? AND EXISTS (SELECT 1 FROM json_each(w.skills) WHERE value = ?)
      AND w.id NOT IN (SELECT worker_id FROM assignment WHERE job_id = ?)
      AND w.id NOT IN (SELECT a2.worker_id FROM assignment a2 JOIN job j2 ON j2.id = a2.job_id
                       WHERE j2.date = ? AND a2.status NOT IN ('offered','declined'))`)
    .get(a.rate, a.skill, a.job_id, a.date) as { n: number }).n;
  return { freed: true, standby };
}

// Wage register for the labour codes: every verified, paid day on this contractor's jobs.
export function wageRegisterCsv(db: DatabaseSync, contractorId: string): string {
  if (!db.prepare('SELECT 1 FROM contractor WHERE id = ?').get(contractorId)) throw new HttpError(404, 'Unknown contractor');
  const rows = db.prepare(`SELECT d.date, w.name, w.phone, d.hours, d.wage, d.slip_no, d.verified_by
                           FROM workday d JOIN worker w ON w.id = d.worker_id
                           WHERE d.contractor_id = ? ORDER BY d.date, w.name`).all(contractorId) as
    { date: string; name: string; phone: string; hours: number; wage: number; slip_no: string | null; verified_by: string }[];
  const cell = (v: string | number | null) => {
    const t = String(v ?? '');
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const head = 'date,worker_name,worker_phone,hours,wage_inr,slip_no,verified_by';
  const lines = rows.map((r) => [r.date, r.name, r.phone, r.hours, r.wage, r.slip_no, r.verified_by].map(cell).join(','));
  return [head, ...lines].join('\n') + '\n';
}
