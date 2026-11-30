// Single source of truth for the 30 Indian languages and regional labour-corridor dialects.

export type CallPack =
  | 'hi'
  | 'bn'
  | 'en'
  | 'mr'
  | 'te'
  | 'ta'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'or'
  | 'ur'
  | 'bho'
  | 'hinglish';

export const LANGUAGES = [
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', bcp47: 'bn-IN', twilioStt: 'bn-IN', twilioVoice: 'Google.bn-IN-Wavenet-A', pack: 'bn' },
  { code: 'en', native: 'English', english: 'English (India)', bcp47: 'en-IN', twilioStt: 'en-IN', twilioVoice: 'Google.en-IN-Wavenet-A', pack: 'en' },
  { code: 'mr', native: 'मराठी', english: 'Marathi', bcp47: 'mr-IN', twilioStt: 'mr-IN', twilioVoice: 'Google.mr-IN-Wavenet-A', pack: 'mr' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', bcp47: 'te-IN', twilioStt: 'te-IN', twilioVoice: 'Google.te-IN-Standard-A', pack: 'te' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', bcp47: 'ta-IN', twilioStt: 'ta-IN', twilioVoice: 'Google.ta-IN-Wavenet-A', pack: 'ta' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati', bcp47: 'gu-IN', twilioStt: 'gu-IN', twilioVoice: 'Google.gu-IN-Wavenet-A', pack: 'gu' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', bcp47: 'kn-IN', twilioStt: 'kn-IN', twilioVoice: 'Google.kn-IN-Wavenet-A', pack: 'kn' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam', bcp47: 'ml-IN', twilioStt: 'ml-IN', twilioVoice: 'Google.ml-IN-Wavenet-A', pack: 'ml' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', bcp47: 'pa-IN', twilioStt: 'pa-IN', twilioVoice: 'Google.pa-IN-Wavenet-A', pack: 'pa' },
  { code: 'or', native: 'ଓଡ଼ିଆ', english: 'Odia', bcp47: 'or-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'or' },
  { code: 'as', native: 'অসমীয়া', english: 'Assamese', bcp47: 'as-IN', twilioStt: 'bn-IN', twilioVoice: 'Google.bn-IN-Wavenet-A', pack: 'bn' },
  { code: 'ur', native: 'اردو', english: 'Urdu', bcp47: 'ur-IN', twilioStt: 'ur-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'ur' },
  { code: 'bho', native: 'भोजपुरी', english: 'Bhojpuri', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'bho' },
  { code: 'mai', native: 'मैथिली', english: 'Maithili', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'bho' },
  { code: 'mag', native: 'मगही', english: 'Magahi', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'bho' },
  { code: 'hne', native: 'छत्तीसगढ़ी', english: 'Chhattisgarhi', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'raj', native: 'राजस्थानी', english: 'Rajasthani / Marwari', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'har', native: 'हरियाणवी', english: 'Haryanvi', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'awa', native: 'अवधी', english: 'Awadhi', bcp47: 'hi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'kok', native: 'कोंकणी', english: 'Konkani', bcp47: 'kok-IN', twilioStt: 'mr-IN', twilioVoice: 'Google.mr-IN-Wavenet-A', pack: 'mr' },
  { code: 'ne', native: 'नेपाली', english: 'Nepali', bcp47: 'ne-NP', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'sd', native: 'सिन्धी', english: 'Sindhi', bcp47: 'sd-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'ks', native: 'कॉशुर', english: 'Kashmiri', bcp47: 'ks-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'doi', native: 'डोगरी', english: 'Dogri', bcp47: 'doi-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'mni', native: 'মৈতৈলোন্', english: 'Manipuri (Meitei)', bcp47: 'mni-IN', twilioStt: 'bn-IN', twilioVoice: 'Google.bn-IN-Wavenet-A', pack: 'bn' },
  { code: 'sat', native: 'ᱥᱟᱱᱛᱟᱲᱤ', english: 'Santali', bcp47: 'sat-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'brx', native: 'बड़ो', english: 'Bodo', bcp47: 'brx-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'sa', native: 'संस्कृतम्', english: 'Sanskrit', bcp47: 'sa-IN', twilioStt: 'hi-IN', twilioVoice: 'Google.hi-IN-Wavenet-A', pack: 'hi' },
  { code: 'hinglish', native: 'Hinglish', english: 'Hinglish (Roman Hindi)', bcp47: 'en-IN', twilioStt: 'en-IN', twilioVoice: 'Google.en-IN-Wavenet-A', pack: 'hinglish' },
] as const;

export type LangCode = (typeof LANGUAGES)[number]['code'];
export type LangMeta = (typeof LANGUAGES)[number];

const BY_CODE = new Map<string, LangMeta>(LANGUAGES.map((l) => [l.code, l]));

export function isSupportedLang(value: unknown): value is LangCode {
  return typeof value === 'string' && BY_CODE.has(value);
}

export function getLangMeta(code: string | undefined): LangMeta {
  return (code ? BY_CODE.get(code) : undefined) ?? LANGUAGES[0];
}
