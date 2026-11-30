import { useCallback, useEffect, useState } from 'react';
import { getLangMeta, type CallPack } from '../shared/languages.ts';
import type { WorkerRecord } from '../shared/types.ts';
import { api, type WorkerSummary } from './api.ts';
import { getUiDict, useSiteLang } from './i18n.ts';
import { speakText } from './speech.ts';

interface RecordProps {
  worker: WorkerSummary;
  onViewCertificate: () => void;
  live?: boolean; // poll the record, used by the side-by-side live demo
  refreshKey?: number;
}

const SPOKEN_SUMMARY: Record<CallPack, (name: string, days: number, left: number, ready: boolean) => string> = {
  hi: (n, d, l, r) => `${n} जी, पिछले 12 महीनों में आपके ${d} दिन पक्के दर्ज हैं। ${r ? 'आपका 90-दिन प्रमाणपत्र तैयार है।' : `प्रमाणपत्र के लिए ${l} दिन और बाकी हैं।`}`,
  bn: (n, d, l, r) => `${n}, গত ১২ মাসে আপনার ${d} দিন যাচাই হয়েছে। ${r ? 'আপনার ৯০ দিনের সার্টিফিকেট প্রস্তুত।' : `সার্টিফিকেটের জন্য আরও ${l} দিন বাকি।`}`,
  en: (n, d, l, r) => `${n}, you have ${d} verified days in the last 12 months. ${r ? 'Your 90-day certificate is ready.' : `${l} more days needed for your certificate.`}`,
  mr: (n, d, l, r) => `${n} जी, मागील 12 महिन्यांत तुमचे ${d} दिवस पक्के नोंदवले आहेत. ${r ? 'तुमचे 90-दिवस प्रमाणपत्र तयार आहे.' : `प्रमाणपत्रासाठी आणखी ${l} दिवस बाकी आहेत.`}`,
  te: (n, d, l, r) => `${n} గారు, గత 12 నెలల్లో మీకు ${d} ధృవీకరించిన రోజులు ఉన్నాయి. ${r ? 'మీ 90 రోజుల సర్టిఫికేట్ సిద్ధంగా ఉంది.' : `సర్టిఫికేట్ కోసం మరో ${l} రోజులు మిగిలాయి.`}`,
  ta: (n, d, l, r) => `${n}, கடந்த 12 மாதங்களில் உங்கள் ${d} நாட்கள் உறுதி செய்யப்பட்டுள்ளன. ${r ? 'உங்கள் 90 நாள் சான்றிதழ் தயார்.' : `சான்றிதழுக்கு இன்னும் ${l} நாட்கள் தேவை.`}`,
  gu: (n, d, l, r) => `${n} ભાઈ, છેલ્લા 12 મહિનામાં તમારા ${d} દિવસ પાક્કા નોંધાયા છે. ${r ? 'તમારું 90-દિવસ સર્ટિફિકેટ તૈયાર છે.' : `સર્ટિફિકેટ માટે હજુ ${l} દિવસ બાકી છે.`}`,
  kn: (n, d, l, r) => `${n} ಅವರೇ, ಕಳೆದ 12 ತಿಂಗಳಲ್ಲಿ ನಿಮ್ಮ ${d} ದಿನಗಳು ಖಚಿತವಾಗಿವೆ. ${r ? 'ನಿಮ್ಮ 90 ದಿನದ ಪ್ರಮಾಣಪತ್ರ ಸಿದ್ಧವಾಗಿದೆ.' : `ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ಇನ್ನೂ ${l} ದಿನಗಳು ಬಾಕಿ ಇವೆ.`}`,
  ml: (n, d, l, r) => `${n}, കഴിഞ്ഞ 12 മാസത്തിൽ നിങ്ങളുടെ ${d} ദിവസം ഉറപ്പാക്കിയിട്ടുണ്ട്. ${r ? 'നിങ്ങളുടെ 90 ദിവസത്തെ സർട്ടിഫിക്കറ്റ് തയ്യാറാണ്.' : `സർട്ടിഫിക്കറ്റിനായി ഇനി ${l} ദിവസം കൂടി വേണം.`}`,
  pa: (n, d, l, r) => `${n} ਜੀ, ਪਿਛਲੇ 12 ਮਹੀਨਿਆਂ ਵਿੱਚ ਤੁਹਾਡੇ ${d} ਦਿਨ ਪੱਕੇ ਦਰਜ ਹਨ। ${r ? 'ਤੁਹਾਡਾ 90-ਦਿਨ ਸਰਟੀਫਿਕੇਟ ਤਿਆਰ ਹੈ।' : `ਸਰਟੀਫਿਕੇਟ ਲਈ ${l} ਦਿਨ ਹੋਰ ਬਾਕੀ ਹਨ।`}`,
  or: (n, d, l, r) => `${n}, ଗତ 12 ମାସରେ ଆପଣଙ୍କର ${d} ଦିନ ପକ୍କା ହୋଇଛି। ${r ? 'ଆପଣଙ୍କ 90-ଦିନ ସାର୍ଟିଫିକେଟ୍ ପ୍ରସ୍ତୁତ।' : `ସାର୍ଟିଫିକେଟ୍ ପାଇଁ ଆଉ ${l} ଦିନ ବାକି ଅଛି।`}`,
  ur: (n, d, l, r) => `${n} صاحب، پچھلے 12 مہینوں میں آپ کے ${d} دن پکے درج ہیں۔ ${r ? 'آپ کا 90 دن کا سرٹیفکیٹ تیار ہے۔' : `سرٹیفکیٹ کے لیے مزید ${l} دن باقی ہیں۔`}`,
  bho: (n, d, l, r) => `${n} जी, पिछला 12 महीना में राउर ${d} दिन पक्का दर्ज बा। ${r ? 'राउर 90 दिन के सर्टिफिकेट तैयार बा।' : `सर्टिफिकेट खातिर अउरी ${l} दिन बाकी बा।`}`,
  hinglish: (n, d, l, r) => `${n} ji, pichhle 12 mahine mein aapke ${d} din pakke darj hain. ${r ? 'Aapka 90-day certificate taiyar hai.' : `Certificate ke liye ${l} din aur baaki hain.`}`,
};

