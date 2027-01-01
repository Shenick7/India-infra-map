/**
 * National highways and toll plazas running today. Official sources only: NHAI's state-wise
 * length file, a PIB release from the Ministry of Road Transport and Highways and a Lok Sabha
 * answer. OpenStreetMap is used for one count, labelled as a map count and never as the
 * official list. Every figure carries its source and the date it is "as on".
 */

export interface HighwaySource {
  id: string
  publisher: string
  title: string
  url: string
  /** Published, answered or read on, YYYY-MM-DD. */
  date: string
  /** Government publication (false only for OpenStreetMap). */
  official: boolean
}

export const HW_SOURCES: Record<string, HighwaySource> = {
  nhaiStateLength: {
    id: 'nhaiStateLength',
    publisher: 'NHAI',
    title: 'State/UT wise National Highway Length as on 30.06.2026',
    url: 'https://nhai.gov.in/nhai/sites/default/files/mix_file/sw_NH_Details_20-06-26.pdf',
    date: '2026-06-30',
    official: true,
  },
  pibHighways2026: {
    id: 'pibHighways2026',
    publisher: 'PIB, Ministry of Road Transport & Highways',
    title: 'Highways Transformation: Powering India’s Journey Towards Viksit Bharat',
    url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2272639',
    date: '2026-06-14',
    official: true,
  },
  lsAu786: {
    id: 'lsAu786',
    publisher: 'Lok Sabha, Ministry of Road Transport and Highways',
    title: 'Unstarred Question 786: Toll collection despite dilapidated condition of NHs',
    url: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU786_yWfsR3.pdf',
    date: '2026-07-23',
    official: true,
  },
  osmToll: {
    id: 'osmToll',
    publisher: '© OpenStreetMap contributors (ODbL)',
    title: 'OpenStreetMap: every point tagged barrier=toll_booth inside India, read through the Overpass API',
    url: 'https://www.openstreetmap.org/copyright',
    date: '2026-12-31',
    official: false,
  },
}

export interface Figure {
  value: number
  unit: string
  /** What the number counts, in our own words. */
  label: string
  source: string
  /** The date the source says the figure is as on, YYYY-MM-DD. */
  asOf: string
  note?: string
}

/** Total NH length in NHAI's state-wise file. */
export const NH_LENGTH_TOTAL: Figure = {
  value: 146587,
  unit: 'km',
  label: 'National Highways in India',
  source: 'nhaiStateLength',
  asOf: '2026-06-30',
}

/** The Ministry's own rounded headline for the same network, from a PIB release. */
export const NH_LENGTH_PIB: Figure = {
  value: 146572,
  unit: 'km',
  label: 'National Highway network in 2025-26, in the Ministry’s words “over” this length, up from about 91,287 km in 2014',
  source: 'pibHighways2026',
  asOf: '2026-06-14',
  note: 'The release, dated 14 June 2026, gives this length for FY 2025-26.',
}

/** State and UT rows exactly as NHAI printed them (km). */
export const NH_LENGTH_BY_STATE: ReadonlyArray<readonly [string, number]> = [
  ['Andhra Pradesh', 8704],
  ['Arunachal Pradesh', 4367],
  ['Assam', 4077],
  ['Bihar', 6400],
  ['Chandigarh', 15],
  ['Chhattisgarh', 3620],
  ['Delhi', 167],
  ['Goa', 299],
  ['Gujarat', 8135],
  ['Haryana', 3342],
  ['Himachal Pradesh', 2602],
  ['Jammu and Kashmir', 1935],
  ['Jharkhand', 3633],
  ['Karnataka', 8191],
  ['Kerala', 1858],
  ['Ladakh', 806],
  ['Madhya Pradesh', 9263],
  ['Maharashtra', 18462],
  ['Manipur', 1840],
  ['Meghalaya', 1156],
  ['Mizoram', 1499],
  ['Nagaland', 1670],
  ['Odisha', 5897],
  ['Puducherry', 64],
  ['Punjab', 4264],
  ['Rajasthan', 10733],
  ['Sikkim', 721],
  ['Tamil Nadu', 6942],
  ['Telangana', 4930],
  ['Tripura', 889],
  ['Uttar Pradesh', 12134],
  ['Uttarakhand', 3670],
  ['West Bengal', 3910],
  ['Andaman & Nicobar Islands', 331],
  ['Dadra & Nagar Haveli', 37],
  ['Daman & Diu', 22],
]

/** Fee plazas (toll plazas) running on National Highways. */
export const NH_FEE_PLAZAS: Figure = {
  value: 1235,
  unit: 'fee plazas',
  label: 'Fee plazas operational on National Highways',
  source: 'lsAu786',
  asOf: '2026-06',
  note: 'The answer says “as of June, 2026”. It does not give a state-wise split.',
}

/** A map count, not an official list: includes state, private and city toll points. */
export const OSM_TOLL_BOOTHS: Figure = {
  value: 2919,
  unit: 'points',
  label: 'Toll booths mapped in OpenStreetMap across India',
  source: 'osmToll',
  asOf: '2026-12-31',
  note: 'Volunteers map every toll point they see, on state roads, private roads and city entries too, and some plazas are mapped as more than one point. It is not the official NH list and is not comparable with the Ministry’s count.',
}

/** What we looked for and could not read in an official document. */
export const HW_NOT_PUBLISHED: string[] = [
  'A state-wise count of NH fee plazas: the Lok Sabha answer gives only the national total. A Rajya Sabha written answer in late July 2026 (Unstarred Question 1219) is reported to give year-wise and state-wise counts, but we could not open the official document, and news reports of it disagree on the 2025-26 total, so none of its figures are used here.',
  'Toll rates for each plaza: these change every year and are not published as open data.',
  'Live traffic, queues or road condition: there is no official open feed.',
]
