/**
 * "Bandargah aur jalmarg" (/ports): India's major ports and national waterways today, beside the
 * big port projects that are coming next.
 *
 * Rules, same as the rest of Bharat Build:
 * - Only official sources: PIB, the Ministry of Ports, Shipping and Waterways (shipmin.gov.in) and
 *   the Union Budget site. Figures are copied exactly as printed, with the source and its date.
 * - Where two official sources disagree, both are shown, each with its source. Nothing is picked
 *   silently and nothing is computed and shown as a fact.
 * - Where a figure is not published in the sources read, the page says "Not published".
 * - PIB and shipmin.gov.in allow free reproduction with prominent credit. JNPA and sansad.in
 *   reserve their rights, so they are linked only (`reuse: 'link'`) and no figure is taken from them.
 *
 * All sources were read on 31 Dec 2026 and spot-checked on 1 Jan 2027.
 */

export const PORTS_CHECKED_ON = '2027-01-01'

export type Reuse = 'free' | 'link'

export interface PortSource {
  id: string
  publisher: string
  title: string
  url: string
  /** Date the page was posted or last updated, YYYY-MM-DD, when the page states one. */
  date?: string
  /** What the date is, when it is not a posting date (for example "page last updated"). */
  dateLabel?: string
  reuse: Reuse
}

