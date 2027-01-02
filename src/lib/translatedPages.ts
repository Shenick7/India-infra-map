/**
 * Translated static pages (Hindi first, under /hi/...). Same data and same figures as the English
 * pages in staticPages.ts and transitPages.ts; only the words around them change.
 *
 * Kept exactly as published, never translated or transliterated: project, station, place and
 * operator names, source titles and quoted source text. Long free-text fields from the records
 * (highlights, limitations, notes, target wording) stay in English, marked lang="en", with a short
 * note saying so. Every page carries the "not yet checked by a native speaker" note from layout().
 *
 * To add a language: add it to Lang in i18n.ts and fill the new column in every table here.
 */
import { CITIES } from '../data/cities'
import { CATEGORY_META, CATEGORY_ORDER, STATUS_ORDER, type Category, type Project, type ProjectRecord, type SourceRef, type Status } from '../data/types'
import { METRO_COUNT_SOURCE, METRO_SYSTEMS, type MetroSystem } from '../data/metroSystems'
import { TRANSIT_FEEDS, TRANSIT_GAPS, type TransitFeedSource } from '../data/transitSources'
import { hasTimeComparison } from './filters'
import {
  DATA_AS_OF,
  allStateStats,
  completeness,
  costChange,
  delayInfo,
  eventsPerYear,
  formatCrore,
  formatDate,
  recordFor,
  slugify,
  sourceById,
  stateStats,
  targetPassed,
  timelineEvents,
  type StateStats,
  type TimelineEvent,
} from './insights'
import {
  CATEGORY_L,
  COMPLETENESS_L,
  CONFIDENCE_L,
  GAP_L,
  MODE_L,
  REUSE_L,
  SIGNATURE,
  STAGE_L,
  STATUS_L,
  TIME_BASIS_L,
  formatCroreL,
  langPath,
  t,
  type Lang,
} from './i18n'
import type { PageMeta } from './pages'
import { SITE_URL, projectPath, sizeLabel, typeLabel } from './share'
import { directoryPath, esc, layout, statePath } from './staticPages'
import { REPO_URL } from './text'
import { MOTTO, feedState, futureForCity, transitCities, transitCityPath, transitSourcesPath, type LoadedFeed } from './transitPages'

export type TLang = Exclude<Lang, 'en'>

export interface TranslatedPage {
  path: string
  html: string
}

// ---------------------------------------------------------------- words

