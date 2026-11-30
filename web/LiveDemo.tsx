import { useState } from 'react';
import { LANGUAGES } from '../shared/languages.ts';
import type { Lang } from '../shared/types.ts';
import { api, type ContractorSummary, type WorkerSummary } from './api.ts';
import { Contractor } from './Contractor.tsx';
import { getUiDict, useSiteLang } from './i18n.ts';
import { RecordScreen } from './Record.tsx';
import { WorkerCall } from './WorkerCall.tsx';

interface Props {
  worker: WorkerSummary;
  contractor: ContractorSummary;
  onViewCertificate: () => void;
}

// Both sides of the marketplace at once: the worker's phone, the contractor's desk, the worker's record.
export function LiveDemo({ worker, contractor, onViewCertificate }: Props) {
  const [siteLang, setSiteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const [round, setRound] = useState(0); // bump to remount panels after a reset
  const [syncTick, setSyncTick] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState('');
  const triggerSync = () => setSyncTick((x) => x + 1);

  const reset = async () => {
    setResetting(true);
    setMsg('');
    try {
      await api.resetDemo();
      setRound((r) => r + 1);
      setMsg('Demo reset: Ramesh is back at 89 days with fresh jobs.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="ld" lang={siteLang}>
      <div className="ld-head">
        <div>
          <a className="ld-back" href="#">← {t.brandSub}</a>
          <h1>{t.app.demoHeading}</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="lp-lang-select"
            aria-label="Demo language (30 Indian languages)"
            value={siteLang}
            onChange={(e) => setSiteLang(e.target.value as Lang)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native} ({l.english})
              </option>
            ))}
          </select>
          <button type="button" className="ld-reset" onClick={() => void reset()} disabled={resetting}>
            {resetting ? '...' : t.app.demoReset}
          </button>
        </div>
      </div>

      <ol className="ld-steps">
        {t.app.demoSteps.map(([title, sub], i) => (
          <li key={i}>
            <span className="ld-n">{i + 1}</span>
            <span><b>{title}</b><small>{sub}</small></span>
          </li>
        ))}
      </ol>
      {msg && <p className="ld-msg" role="status">{msg}</p>}

      <div className="ld-grid" key={round}>
        <section className="ld-col" aria-label="Worker phone">
          <h2 className="ld-label">{t.app.workerPhoneLabel} <small>{worker.name}</small></h2>
          <div className="ld-phone">
            <div className="ld-notch" />
            <WorkerCall worker={worker} initialLang={siteLang} onTurnComplete={triggerSync} />
          </div>
        </section>

        <section className="ld-col" aria-label="Contractor desk">
          <h2 className="ld-label">{t.app.contractorLabel} <small>{contractor.name}</small></h2>
          <Contractor contractor={contractor} live refreshKey={syncTick} onActivity={triggerSync} />
        </section>

        <section className="ld-col" aria-label="Worker record">
          <h2 className="ld-label">{t.app.recordLabel} <small>{worker.name}</small></h2>
          <RecordScreen worker={worker} onViewCertificate={onViewCertificate} live refreshKey={syncTick} />
        </section>
      </div>
    </div>
  );
}
