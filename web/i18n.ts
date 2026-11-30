import { useEffect, useState } from 'react';
import { getLangMeta, isSupportedLang, type CallPack } from '../shared/languages.ts';
import type { Lang } from '../shared/types.ts';

export interface UiDict {
  brandSub: string;
  nav: {
    home: string;
    services: string;
    how: string;
    workforce: string;
    portals: string;
    contact: string;
    liveDemo: string;
    getStarted: string;
    openApp: string;
  };
  hero: {
    eyebrow: string;
    line1: string;
    em1: string;
    em2: string;
    line2: string;
    tagline: string;
    lede: string;
    ctaHire: string;
    ctaDemo: string;
    ctaApp: string;
    spKicker: string;
    spTitle: string;
    spCta: string;
    tileDays: string;
    tileChowks: string;
    tileLangsSub: string;
    onsiteBadge: string;
    photoCaption: string;
  };
  band: {
    stat1Desc: string;
    stat2Num: string;
    stat2Desc: string;
    stat3Num: string;
    stat3Desc: string;
  };
  sec: {
    servicesTitle: string;
    servicesSub: string;
    processTitle: string;
    processSub: string;
    workforceTitle: string;
    workforceSub: string;
    portalsTitle: string;
    portalsSub: string;
    telemetryTitle: string;
    languagesTitle: string;
    languagesSub: string;
    inquiryTitle: string;
    inquirySub: string;
    faqTitle: string;
    contactTitle: string;
    finalTitle: string;
    finalSub: string;
    finalCta: string;
  };
  services: [string, string, string][];
  steps: [string, string, string][];
  trades: Record<'mistri' | 'electrician' | 'painter' | 'plumber' | 'carpenter' | 'loading' | 'welder' | 'helper', string>;
  bookCrew: string;
  portals: [string, string, string][];
  form: {
    name: string;
    phone: string;
    email: string;
    company: string;
    role: string;
    tradeCount: string;
    message: string;
    submit: string;
    orDemo: string;
    quickMsgTitle: string;
    sendMsg: string;
  };
  app: {
    tabCall: string;
    tabContractor: string;
    tabCrew: string;
    tabRecord: string;
    adminBtn: string;
    backBtn: string;
    demoHeading: string;
    demoReset: string;
    demoResetMsg: string;
    demoSteps: [string, string][];
    workerPhoneLabel: string;
    contractorLabel: string;
    recordLabel: string;
    certBack: string;
    certPrint: string;
    contractorHeading: string;
    crewHeading: string;
    recordDaysLeft: string;
    recordReady: string;
    adminHeading: string;
  };
  showcase: {
    siteOtpBadge: string;
    voiceActive: string;
    voiceOffer: string;
    voiceYes: string;
    voiceOtp: string;
    playBtn: string;
    stopBtn: string;
    escrowTitle: string;
    escrowSub: string;
    ringNote: string;
  };
  telemetry: [string, string, string, string];
  faqs: [string, string][];
}

const EN: UiDict = {
  brandSub: 'Kal Kaam',
  nav: {
    home: 'HOME',
    services: 'SERVICES',
    how: 'HOW IT WORKS',
    workforce: 'WORKFORCE',
    portals: 'PORTALS',
    contact: 'CONTACT',
    liveDemo: 'Live Demo →',
    getStarted: 'Get Started →',
    openApp: 'Open App',
  },
  hero: {
    eyebrow: "LIVE · INDIA'S VOICE-FIRST WORKFORCE EXCHANGE",
    line1: 'Built for',
    em1: 'Construction',
    em2: 'Sector.',
    line2: 'Powered by Voice.',
    tagline: 'कल का काम, आज एक कॉल में। · Tomorrow’s work, booked in one phone call today.',
    lede: 'Kal Kaam connects construction contractors with verified masons & crews by voice alone — with wages + 12% held in escrow, 9:30 AM no-show replacement, same-evening payout, and a 90-day BOCW welfare record.',
    ctaHire: 'Hire Workforce',
    ctaDemo: 'Live Split Demo →',
    ctaApp: 'Open App',
    spKicker: 'FOR SERVICE PROVIDERS / MUKADAMS',
    spTitle: 'Earn 2% commission. Register workers & fill crews.',
    spCta: 'SP Portal →',
    tileDays: 'VERIFIED WORKER-DAYS LOGGED',
    tileChowks: '9:30 AM STANDBY REPLACEMENT',
    tileLangsSub: '+16 DIALECTS VIA NEAREST LANGUAGE',
    onsiteBadge: 'ON-SITE · VOICE BOOKED',
    photoCaption: '₹750/day held before shift · OTP check-in · Same-evening pay',
  },
  band: {
    stat1Desc: 'of construction-worker welfare money lies unspent because workers lack proof',
    stat2Num: '90 days',
    stat2Desc: 'of verified work required to register for BOCW benefits. Chowk workers cannot prove it.',
    stat3Num: '31 crore',
    stat3Desc: 'informal workers on e-Shram, most with zero verified work or wage history',
  },
  sec: {
    servicesTitle: 'Everything you need to staff, manage, and pay your workforce.',
    servicesSub: 'From voice-based crew booking to OTP attendance, same-day pay, and 90-day BOCW certificates.',
    processTitle: 'Hire workforce in three steps.',
    processSub: 'Speak requirement, confirm by OTP, release wages the same evening.',
    workforceTitle: 'Every trade. Every site. Verified.',
    workforceSub: 'Verified skilled & semi-skilled construction trades — book in one click.',
    portalsTitle: 'Pick your workspace — every portal is live.',
    portalsSub: 'No broken links — Worker, Contractor, Mukadam, and Admin portals all run live.',
    telemetryTitle: 'Running right now on SQLite + Node 24.',
    languagesTitle: 'Voice calls in 14 Indian languages, plus 16 regional languages and dialects.',
    languagesSub: '14 languages have their own call script and website. The other 16 regional languages and dialects are answered in the closest of those 14.',
    inquiryTitle: 'Ready to staff your next project?',
    inquirySub: 'Submit your workforce request — or test the instant 2-sided live demo above.',
    faqTitle: 'Everything you wanted to ask.',
    contactTitle: 'Get in touch.',
    finalTitle: 'Both sides, together, live.',
    finalSub: 'Watch a worker book a job by voice while the contractor screen fills in, the wage is released, and the 90th day unlocks the BOCW certificate.',
    finalCta: 'Start the Live Demo',
  },
  services: [
    ['Skilled Labour Supply (Voice)', 'Book verified masons, helpers, electricians, plumbers & welders with one voice note. Workers accept via phone call — zero typing.', 'Try Live Split Demo →'],
    ['SP / Mukadam Network', 'Crew leads onboard workers, record physical ID checks, fill open requests, and earn 2% commission automatically.', 'Open Mukadam Portal →'],
    ['Any-Phone + Mobile Web', 'Works on basic phones via Twilio voice webhooks and as a 375px mobile-first web app in 14 Indian languages.', 'Open Voice Call App →'],
    ['Supervisor OTP Verification', 'Workers check in at site with a 4-digit OTP. Missing workers are flagged as no-shows and replaced by 9:30 AM.', 'Open Contractor Desk →'],
    ['Workforce Analytics', 'Live contractor dashboards for attendance %, paid worker-days, wages disbursed, no-shows replaced, and ratings.', 'View Live Analytics →'],
    ['Compliance & Docs', 'ID-checked badges, GST pro-forma & final invoices, CSV wage registers, and printable A4 90-day BOCW certificates.', 'Preview A4 Certificate →'],
  ],
  steps: [
    ['01 · < 2 MIN', 'Post by Voice', 'Contractor speaks the requirement and funds wages + 12% service fee in escrow before shift start.'],
    ['02 · SAME EVENING', 'Match & OTP', 'Workers call in their own language, hear the contractor pay score, say yes, and get a 4-digit check-in OTP.'],
    ['03 · SAME DAY PAY', 'Workers On Site & Proof', 'OTP check-in confirms attendance. Wages release that evening and add a verified day toward the 90-day BOCW card.'],
  ],
  trades: {
    mistri: 'Mason & Plasterer',
    electrician: 'Electrical',
    painter: 'Painters',
    plumber: 'Plumbing',
    carpenter: 'Carpentry',
    loading: 'Loaders',
    welder: 'Welders',
    helper: 'General Labour & Helpers',
  },
  bookCrew: 'Book Crew →',
  portals: [
    ['Worker Voice Call', 'Voice-only phone call screen in 14 Indian languages. Accept offers, hear pay scores, and get your 4-digit OTP.', 'Open Worker Call →'],
    ['Contractor / Company', 'Voice job parser, escrow hold, OTP check-in, no-show replacement, GST invoices, analytics & CSV register.', 'Open Contractor Desk →'],
    ['Service Provider / Mukadam', 'Onboard workers with ID verification, fill open requests with your crew, and earn 2% commission per shift.', 'Open SP / Mukadam Portal →'],
    ['Admin Panel', 'Real-time platform ledger: escrow held, platform fees, ID-verified worker directory, and project inquiries.', 'Open Admin Panel →'],
  ],
  form: {
    name: 'Full Name *',
    phone: 'Phone *',
    email: 'Email',
    company: 'Company / Site',
    role: 'I am a *',
    tradeCount: 'Trade & Headcount',
    message: 'Message / Site Details',
    submit: 'Request Verified Crew',
    orDemo: 'Or Launch Instant 2-Sided Demo →',
    quickMsgTitle: 'Send a Quick Message',
    sendMsg: 'Send Message →',
  },
  app: {
    tabCall: 'Worker Call',
    tabContractor: 'Contractor',
    tabCrew: 'Crew Lead',
    tabRecord: 'Record',
    adminBtn: 'Admin',
    backBtn: 'Back',
    demoHeading: 'Both sides, live',
    demoReset: 'Reset demo',
    demoResetMsg: 'Demo reset: Ramesh is back at 89 days with fresh jobs.',
    demoSteps: [
      ['Ramesh calls', 'Press "Start Voice Call", say or tap yes twice'],
      ['OTP at site', 'Contractor enters the 4-digit code from the phone'],
      ['Release wages', 'Release ₹750 the same evening'],
      ['90th day', 'Watch the ring hit 90 and the certificate unlock'],
    ],
    workerPhoneLabel: "WORKER'S PHONE",
    contractorLabel: 'CONTRACTOR',
    recordLabel: 'VERIFIED RECORD',
    certBack: 'Back to Record',
    certPrint: 'Print / Save A4 PDF',
    contractorHeading: 'Record Requirement by Voice',
    crewHeading: 'Crew Lead / Mukadam Portal',
    recordDaysLeft: 'more verified days to 90-day BOCW eligibility',
    recordReady: '90 verified days reached! Certificate ready',
    adminHeading: 'Admin & Operations Panel',
  },
  showcase: {
    siteOtpBadge: 'SITE OTP VERIFICATION',
    voiceActive: 'Voice Call Active (No Typing)',
    voiceOffer: 'Tomorrow 9 AM, Sharma Builders, Block C. ₹750 per day. Wages are already held in escrow. Confirm?',
    voiceYes: 'Yes, confirmed.',
    voiceOtp: 'Confirmed. Your check-in OTP is 5 9 0 9.',
    playBtn: '▶ Play Voice Sample',
    stopBtn: '■ Stop',
    escrowTitle: '₹750 Held',
    escrowSub: 'Escrow before shift starts',
    ringNote: '1 more verified day → 90-day BOCW certificate',
  },
  telemetry: ['jobs confirmed by voice', 'wages on verified days', 'verified work days', 'open jobs for tomorrow'],
  faqs: [
    ['How fast can Kal Kaam deploy verified construction workers?', 'Kal Kaam matches workers the evening before via voice calls. Workers check in by 9:00 AM with a 4-digit OTP, and no-shows are replaced by 9:30 AM.'],
    ['How are workers verified without compromising privacy?', 'Crew leads verify physical Aadhaar/PAN during onboarding and record id_checked=true without ever storing sensitive ID numbers.'],
    ['How do escrow payments, 12% service fee, and GST invoices work?', 'Contractors fund wages + 12% fee up front (GST applies only on the fee). Same-evening payout generates wage slips, CSV register, and final GST invoice.'],
    ['Can workers use Kal Kaam without a smartphone or reading ability?', 'Yes. Workers use voice phone calls in 14 Indian languages (16 more dialects answered in the closest one) — no typing or reading needed.'],
    ['How does the 90-day BOCW welfare certificate work?', 'Each OTP + contractor-confirmed day counts toward 90 days in 12 months, unlocking a printable A4 draft certificate.'],
    ['How can a Mukadam or Service Provider join?', 'Open the live SP / Mukadam portal (#app/crew) right now — register workers, fill requests, and earn 2% commission.'],
  ],
};

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K] };

