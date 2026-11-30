import type { DatabaseSync } from 'node:sqlite';

// Sample data only: names, phones and sites are made up for the demo.
const CHOWKS = [
  ['ch-noida-62', 'Sector 62 chowk', 'Noida', 28.6280, 77.3649],
  ['ch-noida-63', 'Sector 63 chowk', 'Noida', 28.6210, 77.3812],
  ['ch-laxmi', 'Laxmi Nagar chowk', 'Delhi', 28.6304, 77.2773],
] as const;

const WORKERS = [
  ['w-ramesh', 'Ramesh Kumar', '+910000000001', 'hi', ['mistri'], 'ch-noida-62', 750, 0.96],
  ['w-sunita', 'Sunita Devi', '+910000000002', 'hi', ['helper'], 'ch-noida-62', 550, 0.92],
  ['w-abdul', 'Abdul Rahman', '+910000000003', 'hi', ['beldar', 'helper'], 'ch-noida-63', 500, 0.88],
  ['w-mithun', 'Mithun Das', '+910000000004', 'bn', ['painter'], 'ch-laxmi', 700, 0.9],
  ['w-pappu', 'Pappu Yadav', '+910000000005', 'hi', ['helper', 'loading'], 'ch-noida-63', 520, 0.85],
] as const;

const CONTRACTORS = [
  ['c-sharma', 'Sharma Builders', '+910000000101', 0.98, 640],
  ['c-gupta', 'Gupta Interiors', '+910000000102', 0.81, 600],
] as const;

export function seed(db: DatabaseSync): void {
  const count = db.prepare('SELECT COUNT(*) AS n FROM worker').get() as { n: number };
  if (count.n > 0) return; // already seeded

  db.exec('BEGIN');
  const ch = db.prepare('INSERT INTO chowk VALUES (?, ?, ?, ?, ?)');
  for (const c of CHOWKS) ch.run(...c);
  const w = db.prepare('INSERT INTO worker VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  for (const [id, name, phone, lang, skills, chowk, rate, showup] of WORKERS)
    w.run(id, name, phone, lang, JSON.stringify(skills), chowk, rate, showup);
  const c = db.prepare('INSERT INTO contractor VALUES (?, ?, ?, ?, ?)');
  for (const row of CONTRACTORS) c.run(...row);

  // Ramesh already has 63 verified days, so the 90-day certificate demo is close.
  const d = db.prepare('INSERT INTO workday VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const start = new Date('2026-08-01');
  for (let i = 0; i < 63; i++) {
    const day = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    d.run(`wd-ramesh-${i}`, 'w-ramesh', i % 3 ? 'c-sharma' : 'c-gupta', day, 8, 'otp+contractor', 750, `SLIP-${1000 + i}`);
  }
  db.exec('COMMIT');
}
