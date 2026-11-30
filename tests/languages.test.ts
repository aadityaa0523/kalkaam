import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES } from '../shared/languages.ts';
import { turn } from '../server/callflow.ts';
import { openDb } from '../server/db.ts';
import { parseTurn } from '../server/parse.ts';
import { ensureDemoJobs, seed } from '../server/seed.ts';

const TODAY = '2026-12-01';
const RAMESH = '+910000000001';

test('supports 30 unique Indian languages and dialects', () => {
  assert.equal(LANGUAGES.length, 30);
  const codes = new Set(LANGUAGES.map((l) => l.code));
  assert.equal(codes.size, 30);
});

test('every one of the 30 languages runs a full call turn without errors', () => {
  const db = openDb();
  seed(db);
  ensureDemoJobs(db, TODAY);
  for (const lang of LANGUAGES) {
    const r = turn(db, { worker_phone: RAMESH, text: '', lang: lang.code }, TODAY);
    assert.equal(r.lang, lang.code);
    assert.equal(r.state, 'confirm_profile');
    assert.ok(r.say.length > 10, `expected non-empty greeting for ${lang.code}`);
  }
});

test('parses regional yes/skill/digit inputs across Indian scripts', () => {
  const areas = [{ id: 'ch-noida-62', name: 'Sector 62 chowk', aliases: ['sector 62', '62', 'सेक्टर 62'] }];
  assert.equal(parseTurn('हो, गवंडी सेक्टर 62', areas).intent, 'yes');
  assert.equal(parseTurn('हो, गवंडी सेक्टर 62', areas).skill, 'mistri');
  assert.equal(parseTurn('అవును మేస్త్రీ', areas).intent, 'yes');
  assert.equal(parseTurn('ஆம் மேஸ்திரி', areas).skill, 'mistri');
  assert.equal(parseTurn('હા કડિયો ૭૫૦', areas).rate, 750);
  assert.equal(parseTurn('ಹೌದು ಮೇಸ್ತ್ರಿ', areas).intent, 'yes');
  assert.equal(parseTurn('ਹਾਂ ਮਿਸਤਰੀ ੭੫੦', areas).rate, 750);
});
