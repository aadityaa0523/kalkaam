import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.ts';
import { accept, checkin, complete, noShow, postJobs, wageRegisterCsv } from '../server/jobs.ts';
import { offersFor } from '../server/match.ts';
import { seed } from '../server/seed.ts';

const TODAY = '2026-12-01';
const TOMORROW = '2026-12-02';

function setup() {
  const db = openDb();
  seed(db);
  const r = postJobs(db, 'c-sharma', [
    { skill: 'helper', count: 1, rate: 550, chowk: 'ch-noida-62', site: 'Block C', date: TOMORROW, start_time: '09:00' },
  ], TODAY);
  return { db, r, job: r.jobs[0] };
}

test('contractor is charged wages + 12% service fee up front', () => {
  const { r } = setup();
  assert.equal(r.held_amount, 550);
  assert.equal(r.fee_pct, 12);
  assert.equal(r.fee_amount, 66);
  assert.equal(r.total_charged, 616);
});

test('fee follows SERVICE_FEE_PCT, and nonsense values fall back to 12', () => {
  process.env.SERVICE_FEE_PCT = '10';
  try {
    assert.equal(setup().r.fee_amount, 55);
    process.env.SERVICE_FEE_PCT = 'abc';
    assert.equal(setup().r.fee_pct, 12);
  } finally {
    delete process.env.SERVICE_FEE_PCT;
  }
});

test('fee is earned on wages actually released', () => {
  const { db, job } = setup();
  const a = accept(db, job.id, 'w-sunita');
  checkin(db, a.assignment_id, a.otp);
  const done = complete(db, job.id, [{ assignment_id: a.assignment_id, hours: 8 }]);
  assert.equal(done.released_total, 550);
  assert.equal(done.fee_earned, 66);
});

test('no-show frees the spot for a standby worker and lowers the show-up rate', () => {
  const { db, job } = setup();
  const before = (db.prepare("SELECT showup_rate AS r FROM worker WHERE id = 'w-sunita'").get() as { r: number }).r;
  const a = accept(db, job.id, 'w-sunita');
  // job is full: nobody else is offered it
  assert.equal(offersFor(db, 'w-pappu', { skill: 'helper', area: 'ch-noida-63', rate: 500 }, TODAY).length, 0);

  const res = noShow(db, a.assignment_id);
  assert.equal(res.freed, true);
  assert.ok(res.standby >= 1); // Abdul and Pappu are helpers

  const after = (db.prepare("SELECT showup_rate AS r FROM worker WHERE id = 'w-sunita'").get() as { r: number }).r;
  assert.ok(after < before);
  // the spot is open again for a standby worker
  assert.equal(offersFor(db, 'w-pappu', { skill: 'helper', area: 'ch-noida-63', rate: 500 }, TODAY)[0]?.job_id, job.id);
});

test('a worker who already checked in cannot be marked as a no-show', () => {
  const { db, job } = setup();
  const a = accept(db, job.id, 'w-sunita');
  checkin(db, a.assignment_id, a.otp);
  assert.throws(() => noShow(db, a.assignment_id), /Only an accepted worker/);
});

test('wage register lists verified paid days as CSV', () => {
  const { db, job } = setup();
  const a = accept(db, job.id, 'w-sunita');
  checkin(db, a.assignment_id, a.otp);
  complete(db, job.id, [{ assignment_id: a.assignment_id, hours: 8 }]);
  const csv = wageRegisterCsv(db, 'c-sharma');
  const lines = csv.trim().split('\n');
  assert.equal(lines[0], 'date,worker_name,worker_phone,hours,wage_inr,slip_no,verified_by');
  assert.ok(lines.some((l) => l.startsWith(`${TOMORROW},Sunita Devi,`) && l.includes(',550,')));
  assert.throws(() => wageRegisterCsv(db, 'nobody'), /Unknown contractor/);
});
