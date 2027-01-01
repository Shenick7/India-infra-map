/**
 * "Bijli aur paani" (power and water): what runs today and what is being built.
 *
 * Rules, same as the rest of Bharat Build:
 * - Figures are copied exactly as an official release prints them, with the date the release gives.
 *   Nothing is added up, estimated or rounded here. Where a figure is not published, the page says so.
 * - PIB releases (pib.gov.in, static.pib.gov.in) may be reproduced with credit, so figures come from them.
 * - Sources whose terms bar copying or are unknown (sansad.in, NTPC, NHPC, THDC, BBMB, CEA) are linked,
 *   not copied, except the one Lok Sabha figure named in `SOLAR_PARKS.cumulativeLink`, which is quoted with credit.
 * - Targets are what a release states. They are not promises.
 *
 * Checked on `POWER_CHECKED_ON`. To update: read the newest PIB year-end reviews of the Ministries of
 * Power, New and Renewable Energy and Jal Shakti, change the figures and dates below, and run `npm test`.
 */

export const POWER_CHECKED_ON = '2027-01-01'

export type Reuse = 'pib' | 'link-only'

export interface PowerSource {
  id: string
  publisher: string
  title: string
  /** Date posted, YYYY-MM-DD. */
  published: string
  url: string
  reuse: Reuse
  /** True when the page carries no date; `published` is then the day it was read. */
  undated?: boolean
}

