import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillCrew, leadView, listLeads, registerWorker } from '../server/crew.ts';
import { openDb } from '../server/db.ts';
import { checkin, complete, noShow, postJobs } from '../server/jobs.ts';
import { parseJobs } from '../server/parse.ts';
import { areas } from '../server/match.ts';
import { analytics, invoice } from '../server/reports.ts';
import { resetDemo, seed } from '../server/seed.ts';

const TODAY = '2026-12-01';
const TOMORROW = '2026-12-02';

function setup() {
  const db = openDb();
  seed(db);
  const { jobs } = postJobs(db, 'c-sharma', [
    { skill: 'helper', count: 2, rate: 550, chowk: 'ch-noida-63', site: 'Tower B', date: TOMORROW, start_time: '09:00' },
  ], TODAY);
  return { db, job: jobs[0] };
}

test('crew lead sees their crew and open requests their crew can fill', () => {
  const { db, job } = setup();
  assert.deepEqual(listLeads(db).map((l) => l.id), ['l-raju', 'l-salim']);
  const v = leadView(db, 'l-raju', TODAY);
  assert.deepEqual(v.workers.map((w) => w.name).sort(), ['Abdul Rahman', 'Pappu Yadav', 'Suresh Pal']);
  assert.ok(v.workers.every((w) => w.id_checked));
  assert.ok(v.requests.some((r) => r.job_id === job.id && r.spots_left === 2));
  // Salim's crew is a painter, so a helper job is not offered to him
  assert.ok(!leadView(db, 'l-salim', TODAY).requests.some((r) => r.job_id === job.id));
});

test('crew lead fills a crew; each worker gets a check-in code', () => {
  const { db, job } = setup();
  const r = fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-abdul', 'w-pappu'] });
  assert.equal(r.filled.length, 2);
  assert.ok(r.filled.every((f) => /^\d{4}$/.test(f.otp)));
  assert.equal(leadView(db, 'l-raju', TODAY).requests.some((x) => x.job_id === job.id), false); // now full
});

test('crew lead cannot book someone else\'s worker, overbook, or book the wrong trade', () => {
  const { db, job } = setup();
  assert.throws(() => fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-sunita'] }), /your own crew/);
  assert.throws(() => fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-suresh'] }), /not a helper/);
  assert.throws(() => fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: [] }), /at least one/);
  fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-abdul', 'w-pappu'] });
  const w = registerWorker(db, 'l-raju', { name: 'Naya Helper', phone: '+910000000301', skills: ['helper'], min_rate: 500 });
  assert.throws(() => fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: [w.id] }), /no longer open|spot/);
});

test('registering a worker validates input and never stores ID numbers', () => {
  const { db } = setup();
  const w = registerWorker(db, 'l-raju', { name: 'Kallu', phone: '+91 98765 43210', skills: ['carpenter'], min_rate: 650, id_checked: true });
  assert.equal(w.phone, '+919876543210');
  assert.equal(w.id_checked, true);
  assert.throws(() => registerWorker(db, 'l-raju', { name: 'X', phone: '12345', skills: ['helper'], min_rate: 500 }), /Indian mobile/);
  assert.throws(() => registerWorker(db, 'l-raju', { name: 'X', phone: '+919876543211', skills: ['pilot'], min_rate: 500 }), /valid skill/);
  assert.throws(() => registerWorker(db, 'l-raju', { name: 'Y', phone: '+919876543210', skills: ['helper'], min_rate: 500 }), /already registered/);
  const cols = (db.prepare('PRAGMA table_info(worker)').all() as { name: string }[]).map((c) => c.name);
  assert.ok(!cols.some((c) => /aadhaar|pan/i.test(c)));
});

