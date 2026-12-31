/**
 * Every metro (and the Namo Bharat regional rail) running in India today, one entry per system,
 * for the Transit side's city pages.
 *
 * Rules, the same as the rest of the Transit side:
 * - Only what was read on the operator's own website or a government document, checked on
 *   METRO_CHECKED. Nothing is estimated or filled in.
 * - Most operators' website terms do not allow their content to be reproduced without
 *   permission. For those systems this file keeps only the plain facts needed to point people
 *   to the operator (system name, operator, links) and, where checked, each line's name and its
 *   two end stations. Station lists and train times are shown only where the operator's terms
 *   allow reuse (Kochi's open GTFS file; NCRTC's copyright statement).
 * - A line is listed only after its name and end stations were read on the operator's own site
 *   on the check date. Where that could not be done, `lines` is empty and the page says so.
 *
 * No imports, so scripts can use it directly with Node.
 */

export const METRO_CHECKED = '2026-12-31'

/** What the operator's website terms say about reusing its content, in our words. */
export type ReuseStatus =
  | 'open' // reuse allowed with credit, no permission needed
  | 'open-file' // an open data file with its own licence is used
  | 'ask-by-email' // free reuse after permission by email
  | 'written-permission' // terms forbid reuse without written permission
  | 'all-rights-reserved' // "All rights reserved", no permission given
  | 'not-checked' // terms could not be read on the check date

export const REUSE_LABEL: Record<ReuseStatus, string> = {
  open: 'Reuse allowed with credit',
  'open-file': 'Open data file, reuse allowed with credit',
  'ask-by-email': 'Reuse allowed after asking by email',
  'written-permission': 'Reuse needs written permission',
  'all-rights-reserved': 'All rights reserved',
  'not-checked': 'Terms not readable on the check date',
}

export interface MetroLine {
  /** The operator's own name for the line, e.g. "Blue Line" or "Line 1". */
  name: string
  /** The two end stations as the operator writes them. */
  ends: [string, string]
  /** Plain facts the operator states, e.g. "21 stations". Only from sources whose terms allow it, or bare counts. */
  facts?: string[]
  /** The page these were read on. */
  source: string
}

export interface MetroSystem {
  id: string
  /** Transit city page id. */
  city: string
  cityName: string
  state: string
  /** Approximate city centre, used only to find nearby tracked projects. Not shown. */
  near: [number, number]
  system: string
  kind: 'metro' | 'rapid-rail'
  operator: string
  /** Operator's official website. Left empty where the site could not be linked safely. */
  website: string
  /** The operator's own page with lines, maps or timings, for people to check times. */
  timingsPage?: string
  timingsLabel?: string
  reuse: ReuseStatus
  termsUrl?: string
  /** One line in our own words on what the terms say. */
  termsNote: string
  /** Set where this system's timetable is shown from an open feed (TRANSIT_FEEDS id). */
  feedId?: string
  lines: MetroLine[]
  /** Facts about the whole system from a source whose terms allow reuse, with that source. */
  systemFacts?: { text: string; source: string; sourceLabel: string }[]
  /** Why no lines are listed, where the general reason would be wrong. */
  linesNote?: string
  /** Anything else visitors should know, in our words. */
  note?: string
}

const NCRTC_AR = 'https://ncrtc.in/wp-content/uploads/2026/11/English-NCRTC-Annual-Report-2025-26-Web.pdf'

