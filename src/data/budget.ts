/**
 * Union Budget figures for infrastructure, for the "Budget 2027 special" page (/budget).
 *
 * Rules, same as the rest of Bharat Build:
 * - Every figure is copied, in ₹ crore, exactly as the Union Budget document prints it, with the
 *   document it comes from. Nothing is computed, rounded or estimated. Changes shown on the page
 *   are simple differences between two printed figures, labelled as such.
 * - Figures are net of recoveries where the Expenditure Budget demand says so (its Section A).
 * - The Budget 2027-28 column stays empty until the official documents are published and read.
 *   On Budget day: add the BE 2027-28 figure to each row from the new documents, fill
 *   BUDGET_2027.presentedOn and the speech lines, and run `npm test`.
 *
 * Reuse: indiabudget.gov.in asks that its content is not reproduced without permission and that
 * it is acknowledged when referred to. Bharat Build cites individual figures with a link to the
 * exact document, and does not copy or frame the documents themselves.
 */

export type BudgetColumn = 'a2425' | 'be2526' | 're2526' | 'be2627' | 'be2728'

export const BUDGET_COLUMNS: { key: BudgetColumn; short: string; long: string }[] = [
  { key: 'a2425', short: 'Actual 2024-25', long: 'Actual spending, 2024-25' },
  { key: 'be2526', short: 'Budget 2025-26', long: 'Budget Estimate, 2025-26' },
  { key: 're2526', short: 'Revised 2025-26', long: 'Revised Estimate, 2025-26' },
  { key: 'be2627', short: 'Budget 2026-27', long: 'Budget Estimate, 2026-27' },
  { key: 'be2728', short: 'Budget 2027-28', long: 'Budget Estimate, 2027-28 (fills on Budget day)' },
]

export type Figures = Partial<Record<BudgetColumn, number>>

export interface BudgetDoc {
  id: string
  title: string
  url: string
  /** Budget year the document belongs to. */
  year: string
}

export const BUDGET_DOCS: BudgetDoc[] = [
  { id: 'bag', title: 'Budget at a Glance 2026-27', url: 'https://www.indiabudget.gov.in/doc/Budget_at_Glance/budget_at_a_glance.pdf', year: '2026-27' },
  { id: 'sumsbe', title: 'Expenditure Budget 2026-27: Ministry-wise summary of budget provisions', url: 'https://www.indiabudget.gov.in/doc/eb/sumsbe.pdf', year: '2026-27' },
  { id: 'd8', title: 'Expenditure Budget 2026-27, Demand No. 8 (Civil Aviation)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe8.pdf', year: '2026-27' },
  { id: 'd60', title: 'Expenditure Budget 2026-27, Demand No. 60 (Housing and Urban Affairs)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe60.pdf', year: '2026-27' },
  { id: 'd62', title: 'Expenditure Budget 2026-27, Demand No. 62 (Water Resources)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe62.pdf', year: '2026-27' },
  { id: 'd63', title: 'Expenditure Budget 2026-27, Demand No. 63 (Drinking Water and Sanitation)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe63.pdf', year: '2026-27' },
  { id: 'd71', title: 'Expenditure Budget 2026-27, Demand No. 71 (New and Renewable Energy)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe71.pdf', year: '2026-27' },
  { id: 'd78', title: 'Expenditure Budget 2026-27, Demand No. 78 (Ports, Shipping and Waterways)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe78.pdf', year: '2026-27' },
  { id: 'd79', title: 'Expenditure Budget 2026-27, Demand No. 79 (Power)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe79.pdf', year: '2026-27' },
  { id: 'd85', title: 'Expenditure Budget 2026-27, Demand No. 85 (Railways)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe85.pdf', year: '2026-27' },
  { id: 'd86', title: 'Expenditure Budget 2026-27, Demand No. 86 (Road Transport and Highways)', url: 'https://www.indiabudget.gov.in/doc/eb/sbe86.pdf', year: '2026-27' },
  { id: 'speech', title: 'Budget Speech 2026-27, 1 February 2026', url: 'https://www.indiabudget.gov.in/doc/Budget_Speech.pdf', year: '2026-27' },
]

export interface GovTotal {
  id: string
  label: string
  hi: string
  values: Figures
  doc: string
  note: string
}

