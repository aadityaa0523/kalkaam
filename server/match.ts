import type { DatabaseSync } from 'node:sqlite';
import type { JobOffer, Skill } from '../shared/types.ts';
import type { Area } from './parse.ts';

interface ChowkRow { id: string; name: string; lat: number; lng: number; aliases: string }

export function areas(db: DatabaseSync): Area[] {
  return (db.prepare('SELECT id, name, aliases FROM chowk').all() as unknown as ChowkRow[])
    .map((c) => ({ id: c.id, name: c.name, aliases: JSON.parse(c.aliases) as string[] }));
}

function km(a: ChowkRow, b: ChowkRow): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

interface OpenJob {
  id: string; site: string; chowk: string; chowk_name: string; date: string; start_time: string;
  skill: string; count: number; rate: number; contractor_name: string; paid_on_time_rate: number; taken: number;
}

export interface Profile { skill: Skill; area: string; rate: number }

// Jobs a worker can be offered, best first: matching skill, never below their minimum rate,
// not already full, not declined, and not clashing with a job they already accepted that day.
export function offersFor(db: DatabaseSync, workerId: string, profile: Profile, today: string, skip: string[] = []): JobOffer[] {
  const chowks = new Map((db.prepare('SELECT * FROM chowk').all() as unknown as ChowkRow[]).map((c) => [c.id, c]));
  const home = chowks.get(profile.area);
  const jobs = db.prepare(`
    SELECT j.id, j.site, j.chowk, ch.name AS chowk_name, j.date, j.start_time, j.skill, j.count, j.rate,
           c.name AS contractor_name, c.paid_on_time_rate,
           (SELECT COUNT(*) FROM assignment a WHERE a.job_id = j.id AND a.status NOT IN ('offered','declined')) AS taken
    FROM job j JOIN contractor c ON c.id = j.contractor_id JOIN chowk ch ON ch.id = j.chowk
    WHERE j.status = 'open' AND j.date >= ? AND j.skill = ? AND j.rate >= ?
      AND j.id NOT IN (SELECT job_id FROM assignment WHERE worker_id = ?)
      AND j.date NOT IN (SELECT jj.date FROM assignment a JOIN job jj ON jj.id = a.job_id
                         WHERE a.worker_id = ? AND a.status NOT IN ('offered','declined'))
  `).all(today, profile.skill, profile.rate, workerId, workerId) as unknown as OpenJob[];

  const dist = (j: OpenJob) => (home && chowks.get(j.chowk) ? km(home, chowks.get(j.chowk)!) : 999);
  return jobs
    .filter((j) => j.taken < j.count && !skip.includes(j.id))
    .sort((a, b) => dist(a) - dist(b) || b.rate - a.rate)
    .map((j) => ({
      assignment_id: '', job_id: j.id, site: j.site, chowk_name: j.chowk_name, date: j.date,
      start_time: j.start_time, rate: j.rate, contractor_name: j.contractor_name,
      contractor_paid_on_time: j.paid_on_time_rate, wages_held: true,
    }));
}
