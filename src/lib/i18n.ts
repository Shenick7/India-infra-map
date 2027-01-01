/**
 * Languages for the static pages. English is the source; Hindi pages live under /hi/...
 * Every table is keyed by Lang, so Tamil or Telugu is added by adding 'ta' or 'te' to Lang and
 * filling the new column: TypeScript then points at every string still missing.
 *
 * Rules for every translation (see translatedPages.ts):
 * - project, station, place and operator names, and quoted source text, stay exactly as published;
 * - numbers, dates and figures are the same values as on the English page;
 * - the signature stays "A Shenick Jain Product" and the motto "Aaj aur kal, ek jagah".
 */
import type { Category, ProjectRecord, Stage, Status } from '../data/types'
import type { GapStatus, TransitMode } from '../data/transitSources'
import type { ReuseStatus } from '../data/metroSystems'

export type Lang = 'en' | 'hi'
export type Entry = Record<Lang, string>

/** Languages that have their own pages, besides English. */
export const TRANSLATED_LANGS: Exclude<Lang, 'en'>[] = ['hi']

/** Value of the html lang attribute and of hreflang. */
export const LANG_TAG: Entry = { en: 'en-IN', hi: 'hi' }
/** The language's own name, for the switch in the header. */
export const LANG_NAME: Entry = { en: 'English', hi: 'हिंदी' }

/** The English pages that have a translation. Map pages, transit city/line/stop pages and newer pages do not yet. */
const TRANSLATED_PATTERNS: RegExp[] = [
  /^\/$/,
  /^\/projects$/,
  /^\/projects\/[a-z0-9-]+$/,
  /^\/transit$/,
  /^\/states$/,
  /^\/states\/[a-z0-9-]+$/,
  /^\/timeline$/,
  /^\/accountability$/,
  /^\/data$/,
]

/** "/projects" → "/hi/projects", "/" → "/hi". English paths are returned unchanged. */
export function langPath(path: string, lang: Lang): string {
  if (lang === 'en') return path
  return path === '/' ? `/${lang}` : `/${lang}${path}`
}

/** Splits "/hi/projects" into its language and the English path "/projects". */
export function splitLangPath(path: string): { lang: Lang; enPath: string } {
  for (const lang of TRANSLATED_LANGS) {
    if (path === `/${lang}`) return { lang, enPath: '/' }
    if (path.startsWith(`/${lang}/`)) return { lang, enPath: path.slice(lang.length + 1) }
  }
  return { lang: 'en', enPath: path }
}

/** Path of the translated page for an English path, or null where no translation exists yet. */
export function translatedPath(enPath: string, lang: Lang): string | null {
  if (lang === 'en') return enPath
  return TRANSLATED_PATTERNS.some((re) => re.test(enPath)) ? langPath(enPath, lang) : null
}

/** The fixed signature and motto: never translated. */
export const SIGNATURE = 'A Shenick Jain Product'

export const STRINGS = {
  skip: { en: 'Skip to content', hi: 'सीधे सामग्री पर जाएँ' },
  langSwitchLabel: { en: 'Language', hi: 'भाषा' },
  notCheckedNote: {
    en: '',
    hi: 'यह अनुवाद अभी किसी हिंदी भाषी ने नहीं जाँचा है।',
  },
  notCheckedMore: {
    en: '',
    hi: 'आँकड़े, तारीख़ें और नाम अंग्रेज़ी पेज जैसे ही हैं। कोई शंका हो तो अंग्रेज़ी पेज देखें:',
  },
  englishPage: { en: 'English page', hi: 'अंग्रेज़ी पेज' },
  englishDetails: {
    en: '',
    hi: 'ये विवरण स्रोतों की तरह अंग्रेज़ी में ही रखे गए हैं।',
  },
  mottoLine: {
    en: 'What runs today and what is being built, in one place.',
    hi: 'आज क्या चल रहा है और क्या बन रहा है, एक ही जगह।',
  },
  footChecked: {
    en: 'Facts checked against linked sources on',
    hi: 'तथ्य जुड़े हुए स्रोतों से इस तारीख़ को जाँचे गए:',
  },
  footTargets: {
    en: 'Targets are not guarantees; map lines are indicative.',
    hi: 'लक्ष्य गारंटी नहीं हैं; नक्शे की रेखाएँ केवल संकेत भर हैं।',
  },
  footHow: { en: 'How the data is checked', hi: 'डेटा कैसे जाँचा जाता है' },
  footReport: { en: 'Report a correction', hi: 'सुधार बताएँ' },
  notVerified: { en: 'Not publicly verified', hi: 'सार्वजनिक रूप से सत्यापित नहीं' },
  sideToday: { en: 'Aaj · running today', hi: 'आज · अभी चल रहा' },
  sideTomorrow: { en: 'Kal · being built', hi: 'कल · बन रहा है' },
  confidence: { en: 'confidence', hi: 'भरोसा' },
} satisfies Record<string, Entry>