/** Whole-government totals (Budget at a Glance 2026-27, page 1). */
export const GOV_TOTALS: GovTotal[] = [
  {
    id: 'total',
    label: 'Total spending',
    hi: 'Kul kharch',
    values: { a2425: 4652867, be2526: 5065345, re2526: 4964842, be2627: 5347315 },
    doc: 'bag',
    note: 'Row 9, Total Expenditure.',
  },
  {
    id: 'capital',
    label: 'Capital spending',
    hi: 'Poonji kharch',
    values: { a2425: 1051953, be2526: 1121090, re2526: 1095755, be2627: 1221821 },
    doc: 'bag',
    note: 'Row 13, On Capital Account: money spent on building assets such as roads, rail and metro.',
  },
  {
    id: 'effective-capital',
    label: 'Effective capital spending',
    hi: 'Prabhavi poonji kharch',
    values: { a2425: 1324609, be2526: 1548282, re2526: 1403906, be2627: 1714523 },
    doc: 'bag',
    note: 'Row 14: capital spending plus grants given to states and others for creating assets.',
  },
]

export type Sector = 'rail' | 'roads' | 'urban' | 'aviation' | 'ports' | 'power' | 'water'

export const SECTOR_LABEL: Record<Sector, { en: string; hi: string }> = {
  rail: { en: 'Railways', hi: 'Rail' },
  roads: { en: 'Roads and highways', hi: 'Sadak' },
  urban: { en: 'Cities and metro', hi: 'Shahar aur metro' },
  aviation: { en: 'Airports and flying', hi: 'Hawai adde' },
  ports: { en: 'Ports and waterways', hi: 'Bandargah aur jalmarg' },
  power: { en: 'Power and clean energy', hi: 'Bijli' },
  water: { en: 'Water and dams', hi: 'Paani' },
}

export interface MinistryRow {
  id: string
  name: string
  demand: number
  sector: Sector
  /** Grand total of the demand (net). */
  total: Figures
  /** Capital section of the demand (net). */
  capital: Figures
  doc: string
}

/**
 * Ministry-wise totals, net, from each Expenditure Budget demand. The Budget 2026-27 figures were
 * also checked against the ministry-wise summary (sumsbe.pdf), which prints the same numbers.
 */
export const MINISTRIES: MinistryRow[] = [
  {
    id: 'railways',
    name: 'Ministry of Railways',
    demand: 85,
    sector: 'rail',
    total: { a2425: 255263.01, be2526: 255445.18, re2526: 255466.32, be2627: 281377.32 },
    capital: { a2425: 251946.56, be2526: 252000.0, re2526: 252000.0, be2627: 277830.0 },
    doc: 'd85',
  },
  {
    id: 'morth',
    name: 'Ministry of Road Transport and Highways',
    demand: 86,
    sector: 'roads',
    total: { a2425: 299460.35, be2526: 287333.16, re2526: 287141.87, be2627: 309875.3 },
    capital: { a2425: 285344.4, be2526: 272241.15, re2526: 272051.46, be2627: 294167.45 },
    doc: 'd86',
  },
  {
    id: 'mohua',
    name: 'Ministry of Housing and Urban Affairs',
    demand: 60,
    sector: 'urban',
    total: { a2425: 53255.15, be2526: 96777.0, re2526: 57203.78, be2627: 85522.39 },
    capital: { a2425: 31622.77, be2526: 37623.38, re2526: 32977.85, be2627: 34808.07 },
    doc: 'd60',
  },
  {
    id: 'civil-aviation',
    name: 'Ministry of Civil Aviation',
    demand: 8,
    sector: 'aviation',
    total: { a2425: 2600.63, be2526: 2400.31, re2526: 2055.49, be2627: 2102.87 },
    capital: { a2425: 97.12, be2526: 70.0, re2526: 41.01, be2627: 45.0 },
    doc: 'd8',
  },
  {
    id: 'mopsw',
    name: 'Ministry of Ports, Shipping and Waterways',
    demand: 78,
    sector: 'ports',
    total: { a2425: 2837.58, be2526: 3470.58, re2526: 2899.11, be2627: 5164.8 },
    capital: { a2425: 1339.41, be2526: 1761.35, re2526: 1198.98, be2627: 1199.92 },
    doc: 'd78',
  },
  {
    id: 'power',
    name: 'Ministry of Power',
    demand: 79,
    sector: 'power',
    total: { a2425: 19713.78, be2526: 21847.0, re2526: 21587.66, be2627: 29996.85 },
    capital: { a2425: 1122.46, be2526: 658.41, re2526: 583.51, be2627: 361.02 },
    doc: 'd79',
  },
  {
    id: 'mnre',
    name: 'Ministry of New and Renewable Energy',
    demand: 71,
    sector: 'power',
    total: { a2425: 18626.65, be2526: 26549.38, re2526: 25301.22, be2627: 32914.67 },
    capital: { a2425: 6.39, be2526: 7.2, re2526: 2.2, be2627: 3.53 },
    doc: 'd71',
  },
  {
    id: 'dowr',
    name: 'Department of Water Resources, River Development and Ganga Rejuvenation',
    demand: 62,
    sector: 'water',
    total: { a2425: 20866.65, be2526: 25276.83, re2526: 18405.74, be2627: 19912.98 },
    capital: { a2425: 300.13, be2526: 556.34, re2526: 457.08, be2627: 475.66 },
    doc: 'd62',
  },
  {
    id: 'ddws',
    name: 'Department of Drinking Water and Sanitation',
    demand: 63,
    sector: 'water',
    total: { a2425: 25853.25, be2526: 74226.02, re2526: 23031.08, be2627: 74894.86 },
    capital: { a2425: 1.5, be2526: 1.2, re2526: 1.2, be2627: 1.2 },
    doc: 'd63',
  },
]

