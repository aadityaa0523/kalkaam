import './styles.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, isMockMode, type ContractorSummary, type WorkerSummary } from './api.ts';

type Tab = 'call' | 'contractor' | 'record' | 'certificate';

const FALLBACK_WORKERS: WorkerSummary[] = [
  { id: 'w-ramesh', name: 'Ramesh Kumar', phone: '+910000000001', lang: 'hi' },
  { id: 'w-sunita', name: 'Sunita Devi', phone: '+910000000002', lang: 'hi' },
  { id: 'w-abdul', name: 'Abdul Rahman', phone: '+910000000003', lang: 'hi' },
  { id: 'w-mithun', name: 'Mithun Das', phone: '+910000000004', lang: 'bn' },
  { id: 'w-pappu', name: 'Pappu Yadav', phone: '+910000000005', lang: 'hi' },
];

const FALLBACK_CONTRACTORS: ContractorSummary[] = [
  { id: 'c-sharma', name: 'Sharma Builders', paid_on_time_rate: 0.98 },
  { id: 'c-gupta', name: 'Gupta Interiors', paid_on_time_rate: 0.81 },
];

function langLabel(lang: string): string {
  if (lang === 'bn') return 'বাংলা / BN';
  if (lang === 'en') return 'English / EN';
  return 'हिन्दी / HI';
}

