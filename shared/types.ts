// The API contract between the server (Claude) and the web app (Antigravity).
// Change this file only by agreement; both sides build against it. See docs/TASK_SPLIT.md.

export type Lang = 'hi' | 'bn' | 'en';
export type Skill = 'mistri' | 'helper' | 'beldar' | 'painter' | 'plumber' | 'electrician' | 'loading';

// ---------- Worker voice call (POST /api/call/turn) ----------
// The browser does speech-to-text, sends the text, then speaks `say` back with speechSynthesis.
// The same call flow runs behind the real phone line when phone keys are set.

export type CallState =
  | 'greet' // just started, asking language / intent
  | 'ask_profile' // asking skill, area, minimum rate
  | 'confirm_profile' // reading back what was understood
  | 'offer' // a job is being offered, waiting for haan/nahi
  | 'confirmed' // job accepted, OTP given
  | 'checkin' // end of day: did you work, how many hours
  | 'paid_check' // did you get paid
  | 'end';

export interface CallTurnRequest {
  session_id?: string; // omit on the first turn
  worker_phone: string; // demo: pick a sample worker's phone
  text: string; // what the worker said ('' on the first turn)
  lang?: Lang;
}

export interface Heard {
  intent: string | null; // e.g. 'want_work', 'yes', 'no', 'repeat', 'hours', 'paid', 'not_paid'
  skill: Skill | null;
  area: string | null; // chowk id if recognised
  rate: number | null;
  number: number | null; // hours or other number heard
  confidence: 'ok' | 'unsure';
}

export interface JobOffer {
  assignment_id: string;
  job_id: string;
  site: string;
  chowk_name: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  rate: number; // ₹ per day
  contractor_name: string;
  contractor_paid_on_time: number; // 0..1, read out to the worker
  wages_held: boolean;
}

export interface CallTurnResponse {
  session_id: string;
  say: string; // text to speak to the worker
  lang: Lang;
  state: CallState;
  done: boolean;
  heard?: Heard;
  offer?: JobOffer;
  otp?: string; // shown/spoken once a job is confirmed
}

// ---------- Contractor side ----------

export interface JobDraft {
  skill: Skill;
  count: number;
  rate: number;
  chowk: string; // chowk id
  site: string;
  date: string;
  start_time: string;
}

// POST /api/jobs/parse  body: { text: string } -> JobParseResponse
export interface JobParseResponse {
  jobs: JobDraft[];
  unclear: string[]; // parts of the sentence the parser could not use
}

// POST /api/jobs  body: { contractor_id: string, jobs: JobDraft[] }
//   -> { jobs: Job[], held_amount: number (wages), fee_pct: number, fee_amount: number, total_charged: number }
export type AssignmentStatus = 'offered' | 'accepted' | 'declined' | 'checked_in' | 'done' | 'paid';

export interface Assignment {
  id: string;
  worker_id: string;
  worker_name: string;
  worker_showup_rate: number;
  status: AssignmentStatus;
}

export interface Job extends JobDraft {
  id: string;
  contractor_id: string;
  status: 'open' | 'filled' | 'done';
  assignments: Assignment[];
}

// GET  /api/contractors/:id/jobs -> Job[]
// POST /api/assignments/:id/checkin  body: { otp: string } -> Assignment
// POST /api/jobs/:id/complete  body: { attendance: { assignment_id: string, hours: number }[] } -> CompleteResponse

export interface WageSlip {
  slip_no: string;
  worker_name: string;
  date: string;
  hours: number;
  wage: number;
}

export interface CompleteResponse {
  released_total: number; // wages paid to workers
  fee_earned: number; // Kal Kaam's service fee on those wages
  slips: WageSlip[];
}

// POST /api/assignments/:id/no-show -> NoShowResponse
// Frees the spot of a worker who accepted but did not check in, so a standby worker can take it.
export interface NoShowResponse {
  freed: boolean;
  standby: number; // matching workers who can be offered the spot now
}

// GET /api/contractors/:id/register.csv -> wage register (date, worker, hours, wage, slip) as CSV

// ---------- Worker record and 90-day certificate ----------

export interface Workday {
  date: string;
  contractor_name: string;
  hours: number;
  wage: number;
  verified_by: string;
}

// GET /api/workers/:id/record -> WorkerRecord
export interface WorkerRecord {
  worker: { id: string; name: string; phone: string; lang: Lang; skills: Skill[]; showup_rate: number };
  verified_days_12m: number;
  needed_days: 90;
  certificate_ready: boolean;
  days: Workday[]; // newest first
  by_contractor: { contractor_id: string; name: string; days: number }[];
}

// GET /api/workers/:id/certificate -> CertificateData (web renders a printable page)
export interface CertificateData {
  worker_name: string;
  worker_phone: string;
  period_from: string;
  period_to: string;
  total_days: number;
  entries: { contractor_name: string; from: string; to: string; days: number }[];
  status: 'draft_unsigned'; // a contractor, union or the board must sign it
  note: string; // e.g. "Draft. Check your state board's rules."
}

// ---------- Live counters for the landing page (GET /api/stats) ----------
export interface DemoStats {
  workers: number;
  contractors: number;
  chowks: number;
  open_jobs: number;
  matches: number; // assignments accepted or later
  verified_days: number;
  wages_recorded: number; // ₹, sum of verified workday wages
}

// ---------- Lists for demo pickers ----------
// GET /api/workers -> { id, name, phone, lang }[]
// GET /api/contractors -> { id, name, paid_on_time_rate }[]
// GET /api/health -> existing health response
