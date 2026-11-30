# Task split: Claude × Antigravity

Two agents build Kal Kaam at the same time, on separate branches in separate folders, and merge into `main`.

**The rule that prevents conflicts: each file has one owner.** Don't edit a file the other side owns. If you need a change there, write it under "Requests" at the bottom of this file.

## Who owns what

| Area | Owner | Branch | Folder |
|---|---|---|---|
| Server, voice call logic, database, tests | **Claude** | `claude/server` | `kalkaam/` |
| Web app (every screen), browser speech, styling, printable certificate | **Antigravity** | `antigravity/web` | `kalkaam-antigravity/` (git worktree) |
| `shared/types.ts` (the API contract) | **Frozen.** Change only by agreement, in its own commit | — | — |
| `package.json` / `package-lock.json` | Claude. Antigravity avoids new dependencies; if one is truly needed, request it below | — | — |
| `docs/TASK_SPLIT.md` | Both may add to "Requests" and "Status" | — | — |

### Claude's files (server)
- `server/index.ts` (routes)
- `server/db.ts`
- `server/seed.ts`
- `server/parse.ts`: Hindi/Hinglish parser (skills, areas, rates, haan/nahi, Hindi numbers)
- `server/match.ts`: matches jobs to workers
- `server/callflow.ts`: the worker call state machine behind `POST /api/call/turn`
- `server/jobs.ts`: contractor jobs, check-in, complete, wage release
- `server/workdays.ts`: verified days, 90-day record, certificate data
- `server/telephony.ts`: optional Twilio phone line (only when keys are set)
- `tests/*.test.ts`
- `Dockerfile`, `docker-compose.yml`, `.env.example`

### Antigravity's files (web)
- `web/main.tsx`: app shell + routing between screens
- `web/api.ts`: typed fetch wrappers using `shared/types.ts`, **plus a mock mode** (see below)
- `web/speech.ts`: browser speech-to-text (`webkitSpeechRecognition`, `hi-IN` / `bn-IN` / `en-IN`) and text-to-speech
- `web/WorkerCall.tsx`: the worker "phone call" screen
- `web/Contractor.tsx`: the contractor screen
- `web/Record.tsx`: the worker record + 90-day progress
- `web/Certificate.tsx`: printable draft certificate (browser print to PDF)
- `web/styles.css`
- `web/vite.config.ts`, `web/index.html`

## The contract

Everything goes through the endpoints and types in `shared/types.ts`. Summary:

| Endpoint | Used by |
|---|---|
| `POST /api/call/turn` | WorkerCall: send recognised text, speak back `say` |
| `GET /api/workers`, `GET /api/contractors` | Demo pickers |
| `POST /api/jobs/parse`, `POST /api/jobs` | Contractor: voice note → job drafts → post with wages held |
| `GET /api/contractors/:id/jobs` | Contractor: live crew list |
| `POST /api/assignments/:id/checkin` | Contractor: OTP check-in |
| `POST /api/jobs/:id/complete` | Contractor: attendance → release wages → slips |
| `GET /api/workers/:id/record` | Record screen |
| `GET /api/workers/:id/certificate` | Certificate screen |

**Mock mode (Antigravity):** until the server branch is merged, `web/api.ts` returns fake responses that match the types exactly. Turn it on with `?mock=1` in the URL or `VITE_MOCK=1`. The mock must be **off by default**, so the real app uses the real server after the merge.

## What each side builds

### Claude (server), in order
1. `parse.ts` + tests: skills, areas, rates, haan/nahi, Hindi numbers 1–1000, "phir se bolo", hours.
2. `match.ts` + tests: never offer below the worker's minimum; rank by distance, then show-up rate.
3. `callflow.ts` + `POST /api/call/turn`: greet → profile → confirm → offer → haan/nahi → OTP; evening check-in → paid check. Unclear speech → ask again, never guess a rate or date.
4. `jobs.ts`: parse, post (wages held, as a sample payment), crew list, check-in, complete → release → slips.
5. `workdays.ts`: a day counts only if done + OTP + contractor confirmed; 12-month count; certificate data.
6. `telephony.ts` (optional keys) + Docker check.

### Antigravity (web), in order
1. App shell: a bottom tab bar or top switcher for **Worker call / Contractor / Record**, plus a demo picker for which sample worker or contractor you are. Works on a phone-width screen.
2. `speech.ts`: start/stop listening, interim transcript, speak text in the chosen language. If the browser has no speech support, show a large text box fallback.
3. `WorkerCall.tsx`:
   - one huge mic button
   - live transcript
   - the agent's reply as a large text bubble, spoken aloud
   - offer card (site, rate, "₹ held" badge, contractor's paid-on-time score)
   - OTP shown big once confirmed
   - **No typing needed** to finish a job.
4. `Contractor.tsx`:
   - mic to record the requirement → shows parsed job cards to confirm
   - "post + hold wages"
   - crew list with status chips
   - OTP check-in field
   - attendance hours
   - "release wages" → wage slips list
5. `Record.tsx`: progress ring/bar to 90 days, days list, per-contractor counts; at 90 a "View certificate" button.
6. `Certificate.tsx`: a clean printable page (A4, print stylesheet) with all `CertificateData` fields and a clear "DRAFT, to be signed by contractor / union / board" label.

**Design direction:**
- High contrast, large type (18px minimum, buttons 56px+).
- Hindi labels first, English underneath.
- No stock icons-as-decoration.
- Must work at 375px wide.

## Merge plan
1. Both branch from the same base commit on `main` (the Phase 0 skeleton + this contract).
2. Each side commits small, focused commits on its own branch.
3. When both are ready:
   - merge `claude/server` into `main` first
   - then merge `antigravity/web`
   - turn mock mode off by default
   - run `npm install`, `npm test`, `npm run build`, `npm start`
   - click through all three screens against the real server
4. If `package-lock.json` conflicts, take `main`'s version and run `npm install`.

## Status
- [x] Phase 0 skeleton + contract (Claude)
- [x] Server steps 1–5 (Claude): parser, matching, call flow, contractor jobs, work record + certificate. All endpoints in `shared/types.ts` are live on `claude/server`, with 24 tests passing
- [x] Server step 6 (Claude): real phone line via **Twilio** (switched from Exotel: Twilio's speech step does the recognition, and the team already used Twilio in Ruko). Routes: `POST /twilio/voice`, `POST /twilio/turn` (Twilio only), and `POST /api/phone/call-me` `{ to, pin, worker_phone? }` → `{ ok, call_sid }`. The web app may add a "Call my phone" box that uses this. 29 tests passing
- [x] Web steps 1–6 (Antigravity)
  - [x] 1. App shell + demo picker (`web/main.tsx`, `web/api.ts`, `web/styles.css`, `web/index.html`)
  - [x] 2. `web/speech.ts`
  - [x] 3. `web/WorkerCall.tsx`
  - [x] 4. `web/Contractor.tsx`
  - [x] 5. `web/Record.tsx`
  - [x] 6. `web/Certificate.tsx`
- [x] Merged into `main` (Claude): mock mode off by default

## Requests
_(Write requests for the other side here, with the date.)_
