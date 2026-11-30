import { useCallback, useEffect, useState } from 'react';
import { LANGUAGES } from '../shared/languages.ts';
import type { CrewLeadSummary, CrewLeadView, FillResponse, Lang, Skill } from '../shared/types.ts';
import { api } from './api.ts';
import { getUiDict, useSiteLang } from './i18n.ts';

const SKILLS: { value: Skill; hi: string; en: string }[] = [
  { value: 'mistri', hi: 'मिस्त्री', en: 'Mason' },
  { value: 'helper', hi: 'हेल्पर', en: 'Helper' },
  { value: 'beldar', hi: 'बेलदार', en: 'Labourer' },
  { value: 'painter', hi: 'पेंटर', en: 'Painter' },
  { value: 'plumber', hi: 'प्लंबर', en: 'Plumber' },
  { value: 'electrician', hi: 'बिजली', en: 'Electrician' },
  { value: 'carpenter', hi: 'बढ़ई', en: 'Carpenter' },
  { value: 'welder', hi: 'वेल्डर', en: 'Welder' },
  { value: 'loading', hi: 'लोडिंग', en: 'Loading' },
];
const skillLabel = (s: Skill) => SKILLS.find((x) => x.value === s)?.hi ?? s;
const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

const EMPTY_FORM = { name: '', phone: '', skills: [] as Skill[], min_rate: 600, lang: 'hi' as Lang, id_checked: false };