export type StringKey = keyof typeof STRINGS

export function t(key: StringKey, lang: Lang): string {
  return STRINGS[key][lang]
}

/** Header navigation for translated pages. Pages without a translation link to the English page. */
export const TRANSLATED_NAV: Array<[string, Entry]> = [
  ['/', { en: 'Home', hi: 'मुख्य पेज' }],
  ['/projects', { en: 'Projects', hi: 'परियोजनाएँ' }],
  ['/transit', { en: 'Transit', hi: 'परिवहन' }],
  ['/states', { en: 'States', hi: 'राज्य' }],
  ['/timeline', { en: 'Timeline', hi: 'समयरेखा' }],
  ['/accountability', { en: 'Delays & costs', hi: 'देरी और लागत' }],
  ['/data', { en: 'Data & sources', hi: 'डेटा और स्रोत' }],
]

export const STATUS_L: Record<Status, Entry> = {
  Operational: { en: 'Operational', hi: 'चालू' },
  'Partially Open': { en: 'Partially Open', hi: 'आंशिक रूप से चालू' },
  'Under Construction': { en: 'Under Construction', hi: 'निर्माणाधीन' },
  Planned: { en: 'Planned', hi: 'योजना में' },
}

export const CATEGORY_L: Record<Category, Entry> = {
  expressway: { en: 'Expressways', hi: 'एक्सप्रेसवे' },
  hsr: { en: 'Bullet Train', hi: 'बुलेट ट्रेन' },
  metro: { en: 'Metro', hi: 'मेट्रो' },
  rail: { en: 'Rail & RRTS', hi: 'रेल और RRTS' },
  airport: { en: 'Airports', hi: 'हवाई अड्डे' },
  bridge: { en: 'Bridges', hi: 'पुल' },
  port: { en: 'Ports', hi: 'बंदरगाह' },
}

export const STAGE_L: Record<Stage, Entry> = {
  proposed: { en: 'Proposed', hi: 'प्रस्तावित' },
  approved: { en: 'Approved', hi: 'स्वीकृत' },
  tendering: { en: 'Tendering', hi: 'निविदा चरण' },
  'under-construction': { en: 'Under construction', hi: 'निर्माणाधीन' },
  'partially-operational': { en: 'Partially operational', hi: 'आंशिक रूप से चालू' },
  operational: { en: 'Operational', hi: 'चालू' },
  cancelled: { en: 'Cancelled', hi: 'रद्द' },
}

export const CONFIDENCE_L: Record<ProjectRecord['confidence'], { short: Entry; long: Entry }> = {
  high: {
    short: { en: 'High', hi: 'उच्च' },
    long: { en: 'High: key facts from an official source', hi: 'उच्च: मुख्य तथ्य आधिकारिक स्रोत से' },
  },
  medium: {
    short: { en: 'Medium', hi: 'मध्यम' },
    long: {
      en: 'Medium: key facts from reputable news or trade reports',
      hi: 'मध्यम: मुख्य तथ्य प्रतिष्ठित समाचार या व्यापार रिपोर्टों से',
    },
  },
  low: {
    short: { en: 'Low', hi: 'निम्न' },
    long: { en: 'Low: only older or secondary sources found', hi: 'निम्न: केवल पुराने या द्वितीयक स्रोत मिले' },
  },
}

export const TIME_BASIS_L: Record<ProjectRecord['travelTime']['basis'], Entry> = {
  official: { en: 'Official figure', hi: 'आधिकारिक आँकड़ा' },
  reported: { en: 'Reported figure', hi: 'रिपोर्ट किया गया आँकड़ा' },
  estimate: { en: 'Bharat Build estimate, not an official figure', hi: 'Bharat Build का अनुमान, आधिकारिक आँकड़ा नहीं' },
}

