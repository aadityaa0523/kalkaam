import type { DatabaseSync } from 'node:sqlite';
import { addDays } from './dates.ts';
import { tx } from './db.ts';

// Sample data only: names, phones and sites are made up for the demo.
const CHOWKS = [
  ['ch-noida-62', 'Sector 62 chowk', 'Noida', 28.6280, 77.3649, ['sector 62', 'सेक्टर 62', 'sec 62', 'सेक्टर बासठ']],
  ['ch-noida-63', 'Sector 63 chowk', 'Noida', 28.6210, 77.3812, ['sector 63', 'सेक्टर 63', 'sec 63', 'सेक्टर तिरसठ']],
  ['ch-laxmi', 'Laxmi Nagar chowk', 'Delhi', 28.6304, 77.2773, ['laxmi nagar', 'lakshmi nagar', 'लक्ष्मी नगर', 'লক্ষ্মী নগর']],
] as const;

const WORKERS = [
  ['w-ramesh', 'Ramesh Kumar', '+910000000001', 'hi', ['mistri'], 'ch-noida-62', 750, 0.96],
  ['w-sunita', 'Sunita Devi', '+910000000002', 'hi', ['helper'], 'ch-noida-62', 550, 0.92],
  ['w-abdul', 'Abdul Rahman', '+910000000003', 'hi', ['beldar', 'helper'], 'ch-noida-63', 500, 0.88],
  ['w-mithun', 'Mithun Das', '+910000000004', 'bn', ['painter'], 'ch-laxmi', 700, 0.9],
  ['w-pappu', 'Pappu Yadav', '+910000000005', 'hi', ['helper', 'loading'], 'ch-noida-63', 520, 0.85],
  ['w-suresh', 'Suresh Pal', '+910000000006', 'hi', ['mistri'], 'ch-noida-63', 720, 0.93], // standby mason
] as const;

// Mukadams who bring their own crews; they earn a commission out of Kal Kaam's fee.
const CREW_LEADS = [
  ['l-raju', 'Raju Mukadam', '+910000000201', 'ch-noida-63', 2, ['w-abdul', 'w-pappu', 'w-suresh']],
  ['l-salim', 'Salim Mukadam', '+910000000202', 'ch-laxmi', 2, ['w-mithun']],
] as const;

const CONTRACTORS = [
  ['c-sharma', 'Sharma Builders', '+910000000101', 0.98, 640],
  ['c-gupta', 'Gupta Interiors', '+910000000102', 0.81, 600],
] as const;

// Ramesh has 89 verified days, so finishing one demo job takes him to 90 and unlocks the certificate.
export const RAMESH_SEED_DAYS = 89;

export function seed(db: DatabaseSync): void {
  const count = db.prepare('SELECT COUNT(*) AS n FROM worker').get() as { n: number };
  if (count.n > 0) return; // already seeded

  tx(db, () => {
    const ch = db.prepare('INSERT INTO chowk VALUES (?, ?, ?, ?, ?, ?)');
    for (const [id, name, city, lat, lng, aliases] of CHOWKS) ch.run(id, name, city, lat, lng, JSON.stringify(aliases));
    const w = db.prepare('INSERT INTO worker (id, name, phone, lang, skills, home_chowk, min_rate, showup_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const [id, name, phone, lang, skills, chowk, rate, showup] of WORKERS)
      w.run(id, name, phone, lang, JSON.stringify(skills), chowk, rate, showup);
    const cl = db.prepare('INSERT INTO crew_lead VALUES (?, ?, ?, ?, ?)');
    const link = db.prepare('UPDATE worker SET crew_lead_id = ?, id_checked = 1 WHERE id = ?');
    for (const [id, name, phone, chowk, pct, crew] of CREW_LEADS) {
      cl.run(id, name, phone, chowk, pct);
      for (const w of crew) link.run(id, w);
    }
    const c = db.prepare('INSERT INTO contractor VALUES (?, ?, ?, ?, ?)');
    for (const row of CONTRACTORS) c.run(...row);

    const d = db.prepare('INSERT INTO workday (id, worker_id, contractor_id, date, hours, verified_by, wage, slip_no) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (let i = 0; i < RAMESH_SEED_DAYS; i++)
      d.run(`wd-ramesh-${i}`, 'w-ramesh', i % 3 ? 'c-sharma' : 'c-gupta', addDays('2026-06-01', i), 8, 'otp+contractor', 750, `SLIP-${1000 + i}`);
  });
}

// Puts the sample data back to its starting state (Ramesh at 89 days, fresh jobs) for repeat demos.
export function resetDemo(db: DatabaseSync, today: string): void {
  tx(db, () => {
    for (const t of ['payout', 'assignment', 'workday', 'job', 'worker', 'crew_lead', 'contractor', 'chowk']) db.exec(`DELETE FROM ${t}`);
  });
  seed(db);
  ensureDemoJobs(db, today);
}

// Keeps the demo working on any day: if no open jobs from today onwards, post tomorrow's sample jobs.
export function ensureDemoJobs(db: DatabaseSync, today: string): void {
  const open = db.prepare("SELECT COUNT(*) AS n FROM job WHERE status = 'open' AND date >= ?").get(today) as { n: number };
  if (open.n > 0) return;
  const date = addDays(today, 1);
  const j = db.prepare('INSERT INTO job VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  tx(db, () => {
    j.run(`job-${date}-1`, 'c-sharma', 'Sharma ji site, Block C', 'ch-noida-63', date, '09:00', 'mistri', 2, 750, 'open');
    j.run(`job-${date}-2`, 'c-sharma', 'Sharma ji site, Block C', 'ch-noida-63', date, '09:00', 'helper', 10, 550, 'open');
    j.run(`job-${date}-3`, 'c-gupta', 'Gupta ji flat, Laxmi Nagar', 'ch-laxmi', date, '10:00', 'painter', 3, 700, 'open');
  });
}
