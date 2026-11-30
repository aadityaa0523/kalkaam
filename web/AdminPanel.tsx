import { useCallback, useEffect, useState } from 'react';
import type { AdminOverview } from '../shared/types.ts';
import { api } from './api.ts';
import { getUiDict, useSiteLang } from './i18n.ts';

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export function AdminPanel() {
  const [siteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.getAdminOverview());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load admin overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <section className="card">
        <p style={{ margin: 0 }}>ऑपरेशंस डेटा लोड हो रहा है... / Loading operations panel...</p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="card">
        <div className="alert alert-err" role="alert">
          {error || 'डेटा उपलब्ध नहीं / Overview unavailable'}
        </div>
        <button type="button" className="btn-secondary btn-block" style={{ marginTop: 12 }} onClick={() => void load()}>
          रीफ्रेश · Retry
        </button>
      </section>
    );
  }

  return (
    <div className="crew-screen">
      <section className="card">
        <div className="section-head">
          <div className="bilingual-stack">
            <h1 className="hi-main" style={{ margin: 0, fontSize: 22 }}>
              {t.app.adminHeading}
            </h1>
            <span className="en-sub">Admin &amp; Operations Panel · Live Platform Ledger</span>
          </div>
          <button type="button" className="btn-secondary btn-compact" onClick={() => void load()} disabled={loading}>
            {loading ? '...' : 'रीफ्रेश · Refresh'}
          </button>
        </div>

        <div className="an-grid">
          <div>
            <b>{data.stats.workers}</b>
            <span>पंजीकृत मज़दूर · workers</span>
          </div>
          <div>
            <b>{data.stats.contractors}</b>
            <span>ठेकेदार · contractors</span>
          </div>
          <div>
            <b>{data.stats.open_jobs}</b>
            <span>खुले काम · open jobs</span>
          </div>
          <div>
            <b>{inr(data.escrow_held)}</b>
            <span>जमा एस्क्रो · escrow held</span>
          </div>
          <div>
            <b>{inr(data.stats.wages_recorded)}</b>
            <span>पक्की मजदूरी · wages logged</span>
          </div>
          <div>
            <b>{inr(data.fees_earned)}</b>
            <span>12% सेवा शुल्क · platform fee</span>
          </div>
        </div>
      </section>

      <section className="card" aria-label="Submitted inquiries">
        <div className="bilingual-stack" style={{ marginBottom: 10 }}>
          <span className="hi-main">नई पूछताछ और प्रोजेक्ट अनुरोध ({data.inquiries.length})</span>
          <span className="en-sub">Project & Onboarding Inquiries (from #inquiry)</span>
        </div>
        {data.inquiries.length === 0 ? (
          <p className="en-sub" style={{ margin: 0 }}>
            अभी कोई पूछताछ नहीं। होमपेज पर &quot;Get Started&quot; फ़ॉर्म भरकर जांचें। / No inquiries yet. Submit the Get Started form on the landing page to test live persistence.
          </p>
        ) : (
          <ul className="crew-members">
            {data.inquiries.map((inq) => (
              <li key={inq.id}>
                <div>
                  <b>
                    {inq.name} · {inq.phone}
                  </b>
                  <span className="en-sub">
                    {inq.id} · {inq.role}
                    {inq.company ? ` · ${inq.company}` : ''}
                    {inq.trade ? ` · ${inq.trade}` : ''}
                    {inq.headcount ? ` × ${inq.headcount}` : ''}
                  </span>
                  {inq.message && <span className="en-sub">{inq.message}</span>}
                </div>
                <span className="status-chip chip-info">{inq.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-label="Verified workers directory">
        <div className="bilingual-stack" style={{ marginBottom: 10 }}>
          <span className="hi-main">सत्यापित मज़दूर सूची ({data.workers.length})</span>
          <span className="en-sub">Worker Directory, ID Verification & BOCW Progress</span>
        </div>
        <ul className="crew-members">
          {data.workers.map((w) => (
            <li key={w.id}>
              <div>
                <b>{w.name}</b>
                <span className="en-sub">
                  {w.skills.join(', ')} · {w.chowk_name} · {inr(w.min_rate)}+ · {Math.round(w.showup_rate * 100)}% show-up ·{' '}
                  {w.verified_days}/90 days
                </span>
              </div>
              <span className={`status-chip ${w.id_checked ? 'chip-ok' : 'chip-warn'}`}>
                {w.id_checked ? 'ID जांची · Verified' : 'ID बाकी · Pending'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-label="Contractors directory">
        <div className="bilingual-stack" style={{ marginBottom: 10 }}>
          <span className="hi-main">ठेकेदार और कंपनियाँ ({data.contractors.length})</span>
          <span className="en-sub">Contractors & On-Time Pay Scores</span>
        </div>
        <ul className="crew-members">
          {data.contractors.map((c) => (
            <li key={c.id}>
              <div>
                <b>{c.name}</b>
                <span className="en-sub">
                  {c.phone} · {c.open_jobs} active job(s)
                </span>
              </div>
              <span className="status-chip chip-ok">{Math.round(c.paid_on_time_rate * 100)}% on time</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
