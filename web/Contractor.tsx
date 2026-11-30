import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Analytics,
  AssignmentStatus,
  CompleteResponse,
  Invoice,
  Job,
  JobDraft,
  Skill,
  WageSlip,
} from '../shared/types.ts';
import { api, isMockMode, type ContractorSummary } from './api.ts';
import { getUiDict, useSiteLang } from './i18n.ts';
import {
  createSpeechSession,
  isSpeechRecognitionSupported,
  type SpeechController,
} from './speech.ts';

interface ContractorProps {
  contractor: ContractorSummary;
  live?: boolean; // poll the crew list, used by the side-by-side live demo
  initialTrade?: Skill;
  refreshKey?: number;
  onActivity?: () => void;
}

const TRADE_SAMPLE_NOTES: Record<Skill, string> = {
  mistri: 'कल सेक्टर 62 में 2 मिस्त्री 800 रुपये',
  helper: 'कल सेक्टर 63 में 3 हेल्पर 550 रुपये',
  beldar: 'कल सेक्टर 62 में 3 बेलदार 550 रुपये',
  painter: 'कल लक्ष्मी नगर में 2 पेंटर 750 रुपये',
  plumber: 'कल सेक्टर 62 में 2 प्लंबर 800 रुपये',
  electrician: 'कल सेक्टर 62 में 2 इलेक्ट्रीशियन 800 रुपये',
  loading: 'कल सेक्टर 63 में 4 लोडिंग 550 रुपये',
  carpenter: 'कल सेक्टर 62 में 2 बढ़ई 800 रुपये',
  welder: 'कल सेक्टर 63 में 2 वेल्डर 850 रुपये',
};

const SAMPLE_VOICE_NOTE = 'कल सेक्टर 62 में 2 मिस्त्री 800 रुपये और 1 हेल्पर 550 रुपये';

const SKILLS: { value: Skill; hi: string; en: string }[] = [
  { value: 'mistri', hi: 'मिस्त्री', en: 'Mason' },
  { value: 'helper', hi: 'हेल्पर', en: 'Helper' },
  { value: 'beldar', hi: 'बेलदार', en: 'Beldar' },
  { value: 'painter', hi: 'पेंटर', en: 'Painter' },
  { value: 'plumber', hi: 'प्लंबर', en: 'Plumber' },
  { value: 'electrician', hi: 'इलेक्ट्रीशियन', en: 'Electrician' },
  { value: 'loading', hi: 'लोडिंग', en: 'Loading' },
  { value: 'carpenter', hi: 'बढ़ई', en: 'Carpenter' },
  { value: 'welder', hi: 'वेल्डर', en: 'Welder' },
];

const STATUS_BADGE: Record<AssignmentStatus, { hi: string; en: string; cls: string }> = {
  offered: { hi: 'प्रस्ताव भेजा', en: 'Offered', cls: 'chip-warn' },
  accepted: { hi: 'मंज़ूर', en: 'Accepted', cls: 'chip-info' },
  declined: { hi: 'मना किया', en: 'Declined', cls: 'chip-err' },
  checked_in: { hi: 'चेक-इन हुआ', en: 'Checked In', cls: 'chip-ok' },
  done: { hi: 'काम पूरा', en: 'Done', cls: 'chip-ok' },
  paid: { hi: 'मजदूरी मिली', en: 'Paid', cls: 'chip-ok' },
};

