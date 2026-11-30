# Kal Kaam

**Guaranteed construction crews, paid the same day, booked by voice.**

**Live:** https://kalkaam.onrender.com · side-by-side demo: https://kalkaam.onrender.com/#demo (free plan: the first visit after idle takes about a minute)

A contractor books a crew with one voice note and pays wages + a 12% service fee up front. Kal Kaam guarantees the crew shows up (anyone who doesn't check in is replaced from the standby pool), pays every worker the same evening, and produces the wage slips and wage register the labour codes ask for.

**For workers, it's a voice-only work exchange.** A worker calls, says what work they do and where, and gets tomorrow's job, a guaranteed wage and a verified record of every day worked. That record builds towards the 90-day work certificate that construction-worker welfare boards require.

Built for *India Runs on Voice* (Scaler × Wispr Flow), theme **Livelihoods and small business**.

> Status: working end to end. Neo-brutalist bento landing page, live split-screen demo (worker phone, contractor desk, verified record), voice calls and the website in **14 Indian languages**, with 16 more regional languages and dialects answered in the closest of those 14 (browser Web Speech + 1-tap voice replies or a real Twilio line), crew guarantee with no-show replacement, wages + 12% fee held up front, same-day release, GST pro-forma invoices, CSV wage register, Mukadam/SP portal, Admin & Operations panel, SQLite inquiry intake, and the 90-day BOCW certificate. **48 automated tests.**

## Run it

```bash
docker compose up
```

Open http://localhost:3000. No API keys and no `.env` are needed. The app uses browser speech and sample data.

Optional keys (better speech, real phone number) are listed in `.env.example`. Without them, the app shows "key not set".

## Deploy a public link

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/aadityaa0523/kalkaam)

Uses `render.yaml` and the Dockerfile. The Twilio keys are optional; leave them blank and the browser call still works. On the free plan the demo data reseeds on every restart.

## Develop

Needs Node 24 or newer (it runs TypeScript directly and uses the built-in `node:sqlite`).

```bash
npm install
npm run build   # build the web app
npm start       # server on http://localhost:3000
npm test        # tests
```

## Sample data

Everything in `server/seed.ts` is made up: 3 chowks, 6 workers (including a standby mason), 2 contractors, 3 open jobs for tomorrow, and 89 verified work days for "Ramesh", so finishing one demo job takes him to 90 and unlocks the certificate.

To reset the demo, stop the server and delete the `data/` folder. With Docker, run `docker compose down -v`.

## Real phone line (optional, Twilio)

A worker can call a real number and use Kal Kaam on any phone, with no app and no screen. Twilio turns their speech into text, and Kal Kaam's reply is spoken back. It uses the same call flow as the browser.

1. Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_NUMBER`, `PUBLIC_URL` and `DEMO_WORKER_PHONE` in `.env` (see `.env.example`).
2. Make the server reachable from the internet, for example with `ngrok http 3000`. Put that URL in `PUBLIC_URL`.
3. In the Twilio console, set your number's **"A call comes in"** webhook to `POST {PUBLIC_URL}/twilio/voice`.
4. Call the number. Unregistered callers are treated as the demo worker.

**"Call me" demo:** set `PHONE_DEMO_PIN`, then `POST /api/phone/call-me` with `{ "to": "+91…", "pin": "…" }`. Kal Kaam rings that phone and the call starts as Ramesh.

**Security:** every webhook must carry a valid Twilio signature, or it gets a 403. Without `TWILIO_AUTH_TOKEN` the phone routes are switched off.

Hindi and Indian English speech recognition are supported by Twilio. Bengali voices exist, but Bengali recognition isn't confirmed in Twilio's docs, so test a Bengali call first.

## How the voice call works

The browser (or a real phone line) turns speech into text and sends one sentence per turn to `POST /api/call/turn`. The server's rule-based parser understands Devanagari, Bengali and Roman Hindi, including Hindi number words such as "साढ़े सात सौ" (750). The server replies with the next line to speak. Unclear speech is asked again, never guessed.
