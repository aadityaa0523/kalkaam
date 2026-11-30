import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSupportedLang } from '../shared/languages.ts';
import { turn } from './callflow.ts';
import { today } from './dates.ts';
import { HttpError, openDb } from './db.ts';
import { checkin, complete, listJobs, noShow, postJobs, wageRegisterCsv } from './jobs.ts';
import { fillCrew, leadView, listLeads, registerWorker } from './crew.ts';
import { analytics, invoice } from './reports.ts';
import { areas } from './match.ts';
import { parseJobs } from './parse.ts';
import { ensureDemoJobs, resetDemo, seed } from './seed.ts';
import { phoneRouter } from './telephony.ts';
import { certificate, record } from './workdays.ts';

const PORT = Number(process.env.PORT ?? 3000);
const DB_PATH = process.env.DB_PATH ?? fileURLToPath(new URL('../data/kalkaam.db', import.meta.url));

mkdirSync(dirname(DB_PATH), { recursive: true });
const db = openDb(DB_PATH);
seed(db);
ensureDemoJobs(db, today());

// Optional upgrades. The app must run without any of them (Round 2 rule).
const keys = {
  speech: Boolean(process.env.SARVAM_API_KEY),
  phone: Boolean(process.env.TWILIO_AUTH_TOKEN),
};

const app = express();
app.set('trust proxy', true); // behind ngrok/Render, so publicBase sees the URL Twilio signed
app.use(phoneRouter(db)); // before express.json: Twilio posts form data
app.use(express.json({ limit: '50kb' }));

const str = (v: unknown, name: string, max = 500): string => {
  if (typeof v !== 'string' || v.length > max) throw new HttpError(400, `${name} must be a string up to ${max} characters`);
  return v;
};

app.get('/api/health', (_req, res) => {
  const n = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
  res.json({
    ok: true,
    counts: { chowks: n('chowk'), workers: n('worker'), contractors: n('contractor'), jobs: n('job'), workdays: n('workday') },
    keys: { speech: keys.speech ? 'set' : 'key not set', phone: keys.phone ? 'set' : 'key not set' },
  });
});

app.get('/api/stats', (_req, res) => {
  const one = (sql: string, ...p: string[]) => (db.prepare(sql).get(...p) as { n: number | null }).n ?? 0;
  res.json({
    workers: one('SELECT COUNT(*) AS n FROM worker'),
    contractors: one('SELECT COUNT(*) AS n FROM contractor'),
    chowks: one('SELECT COUNT(*) AS n FROM chowk'),
    open_jobs: one("SELECT COUNT(*) AS n FROM job WHERE status = 'open' AND date >= ?", today()),
    matches: one("SELECT COUNT(*) AS n FROM assignment WHERE status NOT IN ('offered','declined')"),
    verified_days: one('SELECT COUNT(*) AS n FROM workday'),
    wages_recorded: one('SELECT SUM(wage) AS n FROM workday'),
  });
});

// Sample data only. Set DISABLE_DEMO_RESET=1 on a public deployment you don't want reset.
app.post('/api/demo/reset', (_req, res) => {
  if (process.env.DISABLE_DEMO_RESET === '1') throw new HttpError(403, 'Demo reset is disabled');
  resetDemo(db, today());
  res.json({ ok: true });
});

app.get('/api/workers', (_req, res) => {
  res.json(db.prepare('SELECT id, name, phone, lang FROM worker ORDER BY name').all());
});

app.get('/api/contractors', (_req, res) => {
  res.json(db.prepare('SELECT id, name, paid_on_time_rate FROM contractor ORDER BY name').all());
});

app.post('/api/call/turn', (req, res) => {
  const lang = req.body?.lang;
  if (lang !== undefined && !isSupportedLang(lang)) throw new HttpError(400, 'Unsupported language code');
  res.json(turn(db, { ...req.body, text: req.body?.text ?? '' }, today()));
});

app.post('/api/jobs/parse', (req, res) => {
  res.json(parseJobs(str(req.body?.text, 'text'), areas(db), today()));
});

app.post('/api/jobs', (req, res) => {
  res.json(postJobs(db, str(req.body?.contractor_id, 'contractor_id', 64), req.body?.jobs, today()));
});

app.get('/api/contractors/:id/jobs', (req, res) => {
  res.json(listJobs(db, req.params.id));
});

app.post('/api/assignments/:id/checkin', (req, res) => {
  res.json(checkin(db, req.params.id, str(req.body?.otp, 'otp', 8)));
});

app.get('/api/crew-leads', (_req, res) => {
  res.json(listLeads(db));
});

app.get('/api/crew-leads/:id', (req, res) => {
  res.json(leadView(db, req.params.id, today()));
});

app.post('/api/crew-leads/:id/workers', (req, res) => {
  res.json(registerWorker(db, req.params.id, req.body ?? {}));
});

app.post('/api/crew-leads/:id/fill', (req, res) => {
  res.json(fillCrew(db, req.params.id, req.body ?? {}));
});

app.get('/api/contractors/:id/analytics', (req, res) => {
  res.json(analytics(db, req.params.id));
});

app.get('/api/jobs/:id/invoice', (req, res) => {
  res.json(invoice(db, req.params.id));
});

app.post('/api/assignments/:id/no-show', (req, res) => {
  res.json(noShow(db, req.params.id));
});