export function Contractor({ contractor, live = false, initialTrade, refreshKey = 0, onActivity }: ContractorProps) {
  const [siteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const speechSupported = isSpeechRecognitionSupported();
  const mock = isMockMode();

  const [noteText, setNoteText] = useState<string>('');
  const [listening, setListening] = useState<boolean>(false);
  const [parsing, setParsing] = useState<boolean>(false);
  const [posting, setPosting] = useState<boolean>(false);
  const [drafts, setDrafts] = useState<JobDraft[]>([]);
  const [unclear, setUnclear] = useState<string[]>([]);
  const [postBanner, setPostBanner] = useState<string>('');
  const [speechNotice, setSpeechNotice] = useState<string>('');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState<boolean>(true);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [hoursInputs, setHoursInputs] = useState<Record<string, number>>({});
  const [checkinBusyId, setCheckinBusyId] = useState<string | null>(null);
  const [completeBusyId, setCompleteBusyId] = useState<string | null>(null);
  const [slipsByJob, setSlipsByJob] = useState<Record<string, CompleteResponse>>({});
  const [error, setError] = useState<string>('');
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [invoices, setInvoices] = useState<Record<string, Invoice>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});

  const speechRef = useRef<SpeechController | null>(null);

  const loadJobs = useCallback(async (silent = false) => {
    if (!silent) setLoadingJobs(true);
    try {
      const list = await api.listContractorJobs(contractor.id);
      setJobs(list);
      api.getAnalytics(contractor.id).then(setAnalytics).catch(() => setAnalytics(null));
      setHoursInputs((prev) => {
        const next = { ...prev };
        for (const j of list) {
          for (const a of j.assignments) {
            if (next[a.id] === undefined) next[a.id] = 8;
          }
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'काम लोड नहीं हो सके / Could not load jobs');
    } finally {
      setLoadingJobs(false);
    }
  }, [contractor.id]);

  useEffect(() => {
    setError('');
    setPostBanner('');
    setSlipsByJob({});
    void loadJobs();
  }, [contractor.id, loadJobs]);

  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => void loadJobs(true), 2500);
    return () => clearInterval(t);
  }, [live, loadJobs]);

  useEffect(() => {
    if (refreshKey > 0) void loadJobs(true);
  }, [refreshKey, loadJobs]);

  useEffect(() => {
    if (!initialTrade) return;
    const sample = TRADE_SAMPLE_NOTES[initialTrade];
    if (!sample) return;
    setNoteText(sample);
    void parseRequirementText(sample);
  }, [initialTrade]);

  useEffect(() => {
    return () => {
      speechRef.current?.abort();
    };
  }, []);

  const parseRequirementText = async (textToParse: string) => {
    const clean = textToParse.trim();
    if (!clean) return;
    setParsing(true);
    setError('');
    setPostBanner('');
    try {
      const res = await api.parseJobs(clean);
      setDrafts(res.jobs);
      setUnclear(res.unclear);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'पार्स करने में त्रुटि / Could not parse requirement');
    } finally {
      setParsing(false);
    }
  };

  const toggleVoiceNote = () => {
    if (listening) {
      speechRef.current?.stop();
      return;
    }
    setError('');
    setSpeechNotice('');
    const controller = createSpeechSession({
      lang: 'hi',
      continuous: false,
      onStart: () => setListening(true),
      onInterim: (live) => setNoteText(live),
      onFinal: (finalText) => {
        setListening(false);
        setNoteText(finalText);
        void parseRequirementText(finalText);
      },
      onError: (_code, msg) => {
        setListening(false);
        setSpeechNotice(msg);
      },
      onEnd: () => setListening(false),
    });
    speechRef.current = controller;
    controller.start();
  };

  const tryVoiceSample = () => {
    setSpeechNotice('');
    setError('');
    setNoteText(SAMPLE_VOICE_NOTE);
    void parseRequirementText(SAMPLE_VOICE_NOTE);
  };

  const updateDraft = (index: number, patch: Partial<JobDraft>) => {
    setDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  };

  const removeDraft = (index: number) => {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  const totalDraftCost = drafts.reduce((sum, d) => sum + d.count * d.rate, 0);

  const handlePostJobs = async () => {
    if (!drafts.length || posting) return;
    setPosting(true);
    setError('');
    try {
      const res = await api.createJobs(contractor.id, drafts);
      setDrafts([]);
      setUnclear([]);
      setNoteText('');
      setPostBanner(
        `${res.jobs.length} काम पोस्ट। ₹${res.total_charged} जमा (मजदूरी ₹${res.held_amount} + ${res.fee_pct}% सेवा शुल्क ₹${res.fee_amount})। / Posted ${res.jobs.length} job(s). ₹${res.total_charged} held up front: wages ₹${res.held_amount} + ${res.fee_pct}% service fee ₹${res.fee_amount}. Crew guaranteed.`,
      );
      await loadJobs();
      onActivity?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'काम पोस्ट नहीं हो सका / Failed to post jobs');
    } finally {
      setPosting(false);
    }
  };

  const handleCheckin = async (assignmentId: string) => {
    const otp = (otpInputs[assignmentId] ?? '').trim();
    if (!otp) {
      setError('कृपया मज़दूर का OTP डालें / Please enter worker OTP');
      return;
    }
    setCheckinBusyId(assignmentId);
    setError('');
    try {
      await api.checkinAssignment(assignmentId, otp);
      setOtpInputs((prev) => ({ ...prev, [assignmentId]: '' }));
      await loadJobs();
      onActivity?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP जांच विफल / Check-in failed');
    } finally {
      setCheckinBusyId(null);
    }
  };

  const handleNoShow = async (assignmentId: string, name: string) => {
    setCheckinBusyId(assignmentId);
    setError('');
    try {
      const res = await api.markNoShow(assignmentId);
      setPostBanner(
        `${name} नहीं आए। जगह खाली, ${res.standby} स्टैंडबाय मज़दूर उपलब्ध। / ${name} did not show. Spot reopened; ${res.standby} standby worker(s) can take it.`,
      );
      await loadJobs();
      onActivity?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'रिप्लेस नहीं हो सका / Replacement failed');
    } finally {
      setCheckinBusyId(null);
    }
  };

  const registerUrl = api.wageRegisterUrl(contractor.id);

  const toggleInvoice = async (jobId: string) => {
    if (invoices[jobId]) {
      setInvoices(({ [jobId]: _, ...rest }) => rest);
      return;
    }
    try {
      const inv = await api.getInvoice(jobId);
      setInvoices((prev) => ({ ...prev, [jobId]: inv }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load invoice');
    }
  };

  const handleCompleteJob = async (job: Job) => {
    // Only workers who checked in with their code are paid; the server refuses the rest.
    const eligible = job.assignments.filter((a) => a.status === 'checked_in');
    if (!eligible.length) {
      setError('पहले OTP से चेक-इन करें / Check workers in with their code first');
      return;
    }
    const attendance = eligible.map((a) => ({
      assignment_id: a.id,
      hours: Number(hoursInputs[a.id] ?? 8),
      ...(ratings[a.id] ? { rating: ratings[a.id] } : {}),
    }));
    setCompleteBusyId(job.id);
    setError('');
    try {
      const res = await api.completeJob(job.id, attendance);
      setSlipsByJob((prev) => ({ ...prev, [job.id]: res }));
      await loadJobs();
      onActivity?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'मजदूरी जारी नहीं हो सकी / Wage release failed');
    } finally {
      setCompleteBusyId(null);
    }
  };

  return (
    <div className="contractor-screen">
      {/* Voice Requirement Input */}
      <section className="card">
        <h1 className="bilingual-stack" style={{ margin: '0 0 12px', fontSize: 22 }}>
          <span className="hi-main">{t.app.contractorHeading}</span>
          <span className="en-sub">Record Requirement by Voice · {contractor.name}</span>
        </h1>

        {speechSupported && (
          <button
            type="button"
            className={`btn-block ${listening ? 'btn-danger' : 'btn-primary'}`}
            onClick={toggleVoiceNote}
            disabled={parsing}
          >
            <span className="bilingual-center">
              <span className="hi-main">
                {listening ? 'सुन रहे हैं... रोकने के लिए दबाएं' : 'माइक दबाकर ज़रूरत बोलें'}
              </span>
              <span className="en-sub">
                {listening
                  ? 'Listening... Tap to stop'
                  : 'e.g. "Kal Sector 62 mein 2 mistri 800 rupaye"'}
              </span>
            </span>
          </button>
        )}

          <button
            type="button"
            className="chip-btn sample-note-btn"
            onClick={tryVoiceSample}
            disabled={parsing || listening}
            style={{ marginTop: 10 }}
          >
            नमूना आवाज़ नोट भरें · Try voice sample
          </button>

          <div className="field-block" style={{ marginTop: 12 }}>
            <label className="bilingual-stack" htmlFor="contractor-note">
              <span className="hi-main">ज़रूरत लिखें या सुधारें</span>
              <span className="en-sub">Voice note transcript / text fallback</span>
            </label>
            <textarea
              id="contractor-note"
              className="fallback-textarea"
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="जैसे: कल सेक्टर 62 में 2 मिस्त्री 800 रुपये रोज़ और 1 हेल्पर 600 रुपये"
            />
            <button
              type="button"
              className="btn-secondary btn-block"
              onClick={() => void parseRequirementText(noteText)}
              disabled={parsing || !noteText.trim()}
            >
              <span className="bilingual-center">
                <span className="hi-main">{parsing ? 'समझ रहे हैं...' : 'काम कार्ड बनाएं'}</span>
                <span className="en-sub">{parsing ? 'Parsing...' : 'Parse into Job Cards'}</span>
              </span>
            </button>
          </div>
      </section>

      {speechNotice && (
        <div className="alert alert-warn" role="status">
          <div>{speechNotice}</div>
          <div className="en-sub">ऊपर &quot;Try voice sample&quot; दबाएं या बॉक्स में लिखकर कार्ड बनाएं।</div>
        </div>
      )}

      {error && (
        <div className="alert alert-err" role="alert">
          {error}
        </div>
      )}

      {postBanner && (
        <div className="alert alert-ok" role="status">
          {postBanner}
        </div>
      )}

      {/* Parsed Job Drafts */}
      {drafts.length > 0 && (
        <section className="card drafts-card" aria-label="Parsed job drafts">
          <div className="section-head">
            <div className="bilingual-stack">
              <span className="hi-main">इन कामों की पुष्टि करें</span>
              <span className="en-sub">Confirm Parsed Job Cards</span>
            </div>
            <span className="held-pill">मजदूरी ₹{totalDraftCost} + 12% शुल्क</span>
          </div>

          {unclear.length > 0 && (
            <div className="alert alert-warn" role="status">
              <div>यह हिस्सा समझ नहीं आया / Unclear parts: {unclear.join(', ')}</div>
            </div>
          )}

          <div className="draft-list">
            {drafts.map((d, idx) => (
              <div className="draft-item" key={`${d.skill}-${idx}`}>
                <div className="draft-grid">
                  <label className="field-block">
                    <span className="en-sub">काम · Skill</span>
                    <select
                      className="input-control"
                      value={d.skill}
                      onChange={(e) => updateDraft(idx, { skill: e.target.value as Skill })}
                    >
                      {SKILLS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.hi} ({s.en})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field-block">
                    <span className="en-sub">संख्या · Count</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className="input-control"
                      value={d.count}
                      onChange={(e) =>
                        updateDraft(idx, { count: Math.max(1, Number(e.target.value) || 1) })
                      }
                    />
                  </label>

                  <label className="field-block">
                    <span className="en-sub">दैनिक रेट · Rate (₹)</span>
                    <input
                      type="number"
                      min={100}
                      step={50}
                      className="input-control"
                      value={d.rate}
                      onChange={(e) =>
                        updateDraft(idx, { rate: Math.max(100, Number(e.target.value) || 100) })
                      }
                    />
                  </label>

                  <label className="field-block">
                    <span className="en-sub">साइट · Site</span>
                    <input
                      type="text"
                      className="input-control"
                      value={d.site}
                      onChange={(e) => updateDraft(idx, { site: e.target.value })}
                    />
                  </label>
                </div>

                <div className="draft-footer">
                  <span className="en-sub">
                    {d.date} · {d.start_time} · चौक: {d.chowk}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary btn-compact"
                    onClick={() => removeDraft(idx)}
                  >
                    हटाएं · Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn-success btn-block"
            onClick={() => void handlePostJobs()}
            disabled={posting}
          >
            <span className="bilingual-center">
              <span className="hi-main">
                {posting ? 'पोस्ट हो रहा है...' : `काम पोस्ट करें + ₹${totalDraftCost} मजदूरी होल्ड करें`}
              </span>
              <span className="en-sub">
                {posting ? 'Posting...' : `Post Jobs + Hold ₹${totalDraftCost} Wages`}
              </span>
            </span>
          </button>
        </section>
      )}

      {/* Live Crew List */}
      <section className="card" aria-label="Live crew list">
        <div className="section-head">
          <div className="bilingual-stack">
            <span className="hi-main">लाइव मज़दूर सूची</span>
            <span className="en-sub">Live Crew, OTP Check-In & Wage Release</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {registerUrl && (
              <a className="btn-secondary btn-compact" href={registerUrl} download>
                वेतन रजिस्टर · Wage register
              </a>
            )}
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => void loadJobs()}
              disabled={loadingJobs}
            >
              रीफ्रेश · Refresh
            </button>
          </div>
        </div>

        {analytics && analytics.jobs > 0 && (
          <div className="an-grid" aria-label="Contractor analytics">
            <div><b>{analytics.attendance_rate === null ? '—' : `${analytics.attendance_rate}%`}</b><span>हाज़िरी · attendance</span></div>
            <div><b>{analytics.worker_days}</b><span>पक्के दिन · paid worker-days</span></div>
            <div><b>₹{analytics.wages_paid.toLocaleString('en-IN')}</b><span>मजदूरी · wages paid</span></div>
            <div><b>{analytics.no_shows}</b><span>नहीं आए · no-shows replaced</span></div>
            <div><b>{analytics.avg_rating ?? '—'}{analytics.avg_rating ? '★' : ''}</b><span>काम की रेटिंग · quality</span></div>
            <div><b>₹{analytics.fees_paid.toLocaleString('en-IN')}</b><span>सेवा शुल्क · service fees</span></div>
          </div>
        )}

        {loadingJobs ? (
          <p>लोड हो रहा है... / Loading crew...</p>
        ) : jobs.length === 0 ? (
          <p>अभी कोई सक्रिय काम नहीं है। / No jobs posted for this contractor yet.</p>
        ) : (
          <div className="jobs-list">
            {jobs.map((job) => {
              const slipsData = slipsByJob[job.id];
              const isDone = job.status === 'done';
              const hasActiveCrew = job.assignments.some((a) => a.status !== 'declined');

              return (
                <article className="job-card" key={job.id}>
                  <div className="job-card-head">
                    <div className="bilingual-stack">
                      <span className="hi-main" style={{ fontSize: 20 }}>
                        {job.site} · {job.skill} × {job.count}
                      </span>
                      <span className="en-sub">
                        {job.date} ({job.start_time}) · ₹{job.rate}/day · status: {job.status}
                      </span>
                    </div>
                  </div>

                  {job.assignments.length === 0 ? (
                    <p className="en-sub">अभी कोई मज़दूर नहीं जुड़ा। / Waiting for matching workers.</p>
                  ) : (
                    <div className="crew-list">
                      {job.assignments.map((asg) => {
                        const badge = STATUS_BADGE[asg.status];
                        const canCheckin = asg.status === 'accepted' || asg.status === 'offered';
                        const canEnterHours = !isDone && asg.status !== 'declined';

                        return (
                          <div className="crew-row" key={asg.id}>
                            <div className="crew-top">
                              <div className="bilingual-stack">
                                <span className="hi-main">{asg.worker_name}</span>
                                <span className="en-sub">
                                  उपस्थिति स्कोर: {Math.round(asg.worker_showup_rate * 100)}% show-up
                                </span>
                              </div>
                              <span className={`status-chip ${badge.cls}`}>
                                {badge.hi} · {badge.en}
                              </span>
                            </div>

                            {canCheckin && !isDone && (
                              <div className="checkin-row">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  className="input-control otp-input"
                                  placeholder={mock ? 'OTP (4829)' : 'OTP डालें'}
                                  aria-label={`OTP for ${asg.worker_name}`}
                                  value={otpInputs[asg.id] ?? ''}
                                  onChange={(e) =>
                                    setOtpInputs((prev) => ({ ...prev, [asg.id]: e.target.value }))
                                  }
                                />
                                <button
                                  type="button"
                                  className="btn-primary btn-compact"
                                  onClick={() => void handleCheckin(asg.id)}
                                  disabled={checkinBusyId === asg.id}
                                >
                                  {checkinBusyId === asg.id ? '...' : 'OTP चेक-इन · Check In'}
                                </button>
                                {asg.status === 'accepted' && (
                                  <button
                                    type="button"
                                    className="btn-secondary btn-compact"
                                    onClick={() => void handleNoShow(asg.id, asg.worker_name)}
                                    disabled={checkinBusyId === asg.id}
                                    title="Worker did not arrive: free the spot for a standby worker"
                                  >
                                    नहीं आया · No-show, replace
                                  </button>
                                )}
                              </div>
                            )}

                            {canEnterHours && (
                              <div className="hours-row">
                                <label className="hours-label" htmlFor={`hrs-${asg.id}`}>
                                  <span>हाज़िरी घंटे · Hours:</span>
                                </label>
                                <input
                                  id={`hrs-${asg.id}`}
                                  type="number"
                                  min={0}
                                  max={16}
                                  step={1}
                                  className="input-control hours-input"
                                  value={hoursInputs[asg.id] ?? 8}
                                  onChange={(e) =>
                                    setHoursInputs((prev) => ({
                                      ...prev,
                                      [asg.id]: Math.max(0, Math.min(16, Number(e.target.value) || 0)),
                                    }))
                                  }
                                />
                                {asg.status === 'checked_in' && (
                                  <select
                                    className="input-control rating-select"
                                    aria-label={`Quality rating for ${asg.worker_name}`}
                                    value={ratings[asg.id] ?? ''}
                                    onChange={(e) => setRatings((prev) => ({ ...prev, [asg.id]: Number(e.target.value) }))}
                                  >
                                    <option value="">रेटिंग · Rate</option>
                                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
                                  </select>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!isDone && hasActiveCrew && (
                    <button
                      type="button"
                      className="btn-success btn-block"
                      onClick={() => void handleCompleteJob(job)}
                      disabled={completeBusyId === job.id}
                    >
                      <span className="bilingual-center">
                        <span className="hi-main">
                          {completeBusyId === job.id ? 'मजदूरी भेज रहे हैं...' : 'मजदूरी जारी करें'}
                        </span>
                        <span className="en-sub">
                          {completeBusyId === job.id ? 'Releasing...' : 'Release Wages & Generate Slips'}
                        </span>
                      </span>
                    </button>
                  )}

                  {slipsData && <WageSlipsList data={slipsData} />}

                  <button type="button" className="btn-secondary btn-compact" style={{ marginTop: 8 }} onClick={() => void toggleInvoice(job.id)}>
                    {invoices[job.id] ? 'बिल छुपाएँ · Hide invoice' : isDone ? 'बिल · Invoice' : 'अनुमानित बिल · Pro-forma invoice'}
                  </button>
                  {invoices[job.id] && <InvoiceView inv={invoices[job.id]} />}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function WageSlipsList({ data }: { data: CompleteResponse }) {
  return (
    <div className="slips-box" aria-label="Wage slips">
      <div className="alert alert-ok" style={{ marginBottom: 10 }}>
        <div>कुल जारी मजदूरी: ₹{data.released_total}</div>
        <div className="en-sub">
          Released to workers the same day: ₹{data.released_total} · Kal Kaam service fee: ₹{data.fee_earned}
        </div>
      </div>
      <div className="slips-list">
        {data.slips.map((slip: WageSlip) => (
          <div className="slip-card" key={slip.slip_no}>
            <div className="slip-top">
              <strong>{slip.worker_name}</strong>
              <span className="slip-amount">₹{slip.wage}</span>
            </div>
            <div className="en-sub">
              स्लिप #{slip.slip_no} · {slip.date} · {slip.hours} घंटे / hrs
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InvoiceView({ inv }: { inv: Invoice }) {
  const r = (n: number) => '₹' + n.toLocaleString('en-IN');
  return (
    <div className="inv" aria-label="Invoice">
      <div className="bilingual-stack" style={{ marginBottom: 8 }}>
        <span className="hi-main">{inv.kind === 'final' ? 'बिल' : 'अनुमानित बिल'} · {inv.invoice_no}</span>
        <span className="en-sub">{inv.kind === 'final' ? 'Invoice' : 'Pro-forma invoice'} · {inv.contractor_name} · {inv.site} · {inv.date}</span>
      </div>
      <table>
        <tbody>
          {inv.lines.map((l, i) => <tr key={i}><td>{l.label}</td><td>{r(l.amount)}</td></tr>)}
          <tr className="inv-total"><td>कुल · Total</td><td>{r(inv.total)}</td></tr>
        </tbody>
      </table>
      <p className="en-sub" style={{ marginBottom: 0 }}>{inv.note}</p>
    </div>
  );
}
