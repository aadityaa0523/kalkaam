import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findNumbers, normalize, parseJobs, parseTurn, type Area } from '../server/parse.ts';

const AREAS: Area[] = [
  { id: 'ch-noida-62', name: 'Sector 62 chowk', aliases: ['sector 62', 'सेक्टर 62', 'sec 62'] },
  { id: 'ch-noida-63', name: 'Sector 63 chowk', aliases: ['sector 63', 'सेक्टर 63', 'sec 63'] },
  { id: 'ch-laxmi', name: 'Laxmi Nagar chowk', aliases: ['laxmi nagar', 'lakshmi nagar', 'लक्ष्मी नगर'] },
];
const num = (s: string) => findNumbers(normalize(s).split(' ')).map((n) => n.value);

test('Hindi and Hinglish number words', () => {
  assert.deepEqual(num('saat sau pachaas'), [750]);
  assert.deepEqual(num('साढ़े सात सौ'), [750]);
  assert.deepEqual(num('डेढ़ सौ'), [150]);
  assert.deepEqual(num('paune aath sau'), [775]);
  assert.deepEqual(num('750'), [750]);
  assert.deepEqual(num('७५०'), [750]); // Devanagari digits
  assert.deepEqual(num('৭৫০'), [750]); // Bengali digits
  assert.deepEqual(num('do hazaar paanch sau'), [2500]);
  assert.deepEqual(num('10 helper 2 mistri'), [10, 2]);
});

test('"do" means give unless a unit follows', () => {
  assert.deepEqual(num('kaam do'), []);
  assert.deepEqual(num('do mistri'), [2]);
});

test('worker profile in Devanagari: skill, area, minimum rate', () => {
  const h = parseTurn('मैं मिस्त्री हूँ, सेक्टर 62 के पास, 700 से कम नहीं', AREAS);
  assert.equal(h.skill, 'mistri');
  assert.equal(h.area, 'ch-noida-62');
  assert.equal(h.rate, 700); // the 62 from the area name must not become a rate or number
  assert.equal(h.number, null);
});

test('worker profile in Hinglish with number words', () => {
  const h = parseTurn('helper hoon laxmi nagar, saade paanch sau', AREAS);
  assert.equal(h.skill, 'helper');
  assert.equal(h.area, 'ch-laxmi');
  assert.equal(h.rate, 550);
});

test('intents: yes, no, repeat, paid, not paid', () => {
  assert.equal(parseTurn('हाँ जी', AREAS).intent, 'yes');
  assert.equal(parseTurn('haan pakka', AREAS).intent, 'yes');
  assert.equal(parseTurn('नहीं', AREAS).intent, 'no');
  assert.equal(parseTurn('फिर से बोलो', AREAS).intent, 'repeat');
  assert.equal(parseTurn('हाँ मिल गया', AREAS).intent, 'paid');
  assert.equal(parseTurn('पैसा नहीं मिला', AREAS).intent, 'not_paid');
  assert.equal(parseTurn('হ্যাঁ', AREAS).intent, 'yes');
  assert.equal(parseTurn('না', AREAS).intent, 'no');
});

test('hours at check-in', () => {
  assert.equal(parseTurn('आठ घंटे', AREAS).number, 8);
  assert.equal(parseTurn('8 ghante kiya', AREAS).number, 8);
});

test('noise is marked unsure', () => {
  assert.equal(parseTurn('', AREAS).confidence, 'unsure');
  assert.equal(parseTurn('उम्म', AREAS).confidence, 'unsure');
});

test('contractor requirement in Hinglish', () => {
  const r = parseJobs('Kal 10 helper, 2 mistri, Sector 63, subah 9, helper 550, mistri 750', AREAS, '2026-12-01');
  assert.deepEqual(r.unclear, []);
  assert.deepEqual(
    r.jobs.map((j) => [j.skill, j.count, j.rate, j.chowk, j.date, j.start_time]),
    [
      ['helper', 10, 550, 'ch-noida-63', '2026-12-02', '09:00'],
      ['mistri', 2, 750, 'ch-noida-63', '2026-12-02', '09:00'],
    ],
  );
});

test('contractor requirement in Devanagari with "ka" and o\'clock', () => {
  const r = parseJobs('परसों सेक्टर 62 में 3 पेंटर चाहिए, 8 बजे, पेंटर का 700', AREAS, '2026-12-01');
  assert.deepEqual(r.unclear, []);
  assert.equal(r.jobs.length, 1);
  assert.deepEqual(
    [r.jobs[0].skill, r.jobs[0].count, r.jobs[0].rate, r.jobs[0].date, r.jobs[0].start_time],
    ['painter', 3, 700, '2026-12-03', '08:00'],
  );
});

test('contractor requirement reports what is missing', () => {
  const r = parseJobs('kal 5 helper', AREAS, '2026-12-01');
  assert.deepEqual(r.unclear, ['area', 'rate for helper']);
});
