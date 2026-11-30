// Real phone line through Twilio. Twilio does the speech-to-text (<Gather input="speech">) and
// speaks our reply (<Say>); each turn goes through the same call flow as the browser screen.
// Off unless TWILIO_AUTH_TOKEN is set, and every webhook must carry a valid Twilio signature.
import express, { type Request, type Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { CallTurnResponse, Lang } from '../shared/types.ts';
import { turn } from './callflow.ts';
import { today } from './dates.ts';
import { HttpError } from './db.ts';

// Speech recognition and voice per language. hi-IN and en-IN recognition are in Twilio's docs;
// bn-IN recognition is not confirmed there, so test a Bengali call before relying on it.
const VOICE: Record<Lang, { stt: string; voice: string }> = {
  hi: { stt: 'hi-IN', voice: 'Google.hi-IN-Wavenet-A' },
  bn: { stt: 'bn-IN', voice: 'Google.bn-IN-Wavenet-A' },
  en: { stt: 'en-IN', voice: 'Google.en-IN-Wavenet-A' },
};

// Words the recogniser should expect on this line.
const HINTS = 'हाँ,नहीं,पक्का,फिर से,मिस्त्री,हेल्पर,बेलदार,पेंटर,प्लंबर,घंटे,सेक्टर,लक्ष्मी नगर,पैसा मिला';

export function twilioSignature(url: string, params: Record<string, string>, token: string): string {
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join('');
  return createHmac('sha1', token).update(data, 'utf8').digest('base64');
}

export function validSignature(url: string, params: Record<string, string>, header: string | undefined, token: string): boolean {
  if (!header) return false;
  const want = Buffer.from(twilioSignature(url, params, token));
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// One call-flow response → TwiML: speak, then listen for the next sentence (or hang up when done).
export function twiml(r: CallTurnResponse, actionUrl: string): string {
  const v = VOICE[r.lang];
  const say = `<Say voice="${v.voice}" language="${v.stt}">${xml(r.say)}</Say>`;
  const body = r.done
    ? `${say}<Hangup/>`
    : `<Gather input="speech" language="${v.stt}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" ` +
      `hints="${xml(HINTS)}" action="${xml(actionUrl)}" method="POST">${say}</Gather>`;
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${body}</Response>`;
}

// Handles one webhook turn. Demo callers who are not registered are treated as DEMO_WORKER_PHONE.
export function answer(db: DatabaseSync, base: string, phone: string, sessionId: string | undefined, text: string, day = today()): string {
  const known = db.prepare('SELECT 1 FROM worker WHERE phone = ?').get(phone);
  const worker_phone = known ? phone : (process.env.DEMO_WORKER_PHONE ?? phone);
  const r = turn(db, { session_id: sessionId, worker_phone, text }, day);
  const action = `${base}/twilio/turn?sid=${encodeURIComponent(r.session_id)}&as=${encodeURIComponent(worker_phone)}`;
  return twiml(r, action);
}

function publicBase(req: Request): string {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
  return `${proto}://${req.headers.host}`;
}

const E164 = /^\+[1-9]\d{7,14}$/;

export function phoneRouter(db: DatabaseSync): Router {
  const r = express.Router();
  const form = express.urlencoded({ extended: false, limit: '20kb' });

  // Trust boundary: only Twilio may drive a call.
  const twilioOnly: express.RequestHandler = (req, res, next) => {
    const token = process.env.TWILIO_AUTH_TOKEN;
    if (!token) return res.status(503).type('text').send('Phone line: key not set');
    const url = publicBase(req) + req.originalUrl;
    if (!validSignature(url, req.body ?? {}, req.header('x-twilio-signature'), token)) return res.status(403).end();
    next();
  };

  r.post('/twilio/voice', form, twilioOnly, (req, res) => {
    const phone = typeof req.query.as === 'string' ? req.query.as : String(req.body.From ?? '');
    res.type('application/xml').send(answer(db, publicBase(req), phone, undefined, ''));
  });

  r.post('/twilio/turn', form, twilioOnly, (req, res) => {
    const sid = typeof req.query.sid === 'string' ? req.query.sid : undefined;
    const as = typeof req.query.as === 'string' ? req.query.as : '';
    const text = String(req.body.SpeechResult ?? '').slice(0, 500);
    res.type('application/xml').send(answer(db, publicBase(req), as, sid, text));
  });

  // Demo: "enter your number and your phone rings". Protected by a PIN so strangers can't
  // make the account call arbitrary numbers.
  r.post('/api/phone/call-me', express.json(), async (req, res) => {
    const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_NUMBER: from, PHONE_DEMO_PIN: pin } = process.env;
    if (!sid || !token || !from || !pin) throw new HttpError(503, 'Phone line: key not set');
    const { to, worker_phone, pin: given } = req.body ?? {};
    if (typeof given !== 'string' || given.length !== pin.length || !timingSafeEqual(Buffer.from(given), Buffer.from(pin)))
      throw new HttpError(403, 'Wrong demo PIN');
    if (typeof to !== 'string' || !E164.test(to)) throw new HttpError(400, 'to must be a phone number like +91 followed by 10 digits');
    const as = typeof worker_phone === 'string' ? worker_phone : (process.env.DEMO_WORKER_PHONE ?? '');
    if (!db.prepare('SELECT 1 FROM worker WHERE phone = ?').get(as)) throw new HttpError(400, 'Unknown worker_phone');

    const url = `${publicBase(req)}/twilio/voice?as=${encodeURIComponent(as)}`;
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
      method: 'POST',
      headers: {
        authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: to, From: from, Url: url, Method: 'POST' }),
    });
    const data = (await resp.json().catch(() => ({}))) as { sid?: string; message?: string };
    if (!resp.ok) throw new HttpError(502, `Twilio refused the call: ${data.message ?? resp.status}`);
    res.json({ ok: true, call_sid: data.sid });
  });

  return r;
}
