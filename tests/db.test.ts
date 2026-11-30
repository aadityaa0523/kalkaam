import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.ts';
import { ensureDemoJobs, RAMESH_SEED_DAYS, resetDemo, seed } from '../server/seed.ts';

test('seed loads sample data once', () => {
  const db = openDb();
  seed(db);
  seed(db); // second call must not duplicate rows
  const n = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
  assert.equal(n('chowk'), 3);
  assert.equal(n('worker'), 6);
  assert.equal(n('contractor'), 2);
  assert.equal(n('workday'), RAMESH_SEED_DAYS);
});

test('a worker cannot log two workdays on the same date', () => {
  const db = openDb();
  seed(db);
  assert.throws(() =>
    db.prepare('INSERT INTO workday (id, worker_id, contractor_id, date, hours, verified_by, wage, slip_no) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run('dup', 'w-ramesh', 'c-sharma', '2026-06-01', 8, 'otp+contractor', 750, null),
  );
});

test('demo jobs are added only when none are open', () => {
  const db = openDb();
  seed(db);
  ensureDemoJobs(db, '2026-12-01');
  ensureDemoJobs(db, '2026-12-01');
  const n = (db.prepare('SELECT COUNT(*) AS n FROM job').get() as { n: number }).n;
  assert.equal(n, 3);
});

test('demo reset puts Ramesh back at 89 days with fresh jobs', () => {
  const db = openDb();
  seed(db);
  ensureDemoJobs(db, '2026-12-01');
  db.prepare("INSERT INTO workday (id, worker_id, contractor_id, date, hours, verified_by, wage, slip_no) VALUES ('x', 'w-ramesh', 'c-sharma', '2026-12-02', 8, 'otp+contractor', 750, null)").run();
  resetDemo(db, '2026-12-01');
  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  assert.equal(n("SELECT COUNT(*) AS n FROM workday WHERE worker_id = 'w-ramesh'"), RAMESH_SEED_DAYS);
  assert.equal(n("SELECT COUNT(*) AS n FROM job WHERE status = 'open'"), 3);
});
