import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.ts';
import { ensureDemoJobs, seed } from '../server/seed.ts';
import { answer, twilioSignature, twiml, validSignature } from '../server/telephony.ts';

const TODAY = '2026-12-01';
const BASE = 'https://kalkaam.example';

test('signature: valid passes, tampered params or missing header fail', () => {
  const url = `${BASE}/twilio/turn?sid=abc&as=%2B910000000001`;
  const params = { CallSid: 'CA123', SpeechResult: 'हाँ जी', Confidence: '0.9' };
  const sig = twilioSignature(url, params, 'secret');
  assert.equal(validSignature(url, params, sig, 'secret'), true);
  assert.equal(validSignature(url, { ...params, SpeechResult: 'नहीं' }, sig, 'secret'), false);
  assert.equal(validSignature(url, params, sig, 'other-token'), false);
  assert.equal(validSignature(url, params, undefined, 'secret'), false);
});

test('twiml: speaks inside a speech Gather in Hindi, and escapes text', () => {
  const x = twiml({ session_id: 's1', say: 'A & B <test>', lang: 'hi', state: 'offer', done: false }, `${BASE}/twilio/turn?sid=s1&as=x`);
  assert.match(x, /<Gather input="speech" language="hi-IN"/);
  assert.match(x, /voice="Google.hi-IN-Wavenet-A"/);
  assert.match(x, /A &amp; B &lt;test&gt;/);
  assert.match(x, /action="https:\/\/kalkaam.example\/twilio\/turn\?sid=s1&amp;as=x"/);
});

test('twiml: hangs up when the call is done', () => {
  const x = twiml({ session_id: 's1', say: 'धन्यवाद', lang: 'hi', state: 'end', done: true }, '');
  assert.match(x, /<\/Say><Hangup\/>/);
  assert.doesNotMatch(x, /Gather/);
});

test('a phone call runs the same flow: greet, then the offer', () => {
  const db = openDb();
  seed(db);
  ensureDemoJobs(db, TODAY);
  const first = answer(db, BASE, '+910000000001', undefined, '', TODAY);
  assert.match(first, /मिस्त्री/);
  const sid = /sid=([^&]+)&amp;/.exec(first)![1];
  const second = answer(db, BASE, '+910000000001', decodeURIComponent(sid), 'हाँ जी', TODAY);
  assert.match(second, /Sharma Builders/);
});

test('an unregistered caller is treated as the demo worker', () => {
  const db = openDb();
  seed(db);
  ensureDemoJobs(db, TODAY);
  process.env.DEMO_WORKER_PHONE = '+910000000001';
  try {
    const x = answer(db, BASE, '+919812345678', undefined, '', TODAY);
    assert.match(x, /Ramesh/);
    assert.match(x, /as=%2B910000000001/);
  } finally {
    delete process.env.DEMO_WORKER_PHONE;
  }
});
