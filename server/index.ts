import express from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.ts';
import { seed } from './seed.ts';

const PORT = Number(process.env.PORT ?? 3000);
const DB_PATH = process.env.DB_PATH ?? fileURLToPath(new URL('../data/kalkaam.db', import.meta.url));

mkdirSync(dirname(DB_PATH), { recursive: true });
const db = openDb(DB_PATH);
seed(db);

// Optional upgrades. The app must run without any of them (Round 2 rule).
const keys = {
  speech: Boolean(process.env.SARVAM_API_KEY),
  phone: Boolean(process.env.EXOTEL_SID && process.env.EXOTEL_TOKEN),
};

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  const n = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
  res.json({
    ok: true,
    counts: { chowks: n('chowk'), workers: n('worker'), contractors: n('contractor'), workdays: n('workday') },
    keys: { speech: keys.speech ? 'set' : 'key not set', phone: keys.phone ? 'set' : 'key not set' },
  });
});

const dist = fileURLToPath(new URL('../web/dist', import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile('index.html', { root: dist }));
} else {
  app.get('/', (_req, res) => res.type('text').send('Kal Kaam server is running. Build the web app with: npm run build'));
}

app.listen(PORT, () => console.log(`Kal Kaam on http://localhost:${PORT}`));