/** Fixed phrases, one column per language. */
const W = {
  // common
  sources: { hi: 'स्रोत' },
  official: { hi: 'आधिकारिक' },
  all: { hi: 'सभी' },
  any: { hi: 'कोई भी' },
  category: { hi: 'श्रेणी' },
  status: { hi: 'स्थिति' },
  state: { hi: 'राज्य' },
  project: { hi: 'परियोजना' },
  projects: { hi: 'परियोजनाएँ' },
  states: { hi: 'राज्य' },
  inEnglish: { hi: '(अंग्रेज़ी में)' },
  // hub
  hubTitle: { hi: 'Bharat Build — भारत के बुनियादी ढाँचे का मुफ़्त नक्शा और निर्देशिका' },
  hubDesc: {
    hi: 'भारत के बड़े एक्सप्रेसवे, बुलेट ट्रेन, मेट्रो, हवाई अड्डे, पुल और बंदरगाह: स्थिति, लक्ष्य और स्रोतों के साथ। मुफ़्त, बिना लॉगिन।',
  },
  hubMotto: { hi: 'आज और कल, एक जगह' },
  hubLead: {
    hi: 'Bharat Build भारत की बड़ी बुनियादी ढाँचा परियोजनाओं का एक मुफ़्त नक्शा और निर्देशिका है: एक्सप्रेसवे, बुलेट ट्रेन और रेल कॉरिडोर, मेट्रो लाइनें, हवाई अड्डे, पुल और बंदरगाह। हर परियोजना की स्थिति, लक्ष्य और लागत वहीं दिखाई जाती है जहाँ कोई जुड़ा हुआ स्रोत उसे बताता है।',
  },
  hubSides: {
    hi: '<b>आज</b> वह है जो अभी चल रहा है: मेट्रो, बसें और ट्रेनें, ऑपरेटर के अपने आधिकारिक डेटा से। <b>कल</b> वह है जो बन रहा है: परियोजनाएँ, उनके स्रोतों के साथ।',
  },
  hubKpiProjects: { hi: 'ट्रैक की गई परियोजनाएँ' },
  hubKpiStates: { hi: 'राज्य और केंद्र शासित प्रदेश' },
  hubKpiHigh: { hi: 'उच्च भरोसे वाले रिकॉर्ड' },
  hubRead: { hi: 'हिंदी में पढ़ें' },
  hubEnglishOnly: { hi: 'अभी केवल अंग्रेज़ी में' },
  hubDirDesc: { hi: 'सभी परियोजनाओं की निर्देशिका, स्थिति, लागत और लक्ष्यों के साथ' },
  hubTransit: { hi: 'परिवहन (आज)' },
  hubTransitDesc: { hi: 'शहरों में आज चल रही मेट्रो, बसें और ट्रेनें, आधिकारिक डेटा से' },
  hubStatesDesc: { hi: 'राज्य-वार गिनती, कवरेज की साफ़ टिप्पणियों के साथ' },
  hubTimeline: { hi: 'समयरेखा' },
  hubTimelineDesc: { hi: 'साल-दर-साल दर्ज उद्घाटन और पड़ाव, घोषित लक्ष्यों से अलग' },
  hubAcct: { hi: 'देरी और लागत' },
  hubAcctDesc: { hi: 'जिन लक्ष्यों की तारीख़ बदली और जिनकी लागत बदली, स्रोतों के साथ' },
  hubData: { hi: 'डेटा और स्रोत' },
  hubDataDesc: { hi: 'तरीक़े, भरोसे के स्तर, पूर्णता और सभी स्रोत' },
  hubMap: { hi: 'नक्शा' },
  hubMapDesc: { hi: 'भारत का इंटरैक्टिव नक्शा; इसकी भाषा अभी अंग्रेज़ी है' },
  hubTransitCities: { hi: 'शहर, लाइन और स्टेशन के परिवहन पेज' },
  // directory
  dirTitle: { hi: 'भारत की बुनियादी ढाँचा परियोजनाएँ: स्थिति, लागत और स्रोत | Bharat Build' },
  dirH1: { hi: 'भारत की बुनियादी ढाँचा परियोजनाओं की निर्देशिका' },
  dirLead: {
    hi: 'बड़े एक्सप्रेसवे, बुलेट ट्रेन और रेल कॉरिडोर, मेट्रो लाइनें, हवाई अड्डे, पुल और बंदरगाह। हर परियोजना की स्थिति, कार्यान्वयन एजेंसी, लागत और लक्ष्य केवल वहीं दिए गए हैं जहाँ कोई जुड़ा हुआ स्रोत उन्हें बताता है, और साथ में यह कि उसे आख़िरी बार कब जाँचा गया।',
  },
  dirStatuses: { hi: 'स्थितियाँ:' },
  dirSearch: { hi: 'खोजें' },
  dirSearchPh: { hi: 'परियोजना, शहर या राज्य' },
  dirNear: { hi: 'किसी शहर के पास' },
  dirNearMe: { hi: 'मेरी लोकेशन इस्तेमाल करें' },
  dirHint: {
    hi: 'आपकी लोकेशन केवल इसी ब्राउज़र में, हर परियोजना की संकेतात्मक रेखा तक सीधी दूरी मापने के लिए इस्तेमाल होती है। इसे न कहीं भेजा जाता है, न सहेजा जाता है।',
  },
  dirEmpty: { hi: 'इन फ़िल्टरों से कोई परियोजना नहीं मिली।' },
  dirFilterLabel: { hi: 'परियोजनाएँ छाँटें' },
  opening: { hi: 'खुलना' },
  size: { hi: 'आकार' },
  cost: { hi: 'लागत' },
  partOnly: { hi: 'केवल परियोजना के हिस्से के आँकड़े; परियोजना पेज देखें' },
  // project page
  facts: { hi: 'मुख्य तथ्य' },
  onMap: { hi: 'नक्शे पर देखें' },
  authority: { hi: 'कार्यान्वयन एजेंसी' },
  length: { hi: 'लंबाई' },
  statesServed: { hi: 'जिन राज्यों में' },
  districts: { hi: 'ज़िले' },
  keyCities: { hi: 'मुख्य शहर' },
  approvedCost: { hi: 'स्वीकृत लागत' },
  laterCost: { hi: 'संशोधित या रिपोर्ट की गई लागत' },
  originalTarget: { hi: 'मूल पूरा होने का लक्ष्य' },
  latestTarget: { hi: 'नवीनतम घोषित लक्ष्य' },
  actualOpening: { hi: 'वास्तविक उद्घाटन' },
  notFullyOpen: { hi: 'अभी पूरी तरह नहीं खुला' },
  completion: { hi: 'पूर्णता' },
  noPct: { hi: '(कोई आधिकारिक प्रतिशत प्रकाशित नहीं है; Bharat Build कभी अपना अनुमान नहीं लगाता)' },
  packages: { hi: 'पैकेज-वार प्रगति' },
  geometry: { hi: 'मार्ग की रेखा' },
  geometryNote: { hi: 'संकेतात्मक रेखाचित्र, सर्वे किया गया मार्ग नहीं' },
  lastVerified: { hi: 'आख़िरी बार जाँचा गया' },
  dataConfidence: { hi: 'डेटा पर भरोसा' },
  overview: { hi: 'विवरण' },
  mainStops: { hi: 'मुख्य पड़ाव:' },
  timeline: { hi: 'समयरेखा' },
  noMilestones: { hi: 'जुड़े हुए स्रोतों में कोई तारीख़वार पड़ाव नहीं मिला।' },
  happened: { hi: 'हुआ' },
  targetPassedKind: { hi: 'घोषित लक्ष्य (तारीख़ निकल चुकी)' },
  targetKind: { hi: 'घोषित लक्ष्य' },
  acctH: { hi: 'देरी और लागत में बदलाव' },
  docReason: { hi: 'दर्ज कारण:' },
  noReason: { hi: 'जुड़े हुए स्रोतों में बदलाव का कोई कारण दर्ज नहीं है।' },
  passed: { hi: 'घोषित लक्ष्य की तारीख़ निकल चुकी है' },
  passedRest: { hi: 'और परियोजना के पूरी तरह खुलने की पुष्टि नहीं हुई है।' },
  noBlame: {
    hi: 'तारीख़ों या लागत में बदलाव जैसे दर्ज हैं वैसे दिखाए गए हैं। इनसे अपने आप किसी की गड़बड़ी साबित नहीं होती।',
  },
  calcH: { hi: 'पहले-और-बाद यात्रा कैलकुलेटर' },
  calcEnglish: { hi: 'यह कैलकुलेटर अभी अंग्रेज़ी पेज पर है:' },
  calcOpen: { hi: 'कैलकुलेटर खोलें' },
  calcNone: { hi: 'इस परियोजना के लिए यात्रा-समय की कोई तुलना प्रकाशित नहीं है।' },
  calcTimes: { hi: 'यात्रा-समय' },
  notOpenYet: { hi: 'यह परियोजना अभी खुली नहीं है; ये समय खुलने के बाद के हैं, आज के नहीं।' },
  limits: { hi: 'इस रिकॉर्ड की सीमाएँ' },
  noLimits: { hi: 'डेटा पेज पर दी गई सामान्य बातों के अलावा कोई सीमा दर्ज नहीं।' },
  checked: { hi: 'जाँचा गया:' },
  reportOfficial: { hi: 'आधिकारिक स्रोत के साथ सुधार बताएँ' },
  todayH: { hi: 'आज क्या चल रहा है, यह' },
  todayRest: { hi: 'पेज पर देखें।' },
  // states
  statesTitle: { hi: 'भारतीय राज्यों में बुनियादी ढाँचा परियोजनाएँ | Bharat Build' },
  statesDesc: {
    hi: 'भारतीय राज्यों में ट्रैक की गई एक्सप्रेसवे, रेल, मेट्रो, हवाई अड्डा, पुल और बंदरगाह परियोजनाओं की तुलना, कवरेज की साफ़ टिप्पणियों के साथ।',
  },
  statesH1: { hi: 'राज्यों के बुनियादी ढाँचा डैशबोर्ड' },
  statesLead: {
    hi: 'सभी राज्यों की तुलना एक ही पैमानों पर, सब कुछ परियोजना-सूची से गिना गया। कई राज्यों से गुज़रने वाली परियोजना हर राज्य में गिनी जाती है।',
  },
  coverage: {
    hi: 'गिनती में केवल वही परियोजनाएँ हैं जिन्हें Bharat Build ट्रैक करता है, किसी राज्य की हर परियोजना नहीं। जिस राज्य की ज़्यादा प्रविष्टियाँ हैं, ज़रूरी नहीं कि वह ज़्यादा बना रहा हो; हो सकता है उसकी जानकारी बेहतर उपलब्ध हो। कोई रैंकिंग नहीं दी जा रही।',
  },
  statesLeader: {
    hi: 'आज चल रही मेट्रो (आधिकारिक आँकड़े) और पूरी हुई या देरी वाली परियोजनाओं के आधार पर राज्यों की रैंकिंग के लिए यह पेज देखें:',
  },
  statesCaption: { hi: 'राज्य-वार ट्रैक की गई परियोजनाएँ (ट्रैक की गई संख्या, फिर नाम के क्रम में)' },
  thState: { hi: 'राज्य या केंद्र शासित प्रदेश' },
  thTracked: { hi: 'ट्रैक की गईं' },
  thDelayed: { hi: 'देरी (स्रोत सहित)' },
  thHigh: { hi: 'उच्च भरोसे वाले रिकॉर्ड' },
  delayedNote: {
    hi: '“देरी” में केवल वे परियोजनाएँ गिनी गई हैं जिनके दो स्रोत-सहित लक्ष्य हैं और बाद वाला लक्ष्य आगे की तारीख़ का है। जिनके पास यह प्रमाण नहीं, उन्हें न देरी वाला गिना गया है न समय पर।',
  },
  trackedInfra: { hi: 'ट्रैक किया गया बुनियादी ढाँचा' },
  kpiTracked: { hi: 'ट्रैक की गई परियोजनाएँ' },
  kpiPlanned: { hi: 'प्रस्तावित या स्वीकृत' },
  summary: { hi: 'सारांश' },
  byCategory: { hi: 'श्रेणी के अनुसार' },
  // timeline
  tlTitle: { hi: 'भारत के बुनियादी ढाँचे की समयरेखा: उद्घाटन और पड़ाव | Bharat Build' },
  tlDesc: {
    hi: 'बड़ी भारतीय बुनियादी ढाँचा परियोजनाओं के दर्ज उद्घाटनों और स्वीकृतियों का साल-दर-साल रिकॉर्ड, भविष्य के घोषित लक्ष्यों से अलग।',
  },
  tlH1: { hi: 'बुनियादी ढाँचे की समयरेखा' },
  tlLead: {
    hi: 'साल-दर-साल दर्ज उद्घाटन और पड़ाव, हर एक अपने स्रोत के साथ। घोषित लक्ष्य नीचे अलग दिए गए हैं, क्योंकि लक्ष्य कोई घटना नहीं है।',
  },
  tlFilter: { hi: 'समयरेखा छाँटें' },
  tlStatusToday: { hi: 'आज की स्थिति' },
  tlCaption: { hi: 'हर साल दर्ज घटनाएँ (हर साल के लिए वही डेटासेट)' },
  year: { hi: 'साल' },
  events: { hi: 'घटनाएँ' },
  tlHappened: { hi: 'क्या हुआ' },
  tlTargets: { hi: 'घोषित लक्ष्य (अनुमान, घटनाएँ नहीं)' },
  tlTargetsWarn: {
    hi: 'ये वे तारीख़ें हैं जो अधिकारियों या रिपोर्टों ने दी हैं। इनमें से कुछ बिना पुष्ट उद्घाटन के निकल चुकी हैं।',
  },
  tlThin: {
    hi: '2021 से पहले का रिकॉर्ड कम है: केवल स्रोत-सहित घटनाएँ दिखाई गई हैं, इसलिए पहले के साल असल से कम व्यस्त दिखते हैं।',
  },
  // accountability
  acTitle: { hi: 'भारतीय बुनियादी ढाँचा परियोजनाओं में देरी और लागत में बदलाव | Bharat Build' },
  acDesc: {
    hi: 'बड़ी भारतीय बुनियादी ढाँचा परियोजनाओं के मूल और नवीनतम दर्ज लक्ष्य और लागत, स्रोतों के साथ और बिना अटकल के।',
  },
  acLead: {
    hi: 'मूल घोषित लक्ष्यों और स्वीकृत लागतों की तुलना बाद में दर्ज आँकड़ों से। पुराने आँकड़े रखे गए हैं, मिटाए नहीं गए।',
  },
  acWarn: {
    hi: 'बाद की तारीख़ या ज़्यादा लागत वैसे ही दिखाई गई है जैसे दर्ज है। इससे अपने आप भ्रष्टाचार, कदाचार या किसी की ज़िम्मेदारी साबित नहीं होती। कारण केवल वहीं दिए गए हैं जहाँ कोई स्रोत बताता है।',
  },
  acMoved: { hi: 'जिन लक्ष्यों की तारीख़ बदली' },
  acMovedBy: { hi: 'कितना खिसका' },
  acNotDoc: { hi: 'दर्ज नहीं' },
  acPassed: { hi: 'घोषित लक्ष्य निकल गया, खुलने की पुष्टि नहीं' },
  acCosts: { hi: 'लागत में बदलाव' },
  acEarlier: { hi: 'पहले का आँकड़ा' },
  acLater: { hi: 'बाद का आँकड़ा' },
  acChange: { hi: 'बदलाव' },
  acNote: {
    hi: 'केवल उन्हीं परियोजनाओं की तुलना है जिनके पास पहले का स्वीकृत आँकड़ा और बाद का संशोधित आँकड़ा, दोनों हैं। आँकड़े नाममात्र रुपयों में हैं, महँगाई या दायरे में बदलाव के लिए समायोजित नहीं।',
  },
  yr: { hi: 'साल' },
  // data
  dataTitle: { hi: 'डेटा स्रोत और तरीक़े | Bharat Build' },
  dataDesc: {
    hi: 'Bharat Build भारतीय बुनियादी ढाँचा परियोजनाओं का डेटा कैसे जाँचता है: स्रोत, भरोसे के स्तर, पूर्णता और ज्ञात सीमाएँ।',
  },
  dataH1: { hi: 'डेटा, स्रोत और तरीक़े' },
  dataHow: { hi: 'रिकॉर्ड कैसे जाँचे जाते हैं' },
  dataM2: {
    hi: 'स्थिति के लिए नक्शे पर चार स्तर हैं (चालू, आंशिक रूप से चालू, निर्माणाधीन, योजना में) और एक बारीक चरण (प्रस्तावित, स्वीकृत, निविदा, निर्माणाधीन, आंशिक रूप से चालू, चालू, रद्द)।',
  },
  dataM3: {
    hi: '“देरी” केवल तभी दिखाई जाती है जब दो स्रोत-सहित लक्ष्य हों और बाद वाला आगे की तारीख़ का हो। पूर्णता प्रतिशत कभी बीते समय से अनुमानित नहीं किए जाते।',
  },
  dataM4: { hi: 'पहले के लक्ष्य और लागत बाद वालों के साथ रखे जाते हैं ताकि बदलाव दिखते रहें।' },
  dataM5: {
    hi: 'यात्रा-समय पर लेबल रहता है: आधिकारिक, रिपोर्ट किया गया, या Bharat Build का अनुमान। कैलकुलेटर का नतीजा हमेशा उपयोगकर्ता की अपनी गणना है।',
  },
  dataM6: {
    hi: 'नक्शे की रेखाएँ मुख्य पड़ावों से होकर हाथ से खींची गई हैं और केवल संकेत भर हैं। ये सर्वे किए गए मार्ग नहीं हैं, और ज़मीन या संपत्ति के फ़ैसलों के लिए इनका इस्तेमाल नहीं करना चाहिए।',
  },
  dataM7: {
    hi: 'अपडेट खुले रिपॉज़िटरी में हाथ से किए जाते हैं और लाइव होने से पहले जाँचे जाते हैं। आगंतुकों से कोई डेटा नहीं लिया जाता।',
  },
  dataConf: { hi: 'भरोसा' },
  dataComp: { hi: 'डेटा की पूर्णता' },
  thField: { hi: 'फ़ील्ड' },
  thHave: { hi: 'जिन परियोजनाओं में है' },
  thShare: { hi: 'हिस्सा' },
  dataLimits: { hi: 'ज्ञात सीमाएँ' },
  dataL1: { hi: 'ज़िला-स्तर की जानकारी, पैकेज-वार प्रगति और सर्वे किया गया मार्ग अभी आधिकारिक स्रोतों से संकलित नहीं हैं।' },
  dataL2: { hi: 'पुराने डेटासेट से आई लंबाइयाँ हर लाइन पर दोबारा नहीं जाँची गईं; लागत और तारीख़ें जाँची गईं।' },
  dataL3: {
    hi: 'बेसमैप: Esri World Dark Gray Canvas (नक्शे पर श्रेय दिखाया गया है)। बेसमैप पर अंतरराष्ट्रीय सीमाएँ टाइल प्रदाता ने खींची हैं, Bharat Build ने नहीं।',
  },
  // transit
  trTitle: { hi: 'आज चल रहा परिवहन: आधिकारिक मेट्रो, बस और ट्रेन समय-सारिणी | Bharat Build' },
  trDesc: {
    hi: 'भारतीय शहरों में आधिकारिक मेट्रो, बस और ट्रेन लाइनें, स्टेशन, समय-सारिणी और किराए, ऑपरेटरों के अपने खुले डेटा से; जहाँ कुछ प्रकाशित नहीं, वहाँ साफ़ बताया गया है।',
  },
  trH1: { hi: 'आज चल रहा परिवहन: मेट्रो, बसें और ट्रेनें' },
  trLead2: {
    hi: 'लाइनें, स्टेशन, स्टॉप, समय-सारिणी और किराए जिन्हें ऑपरेटर खुद खुले डेटा (GTFS) के रूप में प्रकाशित करते हैं। यहाँ हर समय और किराया ऑपरेटर की फ़ाइल से लिया गया है; कुछ भी अनुमान से नहीं भरा गया। जहाँ किसी शहर या साधन का आधिकारिक खुला डेटा नहीं है, वहाँ यह पेज यही बताता है।',
  },
  trCityEnglish: { hi: 'शहर, लाइन और स्टेशन के पेज अभी अंग्रेज़ी में हैं।' },
  trSearch: { hi: 'स्टेशन, स्टॉप और लाइनें खोजें' },
  trSearchPh: { hi: 'स्टेशन, स्टॉप, लाइन या शहर' },
  trSearchHint: { hi: 'केवल इस साइट के आधिकारिक डेटा में खोजता है। लिखते ही नतीजे दिखते हैं।' },
  trCities: { hi: 'शहर' },
  trMetroRunning: { hi: 'मेट्रो चल रही है' },
  trSystemsRunning: { hi: 'सिस्टम चल रहे हैं' },
  trWaiting: { hi: 'इंतज़ार:' },
  trToday: { hi: 'आज:' },
  trTomorrow: { hi: 'कल:' },
  trTimesOnSite: { hi: 'पहली और आख़िरी ट्रेन का समय ऑपरेटर की साइट पर।' },
  trNoTimesPage: { hi: 'अभी कोई आधिकारिक समय-सारिणी पेज जुड़ा नहीं है।' },
  trNeedsRequest: { hi: 'आधिकारिक फ़ाइल के लिए पहले अनुरोध या साइन-अप ज़रूरी है।' },
  trNoOpen: { hi: 'कोई आधिकारिक खुली समय-सारिणी प्रकाशित नहीं।' },
  trNoneNearby: { hi: 'पास में अभी कोई ट्रैक की गई परियोजना नहीं।' },
  trCovered: { hi: 'क्या शामिल है, और क्या नहीं' },
  trNoLive: { hi: 'ट्रेनों की लाइव रनिंग स्थिति नहीं दिखाई जाती: इसके लिए कोई आधिकारिक खुला फ़ीड नहीं है।' },
  trCity: { hi: 'शहर' },
  trMode: { hi: 'साधन' },
  trOperator: { hi: 'ऑपरेटर' },
  trDetails: { hi: 'विवरण' },
  trShownOld: { hi: 'दिखाया गया, पुरानी समय-सारिणी' },
  trShown: { hi: 'दिखाया गया' },
  trNeedsReq: { hi: 'आधिकारिक, अनुरोध ज़रूरी' },
  trRunningLink: { hi: 'चल रही है; केवल ऑपरेटर का लिंक।' },
  trCredits: { hi: 'स्रोत और श्रेय' },
  trOpenData: { hi: 'खुला डेटा' },
  trTerms: { hi: 'शर्तें' },
  trSignature: { hi: 'ने पढ़ा, छाँटा और सजाया। ऊपर दिखाई गई हर गिनती ऑपरेटर के अपने डेटा से है।' },
  trIndependent: {
    hi: 'Bharat Build स्वतंत्र है और इन ऑपरेटरों द्वारा समर्थित नहीं है। डेटा जैसा प्रकाशित हुआ वैसा दिखाया गया है, बिना किसी वारंटी के।',
  },
  trAllSources: { hi: 'सभी परिवहन स्रोत' },
} satisfies Record<string, Record<TLang, string>>

