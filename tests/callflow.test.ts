import { test } from 'node:test';
import assert from 'node:assert/strict';
import { turn } from '../server/callflow.ts';
import { openDb } from '../server/db.ts';
import { checkin, complete, listJobs } from '../server/jobs.ts';
import { ensureDemoJobs, seed } from '../server/seed.ts';
import { certificate, record } from '../server/workdays.ts';

const TODAY = '2026-12-01';
const RAMESH = '+910000000001';

function setup() {
  const db = openDb();
  seed(db);
  ensureDemoJobs(db, TODAY);
  return db;
}

test('the full Kal Kaam loop: call → job → OTP → wages → 90 days → certificate', () => {
  const db = setup();
  const say = (session_id: string | undefined, text: string) => turn(db, { session_id, worker_phone: RAMESH, text }, TODAY);

  // 1. Ramesh calls: his profile is read back.
  const r1 = say(undefined, '');
  assert.equal(r1.state, 'confirm_profile');
  assert.match(r1.say, /रमेश|Ramesh/);
  assert.match(r1.say, /मिस्त्री/);

  // 2. "हाँ" → offered the 750 mistri job at Sharma Builders.
  const r2 = say(r1.session_id, 'हाँ जी');
  assert.equal(r2.state, 'offer');
  assert.equal(r2.offer?.rate, 750);
  assert.equal(r2.offer?.contractor_name, 'Sharma Builders');
  assert.match(r2.say, /98 प्रतिशत/); // contractor's paid-on-time score is read out
  assert.match(r2.say, /कल 9 बजे/); // time is spoken naturally, not "09:00"

  // 3. "हाँ पक्का" → confirmed, OTP given, call ends.
  const r3 = say(r2.session_id, 'हाँ पक्का');
  assert.equal(r3.state, 'end');
  assert.equal(r3.done, true);
  assert.match(r3.otp!, /^\d{4}$/);

  // 4. Contractor checks him in with the OTP and confirms 8 hours.
  const job = listJobs(db, 'c-sharma').find((j) => j.id === r3.offer!.job_id)!;
  const assignment = job.assignments.find((a) => a.worker_id === 'w-ramesh')!;
  checkin(db, assignment.id, r3.otp!);
  const paid = complete(db, job.id, [{ assignment_id: assignment.id, hours: 8 }]);
  assert.equal(paid.released_total, 750);

  // 5. That was his 90th verified day: the certificate unlocks.
  const rec = record(db, 'w-ramesh', TODAY);
  assert.equal(rec.verified_days_12m, 90);
  assert.equal(rec.certificate_ready, true);
  assert.equal(certificate(db, 'w-ramesh', TODAY).total_days, 90);

  // 6. Next call: end-of-day check-in, hours, and he hears that the certificate is ready.
  const c1 = say(undefined, '');
  assert.equal(c1.state, 'checkin');
  const c2 = say(c1.session_id, 'हाँ हुआ');
  assert.match(c2.say, /घंटे/);
  const c3 = say(c2.session_id, 'आठ घंटे');
  assert.equal(c3.done, true);
  assert.match(c3.say, /750/);
  assert.match(c3.say, /90 दिन/);
});

test('unclear speech is asked again, never guessed', () => {
  const db = setup();
  const r1 = turn(db, { worker_phone: RAMESH, text: '' }, TODAY);
  const r2 = turn(db, { session_id: r1.session_id, worker_phone: RAMESH, text: 'उम्म' }, TODAY);
  assert.equal(r2.state, 'confirm_profile');
  assert.match(r2.say, /समझ नहीं आया/);
});

test('saying no to a job offers the next one, then ends politely', () => {
  const db = setup();
  const say = (id: string | undefined, text: string) => turn(db, { session_id: id, worker_phone: '+910000000002', text }, TODAY);
  const r1 = say(undefined, '');
  const r2 = say(r1.session_id, 'haan');
  assert.equal(r2.state, 'offer'); // Sunita: helper job
  const r3 = say(r2.session_id, 'nahi');
  assert.equal(r3.done, true); // only one helper job in the demo data
  assert.match(r3.say, /काम नहीं मिला/);
});

test('a worker can change their profile by voice', () => {
  const db = setup();
  const say = (id: string | undefined, text: string) => turn(db, { session_id: id, worker_phone: RAMESH, text }, TODAY);
  const r1 = say(undefined, '');
  const r2 = say(r1.session_id, 'नहीं');
  assert.equal(r2.state, 'ask_profile');
  const r3 = say(r2.session_id, 'हेल्पर हूँ, सेक्टर 63, 500 रुपये');
  assert.equal(r3.state, 'confirm_profile');
  assert.match(r3.say, /हेल्पर/);
  const r4 = say(r3.session_id, 'हाँ');
  assert.equal(r4.offer?.site, 'Sharma ji site, Block C');
  assert.equal(r4.offer?.rate, 550);
});

test('Bengali worker hears Bengali', () => {
  const db = setup();
  const r1 = turn(db, { worker_phone: '+910000000004', text: '' }, TODAY);
  assert.equal(r1.lang, 'bn');
  assert.match(r1.say, /নমস্কার/);
  const r2 = turn(db, { session_id: r1.session_id, worker_phone: '+910000000004', text: 'হ্যাঁ' }, TODAY);
  assert.equal(r2.offer?.contractor_name, 'Gupta Interiors');
});

test('unknown number ends the call', () => {
  const db = setup();
  const r = turn(db, { worker_phone: '+910000000999', text: '' }, TODAY);
  assert.equal(r.done, true);
});
