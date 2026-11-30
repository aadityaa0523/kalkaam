import { useState } from 'react';
import { api, type ContractorSummary, type WorkerSummary } from './api.ts';
import { Contractor } from './Contractor.tsx';
import { RecordScreen } from './Record.tsx';
import { WorkerCall } from './WorkerCall.tsx';

interface Props {
  worker: WorkerSummary;
  contractor: ContractorSummary;
  onViewCertificate: () => void;
}

const STEPS = [
  { hi: 'रमेश कॉल करता है', en: 'Ramesh calls: press "Start call", say or tap "हाँ" twice' },
  { hi: 'साइट पर कोड', en: 'Contractor types the 4-digit code from the phone' },
  { hi: 'मज़दूरी जारी', en: 'Release wages: ₹750 the same evening' },
  { hi: '90वां दिन', en: 'Watch the ring hit 90 and the certificate unlock' },
];

// Both sides of the marketplace at once: the worker's phone, the contractor's desk, the worker's record.
export function LiveDemo({ worker, contractor, onViewCertificate }: Props) {
  const [round, setRound] = useState(0); // bump to remount panels after a reset
  const [syncTick, setSyncTick] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState('');
  const triggerSync = () => setSyncTick((t) => t + 1);

  const reset = async () => {
    setResetting(true);
    setMsg('');
    try {
      await api.resetDemo();
      setRound((r) => r + 1);
      setMsg('डेमो रीसेट · Demo reset: Ramesh is back at 89 days with fresh jobs.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="ld">
      <div className="ld-head">
        <div>
          <a className="ld-back" href="#">← कल काम</a>
          <h1>दोनों तरफ, लाइव · <span>Both sides, live</span></h1>
        </div>
        <button type="button" className="ld-reset" onClick={() => void reset()} disabled={resetting}>
          {resetting ? 'रीसेट हो रहा है…' : 'डेमो रीसेट · Reset demo'}
        </button>
      </div>

      <ol className="ld-steps">
        {STEPS.map((s, i) => (
          <li key={i}>
            <span className="ld-n">{i + 1}</span>
            <span><b>{s.hi}</b><small>{s.en}</small></span>
          </li>
        ))}
      </ol>
      {msg && <p className="ld-msg" role="status">{msg}</p>}

      <div className="ld-grid" key={round}>
        <section className="ld-col" aria-label="Worker phone">
          <h2 className="ld-label">मज़दूर का फ़ोन · Worker's phone <small>{worker.name}</small></h2>
          <div className="ld-phone">
            <div className="ld-notch" />
            <WorkerCall worker={worker} onTurnComplete={triggerSync} />
          </div>
        </section>

        <section className="ld-col" aria-label="Contractor desk">
          <h2 className="ld-label">ठेकेदार · Contractor <small>{contractor.name}</small></h2>
          <Contractor contractor={contractor} live refreshKey={syncTick} onActivity={triggerSync} />
        </section>

        <section className="ld-col" aria-label="Worker record">
          <h2 className="ld-label">पक्का रिकॉर्ड · Verified record <small>{worker.name}</small></h2>
          <RecordScreen worker={worker} onViewCertificate={onViewCertificate} live refreshKey={syncTick} />
        </section>
      </div>
    </div>
  );
}