export const PORT_SOURCES: PortSource[] = [
  {
    id: 'mopsw-ports-wing',
    publisher: 'Ministry of Ports, Shipping and Waterways',
    title: 'Ports Wing',
    url: 'https://shipmin.gov.in/en/division/ports-wing',
    date: '2026-07-10',
    dateLabel: 'page last updated',
    reuse: 'free',
  },
  {
    id: 'mopsw-cargo-mar26',
    publisher: 'Ministry of Ports, Shipping and Waterways (Transport Research Wing)',
    title: 'Cargo handling status for Major Ports during March 2026',
    url: 'https://shipmin.gov.in/sites/default/files/Cargo%20handled%20at%20Major%20Ports%20March%202026.pdf',
    reuse: 'free',
  },
  {
    id: 'mopsw-cargo-nov26',
    publisher: 'Ministry of Ports, Shipping and Waterways (Transport Research Wing)',
    title: 'Cargo handling status for Major Ports during November 2026',
    url: 'https://shipmin.gov.in/sites/default/files/Cargo%20handled%20at%20Major%20Ports%20November%202026.pdf',
    reuse: 'free',
  },
  {
    id: 'pib-cargo-fy26',
    publisher: 'PIB',
    title: 'Major Ports Record 915 Million Tonnes Cargo in FY 2025–26, Surpass Target with 7.06% Growth',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2249113&reg=3&lang=1',
    date: '2026-04-05',
    reuse: 'free',
  },
  {
    id: 'pib-yer-2026',
    publisher: 'PIB',
    title: 'Year End Review of Ministry of Ports, Shipping and Waterways 2026',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352853&reg=3&lang=1',
    date: '2026-12-22',
    reuse: 'free',
  },
  {
    id: 'pib-capacity-jul26',
    publisher: 'PIB (Rajya Sabha reply)',
    title: 'Progress of Sagarmala Programme, Port Modernisation and Multimodal Connectivity',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2286969&reg=3&lang=1',
    date: '2026-07-21',
    reuse: 'free',
  },
  {
    id: 'pib-ports-ap-feb26',
    publisher: 'PIB (Parliament reply)',
    title: 'Development of Ports in Andhra Pradesh (Annexure-1: list of Major Ports with states)',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2227670&reg=48&lang=2',
    date: '2026-02-13',
    reuse: 'free',
  },
  {
    id: 'pib-maharashtra-aug26',
    publisher: 'PIB (Rajya Sabha reply)',
    title: 'Development and Modernisation of Ports in Maharashtra',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2294245&reg=48&lang=1',
    date: '2026-08-04',
    reuse: 'free',
  },
  {
    id: 'pib-kamarajar-nov26',
    publisher: 'PIB factsheet',
    title: 'Kamarajar Port Expansion: Strengthening India’s Container Infrastructure',
    url: 'https://www.pib.gov.in/FactsheetDetails.aspx?Id=151228&reg=48&lang=1',
    date: '2026-11-28',
    reuse: 'free',
  },
  {
    id: 'pib-voc-2011',
    publisher: 'PIB',
    title: 'Tuticorin Port to be Renamed as Thiru V.O. Chidambaranar Port',
    url: 'https://www.pib.gov.in/newsite/PrintRelease.aspx?relid=69897',
    date: '2011-02-18',
    reuse: 'free',
  },
  {
    id: 'pib-vadhavan-cabinet',
    publisher: 'PIB',
    title: 'Cabinet approves Development of an all-Weather Greenfield deepdraft Major Port at Vadhavan in Maharashtra',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2026695&reg=48&lang=2',
    date: '2024-06-19',
    reuse: 'free',
  },
  {
    id: 'pib-tuna-mpt-dec26',
    publisher: 'PIB',
    title: 'DPA Kandla signs 30-year concession agreement for Multi-Purpose Cargo Terminal at Tuna Tekra, Kandla',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355896&reg=48&lang=2',
    date: '2026-12-28',
    reuse: 'free',
  },
  {
    id: 'mopsw-ar-2526',
    publisher: 'Ministry of Ports, Shipping and Waterways',
    title: 'Annual Report 2025-26',
    url: 'https://shipmin.gov.in/sites/default/files/Annual%20Report%202025-26%20english.pdf',
    reuse: 'free',
  },
  {
    id: 'pib-nicobar-may26',
    publisher: 'PIB backgrounder',
    title: 'Great Nicobar Project: Strategic Importance, Sustainable Development',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/may/doc202654862601.pdf',
    date: '2026-05-01',
    reuse: 'free',
  },
  {
    id: 'pib-iwt-apr26',
    publisher: 'PIB backgrounder',
    title: 'A Ride through the Inland Waterways of India',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/apr/doc2026427857301.pdf',
    date: '2026-04-27',
    reuse: 'free',
  },
  {
    id: 'pib-nw-oct26',
    publisher: 'PIB backgrounder',
    title: 'Navigating India’s Waterways: Building a Safer, Smarter Network',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/oct/doc_10189_20261016_12053301.pdf',
    date: '2026-10-16',
    reuse: 'free',
  },
  {
    id: 'mopsw-iwt-2019',
    publisher: 'Ministry of Ports, Shipping and Waterways',
    title: 'Key Initiatives: Inland Water Transport',
    url: 'https://shipmin.gov.in/en/anex-2',
    date: '2019-09-09',
    dateLabel: 'page last updated',
    reuse: 'free',
  },
  {
    id: 'budget-speech-2627',
    publisher: 'Ministry of Finance',
    title: 'Budget 2026-27 speech',
    url: 'https://www.indiabudget.gov.in/doc/Budget_Speech.pdf',
    date: '2026-02-01',
    reuse: 'free',
  },
  {
    id: 'pib-sagarmala-apr26',
    publisher: 'PIB backgrounder',
    title: 'Sagarmala: Transforming India’s Maritime Landscape',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2251071&reg=3&lang=1',
    date: '2026-04-11',
    reuse: 'free',
  },
  {
    id: 'pib-sagarmala2-dec26',
    publisher: 'PIB factsheet',
    title: 'Sagarmala 2.0: Steering India’s Next Maritime Leap',
    url: 'https://www.pib.gov.in/FactsheetDetails.aspx?Id=151282&reg=3&lang=1',
    date: '2026-12-10',
    reuse: 'free',
  },
  // Linked only: these sites reserve their rights or say permission is needed. No figure on the page is taken from them.
  {
    id: 'sagarmala-site',
    publisher: 'Sagarmala Programme (MoPSW)',
    title: 'Port Modernization & New Port Development',
    url: 'https://sagarmala.gov.in/project/port-modernization',
    reuse: 'link',
  },
  {
    id: 'jnpa-vppl-jun26',
    publisher: 'Vadhvan Port Project Ltd, on the JNPA website',
    title: 'Vadhvan Port Crosses Key Milestones; Project Set to Progress in Full Swing',
    url: 'https://www.jnport.gov.in/uploads/media_center/1/1705/VPPL_PR_-_Vadhvan_Port_Development_Update.pdf',
    date: '2026-06-24',
    reuse: 'link',
  },
  {
    id: 'sansad-ls-927',
    publisher: 'Lok Sabha (sansad.in)',
    title: 'Unstarred Question 927, Maritime India Vision 2030, Annexure I',
    url: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU927_Q1ssYz.pdf',
    date: '2026-07-24',
    dateLabel: 'answered',
    reuse: 'link',
  },
]

