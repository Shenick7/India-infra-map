/**
 * Official transit feeds used by the Transit side, and the cities and modes where no official
 * open data could be found. This file has no imports so the fetch and compile scripts in
 * scripts/transit can use it directly with Node.
 *
 * Rule: only data published by the operator or a government body, under terms that allow reuse
 * on a public site. Nothing is estimated or filled in. Where official data is missing or not
 * open, the site says so.
 */

export type TransitMode = 'metro' | 'bus' | 'suburban' | 'rapid-rail' | 'rail' | 'ferry'

export const MODE_LABEL: Record<TransitMode, string> = {
  metro: 'Metro',
  bus: 'City bus',
  suburban: 'Suburban rail',
  'rapid-rail': 'Rapid rail (RRTS)',
  rail: 'Indian Railways',
  ferry: 'Ferry / water metro',
}

export interface TransitFeedSource {
  /** Stable id, also the file name of the compiled data and the raw zip. */
  id: string
  city: string
  cityName: string
  state: string
  mode: TransitMode
  operator: string
  /** Where the operator publishes the data and its terms. */
  officialPage: string
  termsUrl: string
  /** Attribution statement the operator's terms ask for, word for word. */
  attribution: string
  /** One-line summary of what the terms allow, written from the operator's own page. */
  termsSummary: string
  /**
   * How the file is obtained. 'url': the weekly workflow downloads it. 'request': the operator
   * only gives it out after a form or sign-up that the site owner has to complete; the file is
   * then added to the transit-raw branch by hand, with where and when it came from.
   */
  fetch: { kind: 'url'; url: string } | { kind: 'request'; how: string }
}

export const TRANSIT_FEEDS: TransitFeedSource[] = [
  {
    id: 'hyderabad-metro',
    city: 'hyderabad',
    cityName: 'Hyderabad',
    state: 'Telangana',
    mode: 'metro',
    operator: 'Hyderabad Metro Rail Ltd (HMRL)',
    officialPage: 'https://hmrl.co.in/open-data/',
    termsUrl: 'https://hmrl.co.in/open-data/',
    attribution: 'Contains data provided by Hyderabad Metro Rail Ltd.',
    termsSummary:
      'Free, worldwide licence to use, reproduce, display and redistribute, for commercial and non-commercial use, with attribution. No endorsement implied; data is provided as is.',
    fetch: {
      kind: 'request',
      how: 'HMRL emails a download link after a short request form (name, email, purpose) on its open data page.',
    },
  },
  {
    id: 'hyderabad-bus',
    city: 'hyderabad',
    cityName: 'Hyderabad',
    state: 'Telangana',
    mode: 'bus',
    operator: 'Telangana State Road Transport Corporation (TGSRTC)',
    officialPage: 'https://www.tgsrtc.telangana.gov.in/open-data',
    termsUrl: 'https://www.tgsrtc.telangana.gov.in/open-data',
    attribution: 'Contains data provided by TGSRTC',
    termsSummary:
      'Free, worldwide licence to use, adapt, reproduce and redistribute, for commercial and non-commercial use, with attribution. No endorsement implied; data is provided as is.',
    fetch: {
      kind: 'request',
      how: 'TGSRTC gives a download link after a request form on its open data page.',
    },
  },
  {
    id: 'kochi-metro',
    city: 'kochi',
    cityName: 'Kochi',
    state: 'Kerala',
    mode: 'metro',
    operator: 'Kochi Metro Rail Ltd (KMRL)',
    officialPage: 'https://kochimetro.org/open-data',
    termsUrl: 'https://kochimetro.org/opendata/TermsOfUse.pdf',
    attribution: 'Contains data provided by Kochi Metro Rail Limited',
    termsSummary:
      'Licence to reproduce, store, display, copy, transmit and redistribute, for commercial and non-commercial use, with attribution. KMRL does not promise updates; data is provided as is.',
    fetch: { kind: 'url', url: 'https://kochimetro.org/opendata/KMRLOpenData.zip' },
  },
  {
    id: 'delhi-metro',
    city: 'delhi',
    cityName: 'Delhi NCR',
    state: 'Delhi',
    mode: 'metro',
    operator: 'Delhi Metro Rail Corporation (DMRC)',
    officialPage: 'https://delhi.transportstack.in/data-services',
    termsUrl: 'https://delhi.transportstack.in/data-services',
    attribution: 'Delhi Metro Rail Corporation, via Delhi Transport Stack (Transport Department, GNCTD)',
    termsSummary:
      'Listed as open and free on Delhi Transport Stack under its own licence agreement, which applies once an account downloads the file.',
    fetch: { kind: 'request', how: 'Delhi Transport Stack needs a free registered account to download.' },
  },
  {
    id: 'delhi-bus',
    city: 'delhi',
    cityName: 'Delhi NCR',
    state: 'Delhi',
    mode: 'bus',
    operator: 'Delhi Transport Corporation and cluster buses (Transport Department, GNCTD)',
    officialPage: 'https://delhi.transportstack.in/data-services',
    termsUrl: 'https://delhi.transportstack.in/data-services',
    attribution: 'Transport Department, GNCTD, via Delhi Transport Stack',
    termsSummary:
      'Listed as open and free on Delhi Transport Stack under its own licence agreement, which applies once an account downloads the file.',
    fetch: { kind: 'request', how: 'Delhi Transport Stack needs a free registered account to download.' },
  },
  {
    id: 'delhi-namo-bharat',
    city: 'delhi',
    cityName: 'Delhi NCR',
    state: 'Delhi',
    mode: 'rapid-rail',
    operator: 'National Capital Region Transport Corporation (NCRTC)',
    officialPage: 'https://delhi.transportstack.in/data-services',
    termsUrl: 'https://delhi.transportstack.in/data-services',
    attribution: 'NCRTC, via Delhi Transport Stack (Transport Department, GNCTD)',
    termsSummary:
      'Listed as open and free on Delhi Transport Stack under its own licence agreement, which applies once an account downloads the file.',
    fetch: { kind: 'request', how: 'Delhi Transport Stack needs a free registered account to download.' },
  },
]