export const MODE_L: Record<TransitMode, Entry> = {
  metro: { en: 'Metro', hi: 'मेट्रो' },
  bus: { en: 'City bus', hi: 'शहरी बस' },
  suburban: { en: 'Suburban rail', hi: 'उपनगरीय रेल' },
  'rapid-rail': { en: 'Rapid rail (RRTS)', hi: 'रैपिड रेल (RRTS)' },
  rail: { en: 'Indian Railways', hi: 'भारतीय रेल' },
  ferry: { en: 'Ferry / water metro', hi: 'फ़ेरी / वॉटर मेट्रो' },
}

export const GAP_L: Record<GapStatus, Entry> = {
  'not-open': { en: 'No official open data found', hi: 'कोई आधिकारिक खुला डेटा नहीं मिला' },
  outdated: { en: 'Only outdated official data', hi: 'केवल पुराना आधिकारिक डेटा' },
}

export const REUSE_L: Record<ReuseStatus, Entry> = {
  open: { en: 'Reuse allowed with credit', hi: 'श्रेय देकर दोबारा उपयोग की अनुमति' },
  'open-file': { en: 'Open data file, reuse allowed with credit', hi: 'खुली डेटा फ़ाइल, श्रेय देकर उपयोग की अनुमति' },
  'ask-by-email': { en: 'Reuse allowed after asking by email', hi: 'ईमेल से पूछने के बाद उपयोग की अनुमति' },
  'written-permission': { en: 'Reuse needs written permission', hi: 'उपयोग के लिए लिखित अनुमति ज़रूरी' },
  'all-rights-reserved': { en: 'All rights reserved', hi: 'सर्वाधिकार सुरक्षित' },
  'not-checked': { en: 'Terms not readable on the check date', hi: 'जाँच की तारीख़ को शर्तें पढ़ी नहीं जा सकीं' },
}

/** Rows of the data page's completeness table, by their English field name. */
export const COMPLETENESS_L: Record<string, Entry> = {
  'At least one linked source': { en: 'At least one linked source', hi: 'कम से कम एक जुड़ा हुआ स्रोत' },
  'An official source (government, agency or lender)': {
    en: 'An official source (government, agency or lender)',
    hi: 'एक आधिकारिक स्रोत (सरकार, एजेंसी या ऋणदाता)',
  },
  'Implementing authority': { en: 'Implementing authority', hi: 'कार्यान्वयन एजेंसी' },
  'Length (km) or capacity': { en: 'Length (km) or capacity', hi: 'लंबाई (km) या क्षमता' },
  'Approved cost': { en: 'Approved cost', hi: 'स्वीकृत लागत' },
  'Revised cost': { en: 'Revised cost', hi: 'संशोधित लागत' },
  'Original completion target': { en: 'Original completion target', hi: 'मूल पूरा होने का लक्ष्य' },
  'Latest completion target': { en: 'Latest completion target', hi: 'नवीनतम पूरा होने का लक्ष्य' },
  'Dated actual milestone (opening or approval)': {
    en: 'Dated actual milestone (opening or approval)',
    hi: 'तारीख़ सहित वास्तविक पड़ाव (उद्घाटन या स्वीकृति)',
  },
  'Official or reported journey times': {
    en: 'Official or reported journey times',
    hi: 'आधिकारिक या रिपोर्ट किए गए यात्रा-समय',
  },
  'Package-wise progress': { en: 'Package-wise progress', hi: 'पैकेज-वार प्रगति' },
  'District-level coverage': { en: 'District-level coverage', hi: 'ज़िला-स्तर की जानकारी' },
  'Surveyed route geometry': { en: 'Surveyed route geometry', hi: 'सर्वे किया गया मार्ग' },
}

/**
 * Rupee figures in the page's language. The number is the very string the English page shows;
 * only the unit word changes ("crore" → "करोड़", "lakh crore" → "लाख करोड़").
 */
export function formatCroreL(english: string, lang: Lang): string {
  if (lang === 'en') return english
  return english.replace(/ lakh crore$/, ' लाख करोड़').replace(/ crore$/, ' करोड़')
}

/** Small styles for the language switch and the translation note. */
export const I18N_CSS = `
.lang-switch{padding:8px 10px;border-radius:8px;border:1px solid var(--line);color:var(--text);text-decoration:none;font-size:14px;min-height:40px;display:inline-flex;align-items:center}
.i18n-note{margin:0 0 16px;padding:10px 14px;border:1px dashed var(--line);border-radius:10px;font-size:14px}
.i18n-note a{white-space:nowrap}
html[lang=hi] body{line-height:1.7}
`