/** A figure as printed, with the source it is copied from. */
export interface Figure {
  /** The figure, worded as the source prints it. */
  value: string
  /** What it is. */
  label: string
  /** The period or "as on" date the source gives. */
  asOn: string
  source: string
  note?: string
}

export const MAJOR_PORT_COUNT = {
  quote: 'Presently, there are 14 Major Ports out of which 12 Major Ports are operational.',
  note: 'The Ports Wing page lists the 12 operational ports. It does not name the other two, so this page does not either.',
  source: 'mopsw-ports-wing',
}

export interface CargoRow {
  /** Tonnes, as printed in Table-1. */
  tonnes: number
  /** Same period a year earlier, tonnes, as printed. */
  previous: number
  /** Percentage change as printed. */
  growth: number
}

export interface MajorPort {
  id: string
  name: string
  /** Older or common name, where an official source gives one. */
  aka?: string
  /** Row label in the ministry's cargo table. */
  tableName: string
  state: string
  stateSource: string
  stateNote?: string
  fy2526: CargoRow
  aprNov2627: CargoRow
  note?: string
}

/** Column labels of the ministry's tables, as printed. */
export const CARGO_COLUMNS = {
  fy2526: { label: 'FY 2025-26 (April-March)', mark: 'Advance estimates (A); a year earlier: provisional (P)', source: 'mopsw-cargo-mar26' },
  aprNov2627: { label: 'April-November 2026-27', mark: 'Advance estimates (A); a year earlier: provisional (P)', source: 'mopsw-cargo-nov26' },
}

/** In the order of the ministry's Table-1. */
export const MAJOR_PORTS: MajorPort[] = [
  {
    id: 'smp-kolkata',
    name: 'Syama Prasad Mookerjee Port Authority',
    aka: 'Kolkata Dock System and Haldia Dock Complex',
    tableName: 'SMP Kolkata (KDS + HDC)',
    state: 'West Bengal',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 70697660, previous: 63950884, growth: 10.55 },
    aprNov2627: { tonnes: 47025091, previous: 44607491, growth: 5.42 },
  },
  {
    id: 'paradip',
    name: 'Paradip Port Authority',
    tableName: 'Paradip',
    state: 'Odisha',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 156450830, previous: 150408490, growth: 4.02 },
    aprNov2627: { tonnes: 100502208, previous: 101754427, growth: -1.23 },
  },
  {
    id: 'visakhapatnam',
    name: 'Visakhapatnam Port Authority',
    tableName: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 91166346, previous: 82623000, growth: 10.34 },
    aprNov2627: { tonnes: 62171031, previous: 58244306, growth: 6.74 },
  },
  {
    id: 'kamarajar',
    name: 'Kamarajar Port Limited',
    aka: 'Ennore',
    tableName: 'Kamarajar',
    state: 'Tamil Nadu',
    stateSource: 'pib-kamarajar-nov26',
    stateNote: 'PIB describes it as located about 24 km north of Chennai, serving Tamil Nadu’s industrial hinterland.',
    fy2526: { tonnes: 49080525, previous: 48407000, growth: 1.39 },
    aprNov2627: { tonnes: 34819265, previous: 31958611, growth: 8.95 },
  },
  {
    id: 'chennai',
    name: 'Chennai Port Authority',
    tableName: 'Chennai',
    state: 'Tamil Nadu',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 57902975, previous: 54961512, growth: 5.35 },
    aprNov2627: { tonnes: 38459527, previous: 38434289, growth: 0.07 },
  },
  {
    id: 'voc',
    name: 'V.O. Chidambaranar Port Authority',
    aka: 'Thoothukudi (Tuticorin)',
    tableName: 'V.O.C.',
    state: 'Tamil Nadu',
    stateSource: 'pib-voc-2011',
    stateNote: 'PIB’s 2011 renaming release calls Tuticorin Port an engine for the economic growth of South Tamil Nadu.',
    fy2526: { tonnes: 43210136, previous: 41724349, growth: 3.56 },
    aprNov2627: { tonnes: 29830194, previous: 28215289, growth: 5.72 },
  },
  {
    id: 'cochin',
    name: 'Cochin Port Authority',
    tableName: 'Cochin',
    state: 'Kerala',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 38062547, previous: 37745444, growth: 0.84 },
    aprNov2627: { tonnes: 25336490, previous: 25319938, growth: 0.07 },
  },
  {
    id: 'new-mangalore',
    name: 'New Mangalore Port Authority',
    tableName: 'New Mangalore',
    state: 'Karnataka',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 50049129, previous: 46014422, growth: 8.77 },
    aprNov2627: { tonnes: 32654360, previous: 31347497, growth: 4.17 },
  },
  {
    id: 'mormugao',
    name: 'Mormugao Port Authority',
    tableName: 'Mormugao',
    state: 'Goa',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 20837353, previous: 18126000, growth: 14.96 },
    aprNov2627: { tonnes: 12803262, previous: 13017858, growth: -1.65 },
    note: 'PIB’s 5 Apr 2026 release gives Mormugao’s FY 2025-26 growth as 15.91%; the ministry’s advance-estimate table prints 14.96%.',
  },
  {
    id: 'mumbai',
    name: 'Mumbai Port Authority',
    tableName: 'Mumbai',
    state: 'Maharashtra',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 75147516, previous: 68625000, growth: 9.5 },
    aprNov2627: { tonnes: 51723919, previous: 49429565, growth: 4.64 },
  },
  {
    id: 'jnpa',
    name: 'Jawaharlal Nehru Port Authority',
    aka: 'JNPA',
    tableName: 'JNPA',
    state: 'Maharashtra',
    stateSource: 'pib-maharashtra-aug26',
    fy2526: { tonnes: 102007881, previous: 92115130, growth: 10.74 },
    aprNov2627: { tonnes: 76441128, previous: 66471161, growth: 15.0 },
  },
  {
    id: 'deendayal',
    name: 'Deendayal Port Authority',
    aka: 'Kandla',
    tableName: 'Deendayal',
    state: 'Gujarat',
    stateSource: 'pib-ports-ap-feb26',
    fy2526: { tonnes: 160114297, previous: 150157000, growth: 6.63 },
    aprNov2627: { tonnes: 138390046, previous: 102400881, growth: 35.15 },
  },
]

