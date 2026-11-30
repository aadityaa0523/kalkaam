import { useEffect, useState } from 'react';
import type { DemoStats } from '../shared/types.ts';
import { api } from './api.ts';

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

function Ring({ days, size = 168 }: { days: number; size?: number }) {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  const pct = Math.min(days / 90, 1);
  return (
    <svg className="lp-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${days} of 90 verified days`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="lp-ring-track" />
      <circle cx={size / 2} cy={size / 2} r={r} className="lp-ring-fill"
        strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="47%" textAnchor="middle" className="lp-ring-num">{days}</text>
      <text x="50%" y="64%" textAnchor="middle" className="lp-ring-sub">/ 90 दिन</text>
    </svg>
  );
}

export function Landing() {
  const [stats, setStats] = useState<DemoStats | null>(null);
  useEffect(() => {
    api.getStats().then(setStats).catch(() => setStats(null));
  }, []);

  return (
    <div className="lp">
      <header className="lp-nav">
        <a className="lp-brand" href="#">
          <span className="lp-brand-hi">कल काम</span>
          <span className="lp-brand-en">Kal Kaam</span>
        </a>
        <nav className="lp-links" aria-label="Sections">
          <a href="#how">कैसे · How</a>
          <a href="#why">क्यों अलग · Why us</a>
          <a className="lp-btn lp-btn-small" href="#demo">लाइव डेमो · Live demo</a>
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-text">
          <p className="lp-kicker">ठेकेदार और मज़दूर, दोनों के लिए · For construction contractors and their crews</p>
          <h1>
            <span className="lp-h1-hi">कल का काम,<br />आज एक कॉल में।</span>
            <span className="lp-h1-en">Guaranteed construction crews, paid the same day, booked by voice.</span>
          </h1>
          <p className="lp-lede">
            A contractor books a crew with one voice note and pays <b>wages + 12% up front</b>.
            Kal Kaam guarantees the crew shows up, or <b>replaces them by 9:30</b>, and pays every
            worker that evening. Workers need only a phone call: no app, no reading. Every verified
            day builds the 90-day record that unlocks welfare already owed to them.
          </p>
          <div className="lp-ctas">
            <a className="lp-btn" href="#demo">दोनों तरफ लाइव देखें · See both sides live</a>
            <a className="lp-btn lp-btn-ghost" href="#app">ऐप खोलें · Open the app</a>
          </div>
        </div>

        <div className="lp-hero-art" aria-hidden="true">
          <div className="lp-call">
            <div className="lp-call-top"><span className="lp-dot" /> कल काम · call in progress</div>
            <p className="lp-bubble lp-bubble-agent">कल 9 बजे, Sharma Builders, Block C. ₹750 रोज़। पैसा पहले से जमा है। पक्का करें?</p>
            <p className="lp-bubble lp-bubble-worker">हाँ, पक्का।</p>
            <p className="lp-bubble lp-bubble-agent">पक्का हो गया। आपका कोड है <b>5 9 0 9</b>।</p>
          </div>
          <div className="lp-art-row">
          <div className="lp-lock">
            <span className="lp-lock-icon" />
            <div><b>₹750 जमा</b><span>wages held before work</span></div>
          </div>
          <div className="lp-ringcard">
            <Ring days={89} />
            <p>1 more verified day → <b>labour-card certificate</b></p>
          </div>
          </div>
        </div>
      </section>

      <section className="lp-band" aria-label="The problem in numbers">
        <div className="lp-stat">
          <b>₹48,000 Cr+</b>
          <span>of construction-worker welfare money lies unspent</span>
        </div>
        <div className="lp-stat">
          <b>90 days</b>
          <span>of work a worker must prove to register. Chowk workers can't.</span>
        </div>
        <div className="lp-stat">
          <b>31 crore</b>
          <span>informal workers on e-Shram, most with no record of the work they do</span>
        </div>
        <p className="lp-src">Sources: India Forum (Feb 2026) and RTI-based reports on BOCW cess; YUVA policy brief; Lok Sabha reply on e-Shram (Jul 2026). Figures vary by source.</p>
      </section>

      <section className="lp-section" id="how">
        <h2><span>तीन कदम</span> How it works</h2>
        <ol className="lp-steps">
          <li>
            <span className="lp-step-n">01</span>
            <h3>बोलो · Call</h3>
            <p>A missed call, then the worker says skill, chowk and rate in Hindi or Bengali. Kal Kaam offers the nearest job that meets their rate, and reads out how reliably that contractor pays.</p>
          </li>
          <li>
            <span className="lp-step-n">02</span>
            <h3>काम · Work</h3>
            <p>"हाँ" confirms the job and gives a 4-digit code. The contractor's wages are already held. At the site, the code checks the worker in.</p>
          </li>
          <li>
            <span className="lp-step-n">03</span>
            <h3>सबूत · Proof</h3>
            <p>The contractor confirms attendance, wages are released the same day, and the day joins a verified record. At 90 days, a draft certificate is ready to sign.</p>
          </li>
        </ol>
      </section>

      <section className="lp-section lp-why" id="why">
        <h2><span>सिर्फ यहाँ</span> What only Kal Kaam does</h2>
        <div className="lp-grid">
          <div><h3>A crew guarantee, not a job listing</h3><p>Your crew checks in with their code by 9 am. Anyone who doesn't is replaced from the standby pool at that chowk.</p></div>
          <div><h3>Wages held, paid the same evening</h3><p>The contractor pays wages + 12% before the day starts. Workers are paid that evening, so nobody chases cash and nobody skips us.</p></div>
          <div><h3>Works on any phone</h3><p>A real phone line in Hindi, Bengali and English. Built for chowk workers on basic phones, whom every app-first rival misses.</p></div>
          <div><h3>Paperwork done</h3><p>Every paid day becomes a wage slip and a line in the wage register the labour codes ask for, plus a verified record toward the worker's 90-day welfare card.</p></div>
        </div>
        <p className="lp-model"><b>How Kal Kaam earns:</b> a 12% service fee on the wage bill, the model behind Instawork and Wonolo. A ₹750 day earns ₹90.</p>
      </section>

      <section className="lp-section lp-proof" aria-label="Live numbers">
        <h2><span>अभी लाइव</span> Running right now</h2>
        <div className="lp-counters">
          <div><b>{stats ? stats.matches : '—'}</b><span>jobs confirmed by voice</span></div>
          <div><b>{stats ? inr(stats.wages_recorded) : '—'}</b><span>wages on verified days</span></div>
          <div><b>{stats ? stats.verified_days : '—'}</b><span>verified work days</span></div>
          <div><b>{stats ? stats.open_jobs : '—'}</b><span>open jobs for tomorrow</span></div>
        </div>
        <ul className="lp-badges">
          <li>Real phone line (Twilio)</li>
          <li>Hindi · Bengali · English</li>
          <li>45 automated tests</li>
          <li>Runs with no API keys</li>
        </ul>
        <p className="lp-note">Sample workers and contractors · payments are simulated · nothing here is a real person.</p>
      </section>

      <section className="lp-final">
        <h2>दोनों तरफ, एक साथ, लाइव।</h2>
        <p>Watch a worker book a job by voice while the contractor's screen fills in, the wage is released, and the 90th day lands.</p>
        <a className="lp-btn" href="#demo">लाइव डेमो शुरू करें · Start the live demo</a>
      </section>

      <footer className="lp-foot">
        Built for <i>India Runs on Voice</i> (Scaler × Wispr Flow) ·{' '}
        <a href="https://github.com/aadityaa0523/kalkaam">GitHub</a>
      </footer>
    </div>
  );
}

export { Ring };
