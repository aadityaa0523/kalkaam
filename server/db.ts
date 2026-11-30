import { DatabaseSync } from 'node:sqlite';

// Tables follow the data model in KALKAAM_BUILD_PLAN.md. JSON arrays are stored as TEXT.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS chowk (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL,
  aliases TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS worker (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, lang TEXT NOT NULL,
  skills TEXT NOT NULL, home_chowk TEXT NOT NULL REFERENCES chowk(id),
  min_rate INTEGER NOT NULL, showup_rate REAL NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS contractor (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
  paid_on_time_rate REAL NOT NULL DEFAULT 1, avg_rate INTEGER
);
CREATE TABLE IF NOT EXISTS job (
  id TEXT PRIMARY KEY, contractor_id TEXT NOT NULL REFERENCES contractor(id),
  site TEXT NOT NULL, chowk TEXT NOT NULL REFERENCES chowk(id), date TEXT NOT NULL,
  start_time TEXT NOT NULL DEFAULT '09:00',
  skill TEXT NOT NULL, count INTEGER NOT NULL, rate INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','filled','done'))
);
CREATE TABLE IF NOT EXISTS assignment (
  id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES job(id), worker_id TEXT NOT NULL REFERENCES worker(id),
  status TEXT NOT NULL CHECK (status IN ('offered','accepted','declined','checked_in','done','paid')),
  otp TEXT, reported_hours REAL, complaint INTEGER NOT NULL DEFAULT 0,
  UNIQUE (job_id, worker_id)
);
CREATE TABLE IF NOT EXISTS crew_lead (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
  chowk TEXT NOT NULL REFERENCES chowk(id), commission_pct REAL NOT NULL DEFAULT 2
);
CREATE TABLE IF NOT EXISTS payout (
  id TEXT PRIMARY KEY, crew_lead_id TEXT NOT NULL REFERENCES crew_lead(id), worker_id TEXT NOT NULL REFERENCES worker(id),
  job_id TEXT NOT NULL REFERENCES job(id), date TEXT NOT NULL, amount INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workday (
  id TEXT PRIMARY KEY, worker_id TEXT NOT NULL REFERENCES worker(id),
  contractor_id TEXT NOT NULL REFERENCES contractor(id), date TEXT NOT NULL,
  hours REAL NOT NULL, verified_by TEXT NOT NULL, wage INTEGER NOT NULL, slip_no TEXT,
  UNIQUE (worker_id, date)
);
CREATE TABLE IF NOT EXISTS inquiry (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('company','service_provider','worker','partnership','other')),
  trade TEXT NOT NULL DEFAULT '', headcount INTEGER, city TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);
`;

export function openDb(path = ':memory:'): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  // Additive migrations for databases created by earlier versions.
  const addColumn = (table: string, column: string, def: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
  };
  addColumn('assignment', 'no_show', 'INTEGER NOT NULL DEFAULT 0');
  addColumn('worker', 'crew_lead_id', 'TEXT REFERENCES crew_lead(id)');
  addColumn('worker', 'id_checked', 'INTEGER NOT NULL DEFAULT 0'); // crew lead saw an ID; the number is never stored
  addColumn('workday', 'rating', 'INTEGER'); // site supervisor's 1-5 quality rating
  return db;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Runs fn inside one transaction; rolls back on any error so no half-written jobs or wages remain.
export function tx<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