function w(key: keyof typeof W, lang: TLang): string {
  return W[key][lang]
}

/** Phrases with numbers in them. Numbers are passed in unchanged. */
const N = {
  dirDesc: { hi: (n: number) => `भारत की ${n} बड़ी बुनियादी ढाँचा परियोजनाओं की निर्देशिका: सत्यापित स्थिति, कार्यान्वयन एजेंसी, लागत, लक्ष्य और स्रोत लिंक।` },
  count: { hi: (n: number) => `${n} परियोजनाएँ` },
  moved: { hi: (n: number) => `लक्ष्य ${n} साल आगे खिसका:` },
  cost: { hi: (pct: number, up: boolean) => `लागत ${pct}% ${up ? 'बढ़ी' : 'घटी'}:` },
  stateTitle: { hi: (s: string) => `${s} की बुनियादी ढाँचा परियोजनाएँ: स्थिति और स्रोत | Bharat Build` },
  stateDesc: {
    hi: (s: string, st: StateStats) =>
      `${s} में ट्रैक की गई ${st.total} बुनियादी ढाँचा परियोजनाएँ: ${st.byStatus.Operational} चालू, ${st.byStatus['Partially Open']} आंशिक रूप से चालू, ${st.byStatus['Under Construction']} निर्माणाधीन।`,
  },
  stateHigh: {
    hi: (high: number, total: number, nv: string) =>
      `यहाँ के ${total} में से ${high} रिकॉर्ड उच्च भरोसे वाले हैं (मुख्य तथ्य आधिकारिक स्रोत से)। जो लागत या लक्ष्य उपलब्ध नहीं, वे हर परियोजना पेज पर “${nv}” के रूप में दिखते हैं।`,
  },
  projectTitle: { hi: (name: string) => `${name}: स्थिति, लागत, समयरेखा और स्रोत | Bharat Build` },
  dataLead: {
    hi: (n: number, nv: string) =>
      `Bharat Build ${n} परियोजनाओं को ट्रैक करता है। दिखाई गई हर लागत, तारीख़ और लक्ष्य उस पेज से जुड़ा है जहाँ से वह लिया गया। जहाँ कोई स्रोत आँकड़ा नहीं बताता, वहाँ साइट अनुमान लगाने के बजाय “${nv}” लिखती है।`,
  },
  dataM1: {
    hi: (date: string) =>
      `हर परियोजना रिकॉर्ड को ${date} को उसके जुड़े हुए पेजों से जाँचा गया। आधिकारिक स्रोतों (PIB, PM India, News On AIR, राज्य एजेंसियाँ और JICA जैसे ऋणदाता) को प्राथमिकता दी जाती है; समाचार और व्यापार रिपोर्टें कमी पूरी करती हैं और भरोसे की रेटिंग घटाती हैं।`,
  },
  haveOf: { hi: (have: number, total: number) => `${total} में से ${have}` },
  inventory: { hi: (links: number, pubs: number) => `स्रोत सूची (${links} लिंक, ${pubs} प्रकाशक)` },
  trLead: {
    hi: (projectsHref: string) =>
      `<b>आज</b> वह है जो अभी चल रहा है, सीधे ऑपरेटर की समय-सारिणी से। <b>कल</b> वह है जो बन रहा है, <a href="${projectsHref}">परियोजना ट्रैकर</a> से। हर शहर का पेज दोनों दिखाता है।`,
  },
  trAllCities: { hi: (n: number) => `मेट्रो चल रहे सभी ${n} शहरों का यहाँ एक पेज है, साथ में Namo Bharat भी।` },
  trLive: { hi: (lines: number, stops: number) => `आधिकारिक डेटा से ${lines} लाइनें और ${stops} स्टेशन या स्टॉप।` },
  trNamed: { hi: (n: number) => `${n} लाइनें ऑपरेटर के अपने पेजों से नामित। ` },
  trFuture: { hi: (n: number) => `पास में ${n} परियोजनाएँ बन रही हैं या योजना में हैं।` },
  trOld: { hi: (op: string, date: string) => `${op} की समय-सारिणी पुरानी है (${date} तक मान्य)।` },
  trCheckedOn: { hi: (date: string) => `${date} को जाँचा गया।` },
  trFetched: { hi: (date: string) => `आधिकारिक GTFS फ़ाइल, ${date} को ली गई` },
  trLinesNamed: {
    hi: (n: number) => `ऑपरेटर के अपने पेजों से ${n} लाइनें, अंतिम स्टेशनों के साथ, नामित। कोई समय कॉपी नहीं किया गया।`,
  },
}