function App() {
  const [tab, setTab] = useState<Tab>('call');
  const [workers, setWorkers] = useState<WorkerSummary[]>(FALLBACK_WORKERS);
  const [contractors, setContractors] = useState<ContractorSummary[]>(FALLBACK_CONTRACTORS);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('w-ramesh');
  const [selectedContractorId, setSelectedContractorId] = useState<string>('c-sharma');
  const [serverStatus, setServerStatus] = useState<'mock' | 'live' | 'offline'>(
    isMockMode() ? 'mock' : 'offline',
  );

  useEffect(() => {
    let active = true;
    const mock = isMockMode();

    api
      .getHealth()
      .then((h) => {
        if (active && h.ok) setServerStatus(mock ? 'mock' : 'live');
      })
      .catch(() => {
        if (active) setServerStatus(mock ? 'mock' : 'offline');
      });

    api
      .listWorkers()
      .then((list) => {
        if (!active || list.length === 0) return;
        setWorkers(list);
        setSelectedWorkerId((prev) => (list.some((w) => w.id === prev) ? prev : list[0].id));
      })
      .catch(() => {
        // keep fallback picker list if server is offline
      });

    api
      .listContractors()
      .then((list) => {
        if (!active || list.length === 0) return;
        setContractors(list);
        setSelectedContractorId((prev) => (list.some((c) => c.id === prev) ? prev : list[0].id));
      })
      .catch(() => {
        // keep fallback picker list if server is offline
      });

    return () => {
      active = false;
    };
  }, []);

  const currentWorker = workers.find((w) => w.id === selectedWorkerId) ?? workers[0];
  const currentContractor =
    contractors.find((c) => c.id === selectedContractorId) ?? contractors[0];

  const isContractorView = tab === 'contractor';

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <div className="header-top">
          <div className="brand">
            <span className="brand-hi">कल काम</span>
            <span className="brand-en">Kal Kaam · Voice Work Exchange</span>
          </div>
          <div className="header-badges">
            {serverStatus === 'mock' && <span className="pill pill-mock">मॉक डेमो · Mock</span>}
            {serverStatus === 'live' && <span className="pill pill-live">लाइव · Live</span>}
            {serverStatus === 'offline' && (
              <span className="pill pill-offline">सर्वर बंद · Offline</span>
            )}
          </div>
        </div>

        <div className="demo-picker-bar" aria-label="Demo profile picker">
          {!isContractorView ? (
            <label className="picker-label">
              <span className="picker-title">
                <span>मज़दूर चुनें (डेमो)</span>
                <span className="en">Demo Worker</span>
              </span>
              <select
                className="picker-select"
                value={currentWorker.id}
                onChange={(e) => setSelectedWorkerId(e.target.value)}
              >
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({langLabel(w.lang)})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="picker-label">
              <span className="picker-title">
                <span>ठेकेदार चुनें (डेमो)</span>
                <span className="en">Demo Contractor</span>
              </span>
              <select
                className="picker-select"
                value={currentContractor.id}
                onChange={(e) => setSelectedContractorId(e.target.value)}
              >
                {contractors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({Math.round(c.paid_on_time_rate * 100)}% समय पर भुगतान)
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </header>

      <main className="app-main">
        {serverStatus === 'offline' && (
          <div className="alert alert-warn no-print" role="status">
            <div>सर्वर से संपर्क नहीं हो रहा है। डेमो देखने के लिए URL में ?mock=1 जोड़ें।</div>
            <div className="en-sub">Server offline. Open with ?mock=1 to test in mock mode.</div>
          </div>
        )}

        {tab === 'call' && (
          <section className="card">
            <h1 className="bilingual-stack" style={{ margin: 0, fontSize: 22 }}>
              <span className="hi-main">मज़दूर कॉल स्क्रीन</span>
              <span className="en-sub">Worker Voice Call — {currentWorker.name} ({currentWorker.phone})</span>
            </h1>
            <p style={{ marginBottom: 0 }}>कॉल स्क्रीन अगले चरण में जुड़ रही है। / Coming in step 3.</p>
          </section>
        )}

        {tab === 'contractor' && (
          <section className="card">
            <h1 className="bilingual-stack" style={{ margin: 0, fontSize: 22 }}>
              <span className="hi-main">ठेकेदार स्क्रीन</span>
              <span className="en-sub">Contractor Desk — {currentContractor.name}</span>
            </h1>
            <p style={{ marginBottom: 0 }}>ठेकेदार स्क्रीन अगले चरण में जुड़ रही है। / Coming in step 4.</p>
          </section>
        )}

        {tab === 'record' && (
          <section className="card">
            <h1 className="bilingual-stack" style={{ margin: 0, fontSize: 22 }}>
              <span className="hi-main">90-दिन का रिकॉर्ड</span>
              <span className="en-sub">90-Day Verified Record — {currentWorker.name}</span>
            </h1>
            <p style={{ marginBottom: 0 }}>रिकॉर्ड स्क्रीन अगले चरण में जुड़ रही है। / Coming in step 5.</p>
          </section>
        )}

        {tab === 'certificate' && (
          <section className="card">
            <h1 className="bilingual-stack" style={{ margin: 0, fontSize: 22 }}>
              <span className="hi-main">90-दिन प्रमाणपत्र (ड्राफ्ट)</span>
              <span className="en-sub">Draft Certificate — {currentWorker.name}</span>
            </h1>
            <button type="button" className="btn-secondary" onClick={() => setTab('record')}>
              <span className="bilingual-center">
                <span className="hi-main">रिकॉर्ड पर वापस जाएं</span>
                <span className="en-sub">Back to Record</span>
              </span>
            </button>
          </section>
        )}
      </main>

      <nav className="bottom-nav no-print" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-tab ${tab === 'call' ? 'active' : ''}`}
          onClick={() => setTab('call')}
          aria-current={tab === 'call' ? 'page' : undefined}
        >
          <span className="hi-main">कॉल</span>
          <span className="en-sub">Worker Call</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === 'contractor' ? 'active' : ''}`}
          onClick={() => setTab('contractor')}
          aria-current={tab === 'contractor' ? 'page' : undefined}
        >
          <span className="hi-main">ठेकेदार</span>
          <span className="en-sub">Contractor</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === 'record' || tab === 'certificate' ? 'active' : ''}`}
          onClick={() => setTab('record')}
          aria-current={tab === 'record' || tab === 'certificate' ? 'page' : undefined}
        >
          <span className="hi-main">रिकॉर्ड</span>
          <span className="en-sub">Record</span>
        </button>
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