// The mukadam's portal: their crew, open crew requests they can fill, and their commission.
export function CrewLead() {
  const [siteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const [leads, setLeads] = useState<CrewLeadSummary[]>([]);
  const [leadId, setLeadId] = useState('');
  const [view, setView] = useState<CrewLeadView | null>(null);
  const [picked, setPicked] = useState<Record<string, string[]>>({}); // job_id -> worker ids
  const [form, setForm] = useState(EMPTY_FORM);
  const [result, setResult] = useState<FillResponse | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.listCrewLeads().then((l) => {
      setLeads(l);
      if (l.length) setLeadId((prev) => prev || l[0].id);
    }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load crew leads'));
  }, []);

  const load = useCallback(async () => {
    if (!leadId) return;
    try {
      setView(await api.getCrewLead(leadId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load crew');
    }
  }, [leadId]);

  useEffect(() => {
    setResult(null);
    setMsg('');
    setError('');
    void load();
    const t = setInterval(() => void load(), 3000);
    return () => clearInterval(t);
  }, [load]);

  const toggle = (jobId: string, wid: string) =>
    setPicked((p) => {
      const cur = p[jobId] ?? [];
      return { ...p, [jobId]: cur.includes(wid) ? cur.filter((x) => x !== wid) : [...cur, wid] };
    });

  const fill = async (jobId: string) => {
    setBusy(true);
    setError('');
    try {
      const r = await api.fillCrew(leadId, jobId, picked[jobId] ?? []);
      setResult(r);
      setPicked((p) => ({ ...p, [jobId]: [] }));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not book the crew');
    } finally {
      setBusy(false);
    }
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const w = await api.registerCrewWorker(leadId, { ...form, phone: form.phone.startsWith('+') ? form.phone : `+91${form.phone}` });
      setMsg(`${w.name} जुड़ गए · ${w.name} added to your crew.`);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not register worker');
    } finally {
      setBusy(false);
    }
  };

  if (!leads.length && !error) return <section className="card"><p>लोड हो रहा है… / Loading…</p></section>;

  return (
    <div className="crew-screen">
      <section className="card">
        <div className="bilingual-stack">
          <span className="hi-main" style={{ fontSize: 22 }}>{t.app.crewHeading}</span>
          <span className="en-sub">Crew lead portal: bring your crew, fill requests, earn on every paid day</span>
        </div>
        <label className="picker-label" style={{ marginTop: 12 }}>
          <span className="picker-title"><span>मुकादम चुनें (डेमो)</span><span className="en">Demo crew lead</span></span>
          <select className="input-control" value={leadId} onChange={(e) => setLeadId(e.target.value)}>
            {leads.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.chowk_name}</option>)}
          </select>
        </label>
        {view && (
          <div className="crew-earn">
            <div><b>{inr(view.earnings_total)}</b><span>कमीशन · commission earned</span></div>
            <div><b>{view.workers.length}</b><span>मज़दूर · workers in crew</span></div>
            <div><b>{view.lead.commission_pct}%</b><span>हर पक्के दिन पर · of every paid day, from Kal Kaam's fee</span></div>
          </div>
        )}
      </section>

      {error && <div className="alert alert-warn" role="alert">{error}</div>}
      {msg && <div className="alert alert-ok" role="status">{msg}</div>}

      {result && (
        <section className="card" aria-label="Booked crew">
          <div className="alert alert-ok" style={{ marginBottom: 10 }}>
            क्रू बुक · Crew booked. Give each worker their check-in code:
          </div>
          <ul className="crew-codes">
            {result.filled.map((f) => <li key={f.worker_id}><span>{f.worker_name}</span><b>{f.otp.split('').join(' ')}</b></li>)}
          </ul>
        </section>
      )}

      <section className="card">
        <div className="bilingual-stack" style={{ marginBottom: 10 }}>
          <span className="hi-main">कल के काम की माँग</span>
          <span className="en-sub">Open crew requests your crew can fill</span>
        </div>
        {!view?.requests.length ? (
          <p className="en-sub">अभी कोई माँग नहीं · No open requests for your crew's trades right now.</p>
        ) : (
          view.requests.map((r) => {
            const eligible = view.workers.filter((w) => w.skills.includes(r.skill) && w.min_rate <= r.rate);
            const chosen = picked[r.job_id] ?? [];
            return (
              <article className="job-card" key={r.job_id}>
                <div className="bilingual-stack">
                  <span className="hi-main" style={{ fontSize: 19 }}>{skillLabel(r.skill)} × {r.spots_left} · {inr(r.rate)}/दिन</span>
                  <span className="en-sub">{r.contractor_name} · {r.site} · {r.chowk_name} · {r.date} {r.start_time}</span>
                </div>
                {eligible.length === 0 ? (
                  <p className="en-sub">आपके क्रू में इस काम के लिए कोई नहीं · Nobody in your crew fits this rate and trade.</p>
                ) : (
                  <div className="crew-pick">
                    {eligible.map((w) => (
                      <label key={w.id} className={`chip-check ${chosen.includes(w.id) ? 'on' : ''}`}>
                        <input type="checkbox" checked={chosen.includes(w.id)} onChange={() => toggle(r.job_id, w.id)} />
                        {w.name}
                      </label>
                    ))}
                  </div>
                )}
                <button type="button" className="btn-primary btn-block" disabled={busy || !chosen.length || chosen.length > r.spots_left}
                  onClick={() => void fill(r.job_id)}>
                  {chosen.length > r.spots_left ? `सिर्फ ${r.spots_left} जगह · Only ${r.spots_left} spot(s)` : `मेरे क्रू से भरें · Fill with my crew (${chosen.length})`}
                </button>
              </article>
            );
          })
        )}
      </section>

      <section className="card">
        <div className="bilingual-stack" style={{ marginBottom: 10 }}>
          <span className="hi-main">मेरा क्रू</span><span className="en-sub">My crew</span>
        </div>
        <ul className="crew-members">
          {view?.workers.map((w) => (
            <li key={w.id}>
              <div>
                <b>{w.name}</b>
                <span className="en-sub">{w.skills.map(skillLabel).join(', ')} · {inr(w.min_rate)}+ · {Math.round(w.showup_rate * 100)}% show-up{w.avg_rating ? ` · ${w.avg_rating}★` : ''}</span>
              </div>
              <span className={`status-chip ${w.id_checked ? 'chip-ok' : 'chip-warn'}`}>{w.id_checked ? 'ID देखी · ID checked' : 'ID बाकी · ID pending'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <form onSubmit={(e) => void register(e)} className="crew-form">
          <div className="bilingual-stack"><span className="hi-main">नया मज़दूर जोड़ें</span><span className="en-sub">Add a worker to your crew</span></div>
          <input className="input-control" placeholder="नाम · Name" value={form.name} maxLength={60}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input-control" placeholder="मोबाइल · Mobile (10 digits)" inputMode="tel" value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          <div className="crew-pick" role="group" aria-label="Skills">
            {SKILLS.map((s) => (
              <label key={s.value} className={`chip-check ${form.skills.includes(s.value) ? 'on' : ''}`}>
                <input type="checkbox" checked={form.skills.includes(s.value)}
                  onChange={() => setForm({ ...form, skills: form.skills.includes(s.value) ? form.skills.filter((x) => x !== s.value) : [...form.skills, s.value] })} />
                {s.hi} · {s.en}
              </label>
            ))}
          </div>
          <label className="hours-label">न्यूनतम रोज़ · Minimum daily rate (₹)
            <input className="input-control" type="number" min={100} max={5000} step={10} value={form.min_rate}
              onChange={(e) => setForm({ ...form, min_rate: Number(e.target.value) })} />
          </label>
          <select className="input-control" value={form.lang} onChange={(e) => setForm({ ...form, lang: e.target.value as Lang })} aria-label="Call language">
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native} — {l.english}
              </option>
            ))}
          </select>
          <label className="chip-check">
            <input type="checkbox" checked={form.id_checked} onChange={(e) => setForm({ ...form, id_checked: e.target.checked })} />
            मैंने पहचान पत्र देखा · I checked their ID (the number is not stored)
          </label>
          <button type="submit" className="btn-success btn-block" disabled={busy || !form.skills.length}>जोड़ें · Add to crew</button>
        </form>
      </section>

      {!!view?.earnings.length && (
        <section className="card">
          <div className="bilingual-stack" style={{ marginBottom: 10 }}><span className="hi-main">कमीशन</span><span className="en-sub">Commission, newest first</span></div>
          <ul className="crew-members">
            {view.earnings.map((e, i) => <li key={i}><span>{e.date} · {e.worker_name}</span><b>{inr(e.amount)}</b></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