const PACKS: Record<CallPack, DeepPartial<UiDict>> = {
  en: {},
  hi: {
    brandSub: 'कल काम',
    nav: { home: 'होम', services: 'सेवाएँ', how: 'कैसे काम करे', workforce: 'कारीगर', portals: 'पोर्टल', contact: 'संपर्क', liveDemo: 'लाइव डेमो →', getStarted: 'शुरू करें →', openApp: 'ऐप खोलें' },
    hero: {
      eyebrow: 'लाइव · भारत का पहला आवाज़-आधारित निर्माण कार्य मंच',
      line1: 'निर्माण क्षेत्र',
      em1: 'के लिए निर्मित।',
      em2: 'आवाज़ से चलता।',
      line2: 'मज़दूरों की शक्ति।',
      tagline: 'कल का काम, आज एक कॉल में।',
      lede: 'कल काम ठेकेदारों को जांचे हुए मिस्त्री और मज़दूरों से सिर्फ आवाज़ के ज़रिए जोड़ता है — मजदूरी + 12% पहले से एस्क्रो में जमा, सुबह 9:30 तक रिप्लेसमेंट, शाम को भुगतान और 90-दिन BOCW कार्ड रिकॉर्ड।',
      ctaHire: 'मज़दूर बुक करें',
      ctaDemo: 'दोनों तरफ लाइव देखें →',
      ctaApp: 'ऐप खोलें',
      spKicker: 'मुकादम / सर्विस प्रोवाइडर के लिए',
      spTitle: '2% कमीशन कमाएं। मज़दूर जोड़ें और क्रू भरें।',
      spCta: 'मुकादम पोर्टल →',
      tileDays: 'सत्यापित कार्य-दिवस दर्ज',
      tileChowks: 'सुबह 9:30 स्टैंडबाय रिप्लेसमेंट',
      tileLangsSub: '+16 बोलियाँ नज़दीकी भाषा में',
      onsiteBadge: 'साइट पर · आवाज़ से बुकिंग',
      photoCaption: 'शिफ्ट से पहले ₹750 जमा · OTP हाज़िरी · शाम को भुगतान',
    },
    band: {
      stat1Desc: 'निर्माण मज़दूर कल्याण राशि बिना उपयोग पड़ी है क्योंकि मज़दूरों के पास सबूत नहीं है',
      stat2Num: '90 दिन',
      stat2Desc: 'BOCW लाभ पंजीकरण के लिए 90 दिन का पक्का काम प्रमाण चाहिए। चौक मज़दूर साबित नहीं कर पाते।',
      stat3Num: '31 करोड़',
      stat3Desc: 'ई-श्रम पर असंगठित मज़दूर, जिनमें अधिकांश के पास काम या मजदूरी का रिकॉर्ड नहीं',
    },
    sec: {
      servicesTitle: 'मज़दूर रखने, हाज़िरी और भुगतान के लिए सब कुछ एक जगह।',
      servicesSub: 'आवाज़ बुकिंग से लेकर OTP हाज़िरी, उसी दिन भुगतान और 90-दिन प्रमाणपत्र तक।',
      processTitle: 'तीन आसान कदमों में सत्यापित क्रू बुक करें।',
      processSub: 'बोलकर माँग डालें, OTP से हाज़िरी लगाएं, शाम को मजदूरी जारी करें।',
      workforceTitle: 'हर ट्रेड। हर साइट। सत्यापित।',
      workforceSub: 'हर निर्माण कार्य के लिए जांचे हुए कारीगर — एक क्लिक में बुक करें।',
      portalsTitle: 'अपना कार्यक्षेत्र चुनें — सभी पोर्टल अभी लाइव हैं।',
      portalsSub: 'कोई बंद लिंक नहीं — मज़दूर, ठेकेदार, मुकादम और एडमिन सभी पोर्टल चालू हैं।',
      telemetryTitle: 'अभी लाइव चल रहा है (SQLite + Node 24)।',
      languagesTitle: 'आवाज़ कॉल 14 भारतीय भाषाओं में, और 16 बोलियाँ नज़दीकी भाषा में।',
      languagesSub: 'किसी भी भाषा पर क्लिक करें और पूरी वेबसाइट व कॉल उसी भाषा में चलाएं।',
      inquiryTitle: 'क्या आप अगली साइट के लिए मज़दूर चाहते हैं?',
      inquirySub: 'अपनी ज़रूरत भेजें — या ऊपर लाइव डेमो तुरंत आज़माएं।',
      faqTitle: 'अक्सर पूछे जाने वाले सवाल।',
      contactTitle: 'संपर्क करें।',
      finalTitle: 'दोनों तरफ, एक साथ, लाइव।',
      finalSub: 'देखें कैसे मज़दूर आवाज़ से काम बुक करता है, ठेकेदार की स्क्रीन भरती है, मजदूरी जारी होती है और 90वां दिन पूरा होता है।',
      finalCta: 'लाइव डेमो शुरू करें',
    },
    trades: { mistri: 'मिस्त्री और राजमिस्त्री', electrician: 'बिजली मिस्त्री', painter: 'पेंटर', plumber: 'प्लंबर', carpenter: 'बढ़ई', loading: 'लोडिंग मज़दूर', welder: 'वेल्डर', helper: 'हेल्पर और बेलदार' },
    bookCrew: 'बुक करें →',
    app: {
      tabCall: 'मज़दूर कॉल', tabContractor: 'ठेकेदार', tabCrew: 'मुकादम', tabRecord: 'रिकॉर्ड',
      adminBtn: 'एडमिन', backBtn: 'वापस', demoHeading: 'दोनों तरफ, लाइव', demoReset: 'डेमो रीसेट',
      demoResetMsg: 'डेमो रीसेट हो गया: रमेश फिर से 89 दिन पर और नए काम तैयार हैं।',
      demoSteps: [
        ['रमेश कॉल करता है', 'Start call दबाएं, दो बार "हाँ" बोलें या चुनें'],
        ['साइट पर OTP', 'फ़ोन का 4-अंक कोड ठेकेदार में डालें'],
        ['मज़दूरी जारी', 'शाम को ₹750 मजदूरी जारी करें'],
        ['90वां दिन', 'रिंग को 90 पर जाते और प्रमाणपत्र खुलते देखें'],
      ],
      workerPhoneLabel: 'मज़दूर का फ़ोन', contractorLabel: 'ठेकेदार', recordLabel: 'पक्का रिकॉर्ड',
      certBack: 'रिकॉर्ड पर वापस', certPrint: 'प्रिंट / PDF सेव करें',
      contractorHeading: 'बोलकर काम की ज़रूरत डालें', crewHeading: 'मुकादम पोर्टल',
      recordDaysLeft: 'दिन और, 90-दिन BOCW प्रमाणपत्र के लिए', recordReady: '90 दिन पूरे! प्रमाणपत्र तैयार है', adminHeading: 'ऑपरेशंस और एडमिन पैनल',
    },
    showcase: {
      siteOtpBadge: 'साइट OTP सत्यापन',
      voiceActive: 'आवाज़ कॉल चालू (बिना टाइप किए)',
      voiceOffer: 'कल 9 बजे, Sharma Builders, Block C. ₹750 रोज़। पैसा पहले से जमा है। पक्का करें?',
      voiceYes: 'हाँ, पक्का।',
      voiceOtp: 'पक्का हो गया। आपका OTP कोड है 5 9 0 9।',
      playBtn: '▶ आवाज़ सुनें',
      stopBtn: '■ रोकें',
      escrowTitle: '₹750 जमा',
      escrowSub: 'शिफ्ट से पहले एस्क्रो में',
      ringNote: '1 और पक्का दिन → 90-दिन BOCW प्रमाणपत्र',
    },
    telemetry: ['आवाज़ से पक्के काम', 'पक्के दिनों की मजदूरी', 'सत्यापित कार्य-दिवस', 'कल के खुले काम'],
    faqs: [
      ['मज़दूर साइट पर कितनी जल्दी पहुँचते हैं?', 'कल काम शाम को ही आवाज़ कॉल से मज़दूर पक्के कर देता है। सुबह 9 बजे OTP से हाज़िरी लगती है और कोई न आए तो 9:30 तक स्टैंडबाय मज़दूर मिल जाता है।'],
      ['मज़दूरों की पहचान और भरोसा कैसे जांचा जाता है?', 'मुकादम फिजिकल आधार/पैन देखकर केवल सत्यापित चिह्न (id_checked) दर्ज करते हैं — कोई संवेदनशील नंबर डेटाबेस में सेव नहीं होता।'],
      ['मजदूरी एस्क्रो, 12% सेवा शुल्क और GST बिल कैसे काम करते हैं?', 'ठेकेदार शिफ्ट से पहले मजदूरी + 12% सेवा शुल्क जमा करते हैं (GST केवल शुल्क पर लगता है)। शाम को भुगतान के साथ स्लिप, CSV रजिस्टर और GST बिल बनता है।'],
      ['क्या बिना स्मार्टफोन या पढ़े-लिखे मज़दूर इसका उपयोग कर सकते हैं?', 'हाँ। 14 भारतीय भाषाओं में सिर्फ़ फ़ोन पर बोलकर पूरा काम बुक होता है — टाइपिंग या पढ़ने की कोई ज़रूरत नहीं।'],
      ['90-दिन का BOCW प्रमाणपत्र कैसे बनता है?', 'OTP और ठेकेदार दोनों से सत्यापित हर दिन जुड़ता है। 12 महीनों में 90 दिन पूरे होते ही प्रिंट करने योग्य A4 ड्राफ्ट प्रमाणपत्र खुल जाता है।'],
      ['मुकादम या सर्विस प्रोवाइडर कैसे जुड़ सकते हैं?', 'मुकादम पोर्टल (#app/crew) अभी खोलें, मज़दूर जोड़ें, काम भरें और हर पक्के दिन पर 2% कमीशन कमाएं।'],
    ],
  },
  bn: {
    brandSub: 'কাল কাম',
    nav: { home: 'হোম', services: 'পরিষেবা', how: 'কীভাবে কাজ করে', workforce: 'কর্মী', portals: 'পোর্টাল', contact: 'যোগাযোগ', liveDemo: 'লাইভ ডেমো →', getStarted: 'শুরু করুন →', openApp: 'অ্যাপ খুলুন' },
    hero: {
      eyebrow: 'লাইভ · ভারতের ভয়েস-ফার্স্ট নির্মাণ কর্মী প্ল্যাটফর্ম',
      line1: 'নির্মাণ খাতের',
      em1: 'জন্য তৈরি।',
      em2: 'কণ্ঠস্বরে চলে।',
      line2: 'শ্রমিকের শক্তিতে।',
      tagline: 'কালকের কাজ, আজই এক ফোনে পাকা।',
      lede: 'কাল কাম শুধু কথা বলার মাধ্যমে ঠিকাদার ও যাচাইকৃত মিস্ত্রি-শ্রমিকদের যুক্ত করে — মজুরি + ১২% আগে থেকেই এসক্রোতে জমা, সকাল ৯:৩০-এ বদলি কর্মী, সন্ধ্যায় টাকা এবং ৯০-দিনের BOCW কার্ড রেকর্ড।',
      ctaHire: 'কর্মী বুক করুন',
      ctaDemo: 'দুই দিক লাইভ দেখুন →',
      ctaApp: 'অ্যাপ খুলুন',
      spKicker: 'সার্ভিস প্রোভাইডার / মুকাদ্দমদের জন্য',
      spTitle: '২% কমিশন আয় করুন। কর্মী যোগ করুন ও টিম ভরুন।',
      spCta: 'এসপি পোর্টাল →',
      tileDays: 'যাচাইকৃত কর্মদিবস নথিভুক্ত',
      tileChowks: 'সকাল ৯:৩০ স্ট্যান্ডবাই বদলি',
      tileLangsSub: '৩০টি ভারতীয় ভাষায়',
      onsiteBadge: 'সাইটে · ভয়েসে বুকড',
      photoCaption: 'কাজের আগে ₹৭৫০ জমা · ওটিপি হাজিরা · সন্ধ্যায় পেমেন্ট',
    },
    sec: {
      servicesTitle: 'কর্মী নিয়োগ, হাজিরা ও মজুরির সব সমাধান এক জায়গায়।',
      servicesSub: 'ভয়েস বুকিং থেকে ওটিপি হাজিরা, একই দিনে মজুরি ও ৯০-দিনের সার্টিফিকেট।',
      processTitle: 'তিন ধাপে যাচাইকৃত কর্মী নিন।',
      processSub: 'কথায় চাহিদা জানান, ওটিপিতে হাজিরা, সন্ধ্যায় মজুরি প্রদান।',
      workforceTitle: 'প্রতিটি কাজ। প্রতিটি সাইট। যাচাইকৃত।',
      workforceSub: 'সমস্ত নির্মাণ ট্রেডের দক্ষ কারিগর এক ক্লিকে বুক করুন।',
      portalsTitle: 'আপনার পোর্টাল বেছে নিন — সবগুলোই লাইভ।',
      portalsSub: 'শ্রমিক, ঠিকাদার, মুকাদ্দম এবং অ্যাডমিন পোর্টাল এখনই চালু।',
      telemetryTitle: 'এখনই লাইভ চলছে।',
      languagesTitle: 'পুরো ওয়েবসাইট ও ভয়েস কল — ৩০টি ভারতীয় ভাষায়।',
      languagesSub: 'যেকোনো ভাষায় ক্লিক করে পুরো ওয়েবসাইট ও কল সেই ভাষায় দেখুন।',
      inquiryTitle: 'পরবর্তী প্রজেক্টের জন্য কর্মী দরকার?',
      inquirySub: 'আপনার প্রয়োজন পাঠান — অথবা লাইভ ডেমো দেখুন।',
      faqTitle: 'সাধারণ জিজ্ঞাসা।',
      contactTitle: 'যোগাযোগ করুন।',
      finalTitle: 'দুই পক্ষ, একসাথে, লাইভ।',
      finalSub: 'দেখুন কীভাবে কর্মী ভয়েসে কাজ বুক করেন, ঠিকাদার ওটিপি দিয়ে মজুরি দেন এবং ৯০তম দিনে সার্টিফিকেট আনলক হয়।',
      finalCta: 'লাইভ ডেমো শুরু করুন',
    },
    trades: { mistri: 'রাজমিস্ত্রি', electrician: 'ইলেকট্রিশিয়ান', painter: 'রংমিস্ত্রি', plumber: 'প্লাম্বার', carpenter: 'ছুতোর মিস্ত্রি', loading: 'লোডিং কর্মী', welder: 'ওয়েল্ডার', helper: 'হেল্পার ও মজুর' },
    bookCrew: 'বুক করুন →',
    app: { tabCall: 'কর্মী কল', tabContractor: 'ঠিকাদার', tabCrew: 'মুকাদ্দম', tabRecord: 'রেকর্ড', adminBtn: 'অ্যাডমিন', backBtn: 'ফিরুন', demoHeading: 'দুই দিক, লাইভ', demoReset: 'রিসেট', demoResetMsg: 'ডেমো রিসেট হয়েছে: রমেশ আবার ৮৯ দিনে ফিরেছে।', workerPhoneLabel: 'কর্মীর ফোন', contractorLabel: 'ঠিকাদার', recordLabel: 'যাচাইকৃত রেকর্ড', certBack: 'রেকর্ডে ফিরুন', certPrint: 'প্রিন্ট / PDF', contractorHeading: 'ভয়েসে কাজের চাহিদা দিন', crewHeading: 'মুকাদ্দম পোর্টাল', recordDaysLeft: 'দিন বাকি ৯০-দিনের সার্টিফিকেটের জন্য', recordReady: '৯০ দিন পূর্ণ! সার্টিফিকেট প্রস্তুত', adminHeading: 'অ্যাডমিন ও অপারেশনস' },
    showcase: {
      siteOtpBadge: 'সাইট ওটিপি যাচাই',
      voiceActive: 'ভয়েস কল চালু (টাইপিং ছাড়াই)',
      voiceOffer: 'কাল সকাল ৯টায়, Sharma Builders, Block C। দিনে ₹৭৫০। টাকা আগে থেকেই জমা আছে। পাকা করব?',
      voiceYes: 'হ্যাঁ, পাকা।',
      voiceOtp: 'পাকা হয়ে গেল। আপনার ওটিপি কোড 5 9 0 9।',
      playBtn: '▶ ভয়েস শুনুন',
      stopBtn: '■ থামান',
      escrowTitle: '₹৭৫০ জমা',
      escrowSub: 'কাজের আগে এসক্রোতে',
      ringNote: 'আর ১টি যাচাইকৃত দিন → ৯০-দিনের BOCW সার্টিফিকেট',
    },
    telemetry: ['ভয়েসে পাকা কাজ', 'যাচাইকৃত দিনের মজুরি', 'যাচাইকৃত কর্মদিবস', 'কালকের খোলা কাজ'],
    faqs: [
      ['কর্মীরা কত দ্রুত সাইটে পৌঁছান?', 'কাল কাম আগের সন্ধ্যায় ভয়েস কলের মাধ্যমে কর্মী পাকা করে। সকাল ৯টায় ওটিপি দিয়ে হাজিরা হয় এবং কেউ না এলে ৯:৩০-এর মধ্যে বদলি কর্মী পাওয়া যায়।'],
      ['গোপনীয়তা বজায় রেখে কর্মী যাচাই কীভাবে হয়?', 'মুকাদ্দম শারীরিক আধার/প্যান দেখে শুধু যাচাই টিক দেন — কোনো সংবেদনশীল আইডি নম্বর ডাটাবেসে রাখা হয় না।'],
      ['এসক্রো পেমেন্ট, ১২% ফি ও জিএসটি বিল কীভাবে কাজ করে?', 'কাজের আগে মজুরি + ১২% ফি জমা রাখা হয় (জিএসটি শুধু ফি-এর ওপর)। সন্ধ্যায় মজুরি ছাড়া হলে স্লিপ, সিএসভি ও বিল তৈরি হয়।'],
      ['স্মার্টফোন বা পড়াশোনা না জানলেও কি ব্যবহার করা যাবে?', 'হ্যাঁ। ৩০টি ভারতীয় ভাষায় শুধু ফোনে কথা বলেই পুরো কাজ বুক করা যায়।'],
      ['৯০-দিনের BOCW সার্টিফিকেট কীভাবে তৈরি হয়?', 'ওটিপি এবং ঠিকাদার উভয় দ্বারা যাচাইকৃত প্রতিটি দিন যোগ হয় এবং ৯০ দিনে প্রিন্টযোগ্য এ৪ সার্টিফিকেট খুলে যায়।'],
      ['মুকাদ্দম বা সার্ভিস প্রোভাইডার কীভাবে যোগ দেবেন?', 'এখনই মুকাদ্দম পোর্টাল (#app/crew) খুলুন, কর্মী যোগ করুন এবং প্রতিটি পেইড দিনে ২% কমিশন আয় করুন।'],
    ],
  },
  mr: {
    brandSub: 'कल काम',
    nav: { home: 'मुख्यपृष्ठ', services: 'सेवा', how: 'प्रक्रिया', workforce: 'कामगार', portals: 'पोर्टल', contact: 'संपर्क', liveDemo: 'लाइव्ह डेमो →', getStarted: 'सुरू करा →', openApp: 'ॲप उघडा' },
    hero: {
      eyebrow: 'लाइव्ह · भारताचे व्हॉइस-फर्स्ट बांधकाम कामगार व्यासपीठ',
      line1: 'बांधकाम क्षेत्रासाठी',
      em1: 'खास निर्मित.',
      em2: 'आवाजावर चालणारे.',
      line2: 'कामगारांच्या बळावर.',
      tagline: 'उद्याचे काम, आज एका कॉलवर पक्के.',
      lede: 'कल काम कंत्राटदार आणि तपासलेले गवंडी-कामगार यांना थेट आवाजाद्वारे जोडते — मजुरी + 12% आधीच एस्क्रोमध्ये, सकाळी 9:30 ला बदली कामगार, संध्याकाळी पगार आणि 90-दिवसांचे BOCW रेकॉर्ड.',
      ctaHire: 'कामगार बुक करा',
      ctaDemo: 'दोन्ही बाजू लाइव्ह पहा →',
      ctaApp: 'ॲप उघडा',
      spKicker: 'मुकादम / सर्व्हिस प्रोव्हायडरसाठी',
      spTitle: '2% कमिशन कमवा. कामगार जोडा आणि क्रू भरा.',
      spCta: 'मुकादम पोर्टल →',
      tileDays: 'तपासलेले कामाचे दिवस',
      tileChowks: 'सकाळी 9:30 स्टँडबाय बदली',
      tileLangsSub: '+16 बोली जवळच्या भाषेत',
      onsiteBadge: 'साइटवर · व्हॉइस बुक केलेले',
      photoCaption: 'शिफ्टपूर्वी ₹750 जमा · OTP हजेरी · संध्याकाळी पगार',
    },
    sec: {
      servicesTitle: 'कामगार भरती, हजेरी आणि पगारासाठी सर्व काही एकाच ठिकाणी.',
      servicesSub: 'आवाजाद्वारे बुकिंगपासून OTP हजेरी, त्याच दिवशी पगार आणि 90-दिवस प्रमाणपत्रापर्यंत.',
      processTitle: 'तीन सोप्या टप्प्यांत क्रू बुक करा.',
      processSub: 'बोलून मागणी नोंदवा, OTP ने हजेरी घ्या, संध्याकाळी मजुरी द्या.',
      workforceTitle: 'प्रत्येक काम. प्रत्येक साइट. तपासलेले.',
      workforceSub: 'सर्व बांधकाम ट्रेडमधील कुशल कामगार एका क्लिकवर बुक करा.',
      portalsTitle: 'तुमचे पोर्टल निवडा — सर्व पोर्टल लाइव्ह आहेत.',
      portalsSub: 'कामगार, कंत्राटदार, मुकादम आणि ॲडमिन सर्व काही सुरू आहे.',
      telemetryTitle: 'सध्या लाइव्ह सुरू आहे.',
      languagesTitle: 'व्हॉइस कॉल 14 भारतीय भाषांमध्ये, आणि 16 बोली जवळच्या भाषेत.',
      languagesSub: 'कोणत्याही भाषेवर क्लिक करा आणि संपूर्ण वेबसाइट व कॉल त्या भाषेत पहा.',
      inquiryTitle: 'पुढच्या साइटसाठी कामगार हवेत का?',
      inquirySub: 'तुमची मागणी पाठवा — किंवा वर लाइव्ह डेमो पहा.',
      faqTitle: 'नेहमी विचारले जाणारे प्रश्न.',
      contactTitle: 'संपर्क साधा.',
      finalTitle: 'दोन्ही बाजू, एकत्र, लाइव्ह.',
      finalSub: 'कामगार आवाजाने काम बुक करतो, कंत्राटदार OTP टाकून पगार देतो आणि 90व्या दिवशी प्रमाणपत्र तयार होते.',
      finalCta: 'लाइव्ह डेमो सुरू करा',
    },
    trades: { mistri: 'गवंडी व प्लास्टर', electrician: 'वीजतंत्री', painter: 'रंगारी', plumber: 'प्लंबर', carpenter: 'सुतार', loading: 'हमाल / लोडिंग', welder: 'वेल्डर', helper: 'हेल्पर व बेलदार' },
    bookCrew: 'बुक करा →',
    app: { tabCall: 'कामगार कॉल', tabContractor: 'कंत्राटदार', tabCrew: 'मुकादम', tabRecord: 'रेकॉर्ड', adminBtn: 'ॲडमिन', backBtn: 'मागे', demoHeading: 'दोन्ही बाजू, लाइव्ह', demoReset: 'रीसेट करा', demoResetMsg: 'डेमो रीसेट झाला: रमेश पुन्हा 89 दिवसांवर आहे.', workerPhoneLabel: 'कामगाराचा फोन', contractorLabel: 'कंत्राटदार', recordLabel: 'पक्के रेकॉर्ड', certBack: 'रेकॉर्डवर जा', certPrint: 'प्रिंट / PDF', contractorHeading: 'आवाजाने कामाची मागणी नोंदवा', crewHeading: 'मुकादम पोर्टल', recordDaysLeft: 'दिवस बाकी 90-दिवस BOCW प्रमाणपत्रासाठी', recordReady: '90 दिवस पूर्ण! प्रमाणपत्र तयार', adminHeading: 'ऑपरेशन्स व ॲडमिन पॅनेल' },
    showcase: {
      siteOtpBadge: 'साइट OTP पडताळणी',
      voiceActive: 'व्हॉइस कॉल सुरू (टायपिंगशिवाय)',
      voiceOffer: 'उद्या सकाळी 9 वाजता, Sharma Builders, Block C. ₹750 रोज. पैसे आधीच जमा आहेत. पक्के करू का?',
      voiceYes: 'हो, पक्के.',
      voiceOtp: 'पक्के झाले. तुमचा OTP कोड 5 9 0 9 आहे.',
      playBtn: '▶ आवाज ऐका',
      stopBtn: '■ थांबवा',
      escrowTitle: '₹750 जमा',
      escrowSub: 'शिफ्टपूर्वी एस्क्रोमध्ये',
      ringNote: '1 अधिक दिवस → 90-दिवस BOCW प्रमाणपत्र',
    },
    telemetry: ['व्हॉइसद्वारे पक्के काम', 'तपासलेल्या दिवसांची मजुरी', 'तपासलेले कामाचे दिवस', 'उद्याची खुली कामे'],
    faqs: [
      ['कामगार साइटवर किती लवकर पोहोचतात?', 'कल काम आदल्या संध्याकाळीच आवाजाद्वारे कामगार पक्के करते. सकाळी 9 वाजता OTP हजेरी लागते आणि कोणी न आल्यास 9:30 पर्यंत बदली कामगार मिळतो.'],
      ['गोपनीयता जपून कामगारांची पडताळणी कशी होते?', 'मुकादम आधार/पॅन पाहून फक्त id_checked नोंदवतात — कोणतेही आयडी क्रमांक डेटाबेसमध्ये साठवले जात नाहीत.'],
      ['एस्क्रो, 12% सेवा शुल्क आणि GST बिल कसे काम करते?', 'शिफ्टपूर्वी मजुरी + 12% शुल्क जमा केले जाते (GST फक्त शुल्कावर). संध्याकाळी स्लिप, CSV रजिस्टर आणि GST बिल मिळते.'],
      ['स्मार्टफोन किंवा वाचन न येताही कामगार वापरू शकतात का?', 'होय. 14 भारतीय भाषांमध्ये फक्त फोन कॉलवर बोलून संपूर्ण काम बुक होते.'],
      ['90-दिवसांचे BOCW प्रमाणपत्र कसे तयार होते?', 'OTP आणि कंत्राटदार दोघांनी तपासलेला प्रत्येक दिवस मोजला जातो आणि 90 दिवसांनी A4 प्रमाणपत्र उघडते.'],
      ['मुकादम किंवा सर्व्हिस प्रोव्हायडर कसे जोडू शकतात?', 'आत्ताच मुकादम पोर्टल (#app/crew) उघडा, कामगार जोडा आणि प्रत्येक पक्क्या दिवसावर 2% कमिशन कमवा.'],
    ],
  },
  te: {
    brandSub: 'కల్ కామ్',
    nav: { home: 'హోమ్', services: 'సేవలు', how: 'ఎలా పనిచేస్తుంది', workforce: 'కార్మికులు', portals: 'పోర్టల్స్', contact: 'సంప్రదించండి', liveDemo: 'లైవ్ డెమో →', getStarted: 'ప్రారంభించండి →', openApp: 'యాప్ తెరవండి' },
    hero: {
      eyebrow: 'లైవ్ · భారతదేశపు వాయిస్-ఫస్ట్ నిర్మాణ కార్మిక వేదిక',
      line1: 'నిర్మాణ రంగానికి',
      em1: 'ప్రత్యేకం.',
      em2: 'మాటలతో నడిచేది.',
      line2: 'కార్మికుల శక్తితో.',
      tagline: 'రేపటి పని, ఈరోజే ఒక్క ఫోన్ కాల్‌లో.',
      lede: 'కల్ కామ్ కాంట్రాక్టర్లను ధృవీకరించబడిన మేస్త్రీలు & కార్మికులతో వాయిస్ ద్వారా కలుపుతుంది — కూలి + 12% ముందే ఎస్క్రోలో జమ, ఉదయం 9:30కు రీప్లేస్‌మెంట్, సాయంత్రానికి చెల్లింపు మరియు 90 రోజుల BOCW రికార్డు.',
      ctaHire: 'కార్మికులను బుక్ చేయండి',
      ctaDemo: 'లైవ్ డెమో చూడండి →',
      ctaApp: 'యాప్ తెరవండి',
      spKicker: 'సర్వీస్ ప్రొవైడర్లు / ముకద్దమ్‌ల కోసం',
      spTitle: '2% కమిషన్ సంపాదించండి. కార్మికులను చేర్చండి.',
      spCta: 'SP పోర్టల్ →',
      tileDays: 'ధృవీకరించిన పని రోజులు',
      tileChowks: 'ఉదయం 9:30 స్టాండ్‌బై రీప్లేస్‌మెంట్',
      tileLangsSub: '14 భారతీయ భాషలలో',
      onsiteBadge: 'సైట్‌లో · వాయిస్ బుకింగ్',
      photoCaption: 'పనికి ముందే ₹750 జమ · OTP హాజరు · సాయంత్రం చెల్లింపు',
    },
    sec: {
      servicesTitle: 'కార్మికుల నియామకం, హాజరు మరియు చెల్లింపు అంతా ఒకే చోట.',
      servicesSub: 'వాయిస్ బుకింగ్ నుండి OTP హాజరు, అదే రోజు జీతం మరియు 90 రోజుల సర్టిఫికేట్ వరకు.',
      processTitle: 'మూడు దశల్లో కార్మికులను నియమించండి.',
      processSub: 'మాటలతో చెప్పండి, OTP తో హాజరు వేయండి, సాయంత్రం కూలి విడుదల చేయండి.',
      workforceTitle: 'ప్రతి పని. ప్రతి సైట్. ధృవీకరించబడింది.',
      workforceSub: 'అన్ని నిర్మాణ రంగాల కార్మికులను ఒక్క క్లిక్‌తో బుక్ చేయండి.',
      portalsTitle: 'మీ పోర్టల్ ఎంచుకోండి — అన్నీ లైవ్‌లో ఉన్నాయి.',
      portalsSub: 'కార్మికుడు, కాంట్రాక్టర్, ముకద్దమ్ మరియు అడ్మిన్ పోర్టల్స్ అన్నీ పనిచేస్తున్నాయి.',
      telemetryTitle: 'ఇప్పుడే లైవ్‌లో నడుస్తోంది.',
      languagesTitle: 'మొత్తం వెబ్‌సైట్ & వాయిస్ కాల్ — 14 భారతీయ భాషలలో.',
      languagesSub: 'ఏ భాషపై క్లిక్ చేసినా మొత్తం వెబ్‌సైట్ మరియు కాల్ ఆ భాషలోకి మారుతుంది.',
      inquiryTitle: 'తదుపరి ప్రాజెక్ట్ కోసం కార్మికులు కావాలా?',
      inquirySub: 'మీ అవసరం పంపండి — లేదా లైవ్ డెమో చూడండి.',
      faqTitle: 'తరచుగా అడిగే ప్రశ్నలు.',
      contactTitle: 'సంప్రదించండి.',
      finalTitle: 'రెండు వైపులా, ఒకేసారి, లైవ్.',
      finalSub: 'కార్మికుడు మాటలతో పని బుక్ చేయడం, కాంట్రాక్టర్ OTP తో కూలి ఇవ్వడం మరియు 90వ రోజు సర్టిఫికేట్ అన్‌లాక్ కావడం చూడండి.',
      finalCta: 'లైవ్ డెమో ప్రారంభించండి',
    },
    trades: { mistri: 'మేస్త్రీ & ప్లాస్టర్', electrician: 'ఎలక్ట్రీషియన్', painter: 'పెయింటర్', plumber: 'ప్లంబర్', carpenter: 'వడ్రంగి', loading: 'లోడింగ్', welder: 'వెల్డర్', helper: 'హెల్పర్ & కూలీ' },
    bookCrew: 'బుక్ చేయండి →',
    app: { tabCall: 'కార్మిక కాల్', tabContractor: 'కాంట్రాక్టర్', tabCrew: 'ముకద్దమ్', tabRecord: 'రికార్డు', adminBtn: 'అడ్మిన్', backBtn: 'వెనక్కి', demoHeading: 'రెండు వైపులా, లైవ్', demoReset: 'రీసెట్', demoResetMsg: 'డెమో రీసెట్ అయింది: రమేష్ మళ్ళీ 89 రోజుల్లో ఉన్నారు.', workerPhoneLabel: 'కార్మికుని ఫోన్', contractorLabel: 'కాంట్రాక్టర్', recordLabel: 'ధృవీకరించిన రికార్డు', certBack: 'రికార్డుకు వెళ్ళండి', certPrint: 'ప్రింట్ / PDF', contractorHeading: 'మాటలతో పని అవసరాన్ని చెప్పండి', crewHeading: 'ముకద్దమ్ పోర్టల్', recordDaysLeft: 'రోజులు మిగిలాయి 90-రోజుల సర్టిఫికేట్‌కు', recordReady: '90 రోజులు పూర్తయ్యాయి! సర్టిఫికేట్ సిద్ధం', adminHeading: 'అడ్మిన్ & ఆపరేషన్స్ ప్యానెల్' },
    showcase: {
      siteOtpBadge: 'సైట్ OTP తనిఖీ',
      voiceActive: 'వాయిస్ కాల్ యాక్టివ్ (టైపింగ్ లేదు)',
      voiceOffer: 'రేపు ఉదయం 9 గంటలకు, Sharma Builders, Block C. రోజుకు ₹750. డబ్బు ముందే జమ ఉంది. ఓకేనా?',
      voiceYes: 'అవును, ఓకే.',
      voiceOtp: 'ఖాయమైంది. మీ OTP కోడ్ 5 9 0 9.',
      playBtn: '▶ వాయిస్ వినండి',
      stopBtn: '■ ఆపు',
      escrowTitle: '₹750 జమ',
      escrowSub: 'పనికి ముందు ఎస్క్రో',
      ringNote: 'మరో 1 రోజు → 90-రోజుల BOCW సర్టిఫికేట్',
    },
  },
  ta: {
    brandSub: 'கல் காம்',
    nav: { home: 'முகப்பு', services: 'சேவைகள்', how: 'எப்படி வேலை செய்கிறது', workforce: 'தொழிலாளர்கள்', portals: 'போர்டல்கள்', contact: 'தொடர்பு', liveDemo: 'நேரலை டெமோ →', getStarted: 'தொடங்குக →', openApp: 'ஆப் திறக்க' },
    hero: {
      eyebrow: 'நேரலை · இந்தியாவின் குரல்-முதல் கட்டுமானத் தொழிலாளர் தளம்',
      line1: 'கட்டுமானத் துறைக்கு',
      em1: 'உருவாக்கப்பட்டது.',
      em2: 'குரலால் இயங்குவது.',
      line2: 'தொழிலாளர் பலத்துடன்.',
      tagline: 'நாளைய வேலை, இன்றே ஒரு அழைப்பில்.',
      lede: 'கல் காம் ஒப்பந்ததாரர்களையும் சரிபார்க்கப்பட்ட மேஸ்திரி & தொழிலாளர்களையும் குரல் வழியே இணைக்கிறது — கூலி + 12% முன்பே எஸ்க்ரோவில், காலை 9:30 மாற்று, மாலையில் ஊதியம், 90 நாள் BOCW பதிவு.',
      ctaHire: 'தொழிலாளர்களை பணியமர்த்தவும்',
      ctaDemo: 'நேரலை டெமோ →',
      ctaApp: 'ஆப் திறக்க',
      spKicker: 'சேவை வழங்குநர்கள் / முக்கதம்களுக்கு',
      spTitle: '2% கமிஷன் சம்பாதிக்கவும். தொழிலாளர்களைச் சேர்க்கவும்.',
      spCta: 'SP போர்டல் →',
      tileDays: 'சரிபார்க்கப்பட்ட வேலை நாட்கள்',
      tileChowks: 'காலை 9:30 மாற்று உத்தரவாதம்',
      tileLangsSub: '14 இந்திய மொழிகளில்',
      onsiteBadge: 'தளத்தில் · குரல் பதிவு',
      photoCaption: 'வேலைக்கு முன் ₹750 வைப்பு · OTP வருகை · மாலையில் ஊதியம்',
    },
    sec: {
      servicesTitle: 'பணியமர்த்தல், வருகை மற்றும் ஊதியம் அனைத்தும் ஒரே இடத்தில்.',
      servicesSub: 'குரல் பதிவு முதல் OTP வருகை, உடனடி ஊதியம் மற்றும் 90 நாள் சான்றிதழ் வரை.',
      processTitle: 'மூன்று படிகளில் குழுவைப் பதிவு செய்யுங்கள்.',
      processSub: 'குரலில் சொல்லுங்கள், OTP மூலம் உறுதி செய்யுங்கள், மாலையில் ஊதியம் வழங்குங்கள்.',
      workforceTitle: 'எல்லா தொழிலும். எல்லா தளமும். சரிபார்க்கப்பட்டது.',
      workforceSub: 'அனைத்து கட்டுமானத் தொழிலாளர்களையும் ஒரே கிளிக்கில் முன்பதிவு செய்யுங்கள்.',
      portalsTitle: 'உங்கள் பணியிடத்தைத் தேர்ந்தெடுக்கவும் — அனைத்தும் நேரலையில்.',
      portalsSub: 'தொழிலாளர், ஒப்பந்ததாரர், முக்கதம் மற்றும் நிர்வாகம் அனைத்தும் இயங்குகின்றன.',
      telemetryTitle: 'இப்போது நேரலையில் இயங்குகிறது.',
      languagesTitle: 'முழு இணையதளம் & குரல் அழைப்பு — 14 இந்திய மொழிகளில்.',
      languagesSub: 'எந்த மொழியையும் கிளிக் செய்து முழு தளத்தையும் அந்த மொழியில் பயன்படுத்துங்கள்.',
      inquiryTitle: 'அடுத்த தளத்திற்குத் தொழிலாளர்கள் தேவையா?',
      inquirySub: 'உங்கள் தேவையை அனுப்புங்கள் — அல்லது நேரலை டெமோவைப் பாருங்கள்.',
      faqTitle: 'அடிக்கடி கேட்கப்படும் கேள்விகள்.',
      contactTitle: 'தொடர்பு கொள்ள.',
      finalTitle: 'இரு பக்கமும், ஒரே நேரத்தில், நேரலையில்.',
      finalSub: 'தொழிலாளர் குரலில் வேலை பதிவு செய்வதையும், மாலையில் ஊதியம் பெறுவதையும், 90-வது நாள் சான்றிதழ் திறப்பதையும் பாருங்கள்.',
      finalCta: 'நேரலை டெமோவைத் தொடங்குக',
    },
    trades: { mistri: 'மேஸ்திரி & கொத்தனார்', electrician: 'எலக்ட்ரீஷியன்', painter: 'பெயிண்டர்', plumber: 'பிளம்பர்', carpenter: 'தச்சர்', loading: 'லோடிங்', welder: 'வெல்டர்', helper: 'உதவியாளர் & கூலி' },
    bookCrew: 'முன்பதிவு →',
    app: { tabCall: 'அழைப்பு', tabContractor: 'ஒப்பந்ததாரர்', tabCrew: 'முக்கதம்', tabRecord: 'பதிவு', adminBtn: 'நிர்வாகம்', backBtn: 'திரும்பு', demoHeading: 'இரு பக்கமும், நேரலை', demoReset: 'மீட்டமை', demoResetMsg: 'டெமோ மீட்டமைக்கப்பட்டது: ரமேஷ் மீண்டும் 89 நாட்களில் உள்ளார்.', workerPhoneLabel: 'தொழிலாளர் தொலைபேசி', contractorLabel: 'ஒப்பந்ததாரர்', recordLabel: 'சரிபார்க்கப்பட்ட பதிவு', certBack: 'பதிவுக்குத் திரும்பு', certPrint: 'அச்சிடு / PDF', contractorHeading: 'குரலில் தேவையைப் பதிவு செய்யவும்', crewHeading: 'முக்கதம் போர்டல்', recordDaysLeft: 'நாட்கள் பாக்கி 90-நாள் சான்றிதழுக்கு', recordReady: '90 நாட்கள் முடிந்தது! சான்றிதழ் தயார்', adminHeading: 'நிர்வாகப் பலகம்' },
    showcase: {
      siteOtpBadge: 'தள OTP சரிபார்ப்பு',
      voiceActive: 'குரல் அழைப்பு (டைப்பிங் இல்லை)',
      voiceOffer: 'நாளை காலை 9 மணி, Sharma Builders, Block C. நாள் ₹750. பணம் முன்பே உள்ளது. உறுதி செய்யவா?',
      voiceYes: 'ஆம், உறுதி.',
      voiceOtp: 'உறுதியானது. உங்கள் OTP குறியீடு 5 9 0 9.',
      playBtn: '▶ குரலைக் கேளுங்கள்',
      stopBtn: '■ நிறுத்து',
      escrowTitle: '₹750 வைப்பு',
      escrowSub: 'வேலைக்கு முன் எஸ்க்ரோ',
      ringNote: 'மேலும் 1 நாள் → 90-நாள் BOCW சான்றிதழ்',
    },
  },
  gu: {
    brandSub: 'કલ કામ',
    nav: { home: 'હોમ', services: 'સેવાઓ', how: 'કેવી રીતે ચાલે', workforce: 'કામદારો', portals: 'પોર્ટલ', contact: 'સંપર્ક', liveDemo: 'લાઇવ ડેમો →', getStarted: 'શરૂ કરો →', openApp: 'એપ ખોલો' },
    hero: {
      eyebrow: 'લાઇવ · ભારતનું વૉઇસ-ફર્સ્ટ બાંધકામ કામદાર પ્લેટફોર્મ',
      line1: 'બાંધકામ ક્ષેત્ર',
      em1: 'માટે બનેલું.',
      em2: 'અવાજથી ચાલતું.',
      line2: 'કામદારોની તાકાત.',
      tagline: 'આવતીકાલનું કામ, આજે એક કોલમાં.',
      lede: 'કલ કામ કોન્ટ્રાક્ટરોને ચકાસાયેલ કડિયા અને કામદારો સાથે અવાજ દ્વારા જોડે છે — મજૂરી + 12% અગાઉથી એસ્ક્રોમાં, સવારે 9:30 રિપ્લેસમેન્ટ, સાંજે ચૂકવણી અને 90-દિવસનો BOCW રેકોર્ડ.',
      ctaHire: 'કામદાર બુક કરો',
      ctaDemo: 'લાઇવ ડેમો જુઓ →',
      ctaApp: 'એપ ખોલો',
      spKicker: 'સર્વિસ પ્રોવાઇડર / મુકાદમ માટે',
      spTitle: '2% કમિશન કમાઓ. કામદારો ઉમેરો અને ટીમ ભરો.',
      spCta: 'SP પોર્ટલ →',
      tileDays: 'ચકાસાયેલ કામના દિવસો',
      tileChowks: 'સવારે 9:30 સ્ટેન્ડબાય બદલી',
      tileLangsSub: '14 ભારતીય ભાષાઓમાં',
      onsiteBadge: 'સાઇટ પર · વૉઇસ બુકિંગ',
      photoCaption: 'શિફ્ટ પહેલા ₹750 જમા · OTP હાજરી · સાંજે પગાર',
    },
    sec: {
      servicesTitle: 'કામદારોની ભરતી, હાજરી અને પગાર — બધું એક જગ્યાએ.',
      servicesSub: 'વૉઇસ બુકિંગથી OTP હાજરી, તે જ દિવસે પગાર અને 90-દિવસના પ્રમાણપત્ર સુધી.',
      processTitle: 'ત્રણ પગલામાં ચકાસાયેલ ક્રૂ બુક કરો.',
      processSub: 'બોલીને માંગ નોંધાવો, OTP થી હાજરી લો, સાંજે મજૂરી ચૂકવો.',
      workforceTitle: 'દરેક કામ. દરેક સાઇટ. ચકાસાયેલ.',
      workforceSub: 'તમામ બાંધકામ કારીગરો એક ક્લિકમાં બુક કરો.',
      portalsTitle: 'તમારું પોર્ટલ પસંદ કરો — બધા લાઇવ છે.',
      portalsSub: 'કામદાર, કોન્ટ્રાક્ટર, મુકાદમ અને એડમિન બધું ચાલુ છે.',
      telemetryTitle: 'અત્યારે લાઇવ ચાલી રહ્યું છે.',
      languagesTitle: 'સંપૂર્ણ વેબસાઇટ અને વૉઇસ કોલ — 14 ભારતીય ભાષાઓમાં.',
      languagesSub: 'કોઈપણ ભાષા પર ક્લિક કરો અને સંપૂર્ણ સાઇટ તે ભાષામાં જુઓ.',
      inquiryTitle: 'આગળની સાઇટ માટે કામદારો જોઈએ છે?',
      inquirySub: 'તમારી જરૂરિયાત મોકલો — અથવા લાઇવ ડેમો જુઓ.',
      faqTitle: 'વારંવાર પૂછાતા પ્રશ્નો.',
      contactTitle: 'સંપર્ક કરો.',
      finalTitle: 'બંને બાજુ, એકસાથે, લાઇવ.',
      finalSub: 'કામદાર અવાજથી કામ બુક કરે છે, કોન્ટ્રાક્ટર OTP થી પગાર આપે છે અને 90મા દિવસે પ્રમાણપત્ર ખૂલે છે.',
      finalCta: 'લાઇવ ડેમો શરૂ કરો',
    },
    trades: { mistri: 'કડિયો અને પ્લાસ્ટર', electrician: 'ઇલેક્ટ્રિશિયન', painter: 'પેઇન્ટર', plumber: 'પ્લમ્બર', carpenter: 'સુથાર', loading: 'લોડિંગ', welder: 'વેલ્ડર', helper: 'હેલ્પર અને મજૂર' },
    bookCrew: 'બુક કરો →',
    app: { tabCall: 'કામદાર કોલ', tabContractor: 'કોન્ટ્રાક્ટર', tabCrew: 'મુકાદમ', tabRecord: 'રેકોર્ડ', adminBtn: 'એડમિન', backBtn: 'પાછા', demoHeading: 'બંને બાજુ, લાઇવ', demoReset: 'રીસેટ', workerPhoneLabel: 'કામદારનો ફોન', contractorLabel: 'કોન્ટ્રાક્ટર', recordLabel: 'ચકાસાયેલ રેકોર્ડ', certBack: 'રેકોર્ડ પર પાછા', certPrint: 'પ્રિન્ટ / PDF' },
  },
  kn: {
    brandSub: 'ಕಲ್ ಕಾಮ್',
    nav: { home: 'ಮುಖಪುಟ', services: 'ಸೇವೆಗಳು', how: 'ಪ್ರಕ್ರಿಯೆ', workforce: 'ಕಾರ್ಮಿಕರು', portals: 'ಪೋರ್ಟಲ್‌ಗಳು', contact: 'ಸಂಪರ್ಕಿಸಿ', liveDemo: 'ಲೈವ್ ಡೆಮೊ →', getStarted: 'ಪ್ರಾರಂಭಿಸಿ →', openApp: 'ಆ್ಯಪ್ ತೆರೆಯಿರಿ' },
    hero: {
      eyebrow: 'ಲೈವ್ · ಭಾರತದ ಧ್ವನಿ-ಆಧಾರಿತ ನಿರ್ಮಾಣ ಕಾರ್ಮಿಕ ವೇದಿಕೆ',
      line1: 'ನಿರ್ಮಾಣ ಕ್ಷೇತ್ರಕ್ಕೆ',
      em1: 'ನಿರ್ಮಿತ.',
      em2: 'ಧ್ವನಿಯಿಂದ ನಡೆಯುವ.',
      line2: 'ಕಾರ್ಮಿಕರ ಶಕ್ತಿಯಿಂದ.',
      tagline: 'ನಾಳೆಯ ಕೆಲಸ, ಇಂದೇ ಒಂದು ಕರೆಯಲ್ಲಿ.',
      lede: 'ಕಲ್ ಕಾಮ್ ಗುತ್ತಿಗೆದಾರರನ್ನು ಪರಿಶೀಲಿಸಿದ ಮೇಸ್ತ್ರಿ ಮತ್ತು ಕಾರ್ಮಿಕರೊಂದಿಗೆ ಧ್ವನಿಯ ಮೂಲಕ ಸಂಪರ್ಕಿಸುತ್ತದೆ — ಕೂಲಿ + 12% ಮುಂಚಿತ ಎಸ್ಕ್ರೋ, ಬೆಳಗ್ಗೆ 9:30ಕ್ಕೆ ಬದಲಿ, ಸಂಜೆ ವೇತನ ಮತ್ತು 90 ದಿನಗಳ BOCW ದಾಖಲೆ.',
      ctaHire: 'ಕಾರ್ಮಿಕರನ್ನು ಬುಕ್ ಮಾಡಿ',
      ctaDemo: 'ಲೈವ್ ಡೆಮೊ ನೋಡಿ →',
      ctaApp: 'ಆ್ಯಪ್ ತೆರೆಯಿರಿ',
      spKicker: 'ಸೇವಾ ಪೂರೈಕೆದಾರರು / ಮುಕದ್ದಂಗಳಿಗೆ',
      spTitle: '2% ಕಮಿಷನ್ ಗಳಿಸಿ. ಕಾರ್ಮಿಕರನ್ನು ಸೇರಿಸಿ.',
      spCta: 'SP ಪೋರ್ಟಲ್ →',
      tileDays: 'ಪರಿಶೀಲಿಸಿದ ಕೆಲಸದ ದಿನಗಳು',
      tileChowks: 'ಬೆಳಗ್ಗೆ 9:30 ಬದಲಿ ಭರವಸೆ',
      tileLangsSub: '14 ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ',
      onsiteBadge: 'ಸೈಟ್‌ನಲ್ಲಿ · ಧ್ವನಿ ಬುಕಿಂಗ್',
      photoCaption: 'ಕೆಲಸದ ಮೊದಲು ₹750 ಜಮಾ · OTP ಹಾಜರಾತಿ · ಸಂಜೆ ವೇತನ',
    },
    sec: {
      servicesTitle: 'ಕಾರ್ಮಿಕರ ನೇಮಕಾತಿ, ಹಾಜರಾತಿ ಮತ್ತು ವೇತನ ಎಲ್ಲವೂ ಒಂದೇ ಕಡೆ.',
      servicesSub: 'ಧ್ವನಿ ಬುಕಿಂಗ್‌ನಿಂದ OTP ಹಾಜರಾತಿ, ಅದೇ ದಿನದ ವೇತನ ಮತ್ತು 90 ದಿನದ ಪ್ರಮಾಣಪತ್ರದವರೆಗೆ.',
      processTitle: 'ಮೂರು ಹಂತಗಳಲ್ಲಿ ತಂಡವನ್ನು ಬುಕ್ ಮಾಡಿ.',
      processSub: 'ಧ್ವನಿಯಲ್ಲಿ ಹೇಳಿ, OTP ಮೂಲಕ ದೃಢೀಕರಿಸಿ, ಸಂಜೆ ವೇತನ ಬಿಡುಗಡೆ ಮಾಡಿ.',
      workforceTitle: 'ಪ್ರತಿ ಕೆಲಸ. ಪ್ರತಿ ಸೈಟ್. ಪರಿಶೀಲಿತ.',
      workforceSub: 'ಎಲ್ಲಾ ನಿರ್ಮಾಣ ವಿಭಾಗಗಳ ಕುಶಲ ಕಾರ್ಮಿಕರನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಬುಕ್ ಮಾಡಿ.',
      portalsTitle: 'ನಿಮ್ಮ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ — ಎಲ್ಲವೂ ಲೈವ್ ಇವೆ.',
      portalsSub: 'ಕಾರ್ಮಿಕ, ಗುತ್ತಿಗೆದಾರ, ಮುಕದ್ದಂ ಮತ್ತು ಅಡ್ಮಿನ್ ಪೋರ್ಟಲ್‌ಗಳು ಚಾಲನೆಯಲ್ಲಿವೆ.',
      telemetryTitle: 'ಈಗ ಲೈವ್ ಆಗಿ ನಡೆಯುತ್ತಿದೆ.',
      languagesTitle: 'ಸಂಪೂರ್ಣ ವೆಬ್‌ಸೈಟ್ ಮತ್ತು ಧ್ವನಿ ಕರೆ — 14 ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ.',
      languagesSub: 'ಯಾವುದೇ ಭಾಷೆಯನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ ಮತ್ತು ಇಡೀ ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ಆ ಭಾಷೆಯಲ್ಲಿ ನೋಡಿ.',
      inquiryTitle: 'ಮುಂದಿನ ಸೈಟ್‌ಗೆ ಕಾರ್ಮಿಕರು ಬೇಕೇ?',
      inquirySub: 'ನಿಮ್ಮ ಅಗತ್ಯವನ್ನು ಕಳುಹಿಸಿ — ಅಥವಾ ಲೈವ್ ಡೆಮೊ ನೋಡಿ.',
      faqTitle: 'ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು.',
      contactTitle: 'ಸಂಪರ್ಕಿಸಿ.',
      finalTitle: 'ಎರಡೂ ಬದಿಗಳು, ಒಟ್ಟಿಗೆ, ಲೈವ್.',
      finalSub: 'ಕಾರ್ಮಿಕರು ಧ್ವನಿಯಲ್ಲಿ ಕೆಲಸ ಬುಕ್ ಮಾಡುವುದು, ಸಂಜೆ ವೇತನ ಮತ್ತು 90ನೇ ದಿನದ ಪ್ರಮಾಣಪತ್ರ ಅನ್‌ಲಾಕ್ ಆಗುವುದನ್ನು ನೋಡಿ.',
      finalCta: 'ಲೈವ್ ಡೆಮೊ ಪ್ರಾರಂಭಿಸಿ',
    },
    trades: { mistri: 'ಮೇಸ್ತ್ರಿ', electrician: 'ಎಲೆಕ್ಟ್ರೀಷಿಯನ್', painter: 'ಪೇಂಟರ್', plumber: 'ಪ್ಲಂಬರ್', carpenter: 'ಬಡಗಿ', loading: 'ಲೋಡಿಂಗ್', welder: 'ವೆಲ್ಡರ್', helper: 'ಹೆಲ್ಪರ್ & ಕೂಲಿ' },
    bookCrew: 'ಬುಕ್ ಮಾಡಿ →',
    app: { tabCall: 'ಕರೆ', tabContractor: 'ಗುತ್ತಿಗೆದಾರ', tabCrew: 'ಮುಕದ್ದಂ', tabRecord: 'ದಾಖಲೆ', adminBtn: 'ಅಡ್ಮಿನ್', backBtn: 'ಹಿಂದೆ', demoHeading: 'ಎರಡೂ ಬದಿಗಳು, ಲೈವ್', demoReset: 'ರೀಸೆಟ್', workerPhoneLabel: 'ಕಾರ್ಮಿಕರ ಫೋನ್', contractorLabel: 'ಗುತ್ತಿಗೆದಾರ', recordLabel: 'ಪರಿಶೀಲಿತ ದಾಖಲೆ', certBack: 'ದಾಖಲೆಗೆ ಹಿಂದಿರುಗಿ', certPrint: 'ಪ್ರಿಂಟ್ / PDF' },
  },
  ml: {
    brandSub: 'കൽ കാം',
    nav: { home: 'ഹോം', services: 'സേവനങ്ങൾ', how: 'പ്രവർത്തനം', workforce: 'തൊഴിലാളികൾ', portals: 'പോർട്ടലുകൾ', contact: 'ബന്ധപ്പെടുക', liveDemo: 'ലൈവ് ഡെമോ →', getStarted: 'തുടങ്ങുക →', openApp: 'ആപ്പ് തുറക്കുക' },
    hero: {
      eyebrow: 'ലൈവ് · ഇന്ത്യയിലെ വോയ്‌സ്-ഫസ്റ്റ് നിർമ്മാണ തൊഴിൽ വേദി',
      line1: 'നിർമ്മാണ മേഖലയ്ക്കായി',
      em1: 'നിർമ്മിതം.',
      em2: 'ശബ്ദത്താൽ ചലിക്കുന്നത്.',
      line2: 'തൊഴിലാളികളുടെ കരുത്തിൽ.',
      tagline: 'നാളത്തെ ജോലി, ഇന്നൊരു കോളിൽ ഉറപ്പ്.',
      lede: 'കൽ കാം കരാറുകാരെയും മേസ്തിരിമാരെയും ശബ്ദത്തിലൂടെ ബന്ധിപ്പിക്കുന്നു — വേതനം + 12% മുൻകൂട്ടി എസ്ക്രോയിൽ, രാവിലെ 9:30ന് പകരക്കാർ, വൈകുന്നേരം വേതനം, 90 ദിവസത്തെ BOCW രേഖ.',
      ctaHire: 'തൊഴിലാളികളെ ബുക്ക് ചെയ്യുക',
      ctaDemo: 'ലൈവ് ഡെമോ കാണുക →',
      ctaApp: 'ആപ്പ് തുറക്കുക',
      spKicker: 'സേവന ദാതാക്കൾ / മുകദ്ദമുകൾക്കായി',
      spTitle: '2% കമ്മീഷൻ നേടൂ. തൊഴിലാളികളെ ചേർക്കൂ.',
      spCta: 'SP പോർട്ടൽ →',
      tileDays: 'പരിശോധിച്ച തൊഴിൽ ദിനങ്ങൾ',
      tileChowks: 'രാവിലെ 9:30 പകരക്കാർ',
      tileLangsSub: '14 ഇന്ത്യൻ ഭാഷകളിൽ',
      onsiteBadge: 'സൈറ്റിൽ · വോയ്‌സ് ബുക്കിംഗ്',
      photoCaption: 'ജോലിക്ക് മുമ്പ് ₹750 നിക്ഷേപം · OTP ഹാജർ · വൈകുന്നേരം കൂലി',
    },
    sec: {
      servicesTitle: 'തൊഴിലാളി നിയമനം, ഹാജർ, വേതനം എല്ലാം ഒരിടത്ത്.',
      servicesSub: 'വോയ്‌സ് ബുക്കിംഗ് മുതൽ OTP ഹാജരും 90 ദിവസത്തെ സർട്ടിഫിക്കറ്റും വരെ.',
      processTitle: 'മൂന്ന് ഘട്ടങ്ങളിൽ ടീമിനെ ബുക്ക് ചെയ്യൂ.',
      processSub: 'ശബ്ദത്തിൽ പറയൂ, OTP ഉറപ്പാക്കൂ, വൈകുന്നേരം കൂലി നൽകൂ.',
      workforceTitle: 'എല്ലാ ജോലികളും. എല്ലാ സൈറ്റും. പരിശോധിച്ചത്.',
      workforceSub: 'എല്ലാ നിർമ്മാണ വിഭാഗങ്ങളിലെയും വിദഗ്ധരെ ബുക്ക് ചെയ്യൂ.',
      portalsTitle: 'നിങ്ങളുടെ പോർട്ടൽ തിരഞ്ഞെടുക്കൂ — എല്ലാം ലൈവാണ്.',
      portalsSub: 'തൊഴിലാളി, കരാറുകാരൻ, മുകദ്ദം, അഡ്മിൻ പോർട്ടലുകൾ പ്രവർത്തിക്കുന്നു.',
      telemetryTitle: 'ഇപ്പോൾ ലൈവായി പ്രവർത്തിക്കുന്നു.',
      languagesTitle: 'മുഴുവൻ വെബ്‌സൈറ്റും വോയ്‌സ് കോളും — 14 ഇന്ത്യൻ ഭാഷകളിൽ.',
      languagesSub: 'ഏത് ഭാഷയിലും ക്ലിക്ക് ചെയ്ത് മുഴുവൻ സൈറ്റും ആ ഭാഷയിൽ ഉപയോഗിക്കൂ.',
      inquiryTitle: 'അടുത്ത സൈറ്റിലേക്ക് തൊഴിലാളികളെ വേണോ?',
      inquirySub: 'നിങ്ങളുടെ ആവശ്യം അയക്കൂ — അല്ലെങ്കിൽ ലൈവ് ഡെമോ കാണൂ.',
      faqTitle: 'പതിവ് ചോദ്യങ്ങൾ.',
      contactTitle: 'ബന്ധപ്പെടുക.',
      finalTitle: 'രണ്ട് വശവും, ഒരുമിച്ച്, ലൈവ്.',
      finalSub: 'ശബ്ദത്തിലൂടെ ജോലി ബുക്ക് ചെയ്യുന്നതും വൈകുന്നേരം കൂലി ലഭിക്കുന്നതും 90-ാം ദിവസം സർട്ടിഫിക്കറ്റ് തുറക്കുന്നതും കാണൂ.',
      finalCta: 'ലൈവ് ഡെമോ തുടങ്ങുക',
    },
    trades: { mistri: 'മേസ്തിരി', electrician: 'ഇലക്ട്രീഷ്യൻ', painter: 'പെയിന്റർ', plumber: 'പ്ലംബർ', carpenter: 'ആശാരി', loading: 'ലോഡിംഗ്', welder: 'വെൽഡർ', helper: 'ഹെൽപ്പർ & തൊഴിലാളി' },
    bookCrew: 'ബുക്ക് ചെയ്യൂ →',
    app: { tabCall: 'കോൾ', tabContractor: 'കരാറുകാരൻ', tabCrew: 'മുകദ്ദം', tabRecord: 'രേഖ', adminBtn: 'അഡ്മിൻ', backBtn: 'തിരികെ', demoHeading: 'രണ്ട് വശവും, ലൈവ്', demoReset: 'റീസെറ്റ്', workerPhoneLabel: 'തൊഴിലാളിയുടെ ഫോൺ', contractorLabel: 'കരാറുകാരൻ', recordLabel: 'പരിശോധിച്ച രേഖ', certBack: 'രേഖയിലേക്ക്', certPrint: 'പ്രിന്റ് / PDF' },
  },
  pa: {
    brandSub: 'ਕੱਲ੍ਹ ਕਾਮ',
    nav: { home: 'ਹੋਮ', services: 'ਸੇਵਾਵਾਂ', how: 'ਕਿਵੇਂ ਕੰਮ ਕਰੇ', workforce: 'ਮਜ਼ਦੂਰ', portals: 'ਪੋਰਟਲ', contact: 'ਸੰਪਰਕ', liveDemo: 'ਲਾਈਵ ਡੈਮੋ →', getStarted: 'ਸ਼ੁਰੂ ਕਰੋ →', openApp: 'ਐਪ ਖੋਲ੍ਹੋ' },
    hero: {
      eyebrow: 'ਲਾਈਵ · ਭਾਰਤ ਦਾ ਆਵਾਜ਼-ਆਧਾਰਿਤ ਉਸਾਰੀ ਮਜ਼ਦੂਰ ਪਲੇਟਫਾਰਮ',
      line1: 'ਉਸਾਰੀ ਖੇਤਰ',
      em1: 'ਲਈ ਬਣਿਆ।',
      em2: 'ਆਵਾਜ਼ ਨਾਲ ਚੱਲਦਾ।',
      line2: 'ਮਜ਼ਦੂਰਾਂ ਦੀ ਤਾਕਤ।',
      tagline: 'ਕੱਲ੍ਹ ਦਾ ਕੰਮ, ਅੱਜ ਇੱਕ ਕਾਲ ਵਿੱਚ।',
      lede: 'ਕੱਲ੍ਹ ਕਾਮ ਠੇਕੇਦਾਰਾਂ ਨੂੰ ਜਾਂਚੇ ਹੋਏ ਮਿਸਤਰੀਆਂ ਅਤੇ ਮਜ਼ਦੂਰਾਂ ਨਾਲ ਆਵਾਜ਼ ਰਾਹੀਂ ਜੋੜਦਾ ਹੈ — ਦਿਹਾੜੀ + 12% ਪਹਿਲਾਂ ਐਸਕਰੋ ਵਿੱਚ, ਸਵੇਰੇ 9:30 ਬਦਲੀ, ਸ਼ਾਮ ਨੂੰ ਭੁਗਤਾਨ ਅਤੇ 90-ਦਿਨ BOCW ਰਿਕਾਰਡ।',
      ctaHire: 'ਮਜ਼ਦੂਰ ਬੁੱਕ ਕਰੋ',
      ctaDemo: 'ਲਾਈਵ ਡੈਮੋ ਦੇਖੋ →',
      ctaApp: 'ਐਪ ਖੋਲ੍ਹੋ',
      spKicker: 'ਸਰਵਿਸ ਪ੍ਰੋਵਾਈਡਰ / ਮੁਕਾਦਮ ਲਈ',
      spTitle: '2% ਕਮਿਸ਼ਨ ਕਮਾਓ। ਮਜ਼ਦੂਰ ਜੋੜੋ ਅਤੇ ਟੀਮ ਭਰੋ।',
      spCta: 'SP ਪੋਰਟਲ →',
      tileDays: 'ਪੱਕੇ ਕੰਮ ਦੇ ਦਿਨ',
      tileChowks: 'ਸਵੇਰੇ 9:30 ਸਟੈਂਡਬਾਈ ਬਦਲੀ',
      tileLangsSub: '14 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ',
      onsiteBadge: 'ਸਾਈਟ ਤੇ · ਆਵਾਜ਼ ਬੁਕਿੰਗ',
      photoCaption: 'ਕੰਮ ਤੋਂ ਪਹਿਲਾਂ ₹750 ਜਮ੍ਹਾਂ · OTP ਹਾਜ਼ਰੀ · ਸ਼ਾਮ ਨੂੰ ਭੁਗਤਾਨ',
    },
    sec: {
      servicesTitle: 'ਮਜ਼ਦੂਰ ਭਰਤੀ, ਹਾਜ਼ਰੀ ਅਤੇ ਦਿਹਾੜੀ ਸਭ ਇੱਕ ਥਾਂ।',
      servicesSub: 'ਆਵਾਜ਼ ਬੁਕਿੰਗ ਤੋਂ OTP ਹਾਜ਼ਰੀ, ਉਸੇ ਦਿਨ ਭੁਗਤਾਨ ਅਤੇ 90-ਦਿਨ ਸਰਟੀਫਿਕੇਟ ਤੱਕ।',
      processTitle: 'ਤਿੰਨ ਕਦਮਾਂ ਵਿੱਚ ਟੀਮ ਬੁੱਕ ਕਰੋ।',
      processSub: 'ਬੋਲ ਕੇ ਮੰਗ ਪਾਓ, OTP ਨਾਲ ਹਾਜ਼ਰੀ ਲਾਓ, ਸ਼ਾਮ ਨੂੰ ਦਿਹਾੜੀ ਜਾਰੀ ਕਰੋ।',
      workforceTitle: 'ਹਰ ਕੰਮ। ਹਰ ਸਾਈਟ। ਜਾਂਚਿਆ ਹੋਇਆ।',
      workforceSub: 'ਸਾਰੇ ਉਸਾਰੀ ਕਾਰੀਗਰ ਇੱਕ ਕਲਿੱਕ ਵਿੱਚ ਬੁੱਕ ਕਰੋ।',
      portalsTitle: 'ਆਪਣਾ ਪੋਰਟਲ ਚੁਣੋ — ਸਾਰੇ ਲਾਈਵ ਹਨ।',
      portalsSub: 'ਮਜ਼ਦੂਰ, ਠੇਕੇਦਾਰ, ਮੁਕਾਦਮ ਅਤੇ ਐਡਮਿਨ ਸਭ ਚਾਲੂ ਹਨ।',
      telemetryTitle: 'ਹੁਣ ਲਾਈਵ ਚੱਲ ਰਿਹਾ ਹੈ।',
      languagesTitle: 'ਪੂਰੀ ਵੈੱਬਸਾਈਟ ਅਤੇ ਆਵਾਜ਼ ਕਾਲ — 14 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ।',
      languagesSub: 'ਕਿਸੇ ਵੀ ਭਾਸ਼ਾ ਤੇ ਕਲਿੱਕ ਕਰਕੇ ਪੂਰੀ ਵੈੱਬਸਾਈਟ ਉਸੇ ਭਾਸ਼ਾ ਵਿੱਚ ਦੇਖੋ।',
      inquiryTitle: 'ਅਗਲੀ ਸਾਈਟ ਲਈ ਮਜ਼ਦੂਰ ਚਾਹੀਦੇ ਹਨ?',
      inquirySub: 'ਆਪਣੀ ਲੋੜ ਭੇਜੋ — ਜਾਂ ਲਾਈਵ ਡੈਮੋ ਦੇਖੋ।',
      faqTitle: 'ਆਮ ਪੁੱਛੇ ਜਾਣ ਵਾਲੇ ਸਵਾਲ।',
      contactTitle: 'ਸੰਪਰਕ ਕਰੋ।',
      finalTitle: 'ਦੋਵੇਂ ਪਾਸੇ, ਇਕੱਠੇ, ਲਾਈਵ।',
      finalSub: 'ਦੇਖੋ ਕਿਵੇਂ ਮਜ਼ਦੂਰ ਆਵਾਜ਼ ਨਾਲ ਕੰਮ ਬੁੱਕ ਕਰਦਾ ਹੈ, ਸ਼ਾਮ ਨੂੰ ਦਿਹਾੜੀ ਮਿਲਦੀ ਹੈ ਅਤੇ 90ਵੇਂ ਦਿਨ ਸਰਟੀਫਿਕੇਟ ਖੁੱਲ੍ਹਦਾ ਹੈ।',
      finalCta: 'ਲਾਈਵ ਡੈਮੋ ਸ਼ੁਰੂ ਕਰੋ',
    },
    trades: { mistri: 'ਮਿਸਤਰੀ', electrician: 'ਇਲੈਕਟ੍ਰੀਸ਼ੀਅਨ', painter: 'ਪੇਂਟਰ', plumber: 'ਪਲੰਬਰ', carpenter: 'ਤਰਖਾਣ', loading: 'ਲੋਡਿੰਗ', welder: 'ਵੈਲਡਰ', helper: 'ਹੈਲਪਰ ਅਤੇ ਮਜ਼ਦੂਰ' },
    bookCrew: 'ਬੁੱਕ ਕਰੋ →',
    app: { tabCall: 'ਕਾਲ', tabContractor: 'ਠੇਕੇਦਾਰ', tabCrew: 'ਮੁਕਾਦਮ', tabRecord: 'ਰਿਕਾਰਡ', adminBtn: 'ਐਡਮਿਨ', backBtn: 'ਪਿੱਛੇ', demoHeading: 'ਦੋਵੇਂ ਪਾਸੇ, ਲਾਈਵ', demoReset: 'ਰੀਸੈੱਟ', workerPhoneLabel: 'ਮਜ਼ਦੂਰ ਦਾ ਫ਼ੋਨ', contractorLabel: 'ਠੇਕੇਦਾਰ', recordLabel: 'ਪੱਕਾ ਰਿਕਾਰਡ', certBack: 'ਰਿਕਾਰਡ ਤੇ ਜਾਓ', certPrint: 'ਪ੍ਰਿੰਟ / PDF' },
  },
  or: {
    brandSub: 'କଲ୍ କାମ୍',
    nav: { home: 'ହୋମ୍', services: 'ସେବା', how: 'ପ୍ରକ୍ରିୟା', workforce: 'ଶ୍ରମିକ', portals: 'ପୋର୍ଟାଲ୍', contact: 'ଯୋଗାଯୋଗ', liveDemo: 'ଲାଇଭ୍ ଡେମୋ →', getStarted: 'ଆରମ୍ଭ କରନ୍ତୁ →', openApp: 'ଆପ୍ ଖୋଲନ୍ତୁ' },
    hero: {
      eyebrow: 'ଲାଇଭ୍ · ଭାରତର ଭଏସ୍-ଫାର୍ଷ୍ଟ ନିର୍ମାଣ ଶ୍ରମିକ ମଞ୍ଚ',
      line1: 'ନିର୍ମାଣ କ୍ଷେତ୍ର',
      em1: 'ପାଇଁ ନିର୍ମିତ।',
      em2: 'କଥାରେ ଚାଲୁଥିବା।',
      line2: 'ଶ୍ରମିକଙ୍କ ଶକ୍ତି।',
      tagline: 'ଆସନ୍ତାକାଲିର କାମ, ଆଜି ଗୋଟିଏ କଲ୍‌ରେ।',
      lede: 'କଲ୍ କାମ୍ ଠିକାଦାରଙ୍କୁ ଯାଞ୍ଚ ହୋଇଥିବା ମିସ୍ତ୍ରୀ ଓ ଶ୍ରମିକଙ୍କ ସହ କଥା ମାଧ୍ୟମରେ ଯୋଡ଼େ — ମଜୁରି + 12% ଆଗରୁ ଏସ୍କ୍ରୋରେ, ସକାଳ 9:30 ବଦଳି, ସନ୍ଧ୍ୟାରେ ଟଙ୍କା ଓ 90 ଦିନର BOCW ରେକର୍ଡ।',
      ctaHire: 'ଶ୍ରମିକ ବୁକ୍ କରନ୍ତୁ',
      ctaDemo: 'ଲାଇଭ୍ ଡେମୋ ଦେଖନ୍ତୁ →',
      ctaApp: 'ଆପ୍ ଖୋଲନ୍ତୁ',
      spKicker: 'ସର୍ଭିସ୍ ପ୍ରୋଭାଇଡର୍ / ମୁକାଦମ୍ ପାଇଁ',
      spTitle: '2% କମିଶନ୍ ଆୟ କରନ୍ତୁ। ଶ୍ରମିକ ଯୋଡ଼ନ୍ତୁ।',
      spCta: 'SP ପୋର୍ଟାଲ୍ →',
      tileDays: 'ଯାଞ୍ଚ ହୋଇଥିବା କାର୍ଯ୍ୟ ଦିବସ',
      tileChowks: 'ସକାଳ 9:30 ଷ୍ଟାଣ୍ଡବାଏ ବଦଳି',
      tileLangsSub: '14ଟି ଭାରତୀୟ ଭାଷାରେ',
      onsiteBadge: 'ସାଇଟ୍‌ରେ · ଭଏସ୍ ବୁକିଂ',
      photoCaption: 'କାମ ପୂର୍ବରୁ ₹750 ଜମା · OTP ଉପସ୍ଥାନ · ସନ୍ଧ୍ୟାରେ ଦରମା',
    },
    sec: {
      servicesTitle: 'ଶ୍ରମିକ ନିଯୁକ୍ତି, ଉପସ୍ଥାନ ଏବଂ ମଜୁରି ସବୁ ଗୋଟିଏ ସ୍ଥାନରେ।',
      servicesSub: 'ଭଏସ୍ ବୁକିଂରୁ OTP ଉପସ୍ଥାନ, ସେହି ଦିନ ମଜୁରି ଓ 90-ଦିନ ସାର୍ଟିଫିକେଟ୍ ପର୍ଯ୍ୟନ୍ତ।',
      processTitle: 'ତିନୋଟି ପଦକ୍ଷେପରେ ଟିମ୍ ବୁକ୍ କରନ୍ତୁ।',
      processSub: 'କହି ଆବଶ୍ୟକତା ଜଣାନ୍ତୁ, OTP ରେ ହାଜିରା ଦିଅନ୍ତୁ, ସନ୍ଧ୍ୟାରେ ମଜୁରି ପାଆନ୍ତୁ।',
      workforceTitle: 'ପ୍ରତି କାମ। ପ୍ରତି ସାଇଟ୍। ଯାଞ୍ଚ ହୋଇଛି।',
      workforceSub: 'ସମସ୍ତ ନିର୍ମାଣ କାରିଗରଙ୍କୁ ଗୋଟିଏ କ୍ଲିକ୍‌ରେ ବୁକ୍ କରନ୍ତୁ।',
      portalsTitle: 'ଆପଣଙ୍କ ପୋର୍ଟାଲ୍ ବାଛନ୍ତୁ — ସବୁ ଲାଇଭ୍ ଅଛି।',
      portalsSub: 'ଶ୍ରମିକ, ଠିକାଦାର, ମୁକାଦମ୍ ଓ ଆଡମିନ୍ ପୋର୍ଟାଲ୍ ଚାଲୁ ଅଛି।',
      telemetryTitle: 'ଏବେ ଲାଇଭ୍ ଚାଲିଛି।',
      languagesTitle: 'ସମ୍ପୂର୍ଣ୍ଣ ୱେବସାଇଟ୍ ଓ ଭଏସ୍ କଲ୍ — 14ଟି ଭାରତୀୟ ଭାଷାରେ।',
      languagesSub: 'ଯେକୌଣସି ଭାଷାରେ କ୍ଲିକ୍ କରି ସମ୍ପୂର୍ଣ୍ଣ ସାଇଟ୍ ଦେଖନ୍ତୁ।',
      inquiryTitle: 'ପରବର୍ତ୍ତୀ ପ୍ରୋଜେକ୍ଟ ପାଇଁ ଶ୍ରମିକ ଦରକାର କି?',
      inquirySub: 'ଆପଣଙ୍କ ଆବଶ୍ୟକତା ପଠାନ୍ତୁ — କିମ୍ବା ଲାଇଭ୍ ଡେମୋ ଦେଖନ୍ତୁ।',
      faqTitle: 'ସାଧାରଣ ପ୍ରଶ୍ନ।',
      contactTitle: 'ଯୋଗାଯୋଗ କରନ୍ତୁ।',
      finalTitle: 'ଦୁଇ ପକ୍ଷ, ଏକାଠି, ଲାଇଭ୍।',
      finalSub: 'ଶ୍ରମିକ କଥାରେ କାମ ବୁକ୍ କରିବା, ସନ୍ଧ୍ୟାରେ ମଜୁରି ପାଇବା ଏବଂ 90ତମ ଦିନରେ ସାର୍ଟିଫିକେଟ୍ ଖୋଲିବା ଦେଖନ୍ତୁ।',
      finalCta: 'ଲାଇଭ୍ ଡେମୋ ଆରମ୍ଭ କରନ୍ତୁ',
    },
    trades: { mistri: 'ମିସ୍ତ୍ରୀ', electrician: 'ଇଲେକ୍ଟ୍ରିସିଆନ୍', painter: 'ପେଣ୍ଟର', plumber: 'ପ୍ଲମ୍ବର', carpenter: 'ବଢ଼େଇ', loading: 'ଲୋଡିଂ', welder: 'ୱେଲ୍ଡର', helper: 'ହେଲ୍ପର ଓ ଶ୍ରମିକ' },
    bookCrew: 'ବୁକ୍ କରନ୍ତୁ →',
    app: { tabCall: 'କଲ୍', tabContractor: 'ଠିକାଦାର', tabCrew: 'ମୁକାଦମ୍', tabRecord: 'ରେକର୍ଡ', adminBtn: 'ଆଡମିନ୍', backBtn: 'ପଛକୁ', demoHeading: 'ଦୁଇ ପକ୍ଷ, ଲାଇଭ୍', demoReset: 'ରିସେଟ୍', workerPhoneLabel: 'ଶ୍ରମିକଙ୍କ ଫୋନ୍', contractorLabel: 'ଠିକାଦାର', recordLabel: 'ଯାଞ୍ଚ ହୋଇଥିବା ରେକର୍ଡ', certBack: 'ରେକର୍ଡକୁ ଯାଆନ୍ତୁ', certPrint: 'ପ୍ରିଣ୍ଟ / PDF' },
  },
  ur: {
    brandSub: 'کل کام',
    nav: { home: 'ہوم', services: 'خدمات', how: 'طریقہ کار', workforce: 'مزدور', portals: 'پورٹلز', contact: 'رابطہ', liveDemo: 'لائیو ڈیمو →', getStarted: 'شروع کریں →', openApp: 'ایپ کھولیں' },
    hero: {
      eyebrow: 'لائیو · بھارت کا پہلا آواز پر مبنی تعمیراتی ورک فورس پلیٹ فارم',
      line1: 'تعمیراتی شعبے',
      em1: 'کے لیے تیار۔',
      em2: 'آواز سے چلنے والا۔',
      line2: 'مزدوروں کی طاقت سے۔',
      tagline: 'کل کا کام، آج ایک کال میں۔',
      lede: 'کل کام ٹھیکیداروں کو تصدیق شدہ مستری اور مزدوروں سے صرف آواز کے ذریعے جوڑتا ہے — اجرت + 12% پہلے سے ایسکرو میں، صبح 9:30 تک متبادل، شام کو ادائیگی اور 90 دن کا BOCW ریکارڈ۔',
      ctaHire: 'مزدور بک کریں',
      ctaDemo: 'لائیو ڈیمو دیکھیں →',
      ctaApp: 'ایپ کھولیں',
      spKicker: 'سروس پرووائیڈرز / مقدم کے لیے',
      spTitle: '2% کمیشن کمائیں۔ مزدور شامل کریں اور عملہ پورا کریں۔',
      spCta: 'SP پورٹل →',
      tileDays: 'تصدیق شدہ کام کے دن',
      tileChowks: 'صبح 9:30 متبادل ضمانت',
      tileLangsSub: '14 ہندوستانی زبانوں میں',
      onsiteBadge: 'سائٹ پر · آواز بکنگ',
      photoCaption: 'کام سے پہلے ₹750 جمع · OTP حاضری · شام کو ادائیگی',
    },
    sec: {
      servicesTitle: 'عملہ بھرتی، حاضری اور اجرت سب ایک جگہ۔',
      servicesSub: 'آواز بکنگ سے OTP حاضری، اسی دن ادائیگی اور 90 دن کے سرٹیفکیٹ تک۔',
      processTitle: 'تین آسان مرحلوں میں عملہ بک کریں۔',
      processSub: 'بول کر ضرورت بتائیں، OTP سے حاضری لگائیں، شام کو اجرت جاری کریں۔',
      workforceTitle: 'ہر کام۔ ہر سائٹ۔ تصدیق شدہ۔',
      workforceSub: 'تمام تعمیراتی ہنرمند ایک کلک میں بک کریں۔',
      portalsTitle: 'اپنا پورٹل منتخب کریں — سب لائیو ہیں۔',
      portalsSub: 'مزدور، ٹھیکیدار، مقدم اور ایڈمن پورٹلز سب فعال ہیں۔',
      telemetryTitle: 'ابھی لائیو چل رہا ہے۔',
      languagesTitle: 'پوری ویب سائٹ اور وائس کال — 14 ہندوستانی زبانوں میں۔',
      languagesSub: 'کسی بھی زبان پر کلک کریں اور پوری ویب سائٹ اسی زبان میں دیکھیں۔',
      inquiryTitle: 'اگلی سائٹ کے لیے مزدور درکار ہیں؟',
      inquirySub: 'اپنی درخواست بھیجیں — یا لائیو ڈیمو دیکھیں۔',
      faqTitle: 'اکثر پوچھے جانے والے سوالات۔',
      contactTitle: 'رابطہ کریں۔',
      finalTitle: 'دونوں طرف، ایک ساتھ، لائیو۔',
      finalSub: 'دیکھیں کہ مزدور آواز سے کام بک کرتا ہے، شام کو اجرت ملتی ہے اور 90ویں دن سرٹیفکیٹ کھلتا ہے۔',
      finalCta: 'لائیو ڈیمو شروع کریں',
    },
    trades: { mistri: 'مستری', electrician: 'الیکٹریشن', painter: 'پینٹر', plumber: 'پلمبر', carpenter: 'بڑھئی', loading: 'لوڈنگ', welder: 'ویلڈر', helper: 'ہیلپر اور مزدور' },
    bookCrew: 'بک کریں →',
    app: { tabCall: 'کال', tabContractor: 'ٹھیکیدار', tabCrew: 'مقدم', tabRecord: 'ریکارڈ', adminBtn: 'ایڈمن', backBtn: 'واپس', demoHeading: 'دونوں طرف، لائیو', demoReset: 'ری سیٹ', workerPhoneLabel: 'مزدور کا فون', contractorLabel: 'ٹھیکیدار', recordLabel: 'تصدیق شدہ ریکارڈ', certBack: 'ریکارڈ پر واپس', certPrint: 'پرنٹ / PDF' },
  },
  bho: {
    brandSub: 'कल काम',
    nav: { home: 'होम', services: 'सेवा', how: 'कइसे चली', workforce: 'कारीगर', portals: 'पोर्टल', contact: 'संपर्क', liveDemo: 'लाइव डेमो →', getStarted: 'शुरू करीं →', openApp: 'ऐप खोलीं' },
    hero: {
      eyebrow: 'लाइव · भारत के आवाज़ वाला निर्माण कामगार मंच',
      line1: 'निर्माण काम',
      em1: 'खातिर बनल।',
      em2: 'बोली से चलेला।',
      line2: 'मजदूर के ताकत।',
      tagline: 'काल्ह के काम, आज एक कॉल में पक्का।',
      lede: 'कल काम ठेकेदार आ जांचल-परखल मिस्त्री-मजदूर लोग के खाली बोली से जोड़ेला — मजदूरी + 12% पहिले से जमा, सुबेरे 9:30 तक बदली, साँझ के पइसा आ 90-दिन BOCW रिकॉर्ड।',
      ctaHire: 'मजदूर बुक करीं',
      ctaDemo: 'लाइव डेमो देखीं →',
      ctaApp: 'ऐप खोलीं',
      spKicker: 'मुकादम / सर्विस प्रोवाइडर खातिर',
      spTitle: '2% कमीशन कमाईं। मजदूर जोड़ीं आ टीम भरीं।',
      spCta: 'मुकादम पोर्टल →',
      tileDays: 'पक्का काम के दिन दर्ज',
      tileChowks: 'सुबेरे 9:30 स्टैंडबाय बदली',
      tileLangsSub: '+16 बोली नजदीकी भाषा में',
      onsiteBadge: 'साइट पर · बोली से बुकिंग',
      photoCaption: 'काम से पहिले ₹750 जमा · OTP हाजिरी · साँझ के पइसा',
    },
    sec: {
      servicesTitle: 'मजदूर राखे, हाजिरी आ पइसा के हर सुविधा एक जगह।',
      servicesSub: 'बोली बुकिंग से OTP हाजिरी, ओही दिन मजदूरी आ 90-दिन प्रमाणपत्र तक।',
      processTitle: 'तीन गो आसान कदम में टीम बुक करीं।',
      processSub: 'बोल के जरूरत बताईं, OTP से हाजिरी लगाईं, साँझ के पइसा जारी करीं।',
      workforceTitle: 'हर काम। हर साइट। जांचल-परखल।',
      workforceSub: 'हर निर्माण काम के कारीगर एक क्लिक में बुक करीं।',
      portalsTitle: 'अपन पोर्टल चुनीं — सब अभी लाइव बा।',
      portalsSub: 'मजदूर, ठेकेदार, मुकादम आ एडमिन सब पोर्टल चालू बा।',
      telemetryTitle: 'अभी लाइव चल रहल बा।',
      languagesTitle: 'आवाज़ कॉल 14 भारतीय भाषा में, आ 16 बोली नजदीकी भाषा में।',
      languagesSub: 'कवनो भाषा पर क्लिक करीं आ पूरा वेबसाइट ओही भाषा में देखीं।',
      inquiryTitle: 'अगिला साइट खातिर मजदूर चाहीं?',
      inquirySub: 'अपन जरूरत भेजीं — भा ऊपर लाइव डेमो आज़माईं।',
      faqTitle: 'जरूरी सवाल-जवाब।',
      contactTitle: 'संपर्क करीं।',
      finalTitle: 'दूनो तरफ, एक साथ, लाइव।',
      finalSub: 'देखीं कइसे मजदूर बोली से काम बुक करेला, साँझ के पइसा मिलेला आ 90वाँ दिन सर्टिफिकेट खुले ला।',
      finalCta: 'लाइव डेमो शुरू करीं',
    },
    trades: { mistri: 'मिस्त्री आ राजमिस्त्री', electrician: 'बिजली मिस्त्री', painter: 'पेंटर', plumber: 'प्लंबर', carpenter: 'बढ़ई', loading: 'लोडिंग', welder: 'वेल्डर', helper: 'हेल्पर आ बेलदार' },
    bookCrew: 'बुक करीं →',
    app: { tabCall: 'कॉल', tabContractor: 'ठेकेदार', tabCrew: 'मुकादम', tabRecord: 'रिकॉर्ड', adminBtn: 'एडमिन', backBtn: 'पाछे', demoHeading: 'दूनो तरफ, लाइव', demoReset: 'रीसेट करीं', workerPhoneLabel: 'मजदूर के फोन', contractorLabel: 'ठेकेदार', recordLabel: 'पक्का रिकॉर्ड', certBack: 'रिकॉर्ड पर जाईं', certPrint: 'प्रिंट / PDF' },
  },
  hinglish: {
    brandSub: 'Kal Kaam',
    nav: { home: 'HOME', services: 'SERVICES', how: 'KAISE KAAM KARE', workforce: 'KAARIGAR', portals: 'PORTALS', contact: 'CONTACT', liveDemo: 'Live Demo →', getStarted: 'Shuru Karein →', openApp: 'Open App' },
    hero: {
      eyebrow: 'LIVE · INDIA KA VOICE-FIRST CONSTRUCTION WORKFORCE EXCHANGE',
      line1: 'Construction',
      em1: 'Sector ke liye.',
      em2: 'Voice se chalta.',
      line2: 'Workers ke bharose.',
      tagline: 'Kal ka kaam, aaj ek phone call mein.',
      lede: 'Kal Kaam contractors ko verified mistri aur workers se sirf voice ke through jodta hai — wages + 12% pehle se escrow mein jama, subah 9:30 AM standby replacement, shaam ko payout aur 90-day BOCW record.',
      ctaHire: 'Workers Book Karein',
      ctaDemo: 'Live Split Demo →',
      ctaApp: 'App Kholein',
      spKicker: 'MUKADAMS / SERVICE PROVIDERS KE LIYE',
      spTitle: '2% commission kamayein. Workers jodein aur crew bharein.',
      spCta: 'SP Portal →',
      tileDays: 'VERIFIED WORKER-DAYS LOGGED',
      tileChowks: '9:30 AM STANDBY REPLACEMENT',
      tileLangsSub: '+16 DIALECTS NAZDEEKI BHASHA MEIN',
      onsiteBadge: 'ON-SITE · VOICE BOOKED',
      photoCaption: 'Shift se pehle ₹750 jama · OTP check-in · Shaam ko payout',
    },
    sec: {
      servicesTitle: 'Crew hiring, attendance aur payment — sab kuch ek jagah.',
      servicesSub: 'Voice booking se OTP attendance, same-day payout aur 90-day BOCW certificate tak.',
      processTitle: 'Teen aasan steps mein crew book karein.',
      processSub: 'Bolkar requirement daalein, OTP se check-in karein, shaam ko wages release karein.',
      workforceTitle: 'Har trade. Har site. Verified.',
      workforceSub: 'Sabhi construction trades ek click mein book karein.',
      portalsTitle: 'Apna workspace chunein — har portal live hai.',
      portalsSub: 'Worker, Contractor, Mukadam aur Admin sabhi portals abhi chal rahe hain.',
      telemetryTitle: 'Abhi live chal raha hai.',
      languagesTitle: 'Voice call 14 Indian languages mein, aur 16 dialects nazdeeki bhasha mein.',
      languagesSub: 'Kisi bhi language par click karein aur poori site ussi language mein chalayein.',
      inquiryTitle: 'Agli site ke liye crew chahiye?',
      inquirySub: 'Apni requirement bhejein — ya upar live demo try karein.',
      faqTitle: 'Aksar pooche jaane wale sawaal.',
      contactTitle: 'Sampark karein.',
      finalTitle: 'Dono taraf, ek saath, live.',
      finalSub: 'Dekhein kaise worker voice se kaam book karta hai, shaam ko payment milta hai aur 90th day par certificate unlock hota hai.',
      finalCta: 'Live Demo Shuru Karein',
    },
    app: { tabCall: 'Worker Call', tabContractor: 'Contractor', tabCrew: 'Mukadam', tabRecord: 'Record', adminBtn: 'Admin', backBtn: 'Wapas', demoHeading: 'Dono taraf, live', demoReset: 'Reset demo', workerPhoneLabel: 'WORKER PHONE', contractorLabel: 'CONTRACTOR', recordLabel: 'VERIFIED RECORD', certBack: 'Record par wapas', certPrint: 'Print / PDF' },
  },
};