export interface BudgetLine {
  id: string
  /** Name as printed in the document (lightly shortened where it is a number-and-name heading). */
  name: string
  sector: Sector
  values: Figures
  doc: string
  /** What the line is, in our own words. */
  note: string
  /** Bharat Build projects this money goes to, where the document names them. */
  projectIds?: string[]
}

/** Lines that the Budget documents print by name. */
export const BUDGET_LINES: BudgetLine[] = [
  {
    id: 'nhsrcl',
    name: 'National High Speed Rail Corporation Ltd (budget support)',
    sector: 'rail',
    values: { a2425: 16000, be2526: 19000, re2526: 15500, be2627: 15000 },
    doc: 'd85',
    note: 'The company building the Mumbai–Ahmedabad bullet train. The document names the company, not the line.',
    projectIds: ['mahsr'],
  },
  {
    id: 'dfc',
    name: 'Dedicated Freight Corridor (budget support)',
    sector: 'rail',
    values: { a2425: 7899, be2526: 500, re2526: 4370.75, be2627: 500 },
    doc: 'd85',
    note: 'Budget support to the freight corridor company.',
    projectIds: ['western-dfc'],
  },
  {
    id: 'new-lines',
    name: 'New Lines (Railways)',
    sector: 'rail',
    values: { a2425: 33363, be2526: 32235, re2526: 30632, be2627: 36722 },
    doc: 'bag',
    note: 'Outlay on major schemes: building new railway lines.',
  },
  {
    id: 'doubling',
    name: 'Doubling (Railways)',
    sector: 'rail',
    values: { a2425: 32791, be2526: 32000, re2526: 29026, be2627: 37750 },
    doc: 'bag',
    note: 'Outlay on major schemes: adding a second track to busy lines.',
  },
  {
    id: 'rolling-stock',
    name: 'Rolling Stock (Railways)',
    sector: 'rail',
    values: { a2425: 47827, be2526: 45530, re2526: 50008, be2627: 52109 },
    doc: 'bag',
    note: 'Outlay on major schemes: locomotives, coaches and wagons.',
  },
  {
    id: 'nhai',
    name: 'National Highways Authority of India',
    sector: 'roads',
    values: { a2425: 168602, be2526: 170266, re2526: 170266, be2627: 187293 },
    doc: 'bag',
    note: 'Outlay on major schemes. NHAI builds most national expressways.',
  },
  {
    id: 'road-works',
    name: 'Road Works',
    sector: 'roads',
    values: { a2425: 130965, be2526: 116292, re2526: 116337, be2627: 121999 },
    doc: 'bag',
    note: 'Outlay on major schemes: highway works done by the ministry itself.',
  },
  {
    id: 'metro',
    name: 'Metro Projects (net)',
    sector: 'urban',
    values: { a2425: 24688.86, be2526: 31239.28, re2526: 27450, be2627: 28740 },
    doc: 'd60',
    note: 'All central money for metro rail in one line. The 2026-27 demand does not split it by city.',
  },
  {
    id: 'ncrtc',
    name: 'National Capital Region Transport Corporation',
    sector: 'urban',
    values: { a2425: 3855, be2526: 2918, re2526: 2000, be2627: 2200 },
    doc: 'd60',
    note: 'The Namo Bharat (Delhi–Meerut RRTS) operator. Figures from Section A of the demand.',
    projectIds: ['delhi-meerut-rrts'],
  },
  {
    id: 'rcs',
    name: 'Regional Connectivity Scheme (UDAN)',
    sector: 'aviation',
    values: { a2425: 789.31, be2526: 540, re2526: 434.5, be2627: 550 },
    doc: 'd8',
    note: 'Support for flights to smaller airports.',
  },
  {
    id: 'sagarmala',
    name: 'Sagarmala Schemes and Projects',
    sector: 'ports',
    values: { a2425: 658.29, be2526: 866, re2526: 699, be2627: 616.88 },
    doc: 'd78',
    note: 'Central support for port-led projects under Sagarmala.',
  },
  {
    id: 'iwai',
    name: 'Inland Waterways Authority of India',
    sector: 'ports',
    values: { a2425: 1203.73, be2526: 1752.31, re2526: 1206.5, be2627: 1546.5 },
    doc: 'd78',
    note: 'The body that develops national waterways.',
  },
  {
    id: 'surya-ghar',
    name: 'PM Surya Ghar Muft Bijli Yojana',
    sector: 'power',
    values: { a2425: 7818, be2526: 20000, re2526: 17000, be2627: 22000 },
    doc: 'bag',
    note: 'Rooftop solar for homes.',
  },
  {
    id: 'rdss',
    name: 'Reform Linked Distribution Scheme',
    sector: 'power',
    values: { a2425: 12973.61, be2526: 16021, re2526: 15671, be2627: 18000 },
    doc: 'd79',
    note: 'Money to improve power distribution companies.',
  },
  {
    id: 'polavaram',
    name: 'Polavaram Irrigation Project',
    sector: 'water',
    values: { a2425: 5512.4, be2526: 5936, re2526: 3017.2, be2627: 3320.39 },
    doc: 'd62',
    note: 'National project on the Godavari in Andhra Pradesh.',
  },
  {
    id: 'ken-betwa',
    name: 'Interlinking of Rivers, Ken-Betwa link (net)',
    sector: 'water',
    values: { a2425: 2000, be2526: 2400, re2526: 1808.29, be2627: 1906.07 },
    doc: 'd62',
    note: 'The first river link project under construction, in Madhya Pradesh and Uttar Pradesh.',
  },
  {
    id: 'jjm',
    name: 'Jal Jeevan Mission',
    sector: 'water',
    values: { a2425: 22612, be2526: 67000, re2526: 17000, be2627: 67670 },
    doc: 'bag',
    note: 'Tap water to rural homes. Budget at a Glance figure; the demand itself prints 22615.05 for 2024-25.',
  },
]

