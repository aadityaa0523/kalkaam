// Contractor analytics and per-job invoices.
import type { DatabaseSync } from 'node:sqlite';
import type { Analytics, Invoice } from '../shared/types.ts';
import { HttpError } from './db.ts';
import { feePct } from './jobs.ts';

export function analytics(db: DatabaseSync, contractorId: string): Analytics {
  if (!db.prepare('SELECT 1 FROM contractor WHERE id = ?').get(contractorId)) throw new HttpError(404, 'Unknown contractor');
  const one = (sql: string) => (db.prepare(sql).get(contractorId) as { n: number | null }).n ?? 0;
  const onJobs = 'FROM assignment a JOIN job j ON j.id = a.job_id WHERE j.contractor_id = ?';
  const checked_in = one(`SELECT COUNT(*) AS n ${onJobs} AND a.status IN ('checked_in','done','paid')`);
  const no_shows = one(`SELECT COUNT(*) AS n ${onJobs} AND a.no_show = 1`);
  // Only days worked on jobs booked through Kal Kaam (not imported history) count as platform activity.
  const onBookedDays = `FROM workday d JOIN assignment a ON a.worker_id = d.worker_id
                        JOIN job j ON j.id = a.job_id AND j.date = d.date WHERE j.contractor_id = ?`;
  const wages_paid = one(`SELECT SUM(d.wage) AS n ${onBookedDays}`);
  const avg = (db.prepare(`SELECT ROUND(AVG(d.rating), 1) AS n ${onBookedDays} AND d.rating IS NOT NULL`).get(contractorId) as { n: number | null }).n;
  const by_site = db.prepare(`SELECT j.site, COUNT(*) AS worker_days, SUM(d.wage) AS wages
                              FROM workday d JOIN assignment a ON a.worker_id = d.worker_id JOIN job j ON j.id = a.job_id AND j.date = d.date
                              WHERE j.contractor_id = ? GROUP BY j.site ORDER BY wages DESC`).all(contractorId) as unknown as Analytics['by_site'];
  return {
    jobs: one('SELECT COUNT(*) AS n FROM job WHERE contractor_id = ?'),
    crew_booked: one(`SELECT COUNT(*) AS n ${onJobs} AND a.status NOT IN ('offered','declined')`) + no_shows,
    checked_in,
    no_shows,
    attendance_rate: checked_in + no_shows ? Math.round((checked_in / (checked_in + no_shows)) * 1000) / 10 : null,
    worker_days: one(`SELECT COUNT(*) AS n ${onBookedDays}`),
    wages_paid,
    fees_paid: Math.round((wages_paid * feePct()) / 100),
    avg_rating: avg,
    by_site,
  };
}

const GST_RATE = 18; // on the service fee only

export function invoice(db: DatabaseSync, jobId: string): Invoice {
  const job = db.prepare(`SELECT j.id, j.site, j.date, j.skill, j.count, j.rate, j.status, c.name AS contractor_name
                          FROM job j JOIN contractor c ON c.id = j.contractor_id WHERE j.id = ?`).get(jobId) as
    { id: string; site: string; date: string; skill: string; count: number; rate: number; status: string; contractor_name: string } | undefined;
  if (!job) throw new HttpError(404, 'Unknown job');

  const final = job.status === 'done';
  const lines: Invoice['lines'] = final
    ? (db.prepare(`SELECT w.name AS label, d.hours AS qty, d.wage AS amount FROM workday d
                   JOIN assignment a ON a.worker_id = d.worker_id AND a.job_id = ? JOIN worker w ON w.id = d.worker_id
                   WHERE d.date = ? ORDER BY w.name`).all(job.id, job.date) as { label: string; qty: number; amount: number }[])
        .map((l) => ({ label: `Wages: ${l.label} (${l.qty} h)`, qty: 1, rate: l.amount, amount: l.amount }))
    : [{ label: `Wages: ${job.skill} × ${job.count}`, qty: job.count, rate: job.rate, amount: job.count * job.rate }];
  const wages = lines.reduce((s, l) => s + l.amount, 0);
  const pct = feePct();
  const service_fee = Math.round((wages * pct) / 100);
  const gst_on_fee = Math.round((service_fee * GST_RATE) / 100);
  lines.push({ label: `Kal Kaam service fee (${pct}%)`, qty: 1, rate: service_fee, amount: service_fee });
  lines.push({ label: `GST ${GST_RATE}% on service fee`, qty: 1, rate: gst_on_fee, amount: gst_on_fee });

  return {
    invoice_no: `KK-${job.date.replaceAll('-', '')}-${job.id.slice(0, 6).toUpperCase()}`,
    kind: final ? 'final' : 'pro_forma',
    date: job.date,
    contractor_name: job.contractor_name,
    site: job.site,
    lines,
    wages,
    service_fee,
    gst_on_fee,
    total: wages + service_fee + gst_on_fee,
    note: 'Sample invoice. Wages are passed through to workers; GST is shown on the service fee only, which assumes '
      + 'pure-agent treatment of wages. Confirm the tax treatment with a chartered accountant before real use.',
  };
}