// Authentic native overrides for the remaining 16 Indian languages & regional dialects
const DIALECT_OVERRIDES: Partial<Record<Lang, DeepPartial<UiDict>>> = {
  as: {
    brandSub: 'কাল কাম',
    nav: { home: 'গৃহ', services: 'সেৱা', how: 'কেনেকৈ কাম কৰে', workforce: 'শ্ৰমিক', portals: 'পৰ্টেল', contact: 'যোগাযোগ', liveDemo: 'লাইভ ডেম’ →', getStarted: 'আৰম্ভ কৰক →', openApp: 'এপ খোলক' },
    hero: { tagline: 'কাইলৈৰ কাম, আজিয়েই এটা ফোন কলত।', ctaHire: 'শ্ৰমিক বুক কৰক', ctaDemo: 'লাইভ ডেম’ চাওক →', tileLangsSub: '৩০টা ভাৰতীয় ভাষাত' },
    sec: { languagesTitle: 'সমগ্ৰ ৱেবছাইট আৰু ভইচ কল — ৩০টা ভাৰতীয় ভাষাত।' },
  },
  mai: {
    hero: { tagline: 'काल्हिक काज, आजे एक कॉल मे।', ctaHire: 'मजदूर बुक करू', ctaDemo: 'लाइव डेमो देखू →', spTitle: '2% कमीशन कमाउ। मजदूर जोड़ू आ क्रू भरू।' },
    sec: { languagesTitle: 'वॉइस कॉल 14 भारतीय भाषा मे, आ 16 बोली नजदीकी भाषा मे।' },
  },
  mag: {
    hero: { tagline: 'काल्ह के काम, आज एक कॉल में पक्का।', ctaHire: 'मजदूर बुक करीं', ctaDemo: 'लाइव डेमो देखीं →' },
  },
  hne: {
    hero: { tagline: 'काल के बूता, आज एक कॉल म पक्का।', ctaHire: 'बनिहार बुक करव', ctaDemo: 'लाइव डेमो देखव →' },
    sec: { languagesTitle: 'पूरा वेबसाइट अउ आवाज़ कॉल — 14 भारतीय भाखा म।' },
  },
  raj: {
    hero: { tagline: 'काल रो काम, आज एक कॉल में पक्को।', ctaHire: 'मजदूर बुक करो', ctaDemo: 'लाइव डेमो देखो →' },
    sec: { languagesTitle: 'पूरी वेबसाइट अर आवाज़ कॉल — 14 भारतीय भासावां में।' },
  },
  har: {
    hero: { tagline: 'काल का काम, आज एक कॉल म्ह पक्का।', ctaHire: 'मजदूर बुक करो', ctaDemo: 'लाइव डेमो देखो →' },
    sec: { languagesTitle: 'पूरी वेबसाइट अर आवाज़ कॉल — 14 भारतीय बोलियां म्ह।' },
  },
  awa: {
    hero: { tagline: 'काल्हि का काम, आज एक कॉल मा पक्का।', ctaHire: 'मजदूर बुक करौ', ctaDemo: 'लाइव डेमो देखौ →' },
  },
  kok: {
    hero: { tagline: 'फाल्यांचें काम, आयज एका कॉलार पक्कें।', ctaHire: 'कामगार बुक करात', ctaDemo: 'लायव्ह डेमो पळयात →' },
    sec: { languagesTitle: 'सगळी वॅबसायट आनी व्हॉइस कॉल — 14 भारतीय भासांनी।' },
  },
  ne: {
    nav: { home: 'गृह', services: 'सेवाहरू', how: 'कसरी काम गर्छ', workforce: 'कामदार', portals: 'पोर्टल', contact: 'सम्पर्क', liveDemo: 'लाइभ डेमो →', getStarted: 'सुरु गर्नुहोस् →', openApp: 'एप खोल्नुहोस्' },
    hero: { tagline: 'भोलिको काम, आजै एक कलमा पक्का।', ctaHire: 'कामदार बुक गर्नुहोस्', ctaDemo: 'लाइभ डेमो हेर्नुहोस् →' },
    sec: { languagesTitle: 'सम्पूर्ण वेबसाइट र भ्वाइस कल — ३० भाषामा।' },
  },
  sd: {
    hero: { tagline: 'سڀاڻي جو ڪم، اڄ هڪ ڪال ۾ پڪو।', ctaHire: 'مزدور بُڪ ڪريو', ctaDemo: 'لائيو ڊيمو ڏسو →' },
    sec: { languagesTitle: 'سڄي ويب سائيٽ ۽ وائس ڪال — 14 ڀارتي ٻولين ۾।' },
  },
  ks: {
    hero: { tagline: 'पगाह कु काम, आज़ अकिस कॉलस मंज़।', ctaHire: 'मज़दूर बुक करिव', ctaDemo: 'लाइव डेमो वुछिव →' },
  },
  doi: {
    hero: { tagline: 'कल दा कम्म, अज्ज इक कॉल च पक्का।', ctaHire: 'मजदूर बुक करो', ctaDemo: 'लाइव डेमो दिक्खो →' },
  },
  mni: {
    hero: { tagline: 'হয়েংগী থবক, ঙসি কল অমদা।', ctaHire: 'থবক মী বুক তৌ', ctaDemo: 'লাইভ দেমো যেংউ →' },
  },
  sat: {
    hero: { tagline: 'ᱜᱟᱯᱟ ᱠᱟᱹᱢᱤ, ᱛᱮᱦᱮᱧ ᱢᱤᱫ ᱠᱚᱞ ᱛᱮ।', ctaHire: 'ᱠᱟᱹᱢᱤᱭᱟᱹ ᱵᱩᱠ ᱢᱮ', ctaDemo: 'ᱞᱟᱭᱤᱵᱷ ᱰᱮᱢᱳ →' },
  },
  brx: {
    hero: { tagline: 'गाबोननि खामानि, दिनै मोनसे कलआव।', ctaHire: 'खामानि मावग्रा बुक खालाम', ctaDemo: 'लाइभ देमो नाय →' },
  },
  sa: {
    nav: { home: 'गृहम्', services: 'सेवाः', how: 'प्रक्रिया', workforce: 'कर्मकराः', portals: 'द्वाराणि', contact: 'सम्पर्कः', liveDemo: 'प्रत्यक्षम् →', getStarted: 'आरभताम् →', openApp: 'अनुप्रयोगः' },
    hero: { tagline: 'श्वः कार्यम्, अद्य एकस्मिन् आह्वाने।', ctaHire: 'कर्मकरान् नियोजयतु', ctaDemo: 'प्रत्यक्षं पश्यतु →' },
    sec: { languagesTitle: 'सम्पूर्णं जालस्थानं ध्वनि-आह्वानं च — ३० भारतीयभाषासु।' },
  },
};

