import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.ts';
import { accept, checkin, complete, postJobs } from '../server/jobs.ts';
import { offersFor } from '../server/match.ts';
import { seed } from '../server/seed.ts';

const TODAY = '2026-12-01';
const TOMORROW = '2026-12-02';

function setup() {
  const db = openDb();
  seed(db);
  const { jobs } = postJobs(db, 'c-sharma', [
    { skill: 'mistri', count: 1, rate: 700, chowk: 'ch-laxmi', site: 'Far site', date: TOMORROW, start_time: '09:00' },
    { skill: 'mistri', count: 1, rate: 700, chowk: 'ch-noida-63', site: 'Near site', date: TOMORROW, start_time: '09:00' },
    { skill: 'mistri', count: 1, rate: 900, chowk: 'ch-noida-63', site: 'Near rich site', date: TOMORROW, start_time: '09:00' },
    { skill: 'helper', count: 3, rate: 550, chowk: 'ch-noida-62', site: 'Helper site', date: TOMORROW, start_time: '09:00' },
  ], TODAY);
  return { db, jobs };
}

test('offers never go below the worker minimum, and skill must match', () => {
  const { db } = setup();
  const offers = offersFor(db, 'w-ramesh', { skill: 'mistri', area: 'ch-noida-62', rate: 800 }, TODAY);
  assert.deepEqual(offers.map((o) => o.site), ['Near rich site']);
});

test('nearer jobs first, then higher rate', () => {
  const { db } = setup();
  const offers = offersFor(db, 'w-ramesh', { skill: 'mistri', area: 'ch-noida-62', rate: 600 }, TODAY);
  assert.deepEqual(offers.map((o) => o.site), ['Near rich site', 'Near site', 'Far site']);
});

test('after accepting one job, no second job is offered on the same day', () => {
  const { db, jobs } = setup();
  accept(db, jobs[2].id, 'w-ramesh');
  const offers = offersFor(db, 'w-ramesh', { skill: 'mistri', area: 'ch-noida-62', rate: 600 }, TODAY);
  assert.deepEqual(offers, []);
});

test('a full job is not offered and cannot be accepted', () => {
  const { db, jobs } = setup();
  accept(db, jobs[1].id, 'w-ramesh');
  assert.throws(() => accept(db, jobs[1].id, 'w-sunita'), /full/);
});

test('wages are released only after OTP check-in, and a short day is paid pro rata', () => {
  const { db, jobs } = setup();
  const helperJob = jobs[3];
  const a = accept(db, helperJob.id, 'w-sunita');
  assert.throws(() => complete(db, helperJob.id, [{ assignment_id: a.assignment_id, hours: 8 }]), /not checked in/);
  assert.throws(() => checkin(db, a.assignment_id, '0000' === a.otp ? '1111' : '0000'), /Wrong OTP/);
  checkin(db, a.assignment_id, a.otp);
  const r = complete(db, helperJob.id, [{ assignment_id: a.assignment_id, hours: 4 }]);
  assert.equal(r.released_total, 275);
  assert.equal(r.slips[0].worker_name, 'Sunita Devi');
  assert.match(r.slips[0].slip_no, /^SLIP-[0-9A-F]{8}$/);
});