export interface SpeechItem {
  para: string
  sector: Sector
  text: string
}

/** Infrastructure announcements in the Budget Speech 2026-27, in our own words, by paragraph. */
export const SPEECH_2026: SpeechItem[] = [
  { para: '33', sector: 'roads', text: 'Public capital spending to go up from ₹11.2 lakh crore (Budget 2025-26) to ₹12.2 lakh crore in 2026-27.' },
  { para: '34', sector: 'roads', text: 'An Infrastructure Risk Guarantee Fund to give partial credit guarantees to lenders for infrastructure.' },
  { para: '36(a)', sector: 'rail', text: 'New Dedicated Freight Corridors from Dankuni in the east to Surat in the west.' },
  { para: '36(b)', sector: 'ports', text: '20 new National Waterways to be made operational over five years, starting with NW-5 in Odisha.' },
  { para: '37', sector: 'aviation', text: 'A Seaplane viability gap funding scheme for remote and tourist routes.' },
  {
    para: '40',
    sector: 'rail',
    text: 'Seven high-speed rail corridors as "growth connectors": Mumbai–Pune, Pune–Hyderabad, Hyderabad–Bengaluru, Hyderabad–Chennai, Chennai–Bengaluru, Delhi–Varanasi and Varanasi–Siliguri.',
  },
]

/** The next Budget. Stays empty until the official documents are out and read. */
export const BUDGET_2027 = {
  year: '2027-28',
  /** Usual date. No official schedule had been published when this was checked. */
  expectedOn: '2027-02-01',
  checkedOn: '2026-12-31',
  /** Set to the date once the Budget is presented and its documents are read. */
  presentedOn: null as string | null,
  speech: [] as SpeechItem[],
}
