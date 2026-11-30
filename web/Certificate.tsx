import { useCallback, useEffect, useState } from 'react';
import type { CertificateData } from '../shared/types.ts';
import { api, type WorkerSummary } from './api.ts';
import { getUiDict, useSiteLang } from './i18n.ts';

interface CertificateProps {
  worker: WorkerSummary;
  onBack: () => void;
}

export function Certificate({ worker, onBack }: CertificateProps) {
  const [siteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const [data, setData] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const loadCert = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cert = await api.getWorkerCertificate(worker.id);
      setData(cert);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'प्रमाणपत्र लोड नहीं हो सका / Could not load certificate',
      );
    } finally {
      setLoading(false);
    }
  }, [worker.id]);

  useEffect(() => {
    void loadCert();
  }, [loadCert]);

  if (loading) {
    return (
      <section className="card">
        <p style={{ margin: 0 }}>प्रमाणपत्र तैयार हो रहा है... / Loading certificate...</p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="card">
        <div className="alert alert-err" role="alert">
          {error || 'प्रमाणपत्र नहीं मिला / Certificate unavailable'}
        </div>
        <button
          type="button"
          className="btn-secondary btn-block"
          style={{ marginTop: 12 }}
          onClick={onBack}
        >
          वापस जाएं · Back to Record
        </button>
      </section>
    );
  }

  return (
    <div className="certificate-screen">
      <div className="cert-actions no-print">
        <button type="button" className="btn-secondary" onClick={onBack}>
          <span className="bilingual-center">
            <span className="hi-main">{t.app.certBack}</span>
            <span className="en-sub">Back to Record</span>
          </span>
        </button>
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <span className="bilingual-center">
            <span className="hi-main">{t.app.certPrint}</span>
            <span className="en-sub">Print / Save A4 PDF</span>
          </span>
        </button>
      </div>

      <article className="certificate-sheet" aria-label="90-Day Employment Certificate Draft">
        <div className="cert-draft-banner">
          <div className="cert-draft-tag">ड्राफ्ट · DRAFT ({data.status})</div>
          <div className="cert-draft-sub">
            अहस्ताक्षरित ड्राफ्ट — ठेकेदार / यूनियन / श्रम बोर्ड के हस्ताक्षर के लिए
            <br />
            DRAFT, to be signed by contractor / union / board
          </div>
        </div>

        <header className="cert-header">
          <h1 className="cert-title">90-दिवसीय निर्माण कार्य प्रमाणपत्र (प्रारूप)</h1>
          <p className="cert-subtitle">
            90-Day Verified Work Experience Summary · Kal Kaam Work Exchange
          </p>
        </header>

        <section className="cert-worker-box">
          <div className="cert-kv">
            <span className="cert-k">मज़दूर का नाम · Worker Name</span>
            <span className="cert-v">{data.worker_name}</span>
          </div>
          <div className="cert-kv">
            <span className="cert-k">फ़ोन नंबर · Phone</span>
            <span className="cert-v">{data.worker_phone}</span>
          </div>
          <div className="cert-kv">
            <span className="cert-k">अवधि · Period</span>
            <span className="cert-v">
              {data.period_from} — {data.period_to}
            </span>
          </div>
          <div className="cert-kv">
            <span className="cert-k">कुल सत्यापित दिन · Total Verified Days</span>
            <span className="cert-v cert-total-days">{data.total_days} दिन / days</span>
          </div>
        </section>

        <section className="cert-table-section">
          <h2 className="cert-section-title">
            ठेकेदार अनुसार कार्य विवरण · Contractor-wise Work Summary
          </h2>
          <div className="cert-table-wrap">
            <table className="cert-table">
              <thead>
                <tr>
                  <th>ठेकेदार · Contractor</th>
                  <th>से · From</th>
                  <th>तक · To</th>
                  <th>दिन · Days</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((entry, idx) => (
                  <tr key={`${entry.contractor_name}-${idx}`}>
                    <td>{entry.contractor_name}</td>
                    <td>{entry.from}</td>
                    <td>{entry.to}</td>
                    <td className="cert-num-cell">{entry.days}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>कुल योग · Total Verified Days</th>
                  <th className="cert-num-cell">{data.total_days}</th>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <p className="cert-note">
          <strong>नोट · Note:</strong> {data.note}
        </p>

        <section className="cert-signatures">
          <div className="sig-box">
            <div className="sig-line" />
            <div className="sig-label">मज़दूर के हस्ताक्षर / अंगूठा</div>
            <div className="en-sub">Worker Signature / Thumb</div>
          </div>
          <div className="sig-box">
            <div className="sig-line" />
            <div className="sig-label">ठेकेदार / नियोक्ता (मुहर सहित)</div>
            <div className="en-sub">Contractor / Employer Seal</div>
          </div>
          <div className="sig-box">
            <div className="sig-line" />
            <div className="sig-label">यूनियन / श्रम बोर्ड अधिकारी</div>
            <div className="en-sub">Union / Board Officer</div>
          </div>
        </section>
      </article>
    </div>
  );
}
