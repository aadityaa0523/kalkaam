import { useEffect, useState } from 'react';
import { LANGUAGES } from '../shared/languages.ts';
import type { DemoStats, InquiryRole } from '../shared/types.ts';
import { api } from './api.ts';

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export function Ring({ days, size = 140 }: { days: number; size?: number }) {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  const pct = Math.min(days / 90, 1);
  return (
    <svg className="lp-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${days} of 90 verified days`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="lp-ring-track" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="lp-ring-fill"
        strokeDasharray={`${c * pct} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="47%" textAnchor="middle" className="lp-ring-num">
        {days}
      </text>
      <text x="50%" y="65%" textAnchor="middle" className="lp-ring-sub">
        / 90 दिन
      </text>
    </svg>
  );
}

const TRADES = [
  { key: 'mistri', hi: 'मिस्त्री और राजमिस्त्री', en: 'Mason & Plasterer', rate: '₹750–₹950/day', featured: true },
  { key: 'electrician', hi: 'बिजली मिस्त्री', en: 'Electrical', rate: '₹700–₹900/day' },
  { key: 'painter', hi: 'पेंटर', en: 'Painters', rate: '₹650–₹850/day' },
  { key: 'plumber', hi: 'प्लंबर', en: 'Plumbing', rate: '₹700–₹900/day' },
  { key: 'carpenter', hi: 'बढ़ई', en: 'Carpentry', rate: '₹750–₹950/day' },
  { key: 'loading', hi: 'लोडिंग मज़दूर', en: 'Loaders', rate: '₹500–₹650/day' },
  { key: 'welder', hi: 'वेल्डर', en: 'Welders', rate: '₹750–₹1,000/day' },
  { key: 'helper', hi: 'हेल्पर और बेलदार', en: 'General Labour & Helpers', rate: '₹500–₹600/day' },
];

const FAQS = [
  {
    q: 'How fast can Kal Kaam deploy verified construction workers?',
    qHi: 'मज़दूर साइट पर कितनी जल्दी पहुँचते हैं?',
    a: 'Unlike traditional 3–5 day contracting agencies, Kal Kaam matches workers the evening before via voice calls in Hindi, Bengali, and English. Workers check in at your site by 9:00 AM with a 4-digit OTP — and any no-show is auto-reopened to standby chowk workers by 9:30 AM.',
  },
  {
    q: 'How are workers verified without compromising privacy?',
    qHi: 'मज़दूरों की पहचान और भरोसा कैसे जांचा जाता है?',
    a: 'Every worker’s skill, chowk, minimum daily rate, and show-up score are tracked from real completed shifts. Crew leads (mukadams) verify physical government ID (Aadhaar/PAN) during onboarding and record id_checked=true — without ever storing sensitive ID numbers in our database.',
  },
  {
    q: 'How do escrow payments, platform fees, and GST invoices work?',
    qHi: 'मजदूरी एस्क्रो, 12% सेवा शुल्क और GST बिल कैसे काम करते हैं?',
    a: 'Contractors fund wages + a 12% crew-guarantee service fee into escrow before the shift starts (with GST applied only on the service fee, not on workers’ wages). Once OTP attendance is confirmed, wages release the same evening with itemized wage slips, a CSV wage register, and a final GST invoice. (Out of the 12% fee, 2% goes to the mukadam crew lead.)',
  },
  {
    q: 'Can workers use Kal Kaam without a smartphone or reading ability?',
    qHi: 'क्या बिना स्मार्टफोन या पढ़े-लिखे मज़दूर इसका उपयोग कर सकते हैं?',
    a: 'Yes. Workers only need a voice phone call (connected via Twilio or our mobile-first browser call). They speak their skill, chowk, and rate, hear the contractor’s on-time pay score aloud, say "हाँ" to confirm, and receive a 4-digit OTP.',
  },
  {
    q: 'How does the 90-day BOCW welfare certificate work?',
    qHi: '90-दिन का BOCW प्रमाणपत्र कैसे बनता है?',
    a: 'Each shift verified by both worker OTP check-in and contractor wage release is logged permanently. At 90 verified days in 12 months, Kal Kaam unlocks a printable A4 draft work certificate summarizing every contractor and date range for state BOCW welfare board registration.',
  },
  {
    q: 'How can a Mukadam or Service Provider join and earn commissions?',
    qHi: 'मुकादम या सर्विस प्रोवाइडर कैसे जुड़ सकते हैं?',
    a: 'Open the live Service Provider / Crew Lead portal (#app/crew) right now — no waiting for manual approval. Register workers, check IDs, fill open contractor requests, and earn 2% commission on every paid shift.',
  },
];

type LegalDoc = 'privacy' | 'terms' | 'refund' | 'delivery' | null;

const LEGAL_COPY: Record<Exclude<LegalDoc, null>, { title: string; body: string[] }> = {
  privacy: {
    title: 'Privacy Policy · गोपनीयता नीति',
    body: [
      'Kal Kaam collects only the minimum details needed to match daily-wage work: worker name, phone number, preferred language, trade, chowk, and attendance/wage records.',
      'ID verification is recorded strictly as a boolean check (id_checked) by the mukadam/crew lead — raw Aadhaar or PAN numbers are never stored.',
      'Voice transcripts are processed only to match jobs and verify attendance.',
    ],
  },
  terms: {
    title: 'Terms & Conditions · नियम एवं शर्तें',
    body: [
      'Contractors fund wages and the 12% crew-guarantee fee into escrow prior to shift start. Wages are released directly based on OTP-verified attendance.',
      'Workers agree to share accurate trade skills and check in on-site with their 4-digit OTP. Unexcused no-shows adjust the worker show-up reliability score.',
      'Generated 90-day certificates are unsigned drafts prepared from verified ledger days and must be signed by the contractor, union, or state BOCW board per state rules.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy · रिफंड नीति',
    body: [
      'Contractors may cancel an open job up to 24 hours before shift start with zero platform fee; 100% of held escrow is refunded.',
      'If a confirmed worker fails to check in and cannot be replaced by our standby pool, the unspent wages and proportional service fee are automatically refunded within 7 working days.',
    ],
  },
  delivery: {
    title: 'Service Delivery Policy · सेवा डिलीवरी नीति',
    body: [
      'Matched crews are dispatched for the scheduled shift date and start time (typically next morning).',
      'Delivery is confirmed in real time when the contractor enters each worker’s 4-digit OTP on the Contractor Desk (#app/contractor), triggering same-day wage release and digital wage slips.',
    ],
  },
};

export function Landing() {
  const [stats, setStats] = useState<DemoStats | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legal, setLegal] = useState<LegalDoc>(null);

  const [inqForm, setInqForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    role: 'company' as InquiryRole,
    trade: 'mistri',
    headcount: '4',
    city: 'Noida / Delhi NCR',
    message: '',
  });
  const [inqBusy, setInqBusy] = useState(false);
  const [inqSuccess, setInqSuccess] = useState('');
  const [inqError, setInqError] = useState('');

  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [contactBusy, setContactBusy] = useState(false);
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');

  useEffect(() => {
    api
      .getStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  const submitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setInqBusy(true);
    setInqError('');
    setInqSuccess('');
    try {
      const saved = await api.createInquiry({
        name: inqForm.name,
        phone: inqForm.phone,
        email: inqForm.email,
        company: inqForm.company,
        role: inqForm.role,
        trade: inqForm.trade,
        headcount: Number(inqForm.headcount) || undefined,
        city: inqForm.city,
        message: inqForm.message,
      });
      setInqSuccess(
        `अनुरोध दर्ज (${saved.id})! हमारी टीम संपर्क करेगी — आप इसे एडमिन पैनल (#app/admin) में भी देख सकते हैं। / Request saved (${saved.id}). View live in Operations Panel.`,
      );
      setInqForm((prev) => ({ ...prev, name: '', phone: '', email: '', company: '', message: '' }));
    } catch (err) {
      setInqError(err instanceof Error ? err.message : 'अनुरोध भेजा नहीं जा सका / Could not submit request');
    } finally {
      setInqBusy(false);
    }
  };

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactBusy(true);
    setContactError('');
    setContactSuccess('');
    try {
      const saved = await api.createInquiry({
        name: contactForm.name,
        phone: contactForm.phone,
        email: contactForm.email,
        role: 'other',
        message: [contactForm.subject, contactForm.message].filter(Boolean).join(' — '),
      });
      setContactSuccess(`संदेश प्राप्त हुआ (${saved.id})। धन्यवाद! / Message received (${saved.id}).`);
      setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'संदेश भेजा नहीं जा सका / Could not send message');
    } finally {
      setContactBusy(false);
    }
  };

  return (
    <div className="lp">
      {/* Top Navbar matching Labour27 */}
      <header className="lp-nav-wrap">
        <div className="lp-nav">
          <a className="lp-brand" href="#">
            <img className="lp-brand-img" src="/kalkaam-logo.jpg" alt="Kal Kaam logo" width="40" height="40" />
            <span className="lp-wordmark">
              <span className="lp-wordmark-main">KALKAAM</span>
              <span className="lp-wordmark-dot" />
              <span className="lp-wordmark-sub">कल काम</span>
            </span>
          </a>

          <button
            type="button"
            className="lp-menu-toggle"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>

          <nav className={`lp-links ${menuOpen ? 'open' : ''}`} aria-label="Main sections">
            <a href="#">HOME</a>
            <a href="#services" onClick={() => setMenuOpen(false)}>SERVICES</a>
            <a href="#how" onClick={() => setMenuOpen(false)}>HOW IT WORKS</a>
            <a href="#workforce" onClick={() => setMenuOpen(false)}>WORKFORCE</a>
            <a href="#portals" onClick={() => setMenuOpen(false)}>PORTALS</a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>CONTACT</a>
            <a className="lp-btn lp-btn-yellow lp-btn-small" href="#demo" onClick={() => setMenuOpen(false)}>
              Live Demo →
            </a>
            <a className="lp-btn lp-btn-small" href="#inquiry" onClick={() => setMenuOpen(false)}>
              Get Started →
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Bento Grid (Exact Labour27 Structure + Kal Kaam Voice-First Proof) */}
      <section className="lp-hero">
        <div className="lp-hero-left">
          <div className="lp-hero-card">
            <p className="lp-pill-eyebrow">
              <span className="lp-dot" /> LIVE · INDIA&apos;S VOICE-FIRST WORKFORCE EXCHANGE
            </p>
            <h1>
              <span className="lp-h1-display">
                Built for
                <br />
                <em>Construction</em>
                <br />
                <em>Sector.</em>
                <br />
                Powered by Voice.
              </span>
            </h1>
            <div className="lp-yellow-rule" aria-hidden="true" />
            <p className="lp-h1-hi-sub">कल का काम, आज एक कॉल में।</p>
            <p className="lp-lede">
              Kal Kaam connects construction contractors with verified masons &amp; crews by <b>voice alone</b> — with{' '}
              <b>wages + 12% held in escrow</b>, 9:30 AM no-show replacement, same-evening payout, and a{' '}
              <b>90-day BOCW welfare record</b>.
            </p>
            <div className="lp-ctas">
              <a className="lp-btn" href="#inquiry">
                Hire Workforce <span className="lp-arrow-badge">→</span>
              </a>
              <a className="lp-btn lp-btn-yellow" href="#demo">
                Live Split Demo →
              </a>
              <a className="lp-btn lp-btn-ghost" href="#app">
                Open App
              </a>
            </div>
          </div>

          <a className="lp-sp-banner" href="#app/crew">
            <div>
              <span className="lp-kicker-mini">FOR SERVICE PROVIDERS / MUKADAMS</span>
              <b>Earn 2% commission. Register workers &amp; fill crews.</b>
            </div>
            <span className="lp-sp-cta">SP Portal →</span>
          </a>
        </div>

        <div className="lp-bento-right">
          <div className="lp-bento-tile lp-tile-yellow lp-tile-hero-top">
            <div>
              <b>{stats ? `${stats.verified_days}+` : '89+'}</b>
              <span>VERIFIED WORKER-DAYS LOGGED</span>
            </div>
            <img className="lp-tile-icon" src="/kalkaam-logo.jpg" alt="" aria-hidden="true" width="44" height="44" />
          </div>

          <div className="lp-bento-mid">
            <div className="lp-bento-tile lp-tile-white">
              <b>{stats ? `${stats.chowks} Chowks` : '3 Chowks'}</b>
              <span>9:30 AM STANDBY REPLACEMENT</span>
            </div>
            <div className="lp-bento-tile lp-tile-black">
              <b>30 Langs</b>
              <span>हिन्दी · বাংলা · मराठी · தமிழ் +26</span>
            </div>
          </div>

          <div className="lp-photo-card">
            <span className="lp-onsite-badge">ON-SITE · VOICE BOOKED</span>
            <img
              src="/hero-workers.jpg"
              alt="Smiling Indian construction workers in yellow safety helmets raising hands on site"
            />
            <div className="lp-photo-caption">
              <span>₹750/day held before shift · OTP check-in · Same-evening pay</span>
            </div>
          </div>
        </div>
      </section>

      {/* Scrolling Marquee Strip */}
      <div className="lp-marquee" aria-hidden="true">
        <div className="lp-marquee-track">
          <span>★ GOVT. ID &amp; AADHAAR CHECKED</span>
          <span>★ WAGES HELD IN ESCROW</span>
          <span>★ 9:30 AM CREW GUARANTEE</span>
          <span>★ 30 INDIAN LANGUAGES &amp; DIALECTS</span>
          <span>★ GST PRO-FORMA &amp; WAGE REGISTER</span>
          <span>★ 90-DAY BOCW WELFARE RECORD</span>
          <span>★ TWILIO REAL PHONE LINE</span>
          <span>★ GOVT. ID &amp; AADHAAR CHECKED</span>
          <span>★ WAGES HELD IN ESCROW</span>
          <span>★ 9:30 AM CREW GUARANTEE</span>
          <span>★ 30 INDIAN LANGUAGES &amp; DIALECTS</span>
          <span>★ GST PRO-FORMA &amp; WAGE REGISTER</span>
        </div>
      </div>

      {/* Macro Impact Stats Band */}
      <section className="lp-band" aria-label="The problem in numbers">
        <div className="lp-stat">
          <b>₹48,000 Cr+</b>
          <span>of construction-worker welfare money lies unspent because workers lack proof</span>
        </div>
        <div className="lp-stat">
          <b>90 days</b>
          <span>of verified work required to register for BOCW benefits. Chowk workers can&apos;t prove it.</span>
        </div>
        <div className="lp-stat">
          <b>31 crore</b>
          <span>informal workers on e-Shram, most with zero verified work or wage history</span>
        </div>
        <p className="lp-src">
          Sources: India Forum (Feb 2026) and RTI reports on BOCW cess; YUVA policy brief; Lok Sabha reply on e-Shram
          (Jul 2026).
        </p>
      </section>

      {/* 01 / SERVICES */}
      <section className="lp-section" id="services">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">01 / SERVICES</span>
          <h2>
            Everything you need to staff, manage, and pay your workforce.
            <small>मज़दूर खोजने से लेकर OTP हाज़िरी, मजदूरी और 90-दिन प्रमाणपत्र तक सब एक जगह।</small>
          </h2>
        </div>

        {/* Voice & Site Check-in Showcase Strip */}
        <div className="lp-showcase">
          <div className="lp-showcase-photo">
            <span className="lp-onsite-badge">SITE OTP VERIFICATION</span>
            <img
              src="/onsite-checkin.jpg"
              alt="Site supervisor checking OTP on smartphone with mason in yellow safety helmet"
            />
          </div>
          <div className="lp-showcase-voice">
            <div className="lp-call">
              <div className="lp-call-top">
                <span className="lp-dot" /> कल काम · Voice Call Active (No Typing)
              </div>
              <p className="lp-bubble lp-bubble-agent">
                कल 9 बजे, Sharma Builders, Block C. ₹750 रोज़। पैसा पहले से जमा है। पक्का करें?
              </p>
              <p className="lp-bubble lp-bubble-worker">हाँ, पक्का।</p>
              <p className="lp-bubble lp-bubble-agent">
                पक्का हो गया। आपका OTP कोड है <b>5 9 0 9</b>।
              </p>
            </div>
            <div className="lp-art-row">
              <div className="lp-lock">
                <span className="lp-lock-icon" aria-hidden="true" />
                <div>
                  <b>₹750 जमा · Held</b>
                  <span>Escrow before shift starts</span>
                </div>
              </div>
              <div className="lp-ringcard">
                <Ring days={89} size={108} />
                <p>
                  1 more verified day → <b>90-day BOCW certificate</b>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lp-services-grid">
          <article className="lp-box lp-box-yellow">
            <h3>Skilled Labour Supply (Voice)</h3>
            <p>
              Book verified masons, helpers, electricians, plumbers &amp; welders with one Hindi/Hinglish voice note.
              Workers accept via voice call — zero reading or typing required.
            </p>
            <a className="lp-box-link" href="#demo">
              Try Live Split Demo →
            </a>
          </article>

          <article className="lp-box">
            <h3>SP / Mukadam Network</h3>
            <p>
              Crew leads (Service Providers) onboard workers, verify physical IDs, fill open job requests, and earn 2%
              commission automatically on every paid shift.
            </p>
            <a className="lp-box-link" href="#app/crew">
              Open Mukadam Portal →
            </a>
          </article>

          <article className="lp-box">
            <h3>Any-Phone + Mobile Web</h3>
            <p>
              Works on basic feature phones via Twilio voice webhooks in Hindi, Bengali &amp; English, plus a 375px
              mobile-first web app for contractors &amp; supervisors.
            </p>
            <a className="lp-box-link" href="#app">
              Open Voice Call App →
            </a>
          </article>

          <article className="lp-box">
            <h3>Supervisor OTP Verification</h3>
            <p>
              Workers check in at the site with a 4-digit OTP. Missing workers are flagged as no-shows and replaced from
              standby chowk workers by 9:30 AM.
            </p>
            <a className="lp-box-link" href="#app/contractor">
              Open Contractor Desk →
            </a>
          </article>

          <article className="lp-box">
            <h3>Workforce Analytics</h3>
            <p>
              Live contractor dashboards for attendance %, paid worker-days, wages disbursed, no-shows replaced, 1–5★
              quality ratings, and site breakdowns.
            </p>
            <a className="lp-box-link" href="#app/contractor">
              View Live Analytics →
            </a>
          </article>

          <article className="lp-box">
            <h3>Compliance &amp; Docs</h3>
            <p>
              ID-checked badges (zero raw ID numbers stored), GST pro-forma &amp; final invoices, downloadable CSV wage
              registers, and printable A4 90-day BOCW certificates.
            </p>
            <a className="lp-box-link" href="#cert">
              Preview A4 Certificate →
            </a>
          </article>
        </div>
      </section>

      {/* 02 / PROCESS */}
      <section className="lp-section" id="how">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">02 / PROCESS</span>
          <h2>
            Hire workforce in three steps.
            <small>तीन आसान कदम: बोलें, OTP से हाज़िरी लगाएं, और शाम को पक्का रिकॉर्ड पाएं।</small>
          </h2>
        </div>
        <ol className="lp-steps">
          <li>
            <span className="lp-step-n">01 · &lt; 2 MIN</span>
            <h3>Post by Voice</h3>
            <p>
              Contractor speaks the requirement (&quot;2 mistri, Sector 62, ₹800&quot;) and holds wages + 12% service fee in
              escrow before shift start.
            </p>
          </li>
          <li>
            <span className="lp-step-n">02 · SAME EVENING</span>
            <h3>Match &amp; OTP</h3>
            <p>
              Workers call in Hindi/Bengali/English, hear the contractor&apos;s on-time pay score, say &quot;हाँ&quot;, and get
              a 4-digit check-in OTP. Mukadams can also fill crews directly.
            </p>
          </li>
          <li>
            <span className="lp-step-n">03 · SAME DAY PAY</span>
            <h3>Workers On Site &amp; Proof</h3>
            <p>
              OTP check-in confirms attendance (no-shows replaced from standby). Wages release that evening with wage
              slips, CSV register, and a verified day toward the 90-day BOCW certificate.
            </p>
          </li>
        </ol>
      </section>

      {/* 03 / WORKFORCE */}
      <section className="lp-section" id="workforce">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">03 / WORKFORCE</span>
          <h2>
            Every trade. Every site. Verified.
            <small>हर निर्माण ट्रेड के लिए जांचे हुए कारीगर और मज़दूर — एक क्लिक में बुक करें।</small>
          </h2>
        </div>
        <div className="lp-trades-grid">
          {TRADES.map((t) => (
            <a key={t.key} className={`lp-trade-card ${t.featured ? 'featured' : ''}`} href="#app/contractor">
              <span className="lp-trade-hi">{t.hi}</span>
              <strong className="lp-trade-en">{t.en}</strong>
              <span className="lp-trade-rate">{t.rate}</span>
              <span className="lp-trade-cta">Book Crew →</span>
            </a>
          ))}
        </div>
      </section>

      {/* 04 / PORTALS */}
      <section className="lp-section" id="portals">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">04 / PORTALS</span>
          <h2>
            Pick your workspace — every portal is live.
            <small>कोई डेड लिंक नहीं — मज़दूर, ठेकेदार, मुकादम और एडमिन सभी पोर्टल अभी चालू हैं।</small>
          </h2>
        </div>
        <div className="lp-portals-grid">
          <div className="lp-box lp-box-yellow">
            <span className="lp-badge-live">● LIVE NOW</span>
            <h3>Worker Voice Call · मज़दूर कॉल</h3>
            <p>
              Voice-only phone call screen in Hindi, Bengali &amp; English. Accept offers, hear pay reliability scores, and
              receive your 4-digit OTP.
            </p>
            <a className="lp-btn lp-btn-small" href="#app">
              Open Worker Call →
            </a>
          </div>

          <div className="lp-box">
            <span className="lp-badge-live">● LIVE NOW</span>
            <h3>Contractor / Company · ठेकेदार</h3>
            <p>
              Voice job parser, escrow hold, OTP check-in, no-show standby replacement, GST pro-forma invoices,
              analytics &amp; CSV wage register.
            </p>
            <a className="lp-btn lp-btn-small" href="#app/contractor">
              Open Contractor Desk →
            </a>
          </div>

          <div className="lp-box">
            <span className="lp-badge-live">● LIVE NOW</span>
            <h3>Service Provider / Mukadam · मुकादम</h3>
            <p>
              Onboard workers with ID verification, fill open site requests with your crew, and earn 2% commission on
              every verified shift.
            </p>
            <a className="lp-btn lp-btn-small" href="#app/crew">
              Open SP / Mukadam Portal →
            </a>
          </div>

          <div className="lp-box">
            <span className="lp-badge-live">● LIVE NOW</span>
            <h3>Admin Panel · एडमिन पैनल</h3>
            <p>
              Real-time platform ledger: total escrow held, platform fees, worker ID verification directory,
              contractors, and incoming project inquiries.
            </p>
            <a className="lp-btn lp-btn-small" href="#app/admin">
              Open Admin Panel →
            </a>
          </div>
        </div>
      </section>

      {/* Live Telemetry */}
      <section className="lp-section lp-proof" aria-label="Live platform telemetry">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">LIVE TELEMETRY</span>
          <h2>Running right now on SQLite + Node 24.</h2>
        </div>
        <div className="lp-counters">
          <div>
            <b>{stats ? stats.matches : '—'}</b>
            <span>jobs confirmed by voice</span>
          </div>
          <div>
            <b>{stats ? inr(stats.wages_recorded) : '—'}</b>
            <span>wages on verified days</span>
          </div>
          <div>
            <b>{stats ? stats.verified_days : '—'}</b>
            <span>verified work days</span>
          </div>
          <div>
            <b>{stats ? stats.open_jobs : '—'}</b>
            <span>open jobs for tomorrow</span>
          </div>
        </div>
        <ul className="lp-badges">
          <li>Real phone line (Twilio)</li>
          <li>30 Indian Languages &amp; Dialects</li>
          <li>45 automated tests</li>
          <li>Zero-key fallback built in</li>
        </ul>
      </section>

      {/* 30 Supported Indian Languages & Dialects */}
      <section className="lp-section" id="languages">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">30 LANGUAGES &amp; DIALECTS</span>
          <h2>
            Speak in your own mother tongue — 30 Indian languages supported.
            <small>कोई भी भाषा चुनें और तुरंत आवाज़ कॉल शुरू करें · Click any language to start a voice call.</small>
          </h2>
        </div>
        <div className="lp-lang-wall">
          {LANGUAGES.map((l) => (
            <a key={l.code} className="lp-lang-pill" href={`#app?lang=${l.code}`}>
              <b>{l.native}</b>
              <span>{l.english}</span>
            </a>
          ))}
        </div>
      </section>

      {/* 05 / GET STARTED */}
      <section className="lp-section" id="inquiry">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">05 / GET STARTED</span>
          <h2>
            Ready to staff your next project?
            <small>अपनी ज़रूरत भेजें — या तुरंत ऊपर Live Demo / Contractor Desk आज़माएं।</small>
          </h2>
        </div>

        <form className="lp-form-card" onSubmit={(e) => void submitInquiry(e)}>
          <div className="lp-form-grid">
            <label className="lp-field">
              <span>Full Name · पूरा नाम *</span>
              <input
                required
                value={inqForm.name}
                onChange={(e) => setInqForm({ ...inqForm, name: e.target.value })}
                placeholder="e.g. Rajesh Sharma"
              />
            </label>
            <label className="lp-field">
              <span>Phone · फ़ोन नंबर *</span>
              <input
                required
                inputMode="tel"
                value={inqForm.phone}
                onChange={(e) => setInqForm({ ...inqForm, phone: e.target.value })}
                placeholder="+91 98XXXXXXXX"
              />
            </label>
            <label className="lp-field">
              <span>Email · ईमेल</span>
              <input
                type="email"
                value={inqForm.email}
                onChange={(e) => setInqForm({ ...inqForm, email: e.target.value })}
                placeholder="name@company.com"
              />
            </label>
            <label className="lp-field">
              <span>Company / Site · कंपनी / साइट</span>
              <input
                value={inqForm.company}
                onChange={(e) => setInqForm({ ...inqForm, company: e.target.value })}
                placeholder="e.g. Sharma Builders"
              />
            </label>
            <label className="lp-field">
              <span>I am a · आप कौन हैं *</span>
              <select
                value={inqForm.role}
                onChange={(e) => setInqForm({ ...inqForm, role: e.target.value as InquiryRole })}
              >
                <option value="company">Construction Company / Contractor</option>
                <option value="service_provider">Service Provider / Mukadam</option>
                <option value="worker">Worker / Job-seeker</option>
                <option value="partnership">Union / Welfare Board / Partnership</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="lp-field">
              <span>Trade &amp; Headcount · काम और संख्या</span>
              <div className="lp-field-split">
                <select
                  value={inqForm.trade}
                  onChange={(e) => setInqForm({ ...inqForm, trade: e.target.value })}
                >
                  {TRADES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.en} ({t.hi})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={inqForm.headcount}
                  onChange={(e) => setInqForm({ ...inqForm, headcount: e.target.value })}
                  aria-label="Headcount"
                />
              </div>
            </label>
          </div>
          <label className="lp-field" style={{ marginTop: 12 }}>
            <span>Message · साइट विवरण</span>
            <textarea
              rows={3}
              value={inqForm.message}
              onChange={(e) => setInqForm({ ...inqForm, message: e.target.value })}
              placeholder="e.g. Need 4 masons and 6 helpers at Noida Sector 62 starting tomorrow 8 AM."
            />
          </label>

          {inqError && (
            <div className="alert alert-err" role="alert" style={{ marginTop: 12 }}>
              {inqError}
            </div>
          )}
          {inqSuccess && (
            <div className="alert alert-ok" role="status" style={{ marginTop: 12 }}>
              {inqSuccess}{' '}
              <a href="#app/admin" style={{ fontWeight: 800 }}>
                View in Admin Panel →
              </a>
            </div>
          )}

          <div className="lp-form-actions">
            <button type="submit" className="lp-btn" disabled={inqBusy}>
              {inqBusy ? 'भेजा जा रहा है...' : 'Request Verified Crew'} <span className="lp-arrow-badge">→</span>
            </button>
            <a className="lp-btn lp-btn-yellow" href="#demo">
              Or Launch Instant 2-Sided Demo →
            </a>
          </div>
        </form>
      </section>

      {/* 06 / FAQ */}
      <section className="lp-section" id="faq">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">06 / FAQ</span>
          <h2>Everything you wanted to ask.</h2>
        </div>
        <div className="lp-faq-list">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div className={`lp-faq-item ${isOpen ? 'open' : ''}`} key={item.q}>
                <button
                  type="button"
                  className="lp-faq-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                >
                  <span>
                    <strong>{item.q}</strong>
                    <small>{item.qHi}</small>
                  </span>
                  <span className="lp-faq-icon" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && <p className="lp-faq-a">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* 07 / CONTACT */}
      <section className="lp-section" id="contact">
        <div className="lp-sec-head">
          <span className="lp-kicker-mono">07 / CONTACT</span>
          <h2>Get in touch.</h2>
        </div>
        <div className="lp-contact-grid">
          <div className="lp-box">
            <h3>Kal Kaam · कल काम</h3>
            <p>
              <b>Demo Coverage:</b> Noida Sector 62 &amp; 63 · Laxmi Nagar, Delhi NCR (built for pan-India chowks)
            </p>
            <p>
              <b>Voice Languages:</b> 30 Indian languages &amp; dialects (Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi, Odia, Bhojpuri &amp; more)
            </p>
            <p>
              <b>Repository:</b>{' '}
              <a href="https://github.com/aadityaa0523/kalkaam" target="_blank" rel="noreferrer">
                github.com/aadityaa0523/kalkaam
              </a>
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
              <a className="lp-btn lp-btn-small lp-btn-yellow" href="#demo">
                Open Live Demo →
              </a>
              <a className="lp-btn lp-btn-small" href="#app/admin">
                Admin Panel →
              </a>
            </div>
          </div>

          <form className="lp-box" onSubmit={(e) => void submitContact(e)}>
            <h3>Send a Quick Message</h3>
            <div className="lp-form-grid" style={{ marginTop: 10 }}>
              <input
                required
                className="input-control"
                placeholder="Your Name *"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
              />
              <input
                required
                className="input-control"
                inputMode="tel"
                placeholder="Phone *"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
              />
              <input
                type="email"
                className="input-control"
                placeholder="Email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
              <input
                className="input-control"
                placeholder="Subject"
                value={contactForm.subject}
                onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
              />
            </div>
            <textarea
              className="fallback-textarea"
              rows={2}
              style={{ marginTop: 10 }}
              placeholder="Message..."
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
            />
            {contactError && <div className="alert alert-err" style={{ marginTop: 10 }}>{contactError}</div>}
            {contactSuccess && <div className="alert alert-ok" style={{ marginTop: 10 }}>{contactSuccess}</div>}
            <button type="submit" className="lp-btn lp-btn-small" style={{ marginTop: 12 }} disabled={contactBusy}>
              {contactBusy ? 'Sending...' : 'Send Message →'}
            </button>
          </form>
        </div>
      </section>

      {/* Final CTA */}
      <section className="lp-final">
        <h2>दोनों तरफ, एक साथ, लाइव।</h2>
        <p>
          Watch a worker book a job by voice while the contractor&apos;s screen fills in, the wage is released, and the
          90th day unlocks the BOCW certificate.
        </p>
        <a className="lp-btn" href="#demo">
          Start the Live Demo <span className="lp-arrow-badge">→</span>
        </a>
      </section>

      {/* Footer + Legal Modals */}
      <footer className="lp-foot">
        <div>
          Built for <i>India Runs on Voice</i> (Scaler × Wispr Flow) ·{' '}
          <a href="https://github.com/aadityaa0523/kalkaam" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
        <div className="lp-legal-links">
          <button type="button" onClick={() => setLegal('privacy')}>Privacy Policy</button>
          <button type="button" onClick={() => setLegal('terms')}>Terms &amp; Conditions</button>
          <button type="button" onClick={() => setLegal('refund')}>Refund Policy</button>
          <button type="button" onClick={() => setLegal('delivery')}>Service Delivery Policy</button>
        </div>
        <p className="lp-note">
          Sample workers and contractors · payments are simulated for hackathon demonstration · nothing here is a real person.
        </p>
      </footer>

      {legal && (
        <div className="lp-modal-backdrop" role="dialog" aria-modal="true" aria-label={LEGAL_COPY[legal].title}>
          <div className="lp-modal">
            <div className="lp-modal-head">
              <h3>{LEGAL_COPY[legal].title}</h3>
              <button type="button" className="lp-modal-close" onClick={() => setLegal(null)} aria-label="Close">
                ✕
              </button>
            </div>
            <div className="lp-modal-body">
              {LEGAL_COPY[legal].body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