app.get('/api/contractors/:id/register.csv', (req, res) => {
  res.type('text/csv').attachment(`kalkaam-wage-register-${req.params.id}.csv`).send(wageRegisterCsv(db, req.params.id));
});

app.post('/api/jobs/:id/complete', (req, res) => {
  res.json(complete(db, req.params.id, req.body?.attendance));
});

app.get('/api/workers/:id/record', (req, res) => {
  res.json(record(db, req.params.id, today()));
});

app.get('/api/workers/:id/certificate', (req, res) => {
  res.json(certificate(db, req.params.id, today()));
});

app.post('/api/inquiries', (req, res) => {
  const name = str(req.body?.name, 'name', 80).trim();
  const phone = str(req.body?.phone, 'phone', 24).trim();
  const role = str(req.body?.role ?? 'company', 'role', 32).trim();
  if (!name) throw new HttpError(400, 'Please enter your name');
  if (phone.replace(/\D/g, '').length < 8) throw new HttpError(400, 'Please enter a valid phone number');
  if (!['company', 'service_provider', 'worker', 'partnership', 'other'].includes(role)) {
    throw new HttpError(400, 'Invalid inquiry role');
  }
  const opt = (v: unknown, label: string, max = 300) => (typeof v === 'string' ? str(v, label, max).trim() : '');
  const email = opt(req.body?.email, 'email', 120);
  const company = opt(req.body?.company, 'company', 120);
  const trade = opt(req.body?.trade, 'trade', 60);
  const city = opt(req.body?.city, 'city', 80);
  const message = opt(req.body?.message, 'message', 500);
  const rawCount = req.body?.headcount;
  const headcount = typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : null;
  const id = `INQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const created_at = new Date().toISOString();
  db.prepare(
    `INSERT INTO inquiry (id, name, phone, email, company, role, trade, headcount, city, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
  ).run(id, name, phone, email, company, role, trade, headcount, city, message, created_at);
  res.status(201).json({ id, name, phone, email, company, role, trade, headcount, city, message, status: 'new', created_at });
});

app.get('/api/admin/overview', (_req, res) => {
  const one = (sql: string, ...p: string[]) => (db.prepare(sql).get(...p) as { n: number | null }).n ?? 0;
  const stats = {
    workers: one('SELECT COUNT(*) AS n FROM worker'),
    contractors: one('SELECT COUNT(*) AS n FROM contractor'),
    chowks: one('SELECT COUNT(*) AS n FROM chowk'),
    open_jobs: one("SELECT COUNT(*) AS n FROM job WHERE status = 'open' AND date >= ?", today()),
    matches: one("SELECT COUNT(*) AS n FROM assignment WHERE status NOT IN ('offered','declined')"),
    verified_days: one('SELECT COUNT(*) AS n FROM workday'),
    wages_recorded: one('SELECT SUM(wage) AS n FROM workday'),
  };
  const openEscrow = one("SELECT SUM(count * rate) AS n FROM job WHERE status != 'done'");
  const workers = (
    db.prepare(
      `SELECT w.id, w.name, w.phone, w.lang, w.skills, c.name AS chowk_name, w.min_rate, w.showup_rate, w.id_checked,
              (SELECT COUNT(*) FROM workday d WHERE d.worker_id = w.id) AS verified_days
       FROM worker w LEFT JOIN chowk c ON c.id = w.home_chowk ORDER BY verified_days DESC, w.name`,
    ).all() as {
      id: string; name: string; phone: string; lang: string; skills: string; chowk_name: string;
      min_rate: number; showup_rate: number; id_checked: number; verified_days: number;
    }[]
  ).map((w) => ({
    ...w,
    skills: JSON.parse(w.skills),
    id_checked: Boolean(w.id_checked),
  }));
  const contractors = db.prepare(
    `SELECT c.id, c.name, c.phone, c.paid_on_time_rate,
            (SELECT COUNT(*) FROM job j WHERE j.contractor_id = c.id AND j.status != 'done') AS open_jobs
     FROM contractor c ORDER BY c.name`,
  ).all();
  // This panel has no login on the public demo, so visitors' contact details are masked.
  const mask = (v: string, keep: number) => (v ? '•'.repeat(Math.max(0, v.length - keep)) + v.slice(-keep) : v);
  const inquiries = (db.prepare('SELECT * FROM inquiry ORDER BY created_at DESC LIMIT 30').all() as { phone: string; email: string }[])
    .map((q) => ({ ...q, phone: mask(q.phone, 3), email: q.email ? mask(q.email.split('@')[0], 1) + '@' + (q.email.split('@')[1] ?? '') : q.email }));
  res.json({
    stats,
    escrow_held: openEscrow,
    fees_earned: Math.round(stats.wages_recorded * 0.12),
    inquiries,
    workers,
    contractors,
  });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const dist = fileURLToPath(new URL('../web/dist', import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile('index.html', { root: dist }));
} else {
  app.get('/', (_req, res) => res.type('text').send('Kal Kaam server is running. Build the web app with: npm run build'));
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  const status = (err as { status?: number }).status; // e.g. malformed JSON from express.json()
  if (status && status >= 400 && status < 500) return res.status(status).json({ error: 'Bad request' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, () => console.log(`Kal Kaam on http://localhost:${PORT} (today = ${today()})`));