export const POWER_SOURCES: PowerSource[] = [
  {
    id: 'pib-energy-security',
    publisher: 'PIB (Ministry of Power)',
    title: 'Strengthening India’s Energy Security through Infrastructure and Innovation',
    published: '2026-12-29',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2356340&reg=48&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-mnre-yer',
    publisher: 'PIB (Ministry of New and Renewable Energy)',
    title: 'Year-End Review 2026: Ministry of New and Renewable Energy',
    published: '2026-12-25',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355165&reg=48&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-mop-yer',
    publisher: 'PIB (Ministry of Power)',
    title: 'Year End Review, 2026 - Ministry of Power',
    published: '2026-12-21',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352234&reg=3&lang=1',
    reuse: 'pib',
  },
  {
    id: 'pib-nhpc',
    publisher: 'PIB (Ministry of Power)',
    title: 'Eight Projects with 8514 MW Capacity Under Construction by NHPC',
    published: '2025-12-11',
    url: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2202455&reg=3&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-nuclear',
    publisher: 'PIB (Department of Atomic Energy)',
    title: 'Parliament Question: Expansion of Nuclear Power Generation Capacity',
    published: '2026-03-19',
    url: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2242538&reg=3&lang=1',
    reuse: 'pib',
  },
  {
    id: 'pib-solar-backgrounder',
    publisher: 'PIB backgrounder',
    title: 'India’s Solar Growth Enters a New Era',
    published: '2026-11-17',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/nov/doc_10505_20261117_09330401.pdf',
    reuse: 'pib',
  },
  {
    id: 'pib-pavagada',
    publisher: 'PIB Bengaluru',
    title: 'G20 Delegates visit Pavagada Solar Park, Karnataka',
    published: '2023-02-07',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1897146&reg=48&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-rewa',
    publisher: 'PIB',
    title: 'PM to dedicate to the nation the 750 MW Rewa Solar Project',
    published: '2020-07-09',
    url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1637549',
    reuse: 'pib',
  },
  {
    id: 'pib-khavda',
    publisher: 'PIB Ahmedabad',
    title: 'Gujarat Circle opens new post office at world’s largest renewable energy hub, with exclusive PIN code 370246',
    published: '2026-06-22',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2276778&reg=48&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-dam-rehab',
    publisher: 'PIB backgrounder',
    title: 'Dam Rehabilitation: Strengthening Infrastructure through Policy and Technology',
    published: '2026-05-15',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/may/doc2026515870801.pdf',
    reuse: 'pib',
  },
  {
    id: 'pib-reservoir',
    publisher: 'PIB (Ministry of Jal Shakti)',
    title: 'Reservoir Storage Monitoring System',
    published: '2025-12-04',
    url: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2198929&reg=3&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-old-dams',
    publisher: 'PIB (Ministry of Jal Shakti)',
    title: 'Status and Safety of Old Dams',
    published: '2026-01-29',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2220215&reg=48&lang=2',
    reuse: 'pib',
  },
  {
    id: 'pib-polavaram',
    publisher: 'PIB (Ministry of Jal Shakti)',
    title: 'Polavaram National Irrigation Project',
    published: '2026-12-24',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2354623&reg=3&lang=1',
    reuse: 'pib',
  },
  {
    id: 'pib-ilr',
    publisher: 'PIB (Ministry of Jal Shakti)',
    title: 'Status of National Rivers Interlinking Programme',
    published: '2026-08-10',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2297168&reg=48&lang=2',
    reuse: 'pib',
  },
  {
    id: 'cea-installed',
    publisher: 'Central Electricity Authority',
    title: 'Installed capacity of the country, monthly report (newest one read for this page: as on 30.06.2026)',
    published: '2026-06-30',
    url: 'https://cea.nic.in/wp-content/uploads/installed/2026/06/Website_June.pdf',
    reuse: 'link-only',
  },
  {
    id: 'mop-ls-783',
    publisher: 'Ministry of Power',
    title: 'Lok Sabha Unstarred Questions answered on 23.07.2026 (including Q.783 on capacity under construction)',
    published: '2026-07-23',
    url: 'https://www.powermin.gov.in/static/uploads/2026/07/735ba31759c7c287608c26d5cafeca0c.pdf',
    reuse: 'link-only',
  },
  {
    id: 'ls-sq-58',
    publisher: 'Lok Sabha (MNRE answer)',
    title: 'Starred Question 58, Growth in Solar Capacity, answered 22.07.2026',
    published: '2026-07-22',
    url: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AS58_wPVCHK.pdf',
    reuse: 'link-only',
  },
  {
    id: 'thdc-filing',
    publisher: 'THDC India Ltd',
    title: 'Stock exchange filing of 17.09.2026 (annual report)',
    published: '2026-09-17',
    url: 'https://thdc.co.in/sites/default/files/2026-09/1_17_09_2026.pdf',
    reuse: 'link-only',
  },
  {
    id: 'bbmb-bhakra',
    publisher: 'Bhakra Beas Management Board',
    title: 'Bhakra Dam',
    published: '2026-12-31',
    url: 'https://bbmb.gov.in/bhakra.htm',
    reuse: 'link-only',
    undated: true,
  },
]

/** A figure exactly as the source prints it. */
export interface PrintedFigure {
  label: string
  hi?: string
  /** As printed, e.g. "180.54". */
  value: string
  unit: string
  /** The "as on" the source gives, in words, e.g. "30.11.2026" or "November 2026". */
  asOn: string
  source: string
  note?: string
}

/** Headline: the latest all-India total. */
export const POWER_TOTAL: PrintedFigure = {
  label: 'Total installed power capacity',
  hi: 'Kul bijli kshamta',
  value: '569.35',
  unit: 'GW',
  asOn: 'November 2026',
  source: 'pib-energy-security',
}

export const NON_FOSSIL_SHARE: PrintedFigure = {
  label: 'From non-fossil sources',
  hi: 'Saaf urja',
  value: '318.48',
  unit: 'GW (55.9%)',
  asOn: 'November 2026',
  source: 'pib-energy-security',
}

/** An earlier total from another PIB release, kept visible rather than dropped. */
export const POWER_TOTAL_EARLIER: PrintedFigure = {
  label: 'Total installed capacity, earlier figure',
  value: '563.113',
  unit: 'GW',
  asOn: '31 October 2026',
  source: 'pib-mop-yer',
}