export const METRO_SYSTEMS: MetroSystem[] = [
  {
    id: 'delhi-metro',
    city: 'delhi',
    cityName: 'Delhi NCR',
    state: 'Delhi',
    near: [28.6139, 77.209],
    system: 'Delhi Metro',
    kind: 'metro',
    operator: 'Delhi Metro Rail Corporation (DMRC)',
    website: 'https://new.delhimetrorail.com/en',
    timingsPage: 'https://delhimetrorail.com/map',
    timingsLabel: 'DMRC network map and journey planner',
    reuse: 'written-permission',
    termsUrl: 'https://new.delhimetrorail.com/en/terms-and-conditions',
    termsNote: 'DMRC’s terms say access to its website gives no licence to reproduce or share its contents.',
    lines: [],
    note: 'DMRC also publishes an official timetable file, but only to registered users of Delhi Transport Stack, so it is not shown yet.',
  },
  {
    id: 'namo-bharat',
    city: 'delhi',
    cityName: 'Delhi NCR',
    state: 'Delhi',
    near: [28.6139, 77.209],
    system: 'Namo Bharat (Delhi–Ghaziabad–Meerut RRTS)',
    kind: 'rapid-rail',
    operator: 'National Capital Region Transport Corporation (NCRTC)',
    website: 'https://ncrtc.in/',
    timingsPage: 'https://namobharat.ncrtc.in/',
    timingsLabel: 'Namo Bharat passenger site',
    reuse: 'open',
    termsUrl: 'https://ncrtc.in/copyright-statement/',
    termsNote: 'NCRTC allows its material to be reproduced free of charge, accurately and with credit to ncrtc.in.',
    lines: [
      {
        name: 'Delhi–Ghaziabad–Meerut corridor',
        ends: ['Sarai Kale Khan', 'Modipuram'],
        facts: ['82 km', '23 stations', 'Open end to end since 22 Feb 2026'],
        source: NCRTC_AR,
      },
    ],
    systemFacts: [
      { text: 'First section, Sahibabad to Duhai Depot, opened for passengers on 21 Oct 2023.', source: NCRTC_AR, sourceLabel: 'NCRTC Annual Report 2025-26' },
      { text: 'Sarai Kale Khan to New Ashok Nagar and Meerut South to Modipuram were inaugurated on 22 Feb 2026, completing the corridor.', source: NCRTC_AR, sourceLabel: 'NCRTC Annual Report 2025-26' },
    ],
    note: 'NCRTC does not publish a station-by-station timetable on ncrtc.in, so no train times are shown.',
  },
  {
    id: 'gurugram-rapid-metro',
    city: 'gurugram',
    cityName: 'Gurugram',
    state: 'Haryana',
    near: [28.4595, 77.0266],
    system: 'Rapid Metro Gurugram',
    kind: 'metro',
    operator: 'Delhi Metro Rail Corporation (DMRC)',
    website: 'https://new.delhimetrorail.com/en',
    timingsPage: 'https://delhimetrorail.com/map',
    timingsLabel: 'DMRC network map, which includes Rapid Metro',
    reuse: 'written-permission',
    termsUrl: 'https://new.delhimetrorail.com/en/terms-and-conditions',
    termsNote: 'Rapid Metro is shown on DMRC’s website, whose terms give no licence to reproduce its contents.',
    lines: [],
  },
  {
    id: 'noida-metro',
    city: 'noida',
    cityName: 'Noida and Greater Noida',
    state: 'Uttar Pradesh',
    near: [28.5355, 77.391],
    system: 'Noida Metro (Aqua Line)',
    kind: 'metro',
    operator: 'Noida Metro Rail Corporation (NMRC)',
    website: 'https://www.nmrcnoida.com/',
    timingsPage: 'https://www.nmrcnoida.com/Passenger-Information/Metro-Rail/Train-Timings',
    timingsLabel: 'NMRC train timings',
    reuse: 'written-permission',
    termsUrl: 'https://nmrcnoida.com/terms-conditions',
    termsNote: 'NMRC’s terms say its website contents may not be reproduced, in part or in full, without its permission.',
    lines: [{ name: 'Aqua Line', ends: ['Noida Sector 51', 'Depot Station'], facts: ['21 stations', '29.707 km'], source: 'https://www.nmrcnoida.com/Projects/Present-Network' }],
  },
  {
    id: 'meerut-metro',
    city: 'meerut',
    cityName: 'Meerut',
    state: 'Uttar Pradesh',
    near: [28.9845, 77.7064],
    system: 'Meerut Metro',
    kind: 'metro',
    operator: 'National Capital Region Transport Corporation (NCRTC)',
    website: 'https://ncrtc.in/',
    timingsPage: 'https://namobharat.ncrtc.in/',
    timingsLabel: 'NCRTC passenger site',
    reuse: 'open',
    termsUrl: 'https://ncrtc.in/copyright-statement/',
    termsNote: 'NCRTC allows its material to be reproduced free of charge, accurately and with credit to ncrtc.in.',
    lines: [
      {
        name: 'Meerut Metro',
        ends: ['Meerut South', 'Modipuram'],
        facts: ['12 stations, 4 of them shared with Namo Bharat', 'Opened 22 Feb 2026'],
        source: NCRTC_AR,
      },
    ],
    note: 'Meerut Metro runs on the same tracks as Namo Bharat between Meerut South and Modipuram. NCRTC does not publish its station list or timetable on ncrtc.in.',
  },
  {
    id: 'mumbai-line-1',
    city: 'mumbai',
    cityName: 'Mumbai',
    state: 'Maharashtra',
    near: [19.076, 72.8777],
    system: 'Mumbai Metro Line 1',
    kind: 'metro',
    operator: 'Mumbai Metro One Pvt Ltd (MMOPL)',
    website: 'https://www.reliancemumbaimetro.com/',
    timingsPage: 'https://www.reliancemumbaimetro.com/metro-train-schedule',
    timingsLabel: 'Line 1 train schedule',
    reuse: 'written-permission',
    termsUrl: 'https://www.reliancemumbaimetro.com/disclaimer',
    termsNote: 'MMOPL keeps copyright in its website and does not allow its information to be copied to other servers.',
    lines: [{ name: 'Line 1', ends: ['Versova', 'Ghatkopar'], source: 'https://www.reliancemumbaimetro.com/metro-train-schedule' }],
  },
  {
    id: 'mumbai-mmmocl',
    city: 'mumbai',
    cityName: 'Mumbai',
    state: 'Maharashtra',
    near: [19.076, 72.8777],
    system: 'Mumbai Metro Lines 2A and 7',
    kind: 'metro',
    operator: 'Maha Mumbai Metro Operation Corporation (MMMOCL), for MMRDA',
    website: 'https://mmmocl.co.in/',
    timingsPage: 'https://www.mmmocl.co.in/train-time-table',
    timingsLabel: 'MMMOCL train time table',
    reuse: 'ask-by-email',
    termsUrl: 'https://www.mmrda.maharashtra.gov.in/en/website-policy',
    termsNote: 'MMRDA allows its material to be reproduced free of charge after permission is asked for by email.',
    lines: [],
  },
  {
    id: 'mumbai-line-2b',
    city: 'mumbai',
    cityName: 'Mumbai',
    state: 'Maharashtra',
    near: [19.076, 72.8777],
    system: 'Mumbai Metro Line 2B',
    kind: 'metro',
    operator: 'Mumbai Metropolitan Region Development Authority (MMRDA)',
    website: 'https://mmrda.maharashtra.gov.in/en',
    timingsPage: 'https://mmrda.maharashtra.gov.in/en/node/1229',
    timingsLabel: 'MMRDA metro status page',
    reuse: 'ask-by-email',
    termsUrl: 'https://www.mmrda.maharashtra.gov.in/en/website-policy',
    termsNote: 'MMRDA allows its material to be reproduced free of charge after permission is asked for by email.',
    lines: [
      {
        name: 'Line 2B (first phase)',
        ends: ['Mandale', 'Chembur'],
        facts: ['Mandale to Diamond Garden open since 7 Apr 2026', 'Extended to Chembur on 13 Aug 2026'],
        source: 'https://mmrda.maharashtra.gov.in/en/node/1229',
      },
    ],
  },
  {
    id: 'mumbai-line-3',
    city: 'mumbai',
    cityName: 'Mumbai',
    state: 'Maharashtra',
    near: [19.076, 72.8777],
    system: 'Mumbai Metro Line 3 (Aqua Line)',
    kind: 'metro',
    operator: 'Mumbai Metro Rail Corporation (MMRCL)',
    website: 'https://mmrcl.com/en',
    reuse: 'not-checked',
    termsNote: 'MMRCL’s website did not load for our check, so its terms could not be read.',
    lines: [],
  },
  {
    id: 'navi-mumbai-metro',
    city: 'navi-mumbai',
    cityName: 'Navi Mumbai',
    state: 'Maharashtra',
    near: [19.033, 73.0297],
    system: 'Navi Mumbai Metro',
    kind: 'metro',
    operator: 'CIDCO',
    website: 'https://cidco.maharashtra.gov.in/Page?Token=92BA1874285',
    reuse: 'not-checked',
    termsNote: 'CIDCO’s website terms were not found on its metro pages.',
    lines: [],
  },
  {
    id: 'namma-metro',
    city: 'bengaluru',
    cityName: 'Bengaluru',
    state: 'Karnataka',
    near: [12.9716, 77.5946],
    system: 'Namma Metro',
    kind: 'metro',
    operator: 'Bangalore Metro Rail Corporation (BMRCL)',
    website: 'https://english.bmrc.co.in/',
    timingsPage: 'https://www.bmrc.co.in/metro-timings/',
    timingsLabel: 'BMRCL metro timings',
    reuse: 'ask-by-email',
    termsUrl: 'https://www.bmrc.co.in/copyright-policy/',
    termsNote: 'BMRCL’s copyright policy allows republishing free of charge with prior permission by email.',
    lines: [],
  },
  {
    id: 'chennai-metro',
    city: 'chennai',
    cityName: 'Chennai',
    state: 'Tamil Nadu',
    near: [13.0827, 80.2707],
    system: 'Chennai Metro',
    kind: 'metro',
    operator: 'Chennai Metro Rail Limited (CMRL)',
    website: 'https://chennaimetrorail.org/',
    timingsPage: 'https://chennaimetrorail.org/wp-content/uploads/2026/11/First-and-last-train-timings_terminal_w.e.f.-24.11.2026.pdf',
    timingsLabel: 'CMRL first and last train timings (from 24 Nov 2026)',
    reuse: 'written-permission',
    termsUrl: 'https://chennaimetrorail.org/terms-conditions/',
    termsNote: 'CMRL’s terms say its website contents may not be reproduced without its prior written permission.',
    lines: [
      { name: 'Blue Line (Corridor 1)', ends: ['Wimco Nagar Depot', 'Airport'], source: 'https://chennaimetrorail.org/wp-content/uploads/2026/11/First-and-last-train-timings_terminal_w.e.f.-24.11.2026.pdf' },
      { name: 'Green Line (Corridor 2)', ends: ['Chennai Central', 'St. Thomas Mount'], source: 'https://chennaimetrorail.org/wp-content/uploads/2026/11/First-and-last-train-timings_terminal_w.e.f.-24.11.2026.pdf' },
      { name: 'Yellow Line (Corridor 4, open part)', ends: ['Poonamallee Bypass', 'Vadapalani'], source: 'https://chennaimetrorail.org/wp-content/uploads/2026/11/First-and-last-train-timings_terminal_w.e.f.-24.11.2026.pdf' },
    ],
  },
  {
    id: 'hyderabad-metro-system',
    city: 'hyderabad',
    cityName: 'Hyderabad',
    state: 'Telangana',
    near: [17.385, 78.4867],
    system: 'Hyderabad Metro',
    kind: 'metro',
    operator: 'Hyderabad Metro Rail Ltd (HMRL)',
    website: 'https://hmrl.co.in/',
    timingsPage: 'https://hmrl.co.in/train-timings/',
    timingsLabel: 'HMRL train timings',
    reuse: 'written-permission',
    termsUrl: 'https://hmrl.co.in/disclaimer/',
    termsNote: 'HMRL’s website terms allow viewing only and need written permission for anything else. Its open data file has its own licence, but HMRL gives it out only after a request form.',
    lines: [
      { name: 'Red Line', ends: ['Miyapur', 'L B Nagar'], source: 'https://hmrl.co.in/train-timings/' },
      { name: 'Green Line', ends: ['JBS Parade Ground', 'MG Bus Station'], source: 'https://hmrl.co.in/train-timings/' },
      { name: 'Blue Line', ends: ['Nagole', 'Raidurg'], source: 'https://hmrl.co.in/train-timings/' },
    ],
  },
  {
    id: 'kochi-metro-system',
    city: 'kochi',
    cityName: 'Kochi',
    state: 'Kerala',
    near: [9.9312, 76.2673],
    system: 'Kochi Metro',
    kind: 'metro',
    operator: 'Kochi Metro Rail Ltd (KMRL)',
    website: 'https://kochimetro.org/',
    reuse: 'open-file',
    termsUrl: 'https://kochimetro.org/opendata/TermsOfUse.pdf',
    termsNote: 'KMRL publishes an open GTFS file whose terms allow reuse with credit. Its stations, timetable and fares are shown in full.',
    feedId: 'kochi-metro',
    lines: [],
  },
  {
    id: 'ahmedabad-metro',
    city: 'ahmedabad',
    cityName: 'Ahmedabad and Gandhinagar',
    state: 'Gujarat',
    near: [23.0225, 72.5714],
    system: 'Ahmedabad Metro',
    kind: 'metro',
    operator: 'Gujarat Metro Rail Corporation (GMRC)',
    website: 'https://www.gujaratmetrorail.com/',
    reuse: 'ask-by-email',
    termsUrl: 'https://www.gujaratmetrorail.com/website-policies/',
    termsNote: 'GMRC allows its information to be reproduced free of charge after permission is asked for by email.',
    lines: [],
  },
  {
    id: 'pune-metro',
    city: 'pune',
    cityName: 'Pune',
    state: 'Maharashtra',
    near: [18.5204, 73.8567],
    system: 'Pune Metro',
    kind: 'metro',
    operator: 'Maharashtra Metro Rail Corporation (Maha Metro)',
    website: 'https://www.punemetrorail.org/',
    reuse: 'all-rights-reserved',
    termsUrl: 'https://mahametro.org/',
    termsNote: 'Maha Metro’s websites say all rights are reserved and give no permission to reuse their content.',
    lines: [],
    note: 'Pune’s Line 3, from Hinjewadi, is built and run separately from Maha Metro’s lines.',
  },
  {
    id: 'nagpur-metro',
    city: 'nagpur',
    cityName: 'Nagpur',
    state: 'Maharashtra',
    near: [21.1458, 79.0882],
    system: 'Nagpur Metro',
    kind: 'metro',
    operator: 'Maharashtra Metro Rail Corporation (Maha Metro)',
    website: 'https://www.metrorailnagpur.com/',
    reuse: 'all-rights-reserved',
    termsUrl: 'https://mahametro.org/',
    termsNote: 'Maha Metro’s websites say all rights are reserved and give no permission to reuse their content.',
    lines: [],
  },
  {
    id: 'jaipur-metro',
    city: 'jaipur',
    cityName: 'Jaipur',
    state: 'Rajasthan',
    near: [26.9124, 75.7873],
    system: 'Jaipur Metro',
    kind: 'metro',
    operator: 'Jaipur Metro Rail Corporation (JMRC)',
    website: 'https://transport.rajasthan.gov.in/',
    reuse: 'not-checked',
    termsNote: 'The Rajasthan transport website that hosts Jaipur Metro did not load for our check.',
    lines: [],
  },
  {
    id: 'kolkata-metro',
    city: 'kolkata',
    cityName: 'Kolkata',
    state: 'West Bengal',
    near: [22.5726, 88.3639],
    system: 'Kolkata Metro',
    kind: 'metro',
    operator: 'Metro Railway Kolkata (Indian Railways)',
    website: 'https://mtp.indianrailways.gov.in/',
    reuse: 'not-checked',
    termsNote: 'Metro Railway Kolkata’s website did not load for our check.',
    lines: [],
  },
  {
    id: 'lucknow-metro',
    city: 'lucknow',
    cityName: 'Lucknow',
    state: 'Uttar Pradesh',
    near: [26.8467, 80.9462],
    system: 'Lucknow Metro',
    kind: 'metro',
    operator: 'Uttar Pradesh Metro Rail Corporation (UPMRC)',
    website: 'https://lucknow.upmetrorail.com/',
    reuse: 'not-checked',
    termsNote: 'UPMRC’s website terms could not be read on the check date.',
    lines: [],
  },
  {
    id: 'kanpur-metro',
    city: 'kanpur',
    cityName: 'Kanpur',
    state: 'Uttar Pradesh',
    near: [26.4499, 80.3319],
    system: 'Kanpur Metro',
    kind: 'metro',
    operator: 'Uttar Pradesh Metro Rail Corporation (UPMRC)',
    website: 'https://kanpur.upmetrorail.com/',
    reuse: 'not-checked',
    termsNote: 'UPMRC’s website terms could not be read on the check date.',
    lines: [],
  },
  {
    id: 'agra-metro',
    city: 'agra',
    cityName: 'Agra',
    state: 'Uttar Pradesh',
    near: [27.1767, 78.0081],
    system: 'Agra Metro',
    kind: 'metro',
    operator: 'Uttar Pradesh Metro Rail Corporation (UPMRC)',
    website: 'https://upmetrorail.com/',
    reuse: 'not-checked',
    termsNote: 'UPMRC’s website terms could not be read on the check date.',
    lines: [],
  },
  {
    id: 'patna-metro',
    city: 'patna',
    cityName: 'Patna',
    state: 'Bihar',
    near: [25.5941, 85.1376],
    system: 'Patna Metro',
    kind: 'metro',
    operator: 'Patna Metro Rail Corporation (PMRCL)',
    website: '',
    reuse: 'not-checked',
    termsNote: 'PMRCL’s website shows no terms or copyright policy, and it opens only over an unencrypted (http) link, so it is not linked here.',
    lines: [],
    linesNote: 'PMRCL’s website shows two routes but does not say which part is running today, so no line is listed.',
  },
  {
    id: 'bhopal-metro',
    city: 'bhopal',
    cityName: 'Bhopal',
    state: 'Madhya Pradesh',
    near: [23.2599, 77.4126],
    system: 'Bhopal Metro (Bhoj Metro)',
    kind: 'metro',
    operator: 'Madhya Pradesh Metro Rail Corporation (MPMRCL)',
    website: '',
    reuse: 'not-checked',
    termsNote: 'Search results for MPMRCL’s website show unrelated pages, so it is not linked here until that is fixed.',
    lines: [],
  },
  {
    id: 'indore-metro',
    city: 'indore',
    cityName: 'Indore',
    state: 'Madhya Pradesh',
    near: [22.7196, 75.8577],
    system: 'Indore Metro',
    kind: 'metro',
    operator: 'Madhya Pradesh Metro Rail Corporation (MPMRCL)',
    website: '',
    reuse: 'not-checked',
    termsNote: 'Search results for MPMRCL’s website show unrelated pages, so it is not linked here until that is fixed.',
    lines: [],
  },
]

/** Where the list of running systems comes from. */
export const METRO_COUNT_SOURCE = {
  text: 'About 1,159 km of metro rail, including RRTS, is operational in 26 cities.',
  label: 'Ministry of Housing and Urban Affairs, Lok Sabha unstarred question 1943, 30 Jul 2026',
  url: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU1943_vmUqd2.pdf',
}
