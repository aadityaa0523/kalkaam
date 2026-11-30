import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.ts';
import { seed } from '../server/seed.ts';

test('seed loads sample data once', () => {
  const db = openDb();
  seed(db);
  seed(db); // second call must not duplicate rows
  const n = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
  assert.equal(n('chowk'), 3);
  assert.equal(n('worker'), 5);
  assert.equal(n('contractor'), 2);
  assert.equal(n('workday'), 63);
});

test('a worker cannot log two workdays on the same date', () => {
  const db = openDb();
  seed(db);
  assert.throws(() =>
    db.prepare('INSERT INTO workday VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run('dup', 'w-ramesh', 'c-sharma', '2026-08-01', 8, 'otp+contractor', 750, null),
  );
});