// ---------------------------------------------------------------- small pieces

const en = (html: string) => `<span lang="en">${html}</span>`
const enNote = (lang: TLang) => `<p class="muted">${t('englishDetails', lang)}</p>`
const nv = (lang: TLang) => `<span class="nv">${t('notVerified', lang)}</span>`

function statusBadgeL(status: Status, lang: TLang): string {
  return `<span class="st st-${status.replace(/\s+/g, '-').toLowerCase()}"><i aria-hidden="true"></i>${esc(STATUS_L[status][lang])}</span>`
}

function categoryBadgeL(category: Category, lang: TLang): string {
  return `<span class="cat" style="--c:${CATEGORY_META[category].color}"><i aria-hidden="true"></i>${esc(CATEGORY_L[category][lang])}</span>`
}

function confidenceBadgeL(record: ProjectRecord, lang: TLang): string {
  const c = CONFIDENCE_L[record.confidence]
  return `<span class="conf conf-${record.confidence}" title="${esc(c.long[lang])}">${esc(t('confidence', lang))}: ${esc(c.short[lang])}</span>`
}

/** Publisher and date as published, in English. */
function sourceLinkL(source: SourceRef | undefined): string {
  if (!source) return ''
  return `<a class="src" lang="en" href="${esc(source.url)}" rel="noopener" target="_blank">${esc(source.publisher)}, ${esc(formatDate(source.published))}</a>`
}

function crore(value: number, lang: TLang): string {
  return esc(formatCroreL(formatCrore(value), lang))
}

function costCellL(project: Project, record: ProjectRecord, lang: TLang): string {
  if (project.estimatedCostCrore !== null) return crore(project.estimatedCostCrore, lang)
  if (record.costs.some((c) => c.partialScope)) return `<span class="nv">${w('partOnly', lang)}</span>`
  return nv(lang)
}

function sideTabsL(active: 'transit' | 'projects', lang: TLang): string {
  return `<nav class="side-tabs" aria-label="${esc(t('sideToday', lang))} / ${esc(t('sideTomorrow', lang))}"><a href="${langPath('/transit', lang)}"${
    active === 'transit' ? ' aria-current="page"' : ''
  }>${t('sideToday', lang)}</a><a href="${langPath('/projects', lang)}"${active === 'projects' ? ' aria-current="page"' : ''}>${t('sideTomorrow', lang)}</a></nav>`
}

function metaL(lang: TLang, enPath: string, title: string, description: string, extra: Partial<PageMeta> = {}): PageMeta {
  return {
    path: langPath(enPath, lang),
    title,
    description,
    image: `${SITE_URL}/og/home.png`,
    imageAlt: 'Bharat Build',
    ...extra,
  }
}

const L = (lang: TLang, enPath: string) => langPath(enPath, lang)
const projectHref = (p: Project, lang: TLang) => L(lang, directoryPath(p))
const stateHref = (state: string, lang: TLang) => L(lang, statePath(state))

// ---------------------------------------------------------------- hub

export function hubPage(projects: Project[], lang: TLang): string {
  const states = new Set(projects.flatMap((p) => p.states)).size
  const high = projects.filter((p) => recordFor(p).confidence === 'high').length
  const item = (href: string, label: string, desc: string) => `<li><a href="${href}">${label}</a> — ${desc}</li>`
  const englishOnly: Array<[string, string]> = [
    ['/compare', 'Compare'],
    ['/kya-badla', 'Kya badla'],
    ['/vande-bharat', 'Trains'],
    ['/budget', 'Budget'],
    ['/leaderboard', 'Leaderboard'],
    ['/countdown', 'Countdown'],
  ]
  const body = `
    <section class="intro">
      <p class="stamp"><span lang="hi-Latn">${esc(MOTTO)}</span> · ${w('hubMotto', lang)}</p>
      <h1>Bharat Build</h1>
      <p>${w('hubLead', lang)}</p>
      <p>${w('hubSides', lang)}</p>
    </section>
    <section class="kpis" aria-label="${esc(w('summary', lang))}">
      <div><b>${projects.length}</b><span>${w('hubKpiProjects', lang)}</span></div>
      <div><b>${states}</b><span>${w('hubKpiStates', lang)}</span></div>
      <div><b>${high}</b><span>${w('hubKpiHigh', lang)}</span></div>
    </section>
    <section aria-labelledby="read-h"><h2 id="read-h">${w('hubRead', lang)}</h2><ul>
      ${item(L(lang, '/projects'), w('projects', lang), w('hubDirDesc', lang))}
      ${item(L(lang, '/transit'), w('hubTransit', lang), w('hubTransitDesc', lang))}
      ${item(L(lang, '/states'), w('states', lang), w('hubStatesDesc', lang))}
      ${item(L(lang, '/timeline'), w('hubTimeline', lang), w('hubTimelineDesc', lang))}
      ${item(L(lang, '/accountability'), w('hubAcct', lang), w('hubAcctDesc', lang))}
      ${item(L(lang, '/data'), w('hubData', lang), w('hubDataDesc', lang))}
    </ul></section>
    <section aria-labelledby="en-h"><h2 id="en-h">${w('hubEnglishOnly', lang)}</h2><ul>
      ${item('/', w('hubMap', lang), w('hubMapDesc', lang))}
      ${englishOnly.map(([href, label]) => `<li><a href="${href}" lang="en" hreflang="en">${label}</a></li>`).join('')}
      <li><a href="/transit" hreflang="en">${w('hubTransitCities', lang)}</a></li>
    </ul></section>`
  return layout({
    meta: metaL(lang, '/', w('hubTitle', lang), w('hubDesc', lang), {
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Bharat Build',
        url: `${SITE_URL}${L(lang, '/')}`,
        inLanguage: lang,
        isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
      },
    }),
    active: L(lang, '/'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- directory

export function directoryPageL(projects: Project[], lang: TLang): string {
  const states = [...new Set(projects.flatMap((p) => p.states))].sort((a, b) => a.localeCompare(b))
  const rows = projects
    .map((project) => {
      const record = recordFor(project)
      return `<li class="card" data-cat="${project.category}" data-status="${esc(project.status)}" data-states="${esc(
        project.states.join('|'),
      )}" data-id="${project.id}" data-text="${esc(
        [project.name, project.shortName, ...project.keyCities, ...project.states, record.authority].join(' ').toLowerCase(),
      )}">
        <h2><a href="${projectHref(project, lang)}">${esc(project.name)}</a></h2>
        <p class="badges">${categoryBadgeL(project.category, lang)} ${statusBadgeL(project.status, lang)} ${confidenceBadgeL(record, lang)}</p>
        <dl class="mini">
          <div><dt>${w('opening', lang)}</dt><dd lang="en">${esc(project.expectedOpening)}</dd></div>
          <div><dt>${w('size', lang)}</dt><dd>${project.lengthKm !== undefined || project.capacity ? en(esc(sizeLabel(project))) : nv(lang)}</dd></div>
          <div><dt>${w('cost', lang)}</dt><dd>${costCellL(project, record, lang)}</dd></div>
          <div><dt>${w('states', lang)}</dt><dd lang="en">${esc(project.states.join(', '))}</dd></div>
        </dl>
        <p class="near" hidden></p>
      </li>`
    })
    .join('\n')
  const geo = projects.map((p) => ({ id: p.id, lines: p.segments ?? [p.waypoints] }))
  const body = `
    ${sideTabsL('projects', lang)}
    <section class="intro">
      <h1>${w('dirH1', lang)}</h1>
      <p><b>${projects.length}</b> ${w('dirLead', lang)}</p>
      <p class="muted">${w('dirStatuses', lang)} ${STATUS_ORDER.map((s) => statusBadgeL(s, lang)).join(' ')}</p>
      ${enNote(lang)}
    </section>
    <form class="filters" id="dir-filters" role="search" aria-label="${esc(w('dirFilterLabel', lang))}">
      <label>${w('dirSearch', lang)} <input type="search" name="q" placeholder="${esc(w('dirSearchPh', lang))}" autocomplete="off" /></label>
      <label>${w('category', lang)} <select name="cat"><option value="">${w('all', lang)}</option>${CATEGORY_ORDER.map(
        (c) => `<option value="${c}">${esc(CATEGORY_L[c][lang])}</option>`,
      ).join('')}</select></label>
      <label>${w('status', lang)} <select name="status"><option value="">${w('all', lang)}</option>${STATUS_ORDER.map(
        (s) => `<option value="${esc(s)}">${esc(STATUS_L[s][lang])}</option>`,
      ).join('')}</select></label>
      <label>${w('state', lang)} <select name="state"><option value="">${w('all', lang)}</option>${states
        .map((s) => `<option value="${esc(s)}" lang="en">${esc(s)}</option>`)
        .join('')}</select></label>
      <label>${w('dirNear', lang)} <select name="city"><option value="">${w('any', lang)}</option>${CITIES.map(
        (c) => `<option value="${c.lat},${c.lng}" lang="en">${esc(c.name)}</option>`,
      ).join('')}</select></label>
      <button type="button" id="near-me" class="btn">${w('dirNearMe', lang)}</button>
      <p class="hint">${w('dirHint', lang)} <a href="/near-me">Projects near me</a></p>
    </form>
    <p id="dir-count" class="count" aria-live="polite">${N.count[lang](projects.length)}</p>
    <ul class="cards" id="dir-list">${rows}</ul>
    <p id="dir-empty" class="empty" hidden>${w('dirEmpty', lang)}</p>`
  return layout({
    meta: metaL(lang, '/projects', w('dirTitle', lang), N.dirDesc[lang](projects.length), {
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Bharat Build',
        url: `${SITE_URL}${L(lang, '/projects')}`,
        inLanguage: lang,
        itemListElement: projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: `${SITE_URL}${projectHref(p, lang)}`,
        })),
      },
    }),
    active: L(lang, '/projects'),
    body,
    data: { geo },
    lang,
  })
}