export function RecordScreen({ worker, onViewCertificate, live = false, refreshKey = 0 }: RecordProps) {
  const [siteLang] = useSiteLang();
  const t = getUiDict(siteLang);
  const [record, setRecord] = useState<WorkerRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [showAllDays, setShowAllDays] = useState<boolean>(false);

  const loadRecord = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const data = await api.getWorkerRecord(worker.id);
      setRecord(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'रिकॉर्ड लोड नहीं हो सका / Could not load record');
    } finally {
      setLoading(false);
    }
  }, [worker.id]);

  useEffect(() => {
    setShowAllDays(false);
    void loadRecord();
  }, [loadRecord]);

  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => void loadRecord(true), 2500);
    return () => clearInterval(t);
  }, [live, loadRecord]);

  useEffect(() => {
    if (refreshKey > 0) void loadRecord(true);
  }, [refreshKey, loadRecord]);

  if (loading) {
    return (
      <section className="card">
        <p style={{ margin: 0 }}>90-दिन का रिकॉर्ड लोड हो रहा है... / Loading 90-day record...</p>
      </section>
    );
  }

  if (error || !record) {
    return (
      <section className="card">
        <div className="alert alert-err" role="alert">
          {error || 'रिकॉर्ड नहीं मिला / Record not found'}
        </div>
        <button
          type="button"
          className="btn-secondary btn-block"
          style={{ marginTop: 12 }}
          onClick={() => void loadRecord()}
        >
          फिर से कोशिश करें · Retry
        </button>
      </section>
    );
  }

  const pct = Math.min(100, Math.round((record.verified_days_12m / record.needed_days) * 100));
  const remaining = Math.max(0, record.needed_days - record.verified_days_12m);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct / 100);
  const visibleDays = showAllDays ? record.days : record.days.slice(0, 15);

  const speakSummary = () => {
    const pack = getLangMeta(siteLang).pack;
    const text = SPOKEN_SUMMARY[pack](
      record.worker.name,
      record.verified_days_12m,
      remaining,
      record.certificate_ready,
    );
    speakText(text, siteLang);
  };

  return (
    <div className="record-screen">
      {/* Progress Card */}
      <section className="card record-hero">
        <div className="record-top">
          <div className="bilingual-stack">
            <h1 className="hi-main" style={{ margin: 0, fontSize: 23 }}>
              {record.worker.name}
            </h1>
            <span className="en-sub">
              {record.worker.skills.join(', ')} · {Math.round(record.worker.showup_rate * 100)}% show-up
            </span>
          </div>
          <button type="button" className="btn-secondary btn-compact" onClick={speakSummary}>
            सुनें · Listen
          </button>
        </div>

        <div className="ring-layout">
          <div className="progress-ring-wrap" aria-label={`${record.verified_days_12m} of ${record.needed_days} days`}>
            <svg width="132" height="132" viewBox="0 0 132 132">
              <circle className="ring-track" cx="66" cy="66" r={radius} strokeWidth="12" fill="none" />
              <circle
                className={`ring-fill ${record.certificate_ready ? 'ready' : ''}`}
                cx="66"
                cy="66"
                r={radius}
                strokeWidth="12"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 66 66)"
              />
            </svg>
            <div className="ring-center">
              <span className="ring-num">{record.verified_days_12m}</span>
              <span className="ring-denom">/ {record.needed_days} दिन</span>
            </div>
          </div>

          <div className="ring-details">
            <div className="bilingual-stack">
              <span className="hi-main" style={{ fontSize: 20 }}>
                {record.certificate_ready
                  ? t.app.recordReady
                  : `${remaining} दिन और बाकी`}
              </span>
              <span className="en-sub">
                {record.certificate_ready
                  ? '90 verified days reached in 12 months'
                  : `${remaining} ${t.app.recordDaysLeft}`}
              </span>
            </div>

            <div className="progress-bar-track" aria-hidden="true">
              <div
                className={`progress-bar-fill ${record.certificate_ready ? 'ready' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="en-sub">{pct}% पूरा · Complete</div>
          </div>
        </div>

        {record.certificate_ready ? (
          <button type="button" className="btn-success btn-block" onClick={onViewCertificate}>
            <span className="bilingual-center">
              <span className="hi-main">90-दिन प्रमाणपत्र देखें</span>
              <span className="en-sub">View Certificate (Printable A4 Draft)</span>
            </span>
          </button>
        ) : (
          <div className="alert alert-warn" role="status">
            <div>90 दिन पूरे होते ही यहाँ &quot;प्रमाणपत्र देखें&quot; बटन खुलेगा।</div>
            <div className="en-sub">
              Only OTP + contractor-confirmed workdays count toward the 90-day certificate.
            </div>
          </div>
        )}
      </section>

      {/* Per-contractor breakdown */}
      <section className="card" aria-label="Days by contractor">
        <div className="section-head">
          <div className="bilingual-stack">
            <span className="hi-main">ठेकेदार अनुसार दिन</span>
            <span className="en-sub">Verified Days by Contractor</span>
          </div>
        </div>
        {record.by_contractor.length === 0 ? (
          <p style={{ margin: 0 }}>अभी कोई सत्यापित काम दर्ज नहीं है। / No verified days yet.</p>
        ) : (
          <div className="contractor-counts">
            {record.by_contractor.map((c) => (
              <div className="contractor-count-row" key={c.contractor_id}>
                <span className="hi-main">{c.name}</span>
                <span className="days-pill">{c.days} दिन · {c.days === 1 ? 'day' : 'days'}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Workday history */}
      <section className="card" aria-label="Verified workdays list">
        <div className="section-head">
          <div className="bilingual-stack">
            <span className="hi-main">सत्यापित काम के दिन ({record.days.length})</span>
            <span className="en-sub">Verified Workdays (Newest First)</span>
          </div>
        </div>

        {record.days.length === 0 ? (
          <p style={{ margin: 0 }}>कोई दिन दर्ज नहीं है। / No workdays recorded.</p>
        ) : (
          <>
            <div className="days-list">
              {visibleDays.map((d, idx) => (
                <div className="day-row" key={`${d.date}-${d.contractor_name}-${idx}`}>
                  <div className="day-main">
                    <div className="bilingual-stack">
                      <span className="hi-main">{d.date}</span>
                      <span className="en-sub">{d.contractor_name}</span>
                    </div>
                    <div className="day-right">
                      <span className="day-wage">₹{d.wage}</span>
                      <span className="en-sub">{d.hours} घंटे · hrs</span>
                    </div>
                  </div>
                  <div className="day-verified">सत्यापित: {d.verified_by}</div>
                </div>
              ))}
            </div>

            {record.days.length > 15 && (
              <button
                type="button"
                className="btn-secondary btn-block"
                style={{ marginTop: 12 }}
                onClick={() => setShowAllDays((v) => !v)}
              >
                {showAllDays
                  ? 'कम दिखाएं · Show Fewer'
                  : `सभी ${record.days.length} दिन देखें · Show All ${record.days.length} Days`}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
