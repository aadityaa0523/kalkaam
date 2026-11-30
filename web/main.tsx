import './styles.css';
import './landing.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getLangMeta, isSupportedLang, LANGUAGES } from '../shared/languages.ts';
import type { Lang, Skill } from '../shared/types.ts';
import { AdminPanel } from './AdminPanel.tsx';
import { api, isMockMode, type ContractorSummary, type WorkerSummary } from './api.ts';
import { Certificate } from './Certificate.tsx';
import { Contractor } from './Contractor.tsx';
import { CrewLead } from './CrewLead.tsx';
import { getUiDict, useSiteLang } from './i18n.ts';
import { Landing } from './Landing.tsx';
import { LiveDemo } from './LiveDemo.tsx';
import { RecordScreen } from './Record.tsx';
import { WorkerCall } from './WorkerCall.tsx';

type Tab = 'call' | 'contractor' | 'crew' | 'record' | 'certificate' | 'admin';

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
  const m = getLangMeta(lang);
  return `${m.native} / ${m.code.toUpperCase()}`;
}

type Route = 'landing' | 'demo' | 'app' | 'cert';
const cleanHash = (h: string) => h.split('?')[0];
const routeOf = (h: string): Route => {
  const base = cleanHash(h);
  if (base === '#demo') return 'demo';
  if (base === '#cert') return 'cert';
  if (base === '#app' || base.startsWith('#app/')) return 'app';
  return 'landing';
};

const tabFromHash = (h: string): Tab | null => {
  const base = cleanHash(h);
  if (base === '#app/contractor') return 'contractor';
  if (base === '#app/crew') return 'crew';
  if (base === '#app/record') return 'record';
  if (base === '#app/admin') return 'admin';
  if (base === '#app') return 'call';
  return null;
};

const langFromHash = (h: string): Lang | undefined => {
  const idx = h.indexOf('?');
  if (idx < 0) return undefined;
  const code = new URLSearchParams(h.slice(idx + 1)).get('lang');
  return isSupportedLang(code) ? code : undefined;
};

const VALID_TRADES: Skill[] = ['mistri', 'helper', 'beldar', 'painter', 'plumber', 'electrician', 'loading', 'carpenter', 'welder'];

const tradeFromHash = (h: string): Skill | undefined => {
  const idx = h.indexOf('?');
  if (idx < 0) return undefined;
  const tr = new URLSearchParams(h.slice(idx + 1)).get('trade');
  return VALID_TRADES.includes(tr as Skill) ? (tr as Skill) : undefined;
};

function App() {
  const [siteLang, setSiteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const [route, setRoute] = useState<Route>(routeOf(window.location.hash));
  const [tab, setTab] = useState<Tab>(() => tabFromHash(window.location.hash) ?? 'call');
  const [hashLang, setHashLang] = useState<Lang | undefined>(() => langFromHash(window.location.hash));
  const [hashTrade, setHashTrade] = useState<Skill | undefined>(() => tradeFromHash(window.location.hash));
  const [showDemoControls, setShowDemoControls] = useState(false);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash;
      setRoute(routeOf(h));
      const nextTab = tabFromHash(h);
      if (nextTab) setTab(nextTab);
      setHashLang(langFromHash(h));
      setHashTrade(tradeFromHash(h));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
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

  if (route === 'landing') return <Landing />;
  if (route === 'demo')
    return (
      <LiveDemo
        worker={currentWorker}
        contractor={currentContractor}
        onViewCertificate={() => (window.location.hash = '#cert')}
      />
    );
  if (route === 'cert')
    return (
      <div className="app-shell">
        <main className="app-main">
          <Certificate worker={currentWorker} onBack={() => (window.location.hash = '#demo')} />
        </main>
      </div>
    );

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <div className="header-top">
          <a className="brand" href="#">
            <img className="lp-brand-img" src="/kalkaam-logo.jpg" alt="" width="34" height="34" />
            <div>
              <span className="brand-hi">{t.brandSub}</span>
              <span className="brand-en">Kal Kaam · 30 Languages</span>
            </div>
          </a>
          <div className="header-badges">
            <select
              className="app-lang-select"
              aria-label="App language (30 Indian languages)"
              value={siteLang}
              onChange={(e) => setSiteLang(e.target.value as Lang)}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="admin-pill-btn"
              onClick={() => setTab(tab === 'admin' ? 'call' : 'admin')}
            >
              {tab === 'admin' ? `← ${t.app.backBtn}` : t.app.adminBtn}
            </button>
            {serverStatus === 'mock' && <span className="pill pill-mock">मॉक डेमो · Mock</span>}
            {serverStatus === 'live' && <span className="pill pill-live">लाइव · Live</span>}
            {serverStatus === 'offline' && (
              <span className="pill pill-offline">सर्वर बंद · Offline</span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="demo-toggle"
          aria-expanded={showDemoControls}
          onClick={() => setShowDemoControls((v) => !v)}
        >
          डेमो कंट्रोल · Demo controls {showDemoControls ? '▴' : '▾'}
        </button>
        {showDemoControls && (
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
        )}
      </header>

      <main className="app-main">
        {serverStatus === 'offline' && (
          <div className="alert alert-warn no-print" role="status">
            <div>सर्वर से संपर्क नहीं हो रहा है। डेमो देखने के लिए URL में ?mock=1 जोड़ें।</div>
            <div className="en-sub">Server offline. Open with ?mock=1 to test in mock mode.</div>
          </div>
        )}

        {tab === 'call' && <WorkerCall worker={currentWorker} initialLang={hashLang ?? siteLang} />}

        {tab === 'contractor' && <Contractor contractor={currentContractor} initialTrade={hashTrade} />}

        {tab === 'crew' && <CrewLead />}

        {tab === 'admin' && <AdminPanel />}

        {tab === 'record' && (
          <RecordScreen worker={currentWorker} onViewCertificate={() => setTab('certificate')} />
        )}

        {tab === 'certificate' && (
          <Certificate worker={currentWorker} onBack={() => setTab('record')} />
        )}
      </main>

      <nav className="bottom-nav no-print" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-tab ${tab === 'call' ? 'active' : ''}`}
          onClick={() => setTab('call')}
          aria-current={tab === 'call' ? 'page' : undefined}
        >
          <span className="hi-main">{t.app.tabCall}</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === 'contractor' ? 'active' : ''}`}
          onClick={() => setTab('contractor')}
          aria-current={tab === 'contractor' ? 'page' : undefined}
        >
          <span className="hi-main">{t.app.tabContractor}</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === 'crew' ? 'active' : ''}`}
          onClick={() => setTab('crew')}
          aria-current={tab === 'crew' ? 'page' : undefined}
        >
          <span className="hi-main">{t.app.tabCrew}</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === 'record' || tab === 'certificate' ? 'active' : ''}`}
          onClick={() => setTab('record')}
          aria-current={tab === 'record' || tab === 'certificate' ? 'page' : undefined}
        >
          <span className="hi-main">{t.app.tabRecord}</span>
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