// ---------------------------------------------------------------- project page

function timelineListL(project: Project, record: ProjectRecord, lang: TLang): string {
  if (record.milestones.length === 0) return `<p>${nv(lang)}: ${w('noMilestones', lang)}</p>`
  const items = [...record.milestones]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => {
      const past = m.kind === 'target' && Number(m.date.slice(0, 4)) < Number(DATA_AS_OF.slice(0, 4))
      return `<li class="tl tl-${m.kind}"><span class="tl-date">${esc(formatDate(m.date))}</span>
        <span class="tl-kind">${m.kind === 'actual' ? w('happened', lang) : past ? w('targetPassedKind', lang) : w('targetKind', lang)}</span>
        <span class="tl-label" lang="en">${esc(m.label)}</span> ${sourceLinkL(sourceById(record, m.source))}</li>`
    })
    .join('')
  return `<ol class="timeline" aria-label="${esc(w('timeline', lang))}: ${esc(project.name)}">${items}</ol>`
}

function costRowsL(record: ProjectRecord, lang: TLang): string {
  const approved = record.costs.filter((c) => c.kind === 'approved')
  const later = record.costs.filter((c) => c.kind !== 'approved')
  const row = (label: string, list: typeof record.costs) =>
    `<div><dt>${label}</dt><dd>${
      list.length
        ? list
            .map((c) => `${crore(c.crore, lang)} <small lang="en">${esc(c.note)}</small> ${sourceLinkL(sourceById(record, c.source))}`)
            .join('<br />')
        : nv(lang)
    }</dd></div>`
  return row(w('approvedCost', lang), approved) + row(w('laterCost', lang), later)
}

