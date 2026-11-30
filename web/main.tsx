import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

type Health = {
  ok: boolean;
  counts: Record<string, number>;
  keys: Record<string, string>;
};

// Phase 0 placeholder. Worker call, contractor and record screens come in Phases 2-4.
function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setError('Server not reachable'));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
      <h1>Kal Kaam</h1>
      <p>Kal ka kaam, aaj ek call mein. Voice-only work exchange for daily-wage workers.</p>
      {error && <p role="alert">{error}</p>}
      {health && (
        <ul>
          {Object.entries(health.counts).map(([k, v]) => (
            <li key={k}>{k}: {v}</li>
          ))}
          {Object.entries(health.keys).map(([k, v]) => (
            <li key={k}>{k}: {v}</li>
          ))}
        </ul>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
