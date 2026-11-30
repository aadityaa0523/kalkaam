// The worker's verified work record and the draft 90-day certificate for the welfare board.
import type { DatabaseSync } from 'node:sqlite';
import type { CertificateData, Lang, Skill, WorkerRecord, Workday } from '../shared/types.ts';
import { addDays } from './dates.ts';
import { HttpError } from './db.ts';

export const NEEDED_DAYS = 90;

interface DayRow extends Workday { contractor_id: string }

function daysInYear(db: DatabaseSync, workerId: string, today: string): DayRow[] {
  return db.prepare(`
    SELECT d.date, d.hours, d.wage, d.verified_by, d.contractor_id, c.name AS contractor_name
    FROM workday d JOIN contractor c ON c.id = d.contractor_id
    WHERE d.worker_id = ? AND d.date > ? ORDER BY d.date DESC
  `).all(workerId, addDays(today, -365)) as unknown as DayRow[];
}

export function record(db: DatabaseSync, workerId: string, today: string): WorkerRecord {
  const w = db.prepare('SELECT id, name, phone, lang, skills, showup_rate FROM worker WHERE id = ?').get(workerId) as
    { id: string; name: string; phone: string; lang: Lang; skills: string; showup_rate: number } | undefined;
  if (!w) throw new HttpError(404, 'Unknown worker');
  const days = daysInYear(db, workerId, today);
  const by = new Map<string, { contractor_id: string; name: string; days: number }>();
  for (const d of days) {
    const e = by.get(d.contractor_id) ?? { contractor_id: d.contractor_id, name: d.contractor_name, days: 0 };
    e.days++;
    by.set(d.contractor_id, e);
  }
  return {
    worker: { ...w, skills: JSON.parse(w.skills) as Skill[] },
    verified_days_12m: days.length,
    needed_days: NEEDED_DAYS,
    certificate_ready: days.length >= NEEDED_DAYS,
    days: days.map(({ contractor_id: _, ...d }) => d),
    by_contractor: [...by.values()].sort((a, b) => b.days - a.days),
  };
}

export function certificate(db: DatabaseSync, workerId: string, today: string): CertificateData {
  const r = record(db, workerId, today);
  if (!r.certificate_ready) throw new HttpError(409, `Needs ${NEEDED_DAYS} verified days, has ${r.verified_days_12m}`);
  const days = daysInYear(db, workerId, today);
  const per = new Map<string, { contractor_name: string; from: string; to: string; days: number }>();
  for (const d of days) {
    const e = per.get(d.contractor_id) ?? { contractor_name: d.contractor_name, from: d.date, to: d.date, days: 0 };
    if (d.date < e.from) e.from = d.date;
    if (d.date > e.to) e.to = d.date;
    e.days++;
    per.set(d.contractor_id, e);
  }
  return {
    worker_name: r.worker.name,
    worker_phone: r.worker.phone,
    period_from: days[days.length - 1].date,
    period_to: days[0].date,
    total_days: days.length,
    entries: [...per.values()],
    status: 'draft_unsigned',
    note: 'Draft built from OTP-verified, contractor-confirmed work days. It must be signed by an employer, an authorised union or the board. Check your state board\'s rules.',
  };
}