/** Totals printed in the ministry's tables (not added up here). */
export const CARGO_TOTALS = {
  fy2526: { tonnes: 914727195, previous: 854858231, growth: 7.0 } satisfies CargoRow,
  aprNov2627: { tonnes: 650156521, previous: 591201313, growth: 9.97 } satisfies CargoRow,
}

export const PORT_HEADLINES: Figure[] = [
  {
    value: '915.17 million tonnes',
    label: 'Cargo handled by the Major Ports, FY 2025-26, against an annual target of 904 MT; growth 7.06%',
    asOn: 'FY 2025-26',
    source: 'pib-cargo-fy26',
    note: 'Repeated in the PIB Year End Review of 22 Dec 2026.',
  },
  {
    value: '914.73 million tonnes',
    label: 'Same total in the ministry’s March 2026 cargo table, marked as advance estimates; growth 7.00%',
    asOn: 'April-March 2025-26 (advance estimates)',
    source: 'mopsw-cargo-mar26',
    note: 'Two official totals for the same year. Both are shown; the port-wise table below is the ministry’s.',
  },
  {
    value: '2,818 MT',
    label: 'Overall port capacity, all ports (major and non-major)',
    asOn: 'FY 2025-26',
    source: 'pib-yer-2026',
  },
  {
    value: '1,668 MT',
    label: 'Total cargo handled, all ports (major and non-major)',
    asOn: 'FY 2025-26',
    source: 'pib-yer-2026',
  },
  {
    value: '1728.4 million tonnes',
    label: 'Capacity of the Major Ports',
    asOn: '2025-26',
    source: 'pib-capacity-jul26',
  },
  {
    value: '1090.53 million tonnes',
    label: 'Capacity of the non-major ports (marked provisional)',
    asOn: '2025-26',
    source: 'pib-capacity-jul26',
  },
]

export interface ComingProject {
  id: string
  name: string
  where: string
  /** Project id on the Bharat Build tracker, when it is tracked. */
  projectId?: string
  facts: Figure[]
  /** Where two official sources disagree, in plain words. */
  conflict?: string
}

