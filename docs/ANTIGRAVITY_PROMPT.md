# Prompt to paste into Antigravity

Open the folder `C:\Users\Aadityaa\iqoo\kalkaam-antigravity` in Antigravity, then paste everything below the line.

---

You are building the **web app** for Kal Kaam, a voice-only work exchange for India's daily-wage workers. It's for the Scaler × Wispr Flow "India Runs on Voice" hackathon.

**Work only in this folder, on branch `antigravity/web`.** Another agent (Claude) is building the server at the same time, on another branch.

Before writing any code, read these two files:
- `docs/TASK_SPLIT.md`: which files you own, the order of work, the design direction and the merge plan
- `shared/types.ts`: the exact API contract. Don't change it

Rules:
1. **Edit only the files listed for Antigravity** in `docs/TASK_SPLIT.md`: everything under `web/`, plus the "Requests" and "Status" sections of `docs/TASK_SPLIT.md`. Don't touch `server/`, `tests/`, `shared/`, `package.json`, the Dockerfile or the compose file.
2. Build against the contract with **mock mode** in `web/api.ts` (`?mock=1` or `VITE_MOCK=1`). Mock responses must match `shared/types.ts` exactly. Mock mode is **off by default**.
3. Voice is the main input. The worker screen must complete a whole job with no typing. Use the browser speech APIs (`webkitSpeechRecognition` / `SpeechRecognition`, `speechSynthesis`) with `hi-IN`, `bn-IN` and `en-IN`. Provide a large text-box fallback when speech isn't supported.
4. Don't add npm dependencies. React 19 and Vite are already installed. If you truly need one, write a request in `docs/TASK_SPLIT.md` instead.
5. Mobile first: it must work at 375px wide. High contrast, 18px+ text, 56px+ buttons, Hindi labels first with English underneath.
6. Commit small, focused commits on `antigravity/web` with clear messages. Don't merge into `main` and don't push.
7. To run it:
   - `npm install`, then `npm run dev:web` (Vite on port 5173; it proxies `/api` to port 3000)
   - open `http://localhost:5173/?mock=1` while the server isn't ready
   - `npm run build` must pass before each commit

Build in this order (the details are in `docs/TASK_SPLIT.md`):
1. App shell + demo picker
2. `speech.ts`
3. `WorkerCall.tsx`
4. `Contractor.tsx`
5. `Record.tsx`
6. `Certificate.tsx` (printable A4)

When you finish each step, tick it under "Status" in `docs/TASK_SPLIT.md` and commit.