function mergeDict(base: UiDict, ...layers: (DeepPartial<UiDict> | undefined)[]): UiDict {
  const out: UiDict = JSON.parse(JSON.stringify(base)) as UiDict;
  for (const layer of layers) {
    if (!layer) continue;
    if (layer.brandSub) out.brandSub = layer.brandSub;
    if (layer.bookCrew) out.bookCrew = layer.bookCrew;
    if (layer.nav) Object.assign(out.nav, layer.nav);
    if (layer.hero) Object.assign(out.hero, layer.hero);
    if (layer.band) Object.assign(out.band, layer.band);
    if (layer.sec) Object.assign(out.sec, layer.sec);
    if (layer.trades) Object.assign(out.trades, layer.trades);
    if (layer.form) Object.assign(out.form, layer.form);
    if (layer.app) Object.assign(out.app, layer.app);
    if (layer.showcase) Object.assign(out.showcase, layer.showcase);
    if (layer.telemetry) out.telemetry = layer.telemetry as [string, string, string, string];
    if (layer.services) out.services = layer.services as [string, string, string][];
    if (layer.steps) out.steps = layer.steps as [string, string, string][];
    if (layer.portals) out.portals = layer.portals as [string, string, string][];
    if (layer.faqs) out.faqs = layer.faqs as [string, string][];
  }
  return out;
}