export const COMING_NEXT: ComingProject[] = [
  {
    id: 'vadhavan',
    name: 'Vadhavan Port',
    where: 'Palghar, Maharashtra',
    projectId: 'vadhavan-port',
    facts: [
      { value: 'Approved by the Union Cabinet', label: 'All-weather greenfield deep-draft Major Port', asOn: '19 Jun 2024', source: 'pib-vadhavan-cabinet' },
      { value: 'Rs.76,220 crore', label: 'Total project cost, including land acquisition (the release headline says Rs 76,200 crore)', asOn: '19 Jun 2024', source: 'pib-vadhavan-cabinet' },
      { value: '298 million metric tonnes per annum', label: 'Cumulative capacity, including around 23.2 million TEUs of container capacity', asOn: '19 Jun 2024', source: 'pib-vadhavan-cabinet' },
      {
        value: 'Works commenced',
        label: 'Near-shore reclamation, breakwater and road-connectivity works; offshore reclamation award by Feb 2027; first berth launch Mar 2029 (target)',
        asOn: '22 Dec 2026',
        source: 'pib-yer-2026',
      },
    ],
    conflict:
      'Capacity is worded differently in official releases: about 23.2 million TEUs (Cabinet, 2024) and “23 million containers” with a cost of ₹76,200 crore (Year End Review, 2026). A Vadhvan Port Project Ltd release on the JNPA website (linked in the credits) gives another TEU figure.',
  },
  {
    id: 'galathea-bay',
    name: 'Galathea Bay International Container Transshipment Port',
    where: 'Great Nicobar, Andaman and Nicobar Islands',
    facts: [
      { value: '20.4 million TEUs', label: 'Total capacity, at an estimated cost of Rs. 99,000 cr.', asOn: 'Annual Report 2025-26', source: 'mopsw-ar-2526' },
      { value: '14.2 million TEU', label: 'Capacity of the transhipment terminal, as stated by PIB', asOn: '1 May 2026', source: 'pib-nicobar-may26' },
      { value: 'Proposal forwarded to the Department of Economic Affairs', label: 'For the PPP appraisal stage', asOn: '31 Dec 2025', source: 'mopsw-ar-2526' },
    ],
    conflict: 'Two capacities in official documents: 20.4 million TEUs (ministry Annual Report, total capacity) and 14.2 million TEU (PIB, May 2026). Both are shown.',
  },
  {
    id: 'tuna-tekra-container',
    name: 'Tuna-Tekra container terminal',
    where: 'Deendayal Port, Kandla, Gujarat',
    facts: [{ value: '62.20% physical progress', label: 'Completion stated as Sep 2027', asOn: '22 Dec 2026', source: 'pib-yer-2026' }],
  },
  {
    id: 'tuna-tekra-multipurpose',
    name: 'Tuna-Tekra multi-purpose cargo terminal',
    where: 'Deendayal Port, Kandla, Gujarat',
    facts: [
      { value: '30-year concession agreement signed', label: 'Estimated investment Rs. 2,276.06 crore; adds 18.33 MMTPA; commercial operations expected to commence by 2031', asOn: '28 Dec 2026', source: 'pib-tuna-mpt-dec26' },
      { value: 'Berth awarded Oct 2026', label: 'Completion stated as 2029', asOn: '22 Dec 2026', source: 'pib-yer-2026' },
    ],
    conflict: 'Two dates: the Year End Review (22 Dec 2026) says completion 2029; the release of 28 Dec 2026 says commercial operations by 2031. Both are shown.',
  },
  {
    id: 'paradip-western-dock',
    name: 'Paradip Western Dock',
    where: 'Paradip Port, Odisha',
    facts: [
      { value: '₹3,000 crore · 25 MT', label: 'Cost and capacity', asOn: '22 Dec 2026', source: 'pib-yer-2026' },
      { value: 'First 12 MT completed Oct 2026', label: 'Remaining 13 MT scheduled for June 2027', asOn: '22 Dec 2026', source: 'pib-yer-2026' },
    ],
  },
  {
    id: 'kamarajar-ct2',
    name: 'Kamarajar Port second container terminal',
    where: 'Kamarajar Port (Ennore), Tamil Nadu',
    facts: [
      { value: 'Approved on 25 November 2026', label: 'PPP project, to be implemented in two phases', asOn: '28 Nov 2026', source: 'pib-kamarajar-nov26' },
      { value: 'Cabinet approved in Nov 2026', label: 'Under PPP model: 900-metre terminal, two phases', asOn: '22 Dec 2026', source: 'pib-yer-2026' },
      { value: '₹4,288.26 crore · 2 million TEUs', label: 'Estimated PPP project cost including GST, and annual capacity added on completion', asOn: '28 Nov 2026', source: 'pib-kamarajar-nov26' },
    ],
  },
]