/** MNRE table "Sector-wise Achievement as on 30/11/2026", Installed capacity (GW) column. */
export const INSTALLED_SPLIT: PrintedFigure[] = [
  { label: 'Solar', hi: 'Saur', value: '180.54', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Wind', hi: 'Pawan', value: '59.77', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Large hydro', hi: 'Bade jal vidyut', value: '52.31', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Bio energy', value: '11.89', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Nuclear', hi: 'Parmanu', value: '8.78', unit: 'GW', asOn: '30.11.2026 (table date)', source: 'pib-mnre-yer' },
  { label: 'Small hydro', value: '5.19', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Total renewable energy', value: '309.70', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer', note: 'Includes large hydro, as the table counts it' },
  { label: 'Total non-fossil', value: '318.48', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer', note: 'Renewable energy plus nuclear' },
]

/** MNRE table, Under Implementation (GW) column. */
export const UNDER_IMPLEMENTATION: PrintedFigure[] = [
  { label: 'Solar', value: '51.44', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Large hydro', value: '29.84', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Wind', value: '8.86', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Nuclear', value: '8.00', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Small hydro', value: '0.42', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Total renewable energy', value: '162.21', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
  { label: 'Total non-fossil', value: '170.21', unit: 'GW', asOn: '30.11.2026', source: 'pib-mnre-yer' },
]

/** Other "being built" totals stated in PIB releases. */
export const BEING_BUILT: PrintedFigure[] = [
  {
    label: 'Thermal capacity under construction',
    hi: 'Thermal, ban raha',
    value: '56.625',
    unit: 'GW',
    asOn: '“Presently”, no date given',
    source: 'pib-energy-security',
  },
  {
    label: 'Thermal capacity expected to be commissioned by March 2027',
    value: '4.105',
    unit: 'GW',
    asOn: 'December 2026 release',
    source: 'pib-mop-yer',
    note: 'An expectation stated by the Ministry, not a promise',
  },
  {
    label: 'Pumped storage under construction',
    hi: 'Pumped storage, ban raha',
    value: '16.8',
    unit: 'GW',
    asOn: 'December 2026 release',
    source: 'pib-energy-security',
    note: 'Part of a stated target of an additional 53.9 GW by 2031–32; 7.4 GW of pumped storage has been developed so far',
  },
]

export const NUCLEAR_TARGET: PrintedFigure = {
  label: 'Nuclear Energy Mission target',
  value: '100',
  unit: 'GW of installed capacity by 2047',
  asOn: 'Target stated in the December 2026 release',
  source: 'pib-energy-security',
}

export type PlantStatus = 'Operational' | 'Partially Open' | 'Under Construction'

export type PlantKind = 'hydro' | 'nuclear' | 'solar'

export interface Plant {
  id: string
  name: string
  kind: PlantKind
  where: string
  /** Who builds or runs it, where the source names them. */
  by?: string
  capacity: string
  status: PlantStatus
  /** What the source says today, in our own words with its figures as printed. */
  today: string
  todaySource: string
  /** A target date only where an official source states one, as printed. */
  target?: { text: string; source: string; note?: string }
  /** Ids in src/data/projects.ts, only when they exist. */
  projectIds?: string[]
}

export const PLANTS: Plant[] = [
  {
    id: 'subansiri-lower',
    name: 'Subansiri Lower hydro project',
    kind: 'hydro',
    where: 'Arunachal Pradesh',
    by: 'NHPC',
    capacity: '2000 MW',
    status: 'Partially Open',
    today: '1,250 MW of the 2,000 MW has been commissioned. The remaining 750 MW will be commissioned in a phased manner.',
    todaySource: 'pib-energy-security',
    target: { text: 'Dec-26', source: 'pib-nhpc', note: 'Anticipated commissioning in the December 2025 release; the December 2026 release gives no new date for the remaining 750 MW' },
  },
  {
    id: 'tidong',
    name: 'Tidong hydro project',
    kind: 'hydro',
    where: 'Himachal Pradesh',
    capacity: '150 MW',
    status: 'Operational',
    today: 'Commissioned, as the December 2026 release states.',
    todaySource: 'pib-energy-security',
  },
  {
    id: 'dibang',
    name: 'Dibang Multipurpose Project',
    kind: 'hydro',
    where: 'Arunachal Pradesh',
    by: 'NHPC',
    capacity: '2880 MW',
    status: 'Under Construction',
    today: 'Under construction. It is a multipurpose project, so it also appears under Paani below.',
    todaySource: 'pib-nhpc',
    target: { text: 'Feb-32', source: 'pib-nhpc', note: 'Anticipated commissioning' },
  },
  {
    id: 'teesta-vi',
    name: 'Teesta-VI hydro project',
    kind: 'hydro',
    where: 'Sikkim',
    by: 'NHPC',
    capacity: '500 MW',
    status: 'Under Construction',
    today: 'Under construction.',
    todaySource: 'pib-nhpc',
    target: { text: 'Sept-29', source: 'pib-nhpc', note: 'Anticipated commissioning' },
  },
  {
    id: 'pakal-dul',
    name: 'Pakal Dul hydro project',
    kind: 'hydro',
    where: 'Jammu & Kashmir',
    by: 'CVPPL (NHPC joint venture)',
    capacity: '1000 MW',
    status: 'Under Construction',
    today: 'Under construction, as of the December 2025 release. No newer PIB status was found.',
    todaySource: 'pib-nhpc',
    target: { text: 'Dec-26', source: 'pib-nhpc', note: 'Anticipated commissioning as of December 2025. That month has now passed and no newer official date was found' },
  },
  {
    id: 'kiru',
    name: 'Kiru hydro project',
    kind: 'hydro',
    where: 'Jammu & Kashmir',
    by: 'CVPPL (NHPC joint venture)',
    capacity: '624 MW',
    status: 'Under Construction',
    today: 'Under construction, as of the December 2025 release. No newer PIB status was found.',
    todaySource: 'pib-nhpc',
    target: { text: 'Dec-26', source: 'pib-nhpc', note: 'Anticipated commissioning as of December 2025. That month has now passed and no newer official date was found' },
  },
  {
    id: 'kwar',
    name: 'Kwar hydro project',
    kind: 'hydro',
    where: 'Jammu & Kashmir',
    by: 'CVPPL (NHPC joint venture)',
    capacity: '540 MW',
    status: 'Under Construction',
    today: 'Under construction.',
    todaySource: 'pib-nhpc',
    target: { text: 'Mar-28', source: 'pib-nhpc', note: 'Anticipated commissioning' },
  },
  {
    id: 'ratle',
    name: 'Ratle hydro project',
    kind: 'hydro',
    where: 'Jammu & Kashmir',
    by: 'RHPCL (NHPC joint venture)',
    capacity: '850 MW',
    status: 'Under Construction',
    today: 'Under construction.',
    todaySource: 'pib-nhpc',
    target: { text: 'Nov-28', source: 'pib-nhpc', note: 'Anticipated commissioning' },
  },
  {
    id: 'rapp-8',
    name: 'RAPP-8',
    kind: 'nuclear',
    where: 'Rajasthan',
    capacity: '700 MW',
    status: 'Under Construction',
    today: 'Listed under “Under Construction / Commissioning”.',
    todaySource: 'pib-nuclear',
  },
  {
    id: 'kknpp-3-4',
    name: 'Kudankulam units 3 and 4 (KKNPP-3&4)',
    kind: 'nuclear',
    where: 'Kudankulam, Tamil Nadu',
    capacity: '2 X 1000 MW',
    status: 'Under Construction',
    today: 'Listed under “Under Construction / Commissioning”.',
    todaySource: 'pib-nuclear',
  },
  {
    id: 'kknpp-5-6',
    name: 'Kudankulam units 5 and 6 (KKNPP-5&6)',
    kind: 'nuclear',
    where: 'Kudankulam, Tamil Nadu',
    capacity: '2 X 1000 MW',
    status: 'Under Construction',
    today: 'Listed under “Under Construction / Commissioning”.',
    todaySource: 'pib-nuclear',
  },
  {
    id: 'ghavp-1-2',
    name: 'Gorakhpur units 1 and 2 (GHAVP-1&2)',
    kind: 'nuclear',
    where: 'Gorakhpur, Haryana',
    capacity: '2 X 700 MW',
    status: 'Under Construction',
    today: 'Listed under “Under Construction / Commissioning”.',
    todaySource: 'pib-nuclear',
  },
  {
    id: 'kaiga-5-6',
    name: 'Kaiga units 5 and 6',
    kind: 'nuclear',
    where: 'Kaiga, Karnataka',
    capacity: '2 X 700 MW',
    status: 'Under Construction',
    today: 'Listed under “Under Construction / Commissioning”.',
    todaySource: 'pib-nuclear',
  },
  {
    id: 'pfbr',
    name: 'Prototype Fast Breeder Reactor (PFBR)',
    kind: 'nuclear',
    where: 'Kalpakkam, Tamil Nadu',
    capacity: '500 MWe',
    status: 'Under Construction',
    today: 'Attained first criticality on 6 April 2026. First criticality is a step in commissioning, not the start of commercial power.',
    todaySource: 'pib-energy-security',
  },
  {
    id: 'bhadla',
    name: 'Bhadla Solar Park',
    kind: 'solar',
    where: 'Rajasthan',
    capacity: '2,245 MW',
    status: 'Operational',
    today: 'Installed capacity of 2,245 MW across nearly 5,700 hectares. Built in phases under the Solar Parks Scheme from 2015 and completed by 2020.',
    todaySource: 'pib-solar-backgrounder',
  },
  {
    id: 'pavagada',
    name: 'Pavagada Solar Park',
    kind: 'solar',
    where: 'Karnataka',
    capacity: '2050 MW',
    status: 'Operational',
    today: 'Became operational in December 2019. Spread over approximately 12,937 acres. (Release of February 2023.)',
    todaySource: 'pib-pavagada',
  },
  {
    id: 'rewa',
    name: 'Rewa Ultra Mega Solar project',
    kind: 'solar',
    where: 'Madhya Pradesh',
    capacity: '750 MW',
    status: 'Operational',
    today: 'Three units of 250 MW each, inside a solar park of 1500 hectare. The release of 9 July 2020 announced its dedication to the nation on 10 July 2020.',
    todaySource: 'pib-rewa',
  },
  {
    id: 'khavda',
    name: 'Khavda Hybrid Renewable Energy Park',
    kind: 'solar',
    where: 'Gujarat',
    capacity: '30 GW planned',
    status: 'Under Construction',
    today: 'Slated to be the largest of its kind globally, generating 30 GW of clean energy. Capacity already running: not published in this release.',
    todaySource: 'pib-khavda',
  },
]

export const KIND_LABEL: Record<PlantKind, { hi: string; en: string }> = {
  hydro: { hi: 'Jal vidyut', en: 'Hydro' },
  nuclear: { hi: 'Parmanu', en: 'Nuclear' },
  solar: { hi: 'Saur park', en: 'Solar and renewable parks' },
}

/** Links without copied figures, for sources whose reuse terms bar copying or are unknown. */
export const LINK_ONLY_NOTES: { text: string; source: string }[] = [
  {
    text: 'Hydro, nuclear, pumped storage and battery storage capacity under construction, as answered in Parliament in July 2026. Parliament’s terms need permission to reproduce, so read the figures there.',
    source: 'mop-ls-783',
  },
  {
    text: 'Tehri pumped storage plant, Uttarakhand: THDC’s own filing reports it fully commissioned in April 2026. THDC’s reuse terms were not checked, so no figures are copied.',
    source: 'thdc-filing',
  },
]

export const SOLAR_PARKS = {
  sanctioned: { parks: '56', mw: '39,461', asOn: 'October 2026', source: 'pib-solar-backgrounder' },
  /** The same document's state-wise table prints this in its total row. */
  tableTotalParks: '54',
  commissioned2026: { mw: 'around 4,357', asOn: 'during 2026, up to November 2026', source: 'pib-mnre-yer' },
  /** Lok Sabha figure, quoted with credit and a link; the answer itself stays on sansad.in. */
  cumulativeLink: { mw: '18,919', asOn: 'answer dated 22.07.2026', source: 'ls-sq-58' },
}

export const DAMS = {
  register: 'National Register of Specified Dams 2025',
  specified: { value: '6628', asOn: 'May 2026 backgrounder', source: 'pib-dam-rehab' },
  operational: { value: '6,545', asOn: 'May 2026 backgrounder', source: 'pib-dam-rehab' },
  underConstruction: { value: '83', asOn: 'May 2026 backgrounder', source: 'pib-dam-rehab' },
  liveStorage: { value: '253.95', unit: 'Billion Cubic Meters', asOn: 'NRSD 2025, release of 4 Dec 2025', source: 'pib-reservoir', note: 'Live storage of the 6,545 completed and functional specified dams' },
  overFifty: { value: '1,681', asOn: 'NRSD 2025, release of 29 Jan 2026', source: 'pib-old-dams' },
}

export interface WaterProject {
  id: string
  name: string
  where: string
  status: PlantStatus
  facts: string[]
  source: string
  /** Stated in words: what the source says about a completion date. */
  target: string
  projectIds?: string[]
  link?: string
}

export const WATER_PROJECTS: WaterProject[] = [
  {
    id: 'polavaram',
    name: 'Polavaram National Irrigation Project',
    where: 'Andhra Pradesh',
    status: 'Under Construction',
    facts: [
      'Phase-I is to impound water up to +41.15 metres.',
      'Earth-cum-Rockfill (ECRF) dam: work has started and 60% is completed.',
      'Diaphragm wall in Gap-II: started 18.01.2025, completed 02.04.2026.',
      'Revised Cost Estimate for Phase-I: Rs. 30,436.95 crore (at the 2023 price level).',
      'Includes 960 MW (12 x 80 MW) of hydropower.',
    ],
    source: 'pib-polavaram',
    target: 'Not published: the December 2026 reply gives no completion date.',
  },
  {
    id: 'ken-betwa',
    name: 'Ken-Betwa Link Project',
    where: 'Madhya Pradesh and Uttar Pradesh',
    status: 'Under Construction',
    facts: [
      'The only priority link project under the National Perspective Plan that has entered the implementation stage.',
      'Estimated cost: ₹44,605 crore.',
      'Irrigation to about 11.88 lakh hectares and drinking water to about 62 lakh people.',
      '103 MW of hydropower and 27 MW of solar power.',
    ],
    source: 'pib-ilr',
    target: 'Not published: the August 2026 reply gives no target date.',
  },
  {
    id: 'dibang-water',
    name: 'Dibang Multipurpose Project',
    where: 'Arunachal Pradesh',
    status: 'Under Construction',
    facts: ['2880 MW, under construction by NHPC.'],
    source: 'pib-nhpc',
    target: 'Anticipated commissioning Feb-32 (December 2025 release).',
  },
  {
    id: 'bhakra',
    name: 'Bhakra Dam',
    where: 'Himachal Pradesh',
    status: 'Operational',
    facts: [
      'Run by the Bhakra Beas Management Board. Its details are on BBMB’s own page (linked).',
      'Named among the major dams planned for safety improvement under DRIP Phases II and III.',
    ],
    source: 'pib-dam-rehab',
    target: 'Already operational.',
    link: 'bbmb-bhakra',
  },
]
