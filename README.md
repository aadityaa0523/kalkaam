<div align="center">

# कल काम · Kal Kaam

### Guaranteed construction crews, paid the same day, booked by voice.

*कल का काम, आज एक कॉल में।* Tomorrow's work, booked today in one phone call.

[![docker compose up](https://github.com/aadityaa0523/kalkaam/actions/workflows/docker-compose.yml/badge.svg)](https://github.com/aadityaa0523/kalkaam/actions/workflows/docker-compose.yml)
![tests](https://img.shields.io/badge/tests-48%20passing-2ea44f)
![keys](https://img.shields.io/badge/API%20keys-none%20needed-2ea44f)
![node](https://img.shields.io/badge/node-24-339933)
![theme](https://img.shields.io/badge/theme-Livelihoods%20%26%20small%20business-b45309)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**[Live app](https://kalkaam.onrender.com)** · **[Side-by-side demo](https://kalkaam.onrender.com/#demo)** · **[Demo video](https://youtu.be/HVM15MTEnk8)** · **[Pitch deck (PDF)](docs/KalKaam_Pitch_Deck.pdf)**

*Scaler × Wispr Flow · India Runs on Voice · Round 2 · Team CONGNIVISTA*

![Kal Kaam landing page](docs/img/landing.jpg)

</div>

---

## In 30 seconds

Every morning, crores of construction workers stand at a **labour chowk** hoping for a day's work. Many go home with nothing; some who work are never paid. Contractors, in turn, can't count on the crew they hired.

**Kal Kaam fixes both with voice:**

- 🏗️ A **contractor** books tomorrow's crew with **one voice note** and pays wages + a 12% fee up front.
- 📞 A **worker** gets the job on a **phone call in their own language**, on any phone. No typing, no reading, no app.
- ✅ Each worker gets a **4-digit check-in code**. Anyone who doesn't check in is **replaced from the standby pool by 9:30 am**.
- 💸 Workers are **paid the same evening**, and every paid day becomes a **verified work day**.
- 📜 At **90 days**, the worker gets a **welfare-board certificate draft**: the proof boards demand, and the reason ₹48,000 crore+ of construction welfare money sits unspent.

---

## Round 2 checklist

| What the rules ask | Where it is |
|---|---|
| Public GitHub repo | This repo |
| Starts with **`docker compose up`**, no `.env`, no keys | [Run it](#run-it) · checked on every push by [GitHub Actions](https://github.com/aadityaa0523/kalkaam/actions/workflows/docker-compose.yml) |
| `.env.example` listing every environment variable with placeholders | [`.env.example`](.env.example) · [table below](#environment-variables-all-optional) |
| A feature that needs a key shows "key not set" | Phone line and Sarvam speech report `"key not set"` at [`/api/health`](https://kalkaam.onrender.com/api/health) |
| Voice-first: end users give input by speaking | [Why voice is the product](#why-voice-is-the-product) |
| YouTube demo, up to 3 minutes | [Demo video](#demo-video) (2 min 40 s) |
| Pitch deck PDF: problem and solution, addressable market, third-party dependencies with cost and availability risks, go-to-market | [`docs/KalKaam_Pitch_Deck.pdf`](docs/KalKaam_Pitch_Deck.pdf) (14 pages, text) |
| Live link (optional bonus) | https://kalkaam.onrender.com |
| Code written by the team | ~8,000 lines of TypeScript in `server/`, `web/`, `shared/`, plus 48 tests |

---

## Demo video

▶️ **[Watch on YouTube](https://youtu.be/HVM15MTEnk8)** (2 min 40 s)

What it shows, in order: the website → language switch → a worker's Hindi phone call → accepting a job → check-in code → supervisor check-in → same-day wage release → the 90th day and the welfare certificate → a contractor booking by voice note → a mukadam filling a crew → analytics, invoice and wage register → the admin panel.

---

## Try it in 3 minutes

1. Open **[kalkaam.onrender.com/#demo](https://kalkaam.onrender.com/#demo)** (free hosting: the first visit after idle takes up to a minute).
2. Pick **हिन्दी** on the worker's phone and press **Start Voice Call**. Speak, or tap the spoken replies: say **"हाँ"** to confirm the profile, **"हाँ"** again to accept the job.
3. The phone shows a **4-digit code**. Type it into the contractor's **OTP Check-In** box.
4. Press **Release Wages**. Ramesh's ring hits **90 days** and the **certificate** unlocks.
5. Open **[the app](https://kalkaam.onrender.com/#app)** for the contractor desk (voice-note booking, analytics, invoices, wage register), the **mukadam portal** and the **admin panel**.

Press **Reset demo** to start over.

<table>
<tr>
<td width="50%"><img src="docs/img/demo-call.jpg" alt="Live split demo: worker phone, contractor desk and record"><br><sub>Worker's phone and contractor's desk, live, side by side</sub></td>
<td width="50%"><img src="docs/img/certificate.jpg" alt="90-day work certificate draft"><br><sub>The 90-day welfare-board certificate draft</sub></td>
</tr>
</table>

---

## The problem

| | |
|---|---|
| **7.47 crore** | people work in construction in India (RBI KLEMS, 2022-23) |
| **5.73 crore** | are registered with construction welfare boards (Ministry of Labour, Jan 2025), many with lapsed cards |
| **₹48,000 crore+** | of construction welfare cess is unspent (estimates go up to ₹70,000 crore) |
| **90 days** | of work in a year must be proven to register. Chowk workers have no proof |

- **Workers** lose days standing at the chowk, are paid late or cut, and have no record to complain with or to claim welfare.
- **Contractors** lose mornings when crews don't turn up, need cash every evening, and now face labour-code paperwork (wage registers, e-wage slips).
- **Job apps don't reach them**: they assume a smartphone, typing and reading.

## The solution

```
Contractor ── voice note ──▶ job cards ──▶ wages + 12% held up front
                                   │
                    nearest-first matching, never below a worker's minimum rate
                                   │
Worker  ◀── phone call in their language ── accepts by voice ──▶ 4-digit check-in code
Mukadam ◀── crew-lead portal ── fills requests with their own crew (earns 2%)
                                   │
9:00  supervisor enters the code ──▶ no-show? replaced from standby by 9:30
                                   │
Evening  wages released only for checked-in workers ──▶ wage slip + rating
                                   │
Every paid day = a verified work day ──▶ 90 days = welfare-board certificate draft
```

## Why voice is the product

The worker side **cannot exist without voice**: the whole job (confirm profile, hear offers, accept, get the check-in code, confirm payment) happens by speaking.

- **14 Indian languages** with their own call scripts: Hindi, Bengali, English, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi, Odia, Urdu, Bhojpuri, Hinglish. **16 more** regional languages and dialects (Maithili, Magahi, Awadhi, Haryanvi, Rajasthani and others) are answered in the closest of those 14.
- **Understands how chowks talk**: Hindi number words (*"साढ़े सात सौ"* = 750), Devanagari and Bengali digits, mixed Hindi-English, and the *"do"* problem (*do* = give, or *do* = 2).
- **Unclear speech is asked again, never guessed.**
- **Contractors speak too**: *"Kal Sector 62 mein 2 mistri 800 rupaye"* becomes job cards.
- **Two ways in**: the browser call (no keys, works now) and a **real phone line** on any phone (Twilio, same call flow).

## Features

| For | What they get |
|---|---|
| 👷 **Worker** | Voice call in 14 languages · nearest jobs at or above their rate · check-in code by voice · same-day pay · verified work record · 90-day certificate |
| 🏗️ **Contractor** | Voice-note booking · wages + fee held up front · live crew list · code check-in · **no-show replacement** · wage release · 1-5★ ratings · attendance analytics by site · pro-forma and final **GST invoices** · downloadable **wage register (CSV)** |
| 🧑‍🤝‍🧑 **Mukadam (crew lead)** | Register workers (ID checked, number never stored) · see requests their crew fits · book named workers · **2% commission**, paid from Kal Kaam's fee, never from wages |
| 🛠️ **Operations** | Admin panel: workers, contractors, money held, fees, inquiries (contact details masked) |
| 🌐 **Website** | Landing page, live split demo, one-tap language switch, "Get started" inquiry form |

<img src="docs/img/crew-lead.jpg" alt="Mukadam portal booking a crew" width="600">

## Business model

The contractor pays **wages + 12%** up front. Example from the demo, 2 helpers at ₹550:

| | ₹ |
|---|---:|
| Wages (passed straight to workers) | 1,100 |
| Kal Kaam fee (12%) | 132 |
| GST 18% on the fee only* | 24 |
| **Contractor pays** | **1,256** |
| Mukadam commission (2%, from the fee) | 22 |

<sub>*Assumes wages are passed through as a pure agent; to be confirmed with a chartered accountant.</sub>

**Why nobody goes around us:** skip Kal Kaam and the contractor loses the guarantee and the paperwork; the worker loses same-day pay and the verified days towards welfare.

**Market (estimates, assumptions stated in the deck):** India-wide ≈ ₹1.3 lakh crore of yearly fees at 12% of the construction wage bill · Delhi NCR ≈ ₹1,680 crore · 3-year target ≈ ₹8 crore a year.

**Go-to-market:** one Noida chowk first → mukadams bring whole crews → contractors signed face to face → copy chowk by chowk. Full plan in the [deck](docs/KalKaam_Pitch_Deck.pdf).

**Competitors:** Project Hero, Labour27, Bandhoo, Dihadi. None offers a voice phone call, a 9:30 replacement guarantee and same-day pay together.

---

## Run it

```bash
docker compose up
```

Open **http://localhost:3000**. That's all: **no API keys and no `.env` needed**. The app uses browser speech and sample data. Use Chrome or Edge for the microphone.

Reset the demo data: `docker compose down -v`, or press **Reset demo** in the app.

### Without Docker

Needs **Node 24+** (runs TypeScript directly and uses the built-in `node:sqlite`).

```bash
npm install
npm run build   # build the web app
npm start       # http://localhost:3000
npm test        # 48 tests
```

### Environment variables (all optional)

Copy `.env.example` to `.env` and fill in only what you have. Every variable the code reads is listed there.

| Variable | What it does | Without it |
|---|---|---|
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_NUMBER` | Real phone line | Phone routes show "key not set"; the browser call still works |
| `PUBLIC_URL` | Public address Twilio calls back | Needed only with Twilio |
| `DEMO_WORKER_PHONE` | Unregistered callers act as the demo worker | Defaults to Ramesh |
| `PHONE_DEMO_PIN` | Protects the "call me" endpoint | "Call me" is off |
| `SARVAM_API_KEY` | Better Indian-language speech (planned) | Shows "key not set" |
| `PORT`, `DB_PATH` | Server port and database file | 3000, `data/kalkaam.db` |
| `SERVICE_FEE_PCT` | Fee on the wage bill | 12 |
| `DISABLE_DEMO_RESET` | Turn off the public reset button | Reset allowed |
| `TODAY` | Pin the date for a demo | Real date |

### Real phone line (optional)

1. Set the Twilio variables and `PUBLIC_URL` in `.env`.
2. Make the server reachable, e.g. `ngrok http 3000`, and put that URL in `PUBLIC_URL`.
3. In Twilio, set the number's **"A call comes in"** webhook to `POST {PUBLIC_URL}/twilio/voice`.
4. Call the number. Every webhook must carry a valid Twilio signature or it gets a 403.

### Deploy your own copy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/aadityaa0523/kalkaam)

Uses `render.yaml` and the Dockerfile. On the free plan the demo data reseeds on every restart.

---

## How it's built

```
server/   Express 5 API on Node 24, built-in SQLite
  parse.ts      rule-based speech understanding (14 languages, number words, intents)
  callflow.ts   the worker's call as a state machine
  match.ts      nearest-first matching, never below the worker's minimum rate
  jobs.ts       booking, fee, check-in, no-show replacement, wage release, wage register
  crew.ts       mukadam portal: register workers, fill crews, commission
  reports.ts    analytics and invoices
  telephony.ts  Twilio webhooks with signature checks
web/      React 19 + Vite: landing page, live demo, worker call, contractor, crew lead, admin
shared/   types and the language list shared by server and web
tests/    48 tests (node --test)
```

**Speech:** the browser (or the phone line) turns speech into text and sends one sentence per turn to `POST /api/call/turn`. The server replies with the next line to speak. No paid language model is needed.

## Third-party dependencies

| Dependency | Used for | Cost | Risk → backup |
|---|---|---|---|
| Browser Web Speech API | Speech in the web demo | Free | Best in Chrome/Edge → one-tap spoken replies, or the phone line |
| Twilio Voice (or Exotel) | Real phone number | Per minute | Indian numbers need KYC → Exotel or Plivo; the call flow is provider-neutral |
| Sarvam / Gnani / Bhashini (optional) | Better Indian-language speech | Pay per use; Bhashini is free | Price or limits → switch provider |
| Licensed payment partner | Holding and paying wages | Per payout | Regulated → we never hold money ourselves; payments are simulated in this prototype |
| Render | Hosting | Free tier | Sleeps and resets → paid plan with a disk before a pilot |

## Safety and honesty

- **No Aadhaar or PAN numbers are stored.** A mukadam only ticks "ID checked"; a test makes sure no such field exists.
- **Payments are simulated.** Real money would go through a licensed payment partner.
- **All sample data is made up**, with fake phone numbers (`+910000…`).
- **Public admin panel masks** inquiry phone numbers and emails.
- **Phone webhooks are signature-checked**; "call me" needs a PIN.
- **Not yet proven with real users.** Next step: one Noida chowk, real contractors, one paid crew-day.

---

<div align="center">

**Kal Kaam: the work record for India's construction workers.**

Built by Team CONGNIVISTA for *India Runs on Voice* (Scaler × Wispr Flow). MIT licensed.

</div>