export const WATERWAY_FIGURES: Figure[] = [
  { value: '111', label: 'National Waterways declared, total length 20,187 km, across 23 States and 4 Union Territories', asOn: '27 Apr 2026', source: 'pib-iwt-apr26', note: 'Same figures in the PIB backgrounder of 16 Oct 2026.' },
  { value: '32', label: 'National Waterways operational, spanning 5,155 km', asOn: 'As of March 2026', source: 'pib-iwt-apr26', note: 'The Year End Review says operational National Waterways went from three (FY 2013-14) to 32.' },
  { value: '218 million tonnes', label: 'Cargo on national waterways (18 million tonnes in FY 2013-14)', asOn: 'FY 2025-26', source: 'pib-yer-2026' },
  { value: '10.5 crore', label: 'Passenger traffic on National Waterways', asOn: 'FY 2025-26', source: 'pib-yer-2026' },
]

export interface Waterway {
  code: string
  name: string
  stretch: string
  /** Length as printed, or undefined when not published in the sources read. */
  length?: string
  source: string
  note?: string
}

export const WATERWAYS: Waterway[] = [
  {
    code: 'NW-1',
    name: 'Ganga-Bhagirathi-Hooghly river system',
    stretch: 'Allahabad to Haldia',
    length: '1620 km',
    source: 'mopsw-iwt-2019',
    note: 'PIB’s April 2026 backgrounder refers to “a 1,390 km stretch from Varanasi to Haldia”.',
  },
  {
    code: 'NW-2',
    name: 'Brahmaputra',
    stretch: 'Dhubri to Sadiya, Assam',
    length: '891 kilometres (navigable length)',
    source: 'pib-nw-oct26',
    note: 'Cargo rose from 0.90 million metric tonnes (FY 2024-25) to 1.29 million metric tonnes (FY 2025-26), per the same backgrounder.',
  },
  { code: 'NW-3', name: 'West Coast Canal', stretch: 'Kottapuram to Kollam, Kerala', length: '205 km', source: 'mopsw-iwt-2019' },
  {
    code: 'NW-4',
    name: 'Krishna and Godavari system',
    stretch: 'Phase-I: Muktyala to Vijayawada on the Krishna, 82 km',
    length: '3000 km (whole waterway)',
    source: 'mopsw-iwt-2019',
  },
  { code: 'NW-16', name: 'River Barak', stretch: 'Phase-1: Silchar to Bhanga, Assam', source: 'mopsw-iwt-2019', note: 'Length not published on the pages read.' },
]

export const BUDGET_WATERWAYS = {
  para: '36(b)',
  text: 'Operationalise 20 new National Waterways over the next five years, starting with NW-5 in Odisha, to connect the mineral-rich areas of Talcher and Angul and industrial centres like Kalinga Nagar to the ports of Paradeep and Dhamra.',
  source: 'budget-speech-2627',
}

export const SAGARMALA_FIGURES: Figure[] = [
  { value: '845 projects', label: 'Taken up under the programme, estimated at ₹6.06 lakh crore', asOn: 'As of 24 Mar 2026', source: 'pib-sagarmala-apr26' },
  { value: '315 completed', label: 'Projects worth ₹1.57 lakh crore', asOn: 'As of 24 Mar 2026', source: 'pib-sagarmala-apr26' },
  { value: '210 under implementation', label: 'Projects being built', asOn: 'As of 24 Mar 2026', source: 'pib-sagarmala-apr26' },
  { value: '320 in planning', label: 'Projects at the planning stage', asOn: 'As of 24 Mar 2026', source: 'pib-sagarmala-apr26' },
  {
    value: '₹8,872.85 crore',
    label: 'Sagarmala 2.0, approved on 09 December 2026: total budgetary outlay, FY 2026-27 to FY 2035-36',
    asOn: '10 Dec 2026',
    source: 'pib-sagarmala2-dec26',
    note: 'The Year End Review of 22 Dec 2026 states the same outlay as approved in one section, and in another describes Sagarmala 2.0 as at Cabinet-note stage. The 10 Dec 2026 factsheet gives the approval date.',
  },
]
