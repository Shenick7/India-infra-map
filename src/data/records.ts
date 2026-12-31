import type { ProjectRecord, SourceRef } from './types'

/**
 * Verification records: one per project in projects.ts.
 *
 * Every figure here was read from the linked page on the `lastVerified` date. A cost, date or
 * target that no source states is left out and shown on the site as "Not publicly verified".
 * Earlier targets and costs are kept next to later ones (never overwritten) so the
 * accountability view can compare them. Map lines are hand-drawn and indicative for every
 * project; no record claims a surveyed alignment.
 */

const V = '2026-12-25'

function src(
  id: string,
  label: string,
  publisher: string,
  url: string,
  published: string,
  official: boolean,
): SourceRef {
  return { id, label, publisher, url, published, official }
}

const INDICATIVE = 'Map line is an indicative sketch through the main stops, not a surveyed alignment.'
const NO_DISTRICTS = 'District-level coverage has not yet been compiled from an official source.'

export const RECORDS: Record<string, ProjectRecord> = {
  mahsr: {
    authority: 'National High Speed Rail Corporation Ltd (NHSRCL)',
    stage: 'under-construction',
    costs: [
      { crore: 108000, kind: 'approved', note: 'Original estimate, about ₹1.08 lakh crore', source: 'bt' },
      { crore: 200000, kind: 'revised', note: 'About ₹2 lakh crore, per The Indian Express (24 Oct 2026) as cited', source: 'bt' },
    ],
    originalTarget: { text: 'Completion by 2022', year: 2022, source: 'bt', stated: '2026-10-25' },
    latestTarget: { text: 'First section expected December 2027', year: 2027, source: 'bt', stated: '2026-10-25' },
    milestones: [{ date: '2027-12', kind: 'target', label: 'First section expected to open', source: 'bt' }],
    travelTime: { basis: 'estimate', note: 'The 2h 07m and 5h 25m figures are not confirmed by a linked source.' },
    sources: [
      src('bt', 'Why bullet train costs have surged', 'Business Today', 'https://www.businesstoday.in/india/story/rs1-08-lakh-crore-to-rs2-lakh-crore-why-indias-bullet-train-costs-have-surged-563453-2026-10-25', '2026-10-25', false),
      src('nhsrcl', 'NHSRCL home page', 'NHSRCL', 'https://nhsrcl.in/', V, true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: [
      'Cost and target figures come from a news report, not an NHSRCL or Railway Board release.',
      'No official package-wise progress figures are shown.',
      INDICATIVE,
    ],
  },

  'delhi-varanasi-hsr': {
    authority: 'NHSRCL (proposed)',
    stage: 'proposed',
    costs: [],
    milestones: [{ date: '2026-11-01', kind: 'actual', label: 'Railway Minister says the PM approved the north corridor', source: 'ib' }],
    travelTime: { basis: 'reported', source: 'ib', note: '3.5 hours is the UP Chief Minister’s figure; the 8-hour “today” figure is an estimate.' },
    sources: [
      src('ib', 'Centre approves new bullet train corridor', 'India Blooms', 'https://www.indiablooms.com/travel/delhi-to-agra-in-59-minutes-delhi-varanasi-in-35-hours-centre-approves-new-bullet-train-corridor/details', '2026-11-01', false),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: [
      'No Cabinet decision, length, cost or timeline has been published; the report gives none.',
      'Length shown is not publicly verified.',
      INDICATIVE,
    ],
  },

  'mumbai-hyderabad-hsr': {
    authority: 'NHSRCL (proposed)',
    stage: 'proposed',
    costs: [],
    milestones: [{ date: '2026-05', kind: 'actual', label: 'NHSRCL tells Telangana the DPR is finalised (671 km)', source: 'fpj' }],
    travelTime: { basis: 'reported', source: 'fpj', note: 'Report gives 2h 55m to 3h 13m by bullet train and nearly 12 hours by road today.' },
    sources: [
      src('fpj', 'DPR ready for 671 km bullet train corridor', 'Free Press Journal', 'https://www.freepressjournal.in/mumbai/hyderabad-to-mumbai-in-3-hours-dpr-ready-for-671-km-bullet-train-corridor-via-pune-all-you-need-to-know', '2026-05-18', false),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: ['No sanction, cost or funding model has been announced.', INDICATIVE],
  },

  'chennai-mysuru-hsr': {
    authority: 'NHSRCL (proposed)',
    stage: 'proposed',
    costs: [],
    milestones: [],
    travelTime: { basis: 'estimate', note: 'No linked source confirms these journey times.' },
    sources: [
      src('wiki', 'Chennai–Mysuru high-speed rail corridor', 'Wikipedia', 'https://en.wikipedia.org/wiki/Chennai%E2%80%93Mysuru_high-speed_rail_corridor', V, false),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: [
      'Only an encyclopedia summary of older news reports was found; no current official document.',
      'No sanction, cost or timeline has been announced.',
      INDICATIVE,
    ],
  },

  'delhi-mumbai-expressway': {
    authority: 'National Highways Authority of India (NHAI)',
    stage: 'partially-operational',
    costs: [{ crore: 96547, kind: 'reported', note: 'Sanctioned cost as reported (the report does not name its source)', source: 'bt' }],
    originalTarget: { text: 'Full corridor by 2024', year: 2024, source: 'bt', stated: '2026-11-05' },
    latestTarget: { text: 'Last Gujarat packages (8–10) by March 2028', year: 2028, source: 'bt', stated: '2026-11-05' },
    milestones: [
      { date: '2026-03-25', kind: 'actual', label: '929 km operational, per the Road Minister’s Rajya Sabha reply', source: 'bt' },
      { date: '2028-03', kind: 'target', label: 'Packages 8, 9 and 10 (Gandeva to Maharashtra border)', source: 'bt' },
    ],
    delayReason: { text: 'The report links the Gujarat delays to contractor performance, as described by the Road Minister.', source: 'bt' },
    travelTime: { basis: 'estimate', note: 'The 24h → 12h comparison is not confirmed by a linked source.' },
    sources: [
      src('bt', 'Delhi–Mumbai Expressway: what’s open, what isn’t', 'Business Today', 'https://www.businesstoday.in/latest/trends/photo/delhi-mumbai-expressway-whats-open-what-isnt-and-when-it-may-finish-565752-2026-11-05', '2026-11-05', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: [
      'Open length is as of 25 March 2026; later openings are not totalled in the source.',
      'The 1,386 km figure excludes spurs; the minister’s 1,445 km scope includes them.',
      INDICATIVE,
    ],
  },

  'bengaluru-chennai-expressway': {
    authority: 'NHAI',
    stage: 'partially-operational',
    costs: [
      { crore: 7811, kind: 'approved', note: 'Identified stretches, 2022 estimate', source: 'print' },
      { crore: 10507, kind: 'revised', note: 'Same stretches, March 2026 estimate', source: 'print' },
    ],
    originalTarget: { text: 'Completion by late 2024', year: 2024, source: 'print', stated: '2026-06-13' },
    latestTarget: { text: 'Full road likely only by early 2028 (reported, citing Deccan Herald)', year: 2028, source: 'oneindia', stated: '2026-09-09' },
    milestones: [
      { date: '2026-01-29', kind: 'actual', label: 'Phase III: three packages (80.2 km) at about 90%; one 25.5 km package stalled since May 2025', source: 'pib' },
      { date: '2026-06-29', kind: 'actual', label: 'About 100 km open continuously (Hoskote–Bethamangala–Baireddipalle)', source: 'hans' },
      { date: '2026-09-09', kind: 'actual', label: 'Reported: fresh tenders floated for the delayed Kancheepuram–Arakkonam section (about 53% done)', source: 'oneindia' },
      { date: '2028', kind: 'target', label: 'Full corridor (reported Sep 2026; ThePrint had reported 2027 in Jun 2026)', source: 'oneindia' },
    ],
    delayReason: {
      text: 'Land acquisition, forest clearance, railway approvals for road-over-bridges, power-line shifting and a contractor dispute on the Arakkonam–Kancheepuram package.',
      source: 'print',
    },
    travelTime: { basis: 'estimate', note: 'The 6h 30m → 3h comparison is not confirmed by a linked source.' },
    sources: [
      src('pib', 'Status of Chennai–Bengaluru Expressway works', 'PIB (MoRTH)', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2220130', '2026-01-29', true),
      src('print', 'Bengaluru–Chennai e-way set to miss third deadline', 'ThePrint', 'https://theprint.in/india/governance/bengaluru-chennai-e-way-meant-to-cut-travel-time-to-3-hrs-set-to-miss-3rd-deadline-due-to-legal-tangle/2958232/', '2026-06-13', false),
      src('hans', '100 km of Bengaluru–Chennai Expressway now open', 'The Hans India', 'https://www.thehansindia.com/karnataka/100-km-of-bengaluruchennai-expressway-now-open-to-traffic-1091562', '2026-06-29', false),
      src('oneindia', 'Expressway may not be fully ready before 2028', 'OneIndia', 'https://www.oneindia.com/chennai/chennai-bengaluru-in-3-hours-expressway-may-not-be-fully-ready-before-2028-8200183.html', '2026-09-09', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Cost figures cover the stretches ThePrint identified, not necessarily the whole corridor.', INDICATIVE],
  },

  'ganga-expressway': {
    authority: 'Uttar Pradesh Expressways Industrial Development Authority (UPEIDA)',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2026-04-29', kind: 'actual', label: 'Inaugurated in Hardoi', source: 'air' }],
    travelTime: { basis: 'official', source: 'air', note: 'News On AIR: Meerut–Prayagraj from nearly 12 hours to about 6 hours.' },
    sources: [
      src('air', 'PM inaugurates 594 km Ganga Expressway', 'News On AIR (Prasar Bharati)', 'https://newsonair.gov.in/pm-modi-inaugurates-594-km-long-ganga-expressway-connecting-meerut-to-prayagraj/', '2026-04-29', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['Project cost is not stated in the linked release.', NO_DISTRICTS, INDICATIVE],
  },

  samruddhi: {
    authority: 'Maharashtra State Road Development Corporation (MSRDC)',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2025-06-05', kind: 'actual', label: 'Final 75 km Igatpuri–Amane stretch inaugurated; corridor fully open', source: 'air' }],
    travelTime: { basis: 'estimate', note: 'The linked reports give no before/after figure.' },
    sources: [
      src('air', 'CM to inaugurate final 75 km phase of Samruddhi highway', 'News On AIR (Prasar Bharati)', 'https://www.newsonair.gov.in/maharashtra-cm-fadnavis-to-inaugurate-final-75-km-phase-of-samruddhi-highway', '2025-06-05', true),
      src('cw', 'CM Fadnavis opens last stretch of 701-km Samruddhi Mahamarg', 'Construction World', 'https://www.constructionworld.in/amp/transport-infrastructure/highways-and-roads-infrastructure/cm-fadnavis-opens-last-stretch-of-701-km-samruddhi-mahamarg-/74660', '2025-06-05', false),
      src('msrdc', 'MSRDC official website', 'MSRDC', 'https://msrdc.in/', V, true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['Project cost is not stated in the linked reports.', INDICATIVE],
  },

  'amritsar-jamnagar': {
    authority: 'NHAI',
    stage: 'partially-operational',
    costs: [{ crore: 80000, kind: 'reported', note: 'Nearly ₹80,000 crore including land, as cited by Wikipedia', source: 'wiki' }],
    originalTarget: { text: 'Completion by September 2023 (Road Minister, May 2022)', year: 2023, source: 'wiki', stated: '2022-05-19' },
    latestTarget: { text: 'Whole expressway expected by December 2025', year: 2025, source: 'wiki', stated: V },
    milestones: [
      { date: '2023-07-08', kind: 'actual', label: 'Hanumangarh–Jalore (Rajasthan) section inaugurated', source: 'wiki' },
      { date: '2025-12', kind: 'target', label: 'Whole expressway (target passed; not confirmed open)', source: 'wiki' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by a linked source.' },
    sources: [
      src('wiki', 'Amritsar–Jamnagar Expressway', 'Wikipedia', 'https://en.wikipedia.org/wiki/Amritsar%E2%80%93Jamnagar_Expressway', V, false),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: [
      'Only an encyclopedia page was found; it cites news reports, not a current NHAI status note.',
      'Both stated deadlines have passed and no newer official target was found.',
      INDICATIVE,
    ],
  },

  'surat-chennai-expressway': {
    authority: 'NHAI',
    stage: 'under-construction',
    costs: [{ crore: 45000, kind: 'reported', note: 'Estimated cost as reported', source: 'n24' }],
    latestTarget: { text: 'Open between 2027 and early 2028', year: 2028, source: 'n24', stated: '2026-05-11' },
    milestones: [
      { date: '2023-01', kind: 'actual', label: 'Construction began on the Karnataka packages', source: 'wiki' },
      { date: '2026-05', kind: 'actual', label: 'Bids invited for the 374 km Nashik–Akkalkot section', source: 'n24' },
    ],
    travelTime: { basis: 'estimate', note: 'No like-for-like comparison is shown.' },
    sources: [
      src('n24', 'Chennai–Nashik expressway to open by early 2028', 'News24', 'https://news24online.com/photos/india/chennai-nashik-expressway-to-now-connect-4-indian-states-can-reach-from-chennai-to-maharashtra-in-just-16-hours-is-set-to-open-by-early-2028-833704', '2026-05-11', false),
      src('wiki', 'Nashik–Chennai Expressway', 'Wikipedia', 'https://en.wikipedia.org/wiki/Nashik%E2%80%93Chennai_Expressway', V, false),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: [
      'Package-wise status on the linked pages dates from 2023–2024 and may be out of date.',
      'The realignment to start at Nashik is reported, not confirmed by an NHAI release here.',
      INDICATIVE,
    ],
  },

  'dwarka-expressway': {
    authority: 'NHAI',
    stage: 'operational',
    costs: [{ crore: 5360, kind: 'approved', note: 'Delhi section (10.1 km) only', source: 'pib', partialScope: true }],
    milestones: [{ date: '2025-08-17', kind: 'actual', label: 'Delhi section (10.1 km) inaugurated', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked release.' },
    sources: [
      src('pib', 'PM to inaugurate Delhi section of Dwarka Expressway', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2157088', '2025-08-16', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['Haryana section opening date and whole-project cost are not in the linked release.', INDICATIVE],
  },

  'delhi-dehradun-expressway': {
    authority: 'NHAI',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2026-04-14', kind: 'actual', label: 'Inaugurated', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'The linked release gives no numeric travel time.' },
    sources: [
      src('pib', 'Delhi–Dehradun Economic Corridor inaugurated', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2251855', '2026-04-14', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [
      'The release says ₹12,000 crore was “already infused”; that is spending to date, not a total project cost, so no cost is shown.',
      'Total length is not in the linked release.',
      INDICATIVE,
    ],
  },

  'bengaluru-mysuru-expressway': {
    authority: 'NHAI',
    stage: 'operational',
    costs: [{ crore: 8480, kind: 'approved', note: 'Around ₹8,480 crore', source: 'pib' }],
    milestones: [{ date: '2023-03-12', kind: 'actual', label: 'Dedicated to the nation (118 km)', source: 'pib' }],
    travelTime: { basis: 'official', source: 'pib', note: 'PIB: from around 3 hours to about 75 minutes.' },
    sources: [
      src('pib', 'PM dedicates Bengaluru–Mysuru Expressway', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1906087', '2023-03-12', true),
      src('nhai', 'NHAI official website', 'NHAI', 'https://www.nhai.gov.in/', V, true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [INDICATIVE],
  },

  'atal-setu': {
    authority: 'Mumbai Metropolitan Region Development Authority (MMRDA)',
    stage: 'operational',
    costs: [{ crore: 17840, kind: 'approved', note: 'More than ₹17,840 crore', source: 'pib' }],
    milestones: [{ date: '2024-01-12', kind: 'actual', label: 'Inaugurated (21.8 km, about 16.5 km over sea)', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'PIB gives no numeric travel time.' },
    sources: [
      src('pib', 'PM inaugurates Atal Bihari Vajpayee Sewri–Nhava Sheva Atal Setu', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1995650', '2024-01-12', true),
      src('mmrda', 'MMRDA official website', 'MMRDA', 'https://mmrda.maharashtra.gov.in/', V, true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [INDICATIVE],
  },

  'coastal-road-mumbai': {
    authority: 'Brihanmumbai Municipal Corporation (BMC)',
    stage: 'operational',
    costs: [
      { crore: 12721, kind: 'approved', note: '2018 estimate', source: 'fpj' },
      { crore: 14977, kind: 'revised', note: 'Seventh revision (April 2026)', source: 'fpj' },
    ],
    milestones: [
      { date: '2024-03', kind: 'actual', label: 'First phase opened', source: 'fpj' },
      { date: '2025-08-15', kind: 'actual', label: 'Full 10.58 km southern stretch inaugurated', source: 'fpj' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('fpj', 'Coastal Road cost rises to ₹14,977 crore after seventh revision', 'Free Press Journal', 'https://www.freepressjournal.in/mumbai/mumbai-coastal-road-project-cost-rises-to-14977-crore-after-seventh-revision', '2026-04-20', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['The northern Bandra–Versova extension is a separate project and is not tracked here.', INDICATIVE],
  },

  'purvanchal-expressway': {
    authority: 'UPEIDA',
    stage: 'operational',
    costs: [{ crore: 22494.66, kind: 'approved', note: 'Including the cost of land', source: 'upeida' }],
    milestones: [{ date: '2021-11-16', kind: 'actual', label: 'Inaugurated at Kurebhar airstrip, Sultanpur', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by a linked source.' },
    sources: [
      src('upeida', 'The Purvanchal Expressway', 'UPEIDA', 'https://upeida.up.gov.in/en/page/the-purvanchal-expressway', V, true),
      src('upeida-home', 'UPEIDA official website', 'UPEIDA', 'https://upeida.up.gov.in/', V, true),
      src('pib', 'PM inaugurates Purvanchal Expressway', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1772308', '2021-11-16', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [INDICATIVE],
  },

  'bundelkhand-expressway': {
    authority: 'UPEIDA',
    stage: 'operational',
    costs: [{ crore: 14850, kind: 'approved', note: 'Around ₹14,850 crore', source: 'pib' }],
    milestones: [
      { date: '2020-02-29', kind: 'actual', label: 'Foundation stone laid', source: 'pib' },
      { date: '2022-07-16', kind: 'actual', label: 'Inaugurated (296 km)', source: 'pib' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked release.' },
    sources: [
      src('pib', 'PM inaugurates Bundelkhand Expressway', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1841987', '2022-07-16', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [INDICATIVE],
  },

  'namma-yellow': {
    authority: 'Bangalore Metro Rail Corporation Ltd (BMRCL)',
    stage: 'operational',
    costs: [{ crore: 7160, kind: 'approved', note: 'Around ₹7,160 crore', source: 'pib' }],
    milestones: [{ date: '2025-08-10', kind: 'actual', label: 'Inaugurated (over 19 km, 16 stations)', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked release.' },
    sources: [
      src('pib', 'PM inaugurates Bengaluru Metro Yellow Line', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2154848', '2025-08-10', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [INDICATIVE],
  },

  'namma-pink': {
    authority: 'BMRCL',
    stage: 'partially-operational',
    costs: [{ crore: 3470, kind: 'reported', note: 'Cost of the 7.5 km elevated stretch only', source: 'siasat', partialScope: true }],
    milestones: [
      { date: '2026-11-14', kind: 'actual', label: '7.5 km elevated SG Palya–Kalena Agrahara stretch opened (6 stations)', source: 'siasat' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('siasat', 'Pink Line’s 7.5 km stretch to open on November 14', 'Siasat', 'https://www.siasat.com/pink-lines-7-5-km-stretch-to-open-for-commuters-on-november-14-3576124/', '2026-11-13', false),
      src('bmrcl', 'BMRCL official website', 'BMRCL', 'https://english.bmrc.co.in/', V, true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['No sourced date for the 13.76 km underground section.', INDICATIVE],
  },

  'namma-blue': {
    authority: 'BMRCL',
    stage: 'under-construction',
    costs: [],
    latestTarget: { text: 'Airport connection by March 2028 (state government target)', year: 2028, source: 'cw', stated: '2026-11-27' },
    milestones: [
      { date: '2026-11', kind: 'actual', label: 'Trial runs begin on the Outer Ring Road section', source: 'cw' },
      { date: '2027-05', kind: 'target', label: 'Central Silk Board–KR Puram section', source: 'cw' },
      { date: '2028-03', kind: 'target', label: 'Airport connection', source: 'cw' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('cw', 'Bengaluru Metro Pink and Blue Lines get fresh deadlines', 'Construction World', 'https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/bengaluru-metro-pink-and-blue-lines-get-fresh-deadlines/100969', '2026-11-27', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Project cost is not in the linked report.', 'The report does not give the earlier deadlines.', INDICATIVE],
  },

  'chennai-c3': {
    authority: 'Chennai Metro Rail Ltd (CMRL)',
    stage: 'under-construction',
    costs: [{ crore: 63246, kind: 'approved', note: 'Whole Phase II (three corridors, 118.9 km), not this corridor alone', source: 'pib', partialScope: true }],
    originalTarget: { text: 'Phase II planned to be completed by 2027', year: 2027, source: 'pib', stated: '2024-10-03' },
    milestones: [{ date: '2024-10-03', kind: 'actual', label: 'Union Cabinet approves Phase II (Madhavaram–SIPCOT, 45.8 km, 50 stations)', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked release.' },
    sources: [
      src('pib', 'Cabinet approves Chennai Metro Rail Phase II', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2061653', '2024-10-03', true),
      src('cmrl', 'CMRL official website', 'CMRL', 'https://chennaimetrorail.org/', V, true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['No newer official completion target for this corridor was found.', INDICATIVE],
  },

  'chennai-c4': {
    authority: 'CMRL',
    stage: 'partially-operational',
    costs: [{ crore: 63246, kind: 'approved', note: 'Whole Phase II (three corridors, 118.9 km), not this corridor alone', source: 'pib', partialScope: true }],
    originalTarget: { text: 'Phase II planned to be completed by 2027', year: 2027, source: 'pib', stated: '2024-10-03' },
    milestones: [
      { date: '2024-10-03', kind: 'actual', label: 'Union Cabinet approves Phase II (Lighthouse–Poonamallee Bypass, 26.1 km, 30 stations)', source: 'pib' },
      { date: '2026-10-11', kind: 'actual', label: 'Poonamallee Bypass–Vadapalani (about 15 km, 11 stations) inaugurated', source: 'dt' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked reports.' },
    sources: [
      src('pib', 'Cabinet approves Chennai Metro Rail Phase II', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2061653', '2024-10-03', true),
      src('dt', 'Vadapalani–Poonamallee metro: key features', 'DT Next', 'https://www.dtnext.in/news/chennai/vadapalanipoonamallee-metro-10-key-features-station-list-and-train-timings', '2026-10-12', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['No sourced date for the underground run to Lighthouse.', INDICATIVE],
  },

  'chennai-c5': {
    authority: 'CMRL',
    stage: 'under-construction',
    costs: [{ crore: 63246, kind: 'approved', note: 'Whole Phase II (three corridors, 118.9 km), not this corridor alone', source: 'pib', partialScope: true }],
    originalTarget: { text: 'Phase II planned to be completed by 2027', year: 2027, source: 'pib', stated: '2024-10-03' },
    milestones: [{ date: '2024-10-03', kind: 'actual', label: 'Union Cabinet approves Phase II (Madhavaram–Sholinganallur, 47 km, 48 stations)', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked release.' },
    sources: [
      src('pib', 'Cabinet approves Chennai Metro Rail Phase II', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2061653', '2024-10-03', true),
      src('cmrl', 'CMRL official website', 'CMRL', 'https://chennaimetrorail.org/', V, true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['No newer official completion target for this corridor was found.', INDICATIVE],
  },

  'mumbai-line-3': {
    authority: 'Mumbai Metro Rail Corporation (MMRC)',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2025-10-08', kind: 'actual', label: 'Final Acharya Atre Chowk–Cuffe Parade stretch opens; line fully operational (33.5 km, 27 stations)', source: 'jica' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked release.' },
    sources: [
      src('jica', 'Mumbai Metro Line 3 fully operational', 'JICA', 'https://www.jica.go.jp/english/overseas/india/information/press/2025/1574477_59609.html', '2025-10-08', true),
      src('mmrc', 'MMRC official website', 'MMRC', 'https://www.mmrcl.com/', V, true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['The lender’s release gives the cost in yen only, so no rupee cost is shown.', INDICATIVE],
  },

  'mumbai-line-4': {
    authority: 'MMRDA',
    stage: 'under-construction',
    costs: [],
    latestTarget: { text: 'First stretch could open January–February 2027, subject to safety certification', year: 2027, source: 'fpj', stated: '2026-12-22' },
    milestones: [
      { date: '2026-12-22', kind: 'actual', label: 'Safety (CMRS) trials scheduled to begin on Cadbury Junction–Gaimukh', source: 'fpj' },
      { date: '2027-02', kind: 'target', label: 'First stretch, subject to certification', source: 'fpj' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('fpj', 'CMRS trials begin on Lines 4 and 4A', 'Free Press Journal', 'https://www.freepressjournal.in/mumbai/thane-metro-connectivity-gets-closer-as-cmrs-trials-begin-on-lines-4-and-4a-joint-launch-with-lines-5-and-9-possible', '2026-12-22', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Length and cost are not in the linked report.', INDICATIVE],
  },

  'delhi-phase-4': {
    authority: 'Delhi Metro Rail Corporation (DMRC)',
    stage: 'partially-operational',
    costs: [],
    originalTarget: { text: 'Priority corridors in stages by December 2026', year: 2026, source: 'pib', stated: '2025-12-24' },
    latestTarget: { text: 'Priority corridors in phases by December 2027; remaining corridors by December 2030', year: 2027, source: 'mrn', stated: '2026-12-25' },
    milestones: [
      { date: '2025-12-24', kind: 'actual', label: 'PIB: 80.43% of civil works on the priority corridors complete', source: 'pib' },
      { date: '2026-03-09', kind: 'actual', label: 'Majlis Park–Maujpur (12.3 km, Pink Line) and Deepali Chowk–Majlis Park (9.9 km, Magenta Line) inaugurated', source: 'mohua' },
      { date: '2026-06', kind: 'actual', label: 'Priority corridors (65.202 km) at 82.20% physical progress, as of June 2026', source: 'ls1943' },
      { date: '2027-12', kind: 'target', label: 'Priority corridors (DMRC officials)', source: 'mrn' },
      { date: '2030-12', kind: 'target', label: 'Remaining three corridors', source: 'mrn' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked sources.' },
    sources: [
      src('pib', 'Cabinet approves Delhi Metro Phase V(A); Phase IV status', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2208099', '2025-12-24', true),
      src('mohua', 'Year End Review of Ministry of Housing and Urban Affairs 2026 (Release ID 2352859)', 'Ministry of Housing and Urban Affairs (PIB)', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2352859', '2026-12-22', true),
      src('ls1943', 'Lok Sabha unstarred question 1943, Annexure-I', 'Ministry of Housing and Urban Affairs', 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU1943_vmUqd2.pdf', '2026-07-30', true),
      src('mrn', 'Delhi Metro Phase 4 timeline', 'Metro Rail News', 'https://metrorailnews.in/delhi-metro-phase-4-timeline-2027/', '2026-12-25', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: [
      'The newer December 2027 target comes from unnamed DMRC officials quoted in a trade report.',
      'The cost of the priority corridors is not in the linked sources, so no cost is shown.',
      INDICATIVE,
    ],
  },

  'hyderabad-phase-2': {
    authority: 'Hyderabad Metro Rail Ltd (HMRL)',
    stage: 'proposed',
    costs: [],
    milestones: [{ date: '2026-05-21', kind: 'actual', label: 'Centre gives in-principle approval; DPR to be examined', source: 'sakshi' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('sakshi', 'Centre nods Hyderabad Metro Phase 2', 'Sakshi Post', 'https://www.sakshipost.com/news/telangana/hyderabad-metro-rail-phase-2-centre-nods-164-km-expansion-479694', '2026-05-21', false),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: ['In-principle approval only; no Cabinet sanction, cost or timeline.', 'Length differs between sources (about 162 km vs 164 km).', INDICATIVE],
  },

  'pune-line-3': {
    authority: 'Pune IT City Metro Rail (PPP)',
    stage: 'partially-operational',
    costs: [],
    milestones: [{ date: '2026-11-04', kind: 'actual', label: 'Passenger services begin with 17 of 23 stations', source: 'sw' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('sw', 'Pune’s Pink Line metro launches 4 November', 'Swarajya', 'https://swarajyamag.com/news-brief/punes-pink-line-metro-launches-4th-november-17-stations-ready-fares-range-from-12-to-62', '2026-11-01', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Project cost is not in the linked report.', INDICATIVE],
  },

  'kolkata-orange': {
    authority: 'Metro Railway, Kolkata (Indian Railways)',
    stage: 'partially-operational',
    costs: [{ crore: 1105, kind: 'reported', note: 'Beleghata–IT Centre extension only', source: 'rn', partialScope: true }],
    milestones: [
      { date: '2024', kind: 'actual', label: 'Kavi Subhash–Hemanta Mukhopadhyay section opens', source: 'rn' },
      { date: '2025', kind: 'actual', label: 'Beleghata added', source: 'rn' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('rn', 'Orange Line Sector V extension: safety clearance', 'Railly News', 'https://raillynews.com/2026/12/kolkata-orange-line-sector-v-extension-safety-clearance/', '2026-12-21', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['No confirmed opening date for Beleghata–IT Centre or the airport leg.', INDICATIVE],
  },

  'ahmedabad-metro': {
    authority: 'Gujarat Metro Rail Corporation (GMRC)',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2026-01-11', kind: 'actual', label: 'Remaining Phase 2 stretch, Sector 10A–Mahatma Mandir, inaugurated', source: 'pmi' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked page.' },
    sources: [
      src('pmi', 'PM shares glimpses of Ahmedabad Metro Phase 2 inauguration', 'PM India', 'https://www.pmindia.gov.in/en/news_updates/pm-shares-glimpses-of-inauguration-of-phase-2-of-ahmedabad-metro', '2026-01-11', true),
      src('gmrc', 'GMRC official website', 'GMRC', 'https://www.gujaratmetrorail.com/', V, true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['Length and cost are not in the linked page.', INDICATIVE],
  },

  'kochi-phase-2': {
    authority: 'Kochi Metro Rail Ltd (KMRL)',
    stage: 'under-construction',
    costs: [{ crore: 1957, kind: 'reported', note: 'Rs 19.57 bn as reported', source: 'cw' }],
    latestTarget: { text: 'Revised completion deadline August 2027', year: 2027, source: 'cw', stated: '2026-10-08' },
    milestones: [{ date: '2027-08', kind: 'target', label: 'Revised completion deadline', source: 'cw' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('cw', 'Kochi Metro Phase II targets August 2027', 'Construction World', 'https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/kochi-metro-phase-ii-targets-august-2027-completion/98380', '2026-10-08', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['The report calls August 2027 a revised deadline but does not give the earlier one.', INDICATIVE],
  },

  'patna-metro': {
    authority: 'Patna Metro Rail Corporation (PMRCL)',
    stage: 'partially-operational',
    costs: [{ crore: 13365.77, kind: 'approved', note: 'Cabinet approval, February 2019', source: 'pib' }],
    originalTarget: { text: 'To be completed in five years from approval (2019)', year: 2024, source: 'pib', stated: '2019-02-13' },
    milestones: [{ date: '2019-02-13', kind: 'actual', label: 'Union Cabinet approves two corridors', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'No comparison is shown.' },
    sources: [
      src('pib', 'Cabinet approves Patna Metro Rail Project', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1564352', '2019-02-13', true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: [
      'Opening dates of the stretches now in service are not in the linked release.',
      'The release is inconsistent on one corridor’s length (26.94 km in the headline, 16.94 km in the text).',
      INDICATIVE,
    ],
  },

  'kanpur-metro': {
    authority: 'Uttar Pradesh Metro Rail Corporation (UPMRC)',
    stage: 'partially-operational',
    costs: [],
    milestones: [{ date: '2026-07', kind: 'actual', label: 'Safety inspection of Kanpur Central–Naubasta (14 stations already operating)', source: 'cw' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('cw', 'CMRS completes safety inspection of Kanpur Metro Corridor One', 'Construction World', 'https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/cmrs-completes-safety-inspection-of-kanpur-metro-corridor-one/93942', '2026-07-06', false),
      src('upmrc', 'UPMRC official website', 'UPMRC', 'https://www.upmetrorail.com/', V, true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Length and cost are not in the linked report.', INDICATIVE],
  },

  'agra-metro': {
    authority: 'UPMRC',
    stage: 'partially-operational',
    costs: [],
    latestTarget: { text: 'Corridor 2 targeted for June 2027', year: 2027, source: 'pk', stated: '2026-03-23' },
    milestones: [
      { date: '2024-03', kind: 'actual', label: 'Regular services on Taj East Gate–Jama Masjid (about 6.5 km)', source: 'pk' },
      { date: '2026-06', kind: 'target', label: 'Whole of Corridor 1 (target passed; not confirmed open)', source: 'pk' },
      { date: '2027-06', kind: 'target', label: 'Corridor 2', source: 'pk' },
    ],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('pk', 'Agra Metro Corridor-1 nears completion', 'Prokerala (IANS)', 'https://www.prokerala.com/news/articles/a1742375.html', '2026-03-23', false),
      src('upmrc', 'UPMRC official website', 'UPMRC', 'https://www.upmetrorail.com/', V, true),
    ],
    lastVerified: V,
    confidence: 'low',
    limitations: ['No source after March 2026 was checked for Corridor 1.', INDICATIVE],
  },

  'bhopal-metro': {
    authority: 'Madhya Pradesh Metro Rail Corporation (MPMRCL)',
    stage: 'partially-operational',
    costs: [],
    milestones: [{ date: '2025-12-20', kind: 'actual', label: '7 km priority corridor (8 stations) inaugurated', source: 'air' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('air', 'Metro train services commence in Bhopal', 'News On AIR (Prasar Bharati)', 'https://www.newsonair.gov.in/metro-train-services-officially-commenced-in-bhopal-madhya-pradesh', '2025-12-20', true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Total length and cost are not in the linked report.', INDICATIVE],
  },

  'indore-metro': {
    authority: 'MPMRCL',
    stage: 'partially-operational',
    costs: [],
    milestones: [{ date: '2026-09-05', kind: 'actual', label: '11 km Super Corridor-3–Malviya Nagar stretch inaugurated (about 17 km active)', source: 'gk' }],
    travelTime: { basis: 'estimate', note: 'Not confirmed by the linked report.' },
    sources: [
      src('gk', 'Indore Metro Priority Corridor 2 inaugurated', 'GK Today', 'https://www.gktoday.in/indore-metro-priority-corridor-2-inaugurated/', '2026-09-07', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: ['Whole-network cost is not in the linked report.', INDICATIVE],
  },

  'jewar-airport': {
    authority: 'Noida International Airport Ltd (NIAL) / YIAPL',
    stage: 'operational',
    costs: [{ crore: 11200, kind: 'approved', note: 'Phase I investment of around ₹11,200 crore', source: 'pmi' }],
    milestones: [
      { date: '2026-03-28', kind: 'actual', label: 'Phase I inaugurated', source: 'pmi' },
      { date: '2026-06-15', kind: 'actual', label: 'Commercial flight operations begin', source: 'air' },
    ],
    travelTime: { basis: 'estimate', note: 'Airports have no travel-time comparison.' },
    sources: [
      src('pmi', 'PM inaugurates Phase I of Noida International Airport', 'PM India', 'https://www.pmindia.gov.in/en/news_updates/pm-inaugurates-phase-i-of-noida-international-airport-developed-with-an-investment-of-around-%E2%82%B911200-crore/', '2026-03-28', true),
      src('air', 'Noida International Airport begins commercial flights', 'News On AIR (Prasar Bharati)', 'https://newsonair.gov.in/noida-international-airport-in-jewar-begins-commercial-flight-operations-this-morning/', '2026-06-15', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [],
  },

  'navi-mumbai-airport': {
    authority: 'CIDCO / Navi Mumbai International Airport Ltd (NMIAL)',
    stage: 'operational',
    costs: [{ crore: 19650, kind: 'reported', note: 'First phase', source: 'bs' }],
    milestones: [
      { date: '2025-10-08', kind: 'actual', label: 'Inaugurated', source: 'bs' },
      { date: '2025-12-25', kind: 'actual', label: 'Commercial operations begin', source: 'bs' },
    ],
    travelTime: { basis: 'estimate', note: 'Airports have no travel-time comparison.' },
    sources: [
      src('bs', 'Navi Mumbai airport begins flight operations', 'Business Standard', 'https://www.business-standard.com/industry/aviation/navi-mumbai-airport-adani-flight-operations-indigo-aviation-125122500119_1.html', '2025-12-25', false),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: [],
  },

  'bhogapuram-airport': {
    authority: 'GMR Visakhapatnam International Airport Ltd (GVIAL)',
    stage: 'operational',
    costs: [
      { crore: 4592, kind: 'approved', note: 'Phase 1 estimate at approval', source: 'pib' },
      { crore: 5640, kind: 'reported', note: 'As reported at the inauguration', source: 'tnm' },
    ],
    milestones: [{ date: '2023-05-04', kind: 'actual', label: 'Phase 1 approved (6 million passengers a year)', source: 'pib' }, { date: '2026-08-01', kind: 'actual', label: 'Inaugurated and named after Alluri Sitarama Raju', source: 'tnm' }],
    travelTime: { basis: 'estimate', note: 'Airports have no travel-time comparison.' },
    sources: [
      src('tnm', 'PM inaugurates Bhogapuram airport', 'The News Minute', 'https://www.thenewsminute.com/amp/story/andhra-pradesh/pm-modi-inaugurates-bhogapuram-airport-names-it-after-alluri-sitarama-raju', '2026-08-01', false),
      src('pib', 'Phase 1 approval: ₹4,592 crore, 6 million passengers a year', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1922036', '2023-05-04', true),
    ],
    lastVerified: V,
    confidence: 'medium',
    limitations: [
      'The date commercial flights began is not in the linked report.',
      'The ₹5,640 crore figure is a news report; it may cover more than Phase 1.',
    ],
  },

  'mopa-airport': {
    authority: 'GMR Goa International Airport Ltd (GGIAL)',
    stage: 'operational',
    costs: [{ crore: 2870, kind: 'approved', note: 'Around ₹2,870 crore', source: 'pib' }],
    milestones: [{ date: '2022-12-11', kind: 'actual', label: 'Inaugurated (Phase I: about 4.4 million passengers a year)', source: 'pib' }],
    travelTime: { basis: 'estimate', note: 'Airports have no travel-time comparison.' },
    sources: [
      src('pib', 'PM inaugurates greenfield international airport at Mopa, Goa', 'PIB', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1882570', '2022-12-11', true),
      src('ggial', 'Manohar International Airport official website', 'GGIAL', 'https://www.miagoaairport.com/', V, true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['The date commercial flights began is not in the linked release.'],
  },

  'chenab-usbrl': {
    authority: 'Indian Railways (Northern Railway)',
    stage: 'operational',
    costs: [{ crore: 43780, kind: 'approved', note: 'Whole 272 km USBRL project', source: 'pib' }],
    milestones: [
      { date: '2025-06-06', kind: 'actual', label: 'Chenab bridge inaugurated, USBRL dedicated and Katra–Srinagar Vande Bharat flagged off', source: 'air' },
    ],
    travelTime: { basis: 'estimate', note: 'No sourced before/after pair is shown.' },
    sources: [
      src('pib', 'USBRL factsheet', 'PIB', 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/jun/doc202564562401.pdf', '2025-06-04', true),
      src('air', 'Rail network connects country from Kashmir to Kanyakumari', 'News On AIR (Prasar Bharati)', 'https://www.newsonair.gov.in/rail-network-connects-country-from-kashmir-to-kanyakumari-says-pm-modi', '2025-06-06', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: [INDICATIVE],
  },

  'pamban-bridge': {
    authority: 'Indian Railways (Rail Vikas Nigam Ltd)',
    stage: 'operational',
    costs: [
      { crore: 535, kind: 'reported', note: 'Figure reported the day before the opening', source: 'dh' },
      { crore: 700, kind: 'revised', note: '“Over ₹700 crore”, per the PMO release at the opening', source: 'pmo' },
    ],
    milestones: [{ date: '2025-04-06', kind: 'actual', label: 'Inaugurated by the Prime Minister', source: 'pmo' }],
    travelTime: { basis: 'estimate', note: 'No comparison is shown.' },
    sources: [
      src('pmo', 'PM inaugurates New Pamban Rail Bridge', 'PIB (PMO)', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2119551', '2025-04-06', true),
      src('pib', 'New Pamban Bridge: engineering marvel', 'PIB (Railways)', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2118895', '2025-04-04', true),
      src('dh', 'PM to inaugurate India’s first vertical sea bridge worth ₹535 cr', 'Deccan Herald', 'https://www.deccanherald.com/amp/story/india%2Ftamil-nadu%2Fpm-modi-to-inaugurate-indias-first-vertical-sea-bridge-worth-rs-535-cr-in-rameswaram-on-april-6-3479592', '2025-04-05', false),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['Official releases give slightly different lengths (2.07 km and 2.08 km).', 'Reported costs differ (₹535 crore vs over ₹700 crore); both are kept.'],
  },

  'delhi-meerut-rrts': {
    authority: 'National Capital Region Transport Corporation (NCRTC)',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2026-02-22', kind: 'actual', label: 'Entire 82 km Delhi–Meerut Namo Bharat corridor dedicated to the nation', source: 'air' }],
    travelTime: { basis: 'estimate', note: 'No sourced before/after comparison.' },
    sources: [
      src('air', 'PM flags off Meerut Metro and Namo Bharat train', 'News On AIR (Prasar Bharati)', 'https://www.newsonair.gov.in/pm-modi-flags-off-meerut-metro-namo-bharat-train-in-uttar-pradesh', '2026-02-22', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['Corridor cost is not in the linked report.', INDICATIVE],
  },

  'western-dfc': {
    authority: 'Dedicated Freight Corridor Corporation of India (DFCCIL)',
    stage: 'operational',
    costs: [],
    milestones: [{ date: '2026-09-08', kind: 'actual', label: 'Final sections dedicated; 1,506 km Dadri–JNPT corridor fully operational', source: 'jica' }],
    travelTime: { basis: 'estimate', note: 'Freight corridor: no passenger travel time.' },
    sources: [
      src('jica', 'Western Dedicated Freight Corridor fully operational', 'JICA', 'https://www.jica.go.jp/english/overseas/india/information/press/2026/1585189_70871.html', '2026-09-08', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['The lender’s release gives the cost of the last three sections only, so no whole-project cost is shown.', INDICATIVE],
  },

  'vadhavan-port': {
    authority: 'Vadhavan Port Project Ltd (JNPA 74%, Maharashtra Maritime Board 26%)',
    stage: 'approved',
    costs: [{ crore: 76220, kind: 'approved', note: 'Including land acquisition (Union Cabinet, June 2024)', source: 'pmi' }],
    milestones: [{ date: '2024-06-19', kind: 'actual', label: 'Union Cabinet approves the port', source: 'pmi' }],
    travelTime: { basis: 'estimate', note: 'Port: no travel time.' },
    sources: [
      src('pmi', 'Cabinet approves all-weather greenfield deep-draft port at Vadhavan', 'PM India', 'https://www.pmindia.gov.in/en/news_updates/cabinet-approves-development-of-an-all-weather-greenfield-deepdraft-major-port-at-vadhavan-in-maharashtra/', '2024-06-19', true),
    ],
    lastVerified: V,
    confidence: 'high',
    limitations: ['No completion timeline is in the Cabinet release.', 'Construction progress since approval has not been verified here.'],
  },
}
