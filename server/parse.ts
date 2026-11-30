// Rule-based parser for what workers and contractors say.
// Input comes from browser speech-to-text: Devanagari for hi-IN, Bengali script for bn-IN,
// Latin for en-IN or the typed fallback. It never guesses: anything unclear comes back as null.
import type { Heard, JobDraft, JobParseResponse, Skill } from '../shared/types.ts';
import { addDays } from './dates.ts';

export interface Area { id: string; name: string; aliases: string[] }

export function normalize(text: string): string {
  const digitBase = (ch: string): number | null => {
    const cp = ch.codePointAt(0)!;
    if (cp >= 0x0966 && cp <= 0x096f) return 0x0966; // Devanagari
    if (cp >= 0x09e6 && cp <= 0x09ef) return 0x09e6; // Bengali / Assamese
    if (cp >= 0x0a66 && cp <= 0x0a6f) return 0x0a66; // Gurmukhi (Punjabi)
    if (cp >= 0x0ae6 && cp <= 0x0aef) return 0x0ae6; // Gujarati
    if (cp >= 0x0b66 && cp <= 0x0b6f) return 0x0b66; // Odia
    if (cp >= 0x0be6 && cp <= 0x0bef) return 0x0be6; // Tamil
    if (cp >= 0x0c66 && cp <= 0x0c6f) return 0x0c66; // Telugu
    if (cp >= 0x0ce6 && cp <= 0x0cef) return 0x0ce6; // Kannada
    if (cp >= 0x0d66 && cp <= 0x0d6f) return 0x0d66; // Malayalam
    return null;
  };
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, (d) => {
      const base = digitBase(d);
      return base === null ? d : String(d.codePointAt(0)! - base);
    })
    .replace(/[₹,.!?।|;:()"'/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const tokensOf = (s: string) => (s ? s.split(' ') : []);
const padded = (s: string) => ` ${s} `;
const hasPhrase = (norm: string, list: string[]) => list.some((p) => padded(norm).includes(padded(p)));

// ---------- numbers ----------

const UNITS = new Map<string, number>();
const unit = (n: number, ...words: string[]) => words.forEach((w) => UNITS.set(normalize(w), n));
unit(1, 'ek', 'एक', 'এক'); unit(2, 'do', 'दो', 'দুই'); unit(3, 'teen', 'तीन', 'তিন');
unit(4, 'char', 'chaar', 'चार', 'চার'); unit(5, 'paanch', 'panch', 'पांच', 'पाँच', 'পাঁচ');
unit(6, 'chhe', 'che', 'chah', 'छह', 'छः', 'छे', 'ছয়'); unit(7, 'saat', 'सात', 'সাত');
unit(8, 'aath', 'आठ', 'আট'); unit(9, 'nau', 'नौ', 'নয়'); unit(10, 'das', 'दस', 'দশ');
unit(11, 'gyarah', 'ग्यारह'); unit(12, 'barah', 'baarah', 'बारह'); unit(13, 'terah', 'तेरह');
unit(14, 'chaudah', 'चौदह'); unit(15, 'pandrah', 'पंद्रह'); unit(16, 'solah', 'सोलह');
unit(17, 'satrah', 'सत्रह'); unit(18, 'atharah', 'अठारह'); unit(19, 'unnees', 'उन्नीस');
unit(20, 'bees', 'बीस'); unit(30, 'tees', 'तीस'); unit(40, 'chalis', 'chaalis', 'चालीस');
unit(50, 'pachas', 'pachaas', 'पचास'); unit(60, 'saath', 'साठ'); unit(70, 'sattar', 'सत्तर');
unit(80, 'assi', 'अस्सी'); unit(90, 'nabbe', 'नब्बे');
unit(1.5, 'dedh', 'डेढ़', 'डेढ'); unit(2.5, 'dhai', 'ढाई');
// shortcut: irregular Hindi 21-99 words (pachpan, pachhattar...) are not listed; speech-to-text
// usually returns digits for those. Add them if real call logs show the words.

const MULT = new Map<string, number>();
for (const w of ['sau', 'सौ']) MULT.set(normalize(w), 100);
for (const w of ['hazaar', 'hazar', 'हज़ार', 'हजार']) MULT.set(normalize(w), 1000);

const FRAC = new Map<string, number>();
for (const w of ['saadhe', 'sadhe', 'saade', 'sade', 'साढ़े', 'साढे']) FRAC.set(normalize(w), 0.5);
for (const w of ['sawa', 'सवा']) FRAC.set(normalize(w), 0.25);
for (const w of ['paune', 'पौने']) FRAC.set(normalize(w), -0.25);

// "do" also means "give" and "saath" also means "with": only numbers when a unit word follows.
const AMBIGUOUS = new Set(['do', 'saath']);

// ---------- skills ----------

const SKILLS: Record<Skill, string[]> = {
  mistri: [
    'mistri', 'mistry', 'mason', 'raj', 'raj mistri', 'मिस्त्री', 'मिस्तरी', 'राज', 'राजमिस्त्री',
    'মিস্ত্রি', 'রাজমিস্ত্রি', 'गवंडी', 'मेस्त्री', 'మేస్త్రీ', 'மேஸ்திரி', 'કડિયો', 'ಮೇಸ್ತ್ರಿ', 'മേസ്തിരി', 'ਮਿਸਤਰੀ', 'ମିସ୍ତ୍ରୀ', 'مستری',
  ],
  helper: ['helper', 'helpers', 'हेल्पर', 'হেল্পার', 'मदतनीस', 'సహాయకుడు', 'உதவியாளர்', 'હેલ્પર', 'ಸಹಾಯಕ', 'ഹെൽപ്പർ', 'ਹੈਲਪਰ', 'ହେଲ୍ପର'],
  beldar: ['beldar', 'mazdoor', 'majdoor', 'labour', 'बेलदार', 'मजदूर', 'मज़दूर', 'মজুর', 'कामगार', 'కూలీ', 'கூலி', 'મજૂર', 'ಕೂಲಿ', 'തൊഴിലാളി', 'ਮਜ਼ਦੂਰ', 'ଶ୍ରମିକ', 'مزدور'],
  painter: ['painter', 'painters', 'पेंटर', 'पेन्टर', 'পেইন্টার', 'রংমিস্ত্রি', 'रंगारी', 'పెయింటర్', 'பெயிண்டர்', 'પેઇન્ટર', 'ಪೇಂಟರ್', 'പെയിന്റർ', 'ਪੇਂਟਰ', 'ପେଣ୍ଟର'],
  plumber: ['plumber', 'प्लंबर', 'प्लम्बर', 'প্লাম্বার', 'प्लंबर', 'ప్లంబర్', 'பிளம்பர்', 'પ્લમ્બર', 'ಪ್ಲಂಬರ್', 'പ്ലംബർ', 'ਪਲੰਬਰ', 'ପ୍ଲମ୍ବର'],
  electrician: ['electrician', 'बिजली', 'बिजली वाला', 'इलेक्ट्रीशियन', 'इलेक्ट्रिशियन', 'ইলেকট্রিশিয়ান', 'वीजतंत्री', 'ఎలక్ట్రీషియన్', 'எலக்ட்ரீஷியன்', 'ઇલેક્ટ્રિશિયન', 'ಎಲೆಕ್ಟ್ರೀಷಿಯನ್', 'ഇലക്ട്രീഷ്യൻ', 'ਇਲੈਕਟ੍ਰੀਸ਼ੀਅਨ'],
  loading: ['loading', 'loader', 'palledar', 'लोडिंग', 'पल्लेदार', 'লোডিং', 'हमाल', 'లోడింగ్', 'லோடிங்', 'લોડિંગ', 'ಲೋಡಿಂಗ್', 'ലോഡിംഗ്', 'ਲੋਡਿੰਗ'],
  carpenter: ['carpenter', 'badhai', 'barhai', 'kaarpenter', 'बढ़ई', 'बढई', 'कारपेंटर', 'ছুতোর', 'কার্পেন্টার', 'सुतार', 'వడ్రంగి', 'தச்சர்', 'સુથાર', 'ಬಡಗಿ', 'ആശാരി', 'ਤਰਖਾਣ', 'ବଢ଼େଇ'],
  welder: ['welder', 'welding', 'वेल्डर', 'वेल्डिंग', 'ওয়েল্ডার', 'वेलडर', 'వెల్డర్', 'வெல்டர்', 'વેલ્ડર', 'ವೆಲ್ಡರ್', 'വെൽഡർ', 'ਵੈਲਡਰ'],
};
const SKILL_LIST = Object.entries(SKILLS).map(([s, a]) => [s as Skill, a.map(normalize)] as const);
const TOKEN_SKILL = new Map<string, Skill>();
for (const [s, aliases] of SKILL_LIST) for (const a of aliases) if (!a.includes(' ')) TOKEN_SKILL.set(a, s);

const ANCHORS = new Set([
  ...TOKEN_SKILL.keys(), ...MULT.keys(),
  ...['ghante', 'ghanta', 'घंटे', 'घंटा', 'din', 'दिन', 'log', 'लोग', 'aadmi', 'आदमी', 'baje', 'बजे',
    'rupaye', 'रुपये', 'रुपए', 'ঘণ্টা', 'জন', 'টাকা'].map(normalize),
]);

export interface Num { value: number; start: number; end: number } // token span [start, end)

export function findNumbers(tokens: string[]): Num[] {
  const out: Num[] = [];
  let i = 0;
  while (i < tokens.length) {
    const start = i;
    let total = 0, cur = 0, frac = 0, seen = false;
    let last: 'unit' | 'mult' | 'frac' | null = null;
    while (i < tokens.length) {
      const t = tokens[i];
      const u = /^\d+$/.test(t) ? Number(t) : UNITS.get(t);
      if (u !== undefined && !(AMBIGUOUS.has(t) && !ANCHORS.has(tokens[i + 1] ?? ''))) {
        if (last === 'unit') break; // "10 2" or "do teen": two separate numbers
        cur += u; seen = true; last = 'unit'; i++; continue;
      }
      const m = MULT.get(t);
      if (m) {
        cur = ((cur || 1) + frac) * m; frac = 0;
        if (m >= 1000) { total += cur; cur = 0; }
        seen = true; last = 'mult'; i++; continue;
      }
      const f = FRAC.get(t);
      if (f !== undefined && last !== 'unit') { frac += f; last = 'frac'; i++; continue; }
      break;
    }
    if (seen) out.push({ value: total + cur + frac, start, end: i });
    if (i === start) i++;
  }
  return out;
}

// ---------- intents ----------

const INTENTS: [string, string[]][] = [
  ['not_paid', ['nahi mila', 'nahin mila', 'नहीं मिला', 'नही मिला', 'পাইনি', 'नाही मिळाले', 'రాలేదు', 'கிடைக்கவில்லை', 'મળ્યા નથી', 'ಸಿಕ್ಕಿಲ್ಲ', 'കിട്ടിയില്ല', 'ਨਹੀਂ ਮਿਲੇ', 'ମିଳିନାହିଁ', 'نہیں ملا']],
  ['paid', ['mil gaya', 'mila', 'मिल गया', 'मिल गए', 'मिला', 'পেয়েছি', 'मिळाले', 'వచ్చింది', 'கிடைத்தது', 'મળ્યા', 'ಸಿಕ್ಕಿದೆ', 'കിട്ടി', 'ਮਿਲ ਗਏ', 'ମିଳିଲା', 'مل گیا']],
  ['repeat', ['phir se', 'fir se', 'dobara', 'dubara', 'फिर से', 'दोबारा', 'repeat', 'again', 'আবার', 'पुन्हा', 'మళ్ళీ', 'மீண்டும்', 'ફરીથી', 'ಮತ್ತೆ', 'വീണ്ടും', 'ਦੁਬਾਰਾ', 'ପୁଣି', 'دوبارہ']],
  ['want_work', ['kaam chahiye', 'kaam do', 'काम चाहिए', 'काम चाहिये', 'काम दो', 'want work', 'কাজ চাই', 'কাজ দরকার', 'काम पाहिजे', 'పని కావాలి', 'வேலை வேண்டும்', 'કામ જોઈએ', 'ಕೆಲಸ ಬೇಕು', 'ജോലി വേണം', 'ਕੰਮ ਚਾਹੀਦਾ', 'କାମ ଦରକାର', 'کام چاہیے', 'काम चाहीं']],
  ['no', ['nahi', 'nahin', 'na', 'mat', 'no', 'नहीं', 'नही', 'ना', 'मत', 'না', 'नाही', 'नको', 'కాదు', 'వద్దు', 'இல்லை', 'வேண்டாம்', 'ના', 'ಇಲ್ಲ', 'ಬೇಡ', 'അല്ല', 'വേണ്ട', 'ਨਹੀਂ', 'ନା', 'نہیں', 'नाहीं']],
  ['yes', [
    'haan', 'haa', 'ha', 'han', 'ji', 'theek', 'thik', 'pakka', 'ok', 'okay', 'yes', 'hua', 'ho gaya',
    'हाँ', 'हां', 'हा', 'जी', 'ठीक', 'पक्का', 'हुआ', 'हो गया', 'हँ', 'ठीक बा',
    'হ্যাঁ', 'হাঁ', 'ঠিক', 'ওকে',
    'हो', 'होय', 'बरोबर', 'अवश्य',
    'అవును', 'సరే',
    'ஆம்', 'சரி',
    'હા', 'બરાબર',
    'ಹೌದು', 'ಸರಿ',
    'അതെ', 'ശരി',
    'ਹਾਂ', 'ਠੀਕ',
    'ହଁ', 'ଠିକ୍',
    'ہاں', 'جی ہاں',
  ]],
].map(([k, list]) => [k, (list as string[]).map(normalize)] as [string, string[]]);

function findArea(norm: string, areas: Area[]): { area: Area; alias: string } | null {
  for (const area of areas)
    for (const raw of area.aliases) {
      const alias = normalize(raw);
      if (padded(norm).includes(padded(alias))) return { area, alias };
    }
  return null;
}

const withoutAlias = (norm: string, alias: string) => padded(norm).replace(padded(alias), ' ').trim();

// ---------- worker turn ----------

export function parseTurn(text: string, areas: Area[]): Heard {
  let norm = normalize(text);
  const found = findArea(norm, areas);
  if (found) norm = withoutAlias(norm, found.alias); // so "sector 62" is not read as a rate
  const tokens = tokensOf(norm);
  const nums = findNumbers(tokens);
  const rate = nums.find((n) => n.value >= 100 && n.value <= 5000)?.value ?? null;
  const number = nums.find((n) => n.value < 100)?.value ?? null;
  const skill = SKILL_LIST.find(([, aliases]) => hasPhrase(norm, aliases))?.[0] ?? null;
  const intent = INTENTS.find(([, list]) => hasPhrase(norm, list))?.[0] ?? null;
  const any = intent || skill || found || rate !== null || number !== null;
  return { intent, skill, area: found?.area.id ?? null, rate, number, confidence: any ? 'ok' : 'unsure' };
}

// ---------- contractor requirement ----------

const CONNECT = new Set(['ka', 'ke', 'ki', 'ko', 'rate', 'rs', 'rupaye', 'me', 'का', 'के', 'की', 'को', 'रेट', 'रुपये', 'में'].map(normalize));
const MORNING = new Set(['subah', 'savere', 'सुबह', 'सवेरे', 'সকাল'].map(normalize));
const OCLOCK = new Set(['baje', 'बजे', 'টায়'].map(normalize));

export function parseJobs(text: string, areas: Area[], today: string): JobParseResponse {
  let norm = normalize(text);
  const found = findArea(norm, areas);
  if (found) norm = withoutAlias(norm, found.alias);
  const tokens = tokensOf(norm);
  const has = (...w: string[]) => w.some((x) => tokens.includes(normalize(x)));
  const date = addDays(today, has('parso', 'परसों') ? 2 : has('aaj', 'आज', 'আজ') ? 0 : 1);

  let start_time = '09:00';
  const counts = new Map<Skill, number>();
  const rates = new Map<Skill, number>();
  for (const n of findNumbers(tokens)) {
    const isTime = OCLOCK.has(tokens[n.end] ?? '') || MORNING.has(tokens[n.start - 1] ?? '');
    if (isTime && n.value < 24) {
      start_time = `${String(Math.floor(n.value)).padStart(2, '0')}:${n.value % 1 ? '30' : '00'}`;
      continue;
    }
    const after = TOKEN_SKILL.get(tokens[n.end] ?? '');
    if (after && n.value < 100 && Number.isInteger(n.value)) { counts.set(after, n.value); continue; }
    let b = n.start - 1;
    if (CONNECT.has(tokens[b] ?? '')) b--;
    const before = TOKEN_SKILL.get(tokens[b] ?? '');
    if (before && n.value >= 100 && n.value <= 5000) rates.set(before, n.value);
  }

  const unclear: string[] = [];
  if (!found) unclear.push('area');
  const jobs: JobDraft[] = [];
  for (const [skill, count] of counts) {
    const rate = rates.get(skill);
    if (rate === undefined) unclear.push(`rate for ${skill}`);
    jobs.push({
      skill, count, rate: rate ?? 0, chowk: found?.area.id ?? '',
      site: found ? `${found.area.name} site` : '', date, start_time,
    });
  }
  for (const skill of rates.keys()) if (!counts.has(skill)) unclear.push(`count for ${skill}`);
  if (!jobs.length) unclear.push('no worker count found');
  return { jobs, unclear };
}