export function projectPageL(project: Project, lang: TLang): string {
  const record = recordFor(project)
  const delay = delayInfo(record)
  const change = costChange(record)
  const passed = targetPassed(record)
  const actualOpening = record.milestones.filter((m) => m.kind === 'actual' && project.status === 'Operational').at(-1)
  const target = (tg: ProjectRecord['originalTarget']) =>
    tg ? `${en(esc(tg.text))} ${sourceLinkL(sourceById(record, tg.source))}` : nv(lang)
  const accountability =
    delay || change || passed
      ? `<section class="acct" aria-labelledby="acct-h"><h2 id="acct-h">${w('acctH', lang)}</h2>
      ${delay ? `<p><b>${N.moved[lang](delay.slipYears)}</b> ${en(`${esc(delay.originalText)} → ${esc(delay.latestText)}`)}</p>` : ''}
      ${delay?.reason ? `<p>${w('docReason', lang)} ${en(esc(delay.reason.text))} ${sourceLinkL(delay.reason.source)}</p>` : delay ? `<p class="muted">${w('noReason', lang)}</p>` : ''}
      ${passed ? `<p><b>${w('passed', lang)}</b> ${w('passedRest', lang)}</p>` : ''}
      ${change ? `<p><b>${N.cost[lang](Math.abs(change.changePct), change.changeCrore >= 0)}</b> ${crore(change.from.crore, lang)} (${en(esc(change.from.note))}) → ${crore(change.to.crore, lang)} (${en(esc(change.to.note))})</p>` : ''}
      <p class="muted">${w('noBlame', lang)}</p>
      </section>`
      : ''
  const timed = hasTimeComparison(project)
  const proposed = project.status === 'Planned' || project.status === 'Under Construction'
  const calc = `<section class="calc" aria-labelledby="calc-h"><h2 id="calc-h">${w('calcH', lang)}</h2>
      ${
        timed
          ? `<p class="basis">${w('calcTimes', lang)}: <b>${esc(TIME_BASIS_L[record.travelTime.basis][lang])}</b> ${sourceLinkL(sourceById(record, record.travelTime.source))}</p>
      <p class="muted" lang="en">${esc(project.travelTimeBefore ?? '')} → ${esc(project.travelTimeAfter ?? '')}</p>
      ${proposed ? `<p class="warn">${w('notOpenYet', lang)}</p>` : ''}`
          : `<p class="basis">${w('calcNone', lang)}</p>`
      }
      <p>${w('calcEnglish', lang)} <a href="${directoryPath(project)}#calc-h" hreflang="en">${w('calcOpen', lang)}</a></p>
    </section>`
  const sources = record.sources
    .map(
      (s) =>
        `<li><a href="${esc(s.url)}" lang="en" rel="noopener" target="_blank">${esc(s.label)}</a> — ${en(`${esc(s.publisher)}, ${esc(formatDate(s.published))}`)}${
          s.official ? ` <span class="tag">${w('official', lang)}</span>` : ''
        }</li>`,
    )
    .join('')
  const body = `
    ${sideTabsL('projects', lang)}
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${L(lang, '/projects')}">${w('projects', lang)}</a> › <span>${esc(project.name)}</span></nav>
    <article class="project">
      <header class="p-head">
        <p class="badges">${categoryBadgeL(project.category, lang)} ${statusBadgeL(project.status, lang)} ${confidenceBadgeL(record, lang)}</p>
        <h1>${esc(project.name)}</h1>
        <p class="lede">${en(esc(typeLabel(project)))} · ${esc(STAGE_L[record.stage][lang])} · ${en(esc(record.authority))}</p>
        <p class="actions"><a class="btn" href="${projectPath(project)}">${w('onMap', lang)}</a> <a class="btn ghost" href="#sources">${w('sources', lang)}</a></p>
      </header>
      <section aria-labelledby="facts-h"><h2 id="facts-h">${w('facts', lang)}</h2>
        <dl class="facts">
          <div><dt>${w('status', lang)}</dt><dd>${esc(STATUS_L[project.status][lang])} (${esc(STAGE_L[record.stage][lang])})</dd></div>
          <div><dt>${w('authority', lang)}</dt><dd lang="en">${esc(record.authority)}</dd></div>
          <div><dt>${project.lengthKm !== undefined ? w('length', lang) : w('size', lang)}</dt><dd>${
            project.lengthKm !== undefined ? `${project.lengthKm} km` : project.capacity ? en(esc(project.capacity)) : nv(lang)
          }</dd></div>
          <div><dt>${w('statesServed', lang)}</dt><dd lang="en">${project.states.map((s) => `<a href="${stateHref(s, lang)}">${esc(s)}</a>`).join(', ')}</dd></div>
          <div><dt>${w('districts', lang)}</dt><dd>${nv(lang)}</dd></div>
          <div><dt>${w('keyCities', lang)}</dt><dd lang="en">${esc(project.keyCities.join(', '))}</dd></div>
          ${costRowsL(record, lang)}
          <div><dt>${w('originalTarget', lang)}</dt><dd>${target(record.originalTarget)}</dd></div>
          <div><dt>${w('latestTarget', lang)}</dt><dd>${target(record.latestTarget)}</dd></div>
          <div><dt>${w('actualOpening', lang)}</dt><dd>${
            actualOpening
              ? `${esc(formatDate(actualOpening.date))}: ${en(esc(actualOpening.label))} ${sourceLinkL(sourceById(record, actualOpening.source))}`
              : project.status === 'Operational'
                ? nv(lang)
                : w('notFullyOpen', lang)
          }</dd></div>
          <div><dt>${w('completion', lang)}</dt><dd>${project.completionPct !== null ? `${project.completionPct}%` : `${nv(lang)} ${w('noPct', lang)}`}</dd></div>
          <div><dt>${w('packages', lang)}</dt><dd>${nv(lang)}</dd></div>
          <div><dt>${w('geometry', lang)}</dt><dd>${w('geometryNote', lang)}</dd></div>
          <div><dt>${w('lastVerified', lang)}</dt><dd>${esc(formatDate(record.lastVerified))}</dd></div>
          <div><dt>${w('dataConfidence', lang)}</dt><dd>${esc(CONFIDENCE_L[record.confidence].long[lang])}</dd></div>
        </dl>
      </section>
      <section aria-labelledby="hl-h"><h2 id="hl-h">${w('overview', lang)}</h2>${enNote(lang)}<ul lang="en">${project.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
        ${project.stops.length && project.category !== 'airport' ? `<p class="muted">${w('mainStops', lang)} ${en(esc(project.stops.join(' · ')))}</p>` : ''}
      </section>
      <section aria-labelledby="tl-h"><h2 id="tl-h">${w('timeline', lang)}</h2>${timelineListL(project, record, lang)}</section>
      ${accountability}
      ${calc}
      <section aria-labelledby="lim-h"><h2 id="lim-h">${w('limits', lang)}</h2>
        ${record.limitations.length ? `${enNote(lang)}<ul lang="en">${record.limitations.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p>${w('noLimits', lang)}</p>`}
      </section>
      <section class="today-link"><p class="stamp">${t('sideToday', lang)}</p><p>${w('todayH', lang)} <a href="${L(lang, '/transit')}">${w('hubTransit', lang)}</a> ${w('todayRest', lang)}</p></section>
      <section id="sources" aria-labelledby="src-h"><h2 id="src-h">${w('sources', lang)}</h2><ol class="sources">${sources}</ol>
        <p class="muted">${w('checked', lang)} ${esc(formatDate(record.lastVerified))}. <a href="${REPO_URL}/issues/new?title=${encodeURIComponent(`Correction: ${project.name}`)}" rel="noopener" target="_blank">${w('reportOfficial', lang)}</a></p>
      </section>
    </article>`
  const description = `${project.name}: ${STATUS_L[project.status][lang]}, ${record.authority}. ${project.expectedOpening}.`
  return layout({
    meta: metaL(lang, directoryPath(project), N.projectTitle[lang](project.name), description, {
      image: `${SITE_URL}/og/p/${project.id}.png`,
      imageAlt: `${project.name} — Bharat Build`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: project.name,
        url: `${SITE_URL}${projectHref(project, lang)}`,
        inLanguage: lang,
        dateModified: record.lastVerified,
        isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
      },
    }),
    active: L(lang, '/projects'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- states

function statsHead(lang: TLang): string {
  const th = (x: string) => `<th scope="col">${x}</th>`
  const cols: Status[] = ['Operational', 'Partially Open', 'Under Construction', 'Planned']
  return `<tr>${th(w('thState', lang))}${th(w('thTracked', lang))}${cols.map((s) => th(esc(STATUS_L[s][lang]))).join('')}${th(w('thDelayed', lang))}${th(w('thHigh', lang))}</tr>`
}

function statsRowL(s: StateStats, lang: TLang): string {
  return `<tr><th scope="row" lang="en"><a href="${L(lang, `/states/${s.slug}`)}">${esc(s.state)}</a></th><td>${s.total}</td><td>${s.byStatus.Operational}</td><td>${s.byStatus['Partially Open']}</td><td>${s.byStatus['Under Construction']}</td><td>${s.byStatus.Planned}</td><td>${s.delayed}</td><td>${s.highConfidence}/${s.total}</td></tr>`
}

export function statesIndexPageL(projects: Project[], lang: TLang): string {
  const stats = allStateStats(projects)
  const body = `
    <section class="intro"><h1>${w('statesH1', lang)}</h1>
      <p>${w('statesLead', lang)}</p>
      <p class="warn">${w('coverage', lang)}</p>
      <p>${w('statesLeader', lang)} <a href="/leaderboard" lang="en" hreflang="en">Leaderboard</a> ${w('inEnglish', lang)}</p></section>
    <div class="table-wrap"><table>
      <caption>${w('statesCaption', lang)}</caption>
      <thead>${statsHead(lang)}</thead>
      <tbody>${stats.map((s) => statsRowL(s, lang)).join('')}</tbody>
    </table></div>
    <p class="muted">${w('delayedNote', lang)}</p>`
  return layout({
    meta: metaL(lang, '/states', w('statesTitle', lang), w('statesDesc', lang)),
    active: L(lang, '/states'),
    body,
    lang,
  })
}

function barL(label: string, value: number, max: number, color: string): string {
  const pct = max ? Math.round((value / max) * 100) : 0
  return `<div class="bar-row"><span class="bar-label">${esc(label)}</span><span class="bar" role="img" aria-label="${esc(label)}: ${value}"><i style="width:${pct}%;background:${color}"></i></span><b>${value}</b></div>`
}

export function statePageL(projects: Project[], state: string, lang: TLang): string {
  const s = stateStats(projects, state)
  const max = Math.max(...Object.values(s.byCategory), 1)
  const groups = STATUS_ORDER.map((status) => {
    const list = s.projects.filter((p) => p.status === status)
    if (!list.length) return ''
    return `<h3>${statusBadgeL(status, lang)} <span class="muted">(${list.length})</span></h3><ul class="plain">${list
      .map((p) => `<li><a href="${projectHref(p, lang)}">${esc(p.name)}</a> — ${en(esc(p.expectedOpening))}</li>`)
      .join('')}</ul>`
  }).join('')
  const body = `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${L(lang, '/states')}">${w('states', lang)}</a> › <span lang="en">${esc(state)}</span></nav>
    <section class="intro"><h1><span lang="en">${esc(state)}</span>: ${w('trackedInfra', lang)}</h1>
      <p class="warn">${w('coverage', lang)}</p></section>
    <section class="kpis" aria-label="${esc(w('summary', lang))}">
      <div><b>${s.total}</b><span>${w('kpiTracked', lang)}</span></div>
      <div><b>${s.byStatus.Operational}</b><span>${STATUS_L.Operational[lang]}</span></div>
      <div><b>${s.byStatus['Partially Open']}</b><span>${STATUS_L['Partially Open'][lang]}</span></div>
      <div><b>${s.byStatus['Under Construction']}</b><span>${STATUS_L['Under Construction'][lang]}</span></div>
      <div><b>${s.byStatus.Planned}</b><span>${w('kpiPlanned', lang)}</span></div>
      <div><b>${s.delayed}</b><span>${w('thDelayed', lang)}</span></div>
    </section>
    <section aria-labelledby="cat-h"><h2 id="cat-h">${w('byCategory', lang)}</h2>${CATEGORY_ORDER.filter((c) => s.byCategory[c] > 0)
      .map((c) => barL(CATEGORY_L[c][lang], s.byCategory[c], max, CATEGORY_META[c].color))
      .join('')}</section>
    <section aria-labelledby="pl-h"><h2 id="pl-h">${w('projects', lang)}</h2>${groups}${enNote(lang)}</section>
    <p class="muted">${N.stateHigh[lang](s.highConfidence, s.total, t('notVerified', lang))}</p>`
  return layout({
    meta: metaL(lang, statePath(state), N.stateTitle[lang](state), N.stateDesc[lang](state, s), { imageAlt: `${state} — Bharat Build` }),
    active: L(lang, '/states'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- timeline

function eventItemL(e: TimelineEvent, lang: TLang): string {
  return `<li data-cat="${e.project.category}" data-status="${esc(e.project.status)}" data-states="${esc(e.project.states.join('|'))}">
    <span class="tl-date">${esc(formatDate(e.milestone.date))}</span>
    <a href="${projectHref(e.project, lang)}">${esc(e.project.name)}</a>: ${en(esc(e.milestone.label))} ${sourceLinkL(e.source)}</li>`
}

export function timelinePageL(projects: Project[], lang: TLang): string {
  const { actual, targets } = timelineEvents(projects)
  const years = [...new Set(actual.map((e) => e.year))].sort((a, b) => b - a)
  const perYear = eventsPerYear(actual)
  const states = [...new Set(projects.flatMap((p) => p.states))].sort((a, b) => a.localeCompare(b))
  const body = `
    <section class="intro"><h1>${w('tlH1', lang)}</h1>
      <p>${w('tlLead', lang)}</p>${enNote(lang)}</section>
    <form class="filters" id="tl-filters" aria-label="${esc(w('tlFilter', lang))}">
      <label>${w('category', lang)} <select name="cat"><option value="">${w('all', lang)}</option>${CATEGORY_ORDER.map((c) => `<option value="${c}">${esc(CATEGORY_L[c][lang])}</option>`).join('')}</select></label>
      <label>${w('state', lang)} <select name="state"><option value="">${w('all', lang)}</option>${states.map((s) => `<option value="${esc(s)}" lang="en">${esc(s)}</option>`).join('')}</select></label>
      <label>${w('tlStatusToday', lang)} <select name="status"><option value="">${w('all', lang)}</option>${STATUS_ORDER.map((s) => `<option value="${esc(s)}">${esc(STATUS_L[s][lang])}</option>`).join('')}</select></label>
    </form>
    <div class="table-wrap"><table class="compact"><caption>${w('tlCaption', lang)}</caption>
      <thead><tr><th scope="col">${w('year', lang)}</th><th scope="col">${w('events', lang)}</th></tr></thead>
      <tbody>${perYear.map((y) => `<tr><th scope="row">${y.year}</th><td>${y.count}</td></tr>`).join('')}</tbody></table></div>
    <section aria-labelledby="actual-h"><h2 id="actual-h">${w('tlHappened', lang)}</h2>
      ${years
        .map(
          (year) =>
            `<section class="year"><h3>${year}</h3><ul class="events">${actual
              .filter((e) => e.year === year)
              .map((e) => eventItemL(e, lang))
              .join('')}</ul></section>`,
        )
        .join('')}
    </section>
    <section aria-labelledby="target-h" class="targets"><h2 id="target-h">${w('tlTargets', lang)}</h2>
      <p class="warn">${w('tlTargetsWarn', lang)}</p>
      <ul class="events">${targets.map((e) => eventItemL(e, lang)).join('')}</ul>
    </section>
    <p class="muted">${w('tlThin', lang)}</p>`
  return layout({
    meta: metaL(lang, '/timeline', w('tlTitle', lang), w('tlDesc', lang)),
    active: L(lang, '/timeline'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- accountability

export function accountabilityPageL(projects: Project[], lang: TLang): string {
  const delayed = projects
    .map((p) => ({ p, d: delayInfo(recordFor(p)) }))
    .filter((x) => x.d)
    .sort((a, b) => b.d!.slipYears - a.d!.slipYears || a.p.name.localeCompare(b.p.name))
  const costs = projects
    .map((p) => ({ p, r: recordFor(p) }))
    .map(({ p, r }) => ({ p, r, c: costChange(r) }))
    .filter((x) => x.c)
    .sort((a, b) => b.c!.changePct - a.c!.changePct)
  const passed = projects.filter((p) => targetPassed(recordFor(p)))
  const th = (x: string) => `<th scope="col">${x}</th>`
  const body = `
    <section class="intro"><h1>${w('acctH', lang)}</h1>
      <p>${w('acLead', lang)}</p>
      <p class="warn">${w('acWarn', lang)}</p>${enNote(lang)}</section>
    <section aria-labelledby="d-h"><h2 id="d-h">${w('acMoved', lang)} (${delayed.length})</h2>
      <div class="table-wrap"><table>
      <thead><tr>${th(w('project', lang))}${th(w('originalTarget', lang))}${th(w('latestTarget', lang))}${th(w('acMovedBy', lang))}${th(w('docReason', lang).replace(/:$/, ''))}</tr></thead>
      <tbody>${delayed
        .map(
          ({ p, d }) =>
            `<tr><th scope="row"><a href="${projectHref(p, lang)}">${esc(p.name)}</a></th><td>${en(esc(d!.originalText))} ${sourceLinkL(d!.originalSource)}</td><td>${en(esc(d!.latestText))} ${sourceLinkL(d!.latestSource)}</td><td>${d!.slipYears} ${w('yr', lang)}</td><td>${
              d!.reason ? `${en(esc(d!.reason.text))} ${sourceLinkL(d!.reason.source)}` : `<span class="muted">${w('acNotDoc', lang)}</span>`
            }</td></tr>`,
        )
        .join('')}</tbody></table></div></section>
    <section aria-labelledby="p-h"><h2 id="p-h">${w('acPassed', lang)} (${passed.length})</h2>
      <ul class="plain">${passed.map((p) => `<li><a href="${projectHref(p, lang)}">${esc(p.name)}</a> — ${en(esc(p.expectedOpening))}</li>`).join('')}</ul></section>
    <section aria-labelledby="c-h"><h2 id="c-h">${w('acCosts', lang)} (${costs.length})</h2>
      <div class="table-wrap"><table>
      <thead><tr>${th(w('project', lang))}${th(w('acEarlier', lang))}${th(w('acLater', lang))}${th(w('acChange', lang))}</tr></thead>
      <tbody>${costs
        .map(
          ({ p, r, c }) =>
            `<tr><th scope="row"><a href="${projectHref(p, lang)}">${esc(p.name)}</a></th><td>${crore(c!.from.crore, lang)}<br /><small lang="en">${esc(c!.from.note)}</small> ${sourceLinkL(sourceById(r, c!.from.source))}</td><td>${crore(c!.to.crore, lang)}<br /><small lang="en">${esc(c!.to.note)}</small> ${sourceLinkL(sourceById(r, c!.to.source))}</td><td>${c!.changePct > 0 ? '+' : ''}${c!.changePct}%</td></tr>`,
        )
        .join('')}</tbody></table></div>
      <p class="muted">${w('acNote', lang)}</p></section>`
  return layout({
    meta: metaL(lang, '/accountability', w('acTitle', lang), w('acDesc', lang)),
    active: L(lang, '/accountability'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- data page

export function dataPageL(projects: Project[], lang: TLang): string {
  const allSources = projects.flatMap((p) => recordFor(p).sources.map((s) => ({ p, s })))
  const byPublisher = new Map<string, Array<{ p: Project; s: SourceRef }>>()
  for (const item of allSources) {
    const list = byPublisher.get(item.s.publisher) ?? []
    list.push(item)
    byPublisher.set(item.s.publisher, list)
  }
  const publishers = [...byPublisher.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
  const conf = { high: 0, medium: 0, low: 0 }
  for (const p of projects) conf[recordFor(p).confidence] += 1
  const nvText = t('notVerified', lang)
  const body = `
    <section class="intro"><h1>${w('dataH1', lang)}</h1>
      <p>${N.dataLead[lang](projects.length, nvText)}</p></section>
    <section aria-labelledby="m-h"><h2 id="m-h">${w('dataHow', lang)}</h2><ul>
      <li>${N.dataM1[lang](esc(formatDate(DATA_AS_OF)))}</li>
      <li>${w('dataM2', lang)}</li>
      <li>${w('dataM3', lang)}</li>
      <li>${w('dataM4', lang)}</li>
      <li>${w('dataM5', lang)}</li>
      <li>${w('dataM6', lang)}</li>
      <li>${w('dataM7', lang)}</li>
    </ul></section>
    <section aria-labelledby="c-h"><h2 id="c-h">${w('dataConf', lang)}</h2><ul>
      <li>${conf.high} — ${esc(CONFIDENCE_L.high.long[lang])}</li>
      <li>${conf.medium} — ${esc(CONFIDENCE_L.medium.long[lang])}</li>
      <li>${conf.low} — ${esc(CONFIDENCE_L.low.long[lang])}</li></ul></section>
    <section aria-labelledby="comp-h"><h2 id="comp-h">${w('dataComp', lang)}</h2>
      <div class="table-wrap"><table class="compact"><thead><tr><th scope="col">${w('thField', lang)}</th><th scope="col">${w('thHave', lang)}</th><th scope="col">${w('thShare', lang)}</th></tr></thead>
      <tbody>${completeness(projects)
        .map((c) => {
          const label = COMPLETENESS_L[c.field]?.[lang]
          return `<tr><th scope="row"${label ? '' : ' lang="en"'}>${esc(label ?? c.field)}</th><td>${N.haveOf[lang](c.have, c.total)}</td><td>${Math.round((c.have / c.total) * 100)}%</td></tr>`
        })
        .join('')}</tbody></table></div></section>
    <section aria-labelledby="s-h"><h2 id="s-h">${N.inventory[lang](allSources.length, publishers.length)}</h2>
      ${publishers
        .map(
          ([publisher, list]) =>
            `<details><summary><span lang="en">${esc(publisher)}</span> <span class="muted">(${list.length}${list[0].s.official ? `, ${w('official', lang)}` : ''})</span></summary><ul lang="en">${list
              .map(
                ({ p, s }) =>
                  `<li><a href="${projectHref(p, lang)}">${esc(p.shortName)}</a>: <a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.label)}</a> (${esc(formatDate(s.published))})</li>`,
              )
              .join('')}</ul></details>`,
        )
        .join('')}</section>
    <section aria-labelledby="l-h"><h2 id="l-h">${w('dataLimits', lang)}</h2><ul>
      <li>${w('dataL1', lang)}</li>
      <li>${w('dataL2', lang)}</li>
      <li>${w('dataL3', lang)}</li>
    </ul></section>`
  return layout({
    meta: metaL(lang, '/data', w('dataTitle', lang), w('dataDesc', lang)),
    active: L(lang, '/data'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- transit index

const REUSE_TONE: Record<MetroSystem['reuse'], string> = {
  open: 'st-operational',
  'open-file': 'st-operational',
  'ask-by-email': 'st-partially-open',
  'written-permission': 'st-under-construction',
  'all-rights-reserved': 'st-under-construction',
  'not-checked': 'st-planned',
}

function operatorShort(source: TransitFeedSource): string {
  const m = /\(([^)]+)\)\s*$/.exec(source.operator)
  return m ? m[1] : source.operator
}

export function transitIndexPageL(feeds: LoadedFeed[], today: string, lang: TLang): string {
  const cities = transitCities(feeds)
  const modes = (list: { mode: keyof typeof MODE_L }[]) => [...new Set(list.map((x) => MODE_L[x.mode][lang]))].join(', ')
  const cityCards = cities
    .filter((c) => c.id !== 'india')
    .map((c) => {
      const future = futureForCity(c).filter((p) => p.status !== 'Operational').length
      const lines = c.live.reduce((n, f) => n + f.data.routes.length, 0)
      const stops = c.live.reduce((n, f) => n + new Set(f.data.stops.filter((s) => !s.parent).map((s) => s.id)).size, 0)
      const today_ = c.live.length
        ? `<p><b>${w('trToday', lang)}</b> ${N.trLive[lang](lines, stops)}</p>`
        : c.metros.length
          ? (() => {
              const n = c.metros.reduce((k, m) => k + m.lines.length, 0)
              const named = n ? N.trNamed[lang](n) : ''
              const times = c.metros.some((m) => m.timingsPage) ? w('trTimesOnSite', lang) : w('trNoTimesPage', lang)
              return `<p><b>${w('trToday', lang)}</b> ${en(esc(c.metros.map((m) => m.system).join(', ')))}. ${named}${times}</p>`
            })()
          : c.waiting.length
            ? `<p class="muted"><b>${w('trToday', lang)}</b> ${w('trNeedsRequest', lang)}</p>`
            : `<p class="muted"><b>${w('trToday', lang)}</b> ${w('trNoOpen', lang)}</p>`
      return `<li class="card"><h2><a href="${transitCityPath(c.id)}" lang="en" hreflang="en">${esc(c.name)}</a></h2>
        <p class="badges">${c.live.length ? `<span class="st st-operational"><i aria-hidden="true"></i>${esc(modes(c.live.map((f) => f.source)))}</span>` : ''}${
          !c.live.length && c.metros.length
            ? `<span class="st st-operational"><i aria-hidden="true"></i>${c.metros.length === 1 ? w('trMetroRunning', lang) : `${c.metros.length} ${w('trSystemsRunning', lang)}`}</span>`
            : ''
        }${c.waiting.length ? `<span class="st st-planned"><i aria-hidden="true"></i>${w('trWaiting', lang)} ${esc(modes(c.waiting))}</span>` : ''}</p>
        ${today_}
        <p><b>${w('trTomorrow', lang)}</b> ${future ? N.trFuture[lang](future) : w('trNoneNearby', lang)}</p>
        ${c.live
          .map((f) =>
            feedState(f.data, today) === 'expired'
              ? `<p class="nv">${N.trOld[lang](en(esc(operatorShort(f.source))), esc(formatDate(f.data.validity.end ?? '')))}</p>`
              : '',
          )
          .join('')}
      </li>`
    })
    .join('')
  const st = (tone: string, label: string) => `<span class="st ${tone}"><i aria-hidden="true"></i>${esc(label)}</span>`
  const coverage = [
    ...TRANSIT_FEEDS.map((s) => {
      const lf = feeds.find((f) => f.source.id === s.id)
      const status = lf
        ? feedState(lf.data, today) === 'expired'
          ? st('st-partially-open', w('trShownOld', lang))
          : st('st-operational', w('trShown', lang))
        : st('st-planned', w('trNeedsReq', lang))
      const details = lf
        ? N.trFetched[lang](esc(formatDate(lf.data.source.fetchedAt.slice(0, 10))))
        : s.fetch.kind === 'request'
          ? en(esc(s.fetch.how))
          : ''
      return `<tr><td lang="en">${esc(s.cityName)}</td><td>${esc(MODE_L[s.mode][lang])}</td><td lang="en">${esc(s.operator)}</td><td>${status}</td><td>${details}</td></tr>`
    }),
    ...METRO_SYSTEMS.filter((m) => !m.feedId).map(
      (m) =>
        `<tr><td lang="en">${esc(m.cityName)}</td><td>${esc(MODE_L[m.kind === 'rapid-rail' ? 'rapid-rail' : 'metro'][lang])}</td><td lang="en">${esc(m.operator)}</td><td>${st(
          REUSE_TONE[m.reuse],
          REUSE_L[m.reuse][lang],
        )}</td><td>${m.lines.length ? N.trLinesNamed[lang](m.lines.length) : w('trRunningLink', lang)}</td></tr>`,
    ),
    ...TRANSIT_GAPS.map(
      (g) =>
        `<tr><td lang="en">${esc(g.cityName)}</td><td>${esc(g.modes.map((m) => MODE_L[m][lang]).join(', '))}</td><td lang="en">${esc(g.operators)}</td><td>${st(
          'st-under-construction',
          GAP_L[g.status][lang],
        )}</td><td lang="en">${esc(g.note)}</td></tr>`,
    ),
  ].join('')
  const sources = [...new Map(feeds.map((f) => [f.source.id, f.source])).values()]
  const credits = sources.length
    ? `<aside class="credits"><h2>${w('trCredits', lang)}</h2><ul class="plain">${sources
        .map(
          (s) =>
            `<li>${en(`${esc(s.attribution)}.`)} <a href="${esc(s.officialPage)}" rel="noopener" target="_blank"><span lang="en">${esc(s.operator)}</span> ${w('trOpenData', lang)}</a> · <a href="${esc(s.termsUrl)}" rel="noopener" target="_blank">${w('trTerms', lang)}</a></li>`,
        )
        .join('')}</ul><p class="signature"><span lang="en">Bharat Build — ${SIGNATURE}</span> ${w('trSignature', lang)}</p><p class="muted">${w('trIndependent', lang)} <a href="${transitSourcesPath}" hreflang="en">${w('trAllSources', lang)}</a> ${w('inEnglish', lang)}</p></aside>`
    : ''
  const metroCities = new Set(METRO_SYSTEMS.filter((m) => m.kind === 'metro').map((m) => m.city)).size
  const body = `${sideTabsL('transit', lang)}
    <section class="intro transit-hero">
      <p class="stamp"><span lang="hi-Latn">${esc(MOTTO)}</span> · ${w('hubMotto', lang)}</p>
      <h1>${w('trH1', lang)}</h1>
      <p>${N.trLead[lang](L(lang, '/projects'))}</p>
      <p>${w('trLead2', lang)}</p>
    </section>
    <p class="muted">${en(esc(METRO_COUNT_SOURCE.text))} (<a href="${esc(METRO_COUNT_SOURCE.url)}" rel="noopener" target="_blank" lang="en">${esc(METRO_COUNT_SOURCE.label)}</a>). ${N.trAllCities[lang](metroCities)}</p>
    <form class="filters" id="transit-search" role="search" aria-label="${esc(w('trSearch', lang))}" action="${L(lang, '/transit')}">
      <label>${w('trSearch', lang)} <input type="search" name="q" placeholder="${esc(w('trSearchPh', lang))}" autocomplete="off" /></label>
      <p class="hint">${w('trSearchHint', lang)}</p>
      <ul id="transit-results" class="results" aria-live="polite"></ul>
    </form>
    <h2>${w('trCities', lang)}</h2>
    <p class="muted">${w('trCityEnglish', lang)}</p>
    <ul class="cards">${cityCards}</ul>
    <h2>${w('trCovered', lang)}</h2>
    <p class="muted">${N.trCheckedOn[lang](esc(formatDate(today)))} ${w('trNoLive', lang)}</p>
    <div class="table-wrap"><table><thead><tr><th>${w('trCity', lang)}</th><th>${w('trMode', lang)}</th><th>${w('trOperator', lang)}</th><th>${w('status', lang)}</th><th>${w('trDetails', lang)}</th></tr></thead><tbody>${coverage}</tbody></table></div>
    ${credits}`
  return layout({
    meta: metaL(lang, '/transit', w('trTitle', lang), w('trDesc', lang)),
    active: L(lang, '/transit'),
    body,
    lang,
  })
}

// ---------------------------------------------------------------- all pages for one language

export function translatedPages(projects: Project[], feeds: LoadedFeed[], today: string, lang: TLang): TranslatedPage[] {
  const states = [...new Set(projects.flatMap((p) => p.states))]
  const pages: TranslatedPage[] = [
    { path: L(lang, '/'), html: hubPage(projects, lang) },
    { path: L(lang, '/projects'), html: directoryPageL(projects, lang) },
    ...projects.map((p) => ({ path: projectHref(p, lang), html: projectPageL(p, lang) })),
    { path: L(lang, '/transit'), html: transitIndexPageL(feeds, today, lang) },
    { path: L(lang, '/states'), html: statesIndexPageL(projects, lang) },
    ...states.map((s) => ({ path: L(lang, `/states/${slugify(s)}`), html: statePageL(projects, s, lang) })),
    { path: L(lang, '/timeline'), html: timelinePageL(projects, lang) },
    { path: L(lang, '/accountability'), html: accountabilityPageL(projects, lang) },
    { path: L(lang, '/data'), html: dataPageL(projects, lang) },
  ]
  return pages
}