export type GapStatus = 'not-open' | 'outdated'

export const GAP_LABEL: Record<GapStatus, string> = {
  'not-open': 'No official open data found',
  outdated: 'Only outdated official data',
}

export interface TransitGap {
  city: string
  cityName: string
  modes: TransitMode[]
  operators: string
  status: GapStatus
  /** Plain explanation of what was found, in our own words. */
  note: string
  checkedOn: string
  /** Pages actually opened during the check. Empty when the gap was found by searching. */
  checkedWhere: { label: string; url: string }[]
}

const CHECKED = '2026-12-31'

export const TRANSIT_GAPS: TransitGap[] = [
  {
    city: 'bengaluru',
    cityName: 'Bengaluru',
    modes: ['metro', 'bus'],
    operators: 'BMRCL (Namma Metro), BMTC',
    status: 'not-open',
    note: 'BMRCL and BMTC shared GTFS through DULT in 2024 for a mobility challenge, but no public download with reuse terms was found. Community-made feeds exist but are not official, so they are not used.',
    checkedOn: CHECKED,
    checkedWhere: [
      {
        label: 'Deccan Herald, 22 Aug 2024, on the DULT data release',
        url: 'https://www.deccanherald.com/india/karnataka/bengaluru/in-historic-first-namma-metro-bmtc-open-up-their-data-to-help-public-transport-users-in-bengaluru-3160955',
      },
    ],
  },
  {
    city: 'chennai',
    cityName: 'Chennai',
    modes: ['metro', 'bus', 'suburban'],
    operators: 'CMRL, MTC, Southern Railway',
    status: 'not-open',
    note: 'No GTFS or timetable data published by CMRL, MTC or Southern Railway under open terms was found.',
    checkedOn: CHECKED,
    checkedWhere: [],
  },
  {
    city: 'mumbai',
    cityName: 'Mumbai',
    modes: ['metro', 'bus', 'suburban'],
    operators: 'MMRDA / MMRCL / MMOPL metro lines, BEST, Central and Western Railway',
    status: 'not-open',
    note: 'No official open GTFS or timetable data was found for Mumbai metro lines, BEST buses or the suburban railway.',
    checkedOn: CHECKED,
    checkedWhere: [],
  },
  {
    city: 'kolkata',
    cityName: 'Kolkata',
    modes: ['metro', 'suburban'],
    operators: 'Metro Railway Kolkata, Eastern and South Eastern Railway',
    status: 'not-open',
    note: 'No official open timetable data was found.',
    checkedOn: CHECKED,
    checkedWhere: [],
  },
  {
    city: 'pune',
    cityName: 'Pune and other metro cities',
    modes: ['metro', 'bus'],
    operators: 'Maha Metro, PMPML and metro operators in Ahmedabad, Nagpur, Lucknow, Kanpur, Agra, Bhopal, Indore, Patna and others',
    status: 'not-open',
    note: 'No official open GTFS was found for these operators.',
    checkedOn: CHECKED,
    checkedWhere: [],
  },
  {
    city: 'india',
    cityName: 'All India',
    modes: ['rail'],
    operators: 'Indian Railways',
    status: 'outdated',
    note: 'The "Indian Railways Train Time Table" catalogue on data.gov.in lists no current file; the only official open timetable dates from 2015, so it is not shown. Live train running status has no official open feed.',
    checkedOn: CHECKED,
    checkedWhere: [
      { label: 'data.gov.in train time table catalogue', url: 'https://www.data.gov.in/catalog/indian-railways-train-time-table' },
    ],
  },
]