test('paid day: supervisor rating stored, crew lead earns 2% out of the fee', () => {
  const { db, job } = setup();
  const r = fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-abdul', 'w-pappu'] });
  const asg = (id: string) => (db.prepare('SELECT id, otp FROM assignment WHERE job_id = ? AND worker_id = ?').get(job.id, id) as { id: string; otp: string });
  for (const f of r.filled) checkin(db, asg(f.worker_id).id, asg(f.worker_id).otp);
  const done = complete(db, job.id, [
    { assignment_id: asg('w-abdul').id, hours: 8, rating: 5 },
    { assignment_id: asg('w-pappu').id, hours: 8, rating: 4 },
  ]);
  assert.equal(done.released_total, 1100);
  assert.equal(done.fee_earned, 132);
  assert.equal(done.crew_lead_commission, 22);
  const v = leadView(db, 'l-raju', TODAY);
  assert.equal(v.earnings_total, 22);
  assert.equal(v.workers.find((w) => w.id === 'w-abdul')!.avg_rating, 5);
  assert.throws(() => complete(db, job.id, [{ assignment_id: 'x', hours: 8, rating: 9 }]), /already completed|Rating/);
});

test('analytics: attendance, no-shows, wages, fees, rating, by site', () => {
  const { db, job } = setup();
  fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-abdul', 'w-pappu'] });
  const asg = (id: string) => (db.prepare('SELECT id, otp FROM assignment WHERE job_id = ? AND worker_id = ?').get(job.id, id) as { id: string; otp: string });
  checkin(db, asg('w-abdul').id, asg('w-abdul').otp);
  noShow(db, asg('w-pappu').id);
  complete(db, job.id, [{ assignment_id: asg('w-abdul').id, hours: 8, rating: 4 }]);
  const a = analytics(db, 'c-sharma');
  assert.equal(a.no_shows, 1);
  assert.equal(a.checked_in, 1);
  assert.equal(a.attendance_rate, 50);
  assert.ok(a.by_site.some((s) => s.site === 'Tower B' && s.wages === 550));
  assert.equal(a.avg_rating, 4);
  // seeded history (Ramesh's 59 days with Sharma) is not booked work, so it is not counted
  assert.equal(a.worker_days, 1);
  assert.equal(a.wages_paid, 550);
  assert.equal(a.fees_paid, 66);
});

test('invoice: pro-forma before, final after; GST on the fee only', () => {
  const { db, job } = setup();
  const pro = invoice(db, job.id);
  assert.equal(pro.kind, 'pro_forma');
  assert.equal(pro.wages, 1100);
  assert.equal(pro.service_fee, 132);
  assert.equal(pro.gst_on_fee, 24);
  assert.equal(pro.total, 1256);
  fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-abdul'] });
  const a = db.prepare("SELECT id, otp FROM assignment WHERE job_id = ? AND worker_id = 'w-abdul'").get(job.id) as { id: string; otp: string };
  checkin(db, a.id, a.otp);
  complete(db, job.id, [{ assignment_id: a.id, hours: 8 }]);
  const fin = invoice(db, job.id);
  assert.equal(fin.kind, 'final');
  assert.equal(fin.wages, 550);
  assert.match(fin.lines[0].label, /Abdul Rahman/);
});

test('new trades are understood by voice', () => {
  const r = parseJobs('कल सेक्टर 63 में 2 बढ़ई और 1 वेल्डर, बढ़ई का 800, वेल्डर का 900', areas(seedDb()), TODAY);
  assert.deepEqual(r.jobs.map((j) => [j.skill, j.count, j.rate]), [['carpenter', 2, 800], ['welder', 1, 900]]);
});

test('reset clears crew-lead payouts too', () => {
  const { db, job } = setup();
  fillCrew(db, 'l-raju', { job_id: job.id, worker_ids: ['w-abdul'] });
  resetDemo(db, TODAY);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM payout').get() as { n: number }).n, 0);
  assert.equal(leadView(db, 'l-raju', TODAY).workers.length, 3);
});

function seedDb() {
  const db = openDb();
  seed(db);
  return db;
}