export function getUiDict(lang: Lang): UiDict {
  const meta = getLangMeta(lang);
  return mergeDict(EN, PACKS[meta.pack], DIALECT_OVERRIDES[lang]);
}

const STORAGE_KEY = 'kalkaam_site_lang';
const LANG_EVENT = 'kalkaam:langchange';

export function getInitialSiteLang(): Lang {
  if (typeof window !== 'undefined') {
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx >= 0) {
      const fromHash = new URLSearchParams(hash.slice(qIdx + 1)).get('lang');
      if (isSupportedLang(fromHash)) return fromHash;
    }
    const fromSearch = new URLSearchParams(window.location.search).get('lang');
    if (isSupportedLang(fromSearch)) return fromSearch;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLang(stored)) return stored;
  }
  return 'en';
}

export function setGlobalSiteLang(lang: Lang) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, lang);
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: lang }));
}

export function useSiteLang(): [Lang, (next: Lang) => void] {
  const [lang, setLang] = useState<Lang>(getInitialSiteLang);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<Lang>).detail;
      if (isSupportedLang(next)) setLang(next);
    };
    const onHash = () => {
      const h = window.location.hash;
      const qIdx = h.indexOf('?');
      if (qIdx >= 0) {
        const fromHash = new URLSearchParams(h.slice(qIdx + 1)).get('lang');
        if (isSupportedLang(fromHash)) {
          setGlobalSiteLang(fromHash);
        }
      }
    };
    window.addEventListener(LANG_EVENT, onCustom);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener(LANG_EVENT, onCustom);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  const update = (next: Lang) => {
    setLang(next);
    setGlobalSiteLang(next);
  };

  return [lang, update];
}
