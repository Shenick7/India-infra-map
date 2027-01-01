/// <reference types="vite/client" />
/**
 * Airports aaj aur kal: data from the Airports Authority of India (AAI).
 *
 * The files in src/data/airports/ are AAI's own publications, untouched except for turning the
 * PDFs into text with `pdftotext -layout` (poppler). They were fetched on 1 Jan 2027 by a temporary
 * workflow (branch probe/airports); the PDFs and the JSON the AAI pages load are kept on the branch
 * data/airports with their SHA-256 sums. To move to a newer month: download that month's
 * Annexure II, III, VI and summary from https://aai.aero.in/traffic-news, run pdftotext -layout,
 * replace the four text files and update AIRPORT_SOURCES below. The tests check every AAI total.
 *
 * Nothing here is estimated. An airport's state comes from AAI's own airport list where the
 * airport is on it; for the others (airports AAI has leased out, joint ventures, state and private
 * airports) it is the state the airport is in, and the tests check that every state adds up to
 * AAI's own state table (Annexure VI) for the month.
 */
import movementsText from './airports/2026-11-annexure-2-movements.txt?raw'
import passengersText from './airports/2026-11-annexure-3-passengers.txt?raw'
import statesText from './airports/2026-11-annexure-6-states.txt?raw'
import summaryText from './airports/2026-11-summary.txt?raw'
import listJson from './airports/aai-operational-airports.json?raw'
import { buildAirports, parseAnnexure, parseStates, parseSummary } from '../lib/aaiTraffic'

export interface AirportSource {
  id: string
  title: string
  url: string
}

export const AIRPORT_MONTH = { label: 'November 2026', short: 'Nov 2026', prevLabel: 'November 2025', ytdLabel: 'April–November 2026' }

/** The day the files were read from AAI. */
export const AIRPORTS_READ_ON = '2027-01-01'

export const AIRPORT_SOURCES: Record<string, AirportSource> = {
  passengers: {
    id: 'passengers',
    title: 'AAI Traffic News, November 2026: Annexure III, Passengers (airport-wise)',
    url: 'https://aaimgmt.aai.aero.in/files/traffic-news/en_6b3233e64f7ef.pdf',
  },
  movements: {
    id: 'movements',
    title: 'AAI Traffic News, November 2026: Annexure II, Aircraft Movement (airport-wise)',
    url: 'https://aaimgmt.aai.aero.in/files/traffic-news/en_6b3233babccee.pdf',
  },
  states: {
    id: 'states',
    title: 'AAI Traffic News, November 2026: Annexure VI, State / Union Territory Traffic',
    url: 'https://aaimgmt.aai.aero.in/files/traffic-news/en_6b32342695bba.pdf',
  },
  summary: {
    id: 'summary',
    title: 'AAI Traffic News, November 2026: Traffic News Summary',
    url: 'https://aaimgmt.aai.aero.in/files/traffic-news/en_6b3233714d5d0.pdf',
  },
  trafficNews: {
    id: 'trafficNews',
    title: 'AAI Traffic News page (all monthly reports)',
    url: 'https://aai.aero.in/traffic-news',
  },
  list: {
    id: 'list',
    title: 'AAI Airports: list of airports with operational status',
    url: 'https://aai.aero.in/operational-airports',
  },
}

export const AAI_PASSENGERS = parseAnnexure(passengersText)
export const AAI_MOVEMENTS = parseAnnexure(movementsText)
export const AAI_STATES = parseStates(statesText)
export const AAI_SUMMARY = parseSummary(summaryText)
export const AIRPORTS = buildAirports(AAI_PASSENGERS, AAI_MOVEMENTS)

export interface ListedAirport {
  sno: number
  state: string
  name: string
  owner: string
  operator: string
  region: string
  operational: boolean
  kind: string
}

interface RawListed {
  'Sr. No.': number
  'STATE / UT': string
  AIRPORT: string
  'AIRPORT OWNER': string
  'AIRPORT OPERATOR': string
  REGION: string
  'OPERATIONAL STATUS': string
  'AIRPORT/ HELIPORT/ CIVIL ENCLAVE/ WATER AERODROME': string
}

const rawList = JSON.parse(listJson) as { updated_date: string; airports: RawListed[] }

/** AAI's own list updated on, as the page shows it (DD-MM-YYYY turned into YYYY-MM-DD). */
export const AAI_LIST_UPDATED = rawList.updated_date.split('-').reverse().join('-')

/** State and union territory names as Bharat Build writes them (same spelling as the state pages). */
const STATE_NAMES: Record<string, string> = {
  // AAI airport list
  'A&N ISLAND (UT)': 'Andaman and Nicobar Islands',
  'CHANDIGARH (UT)': 'Chandigarh',
  'DAMAN & DIU (UT)': 'Dadra and Nagar Haveli and Daman and Diu',
  'DELHI (UT)': 'Delhi',
  'JAMMU & KASHMIR (UT)': 'Jammu and Kashmir',
  'LADAKH (UT)': 'Ladakh',
  'LAKSHDWEEP (UT)': 'Lakshadweep',
  'PUDUCHERRY (UT)': 'Puducherry',
  // Annexure VI
  'A AND N ISLAND': 'Andaman and Nicobar Islands',
  CHHATISHGARH: 'Chhattisgarh',
  'DADRA AND NAGAR HAVELI AND DAMAN AND DIU': 'Dadra and Nagar Haveli and Daman and Diu',
  'JAMMU & KASHMIR': 'Jammu and Kashmir',
  'LAKSHDWEEP ISLAND': 'Lakshadweep',
  TAMILNADU: 'Tamil Nadu',
  UTTRAKHAND: 'Uttarakhand',
}

const SMALL = new Set(['and', 'of'])
export function stateName(aai: string): string {
  const key = aai.trim()
  if (STATE_NAMES[key]) return STATE_NAMES[key]
  return key
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

export const AAI_LIST: ListedAirport[] = rawList.airports.map((a) => ({
  sno: a['Sr. No.'],
  state: stateName(a['STATE / UT']),
  name: a.AIRPORT.trim(),
  owner: a['AIRPORT OWNER'],
  operator: a['AIRPORT OPERATOR'],
  region: a.REGION,
  operational: a['OPERATIONAL STATUS'].trim().toUpperCase() === 'OPERATIONAL',
  kind: a['AIRPORT/ HELIPORT/ CIVIL ENCLAVE/ WATER AERODROME'].trim().toLowerCase(),
}))

/**
 * Airports in the traffic tables that AAI's airport list writes differently (traffic name → list name).
 */
export const TRAFFIC_TO_LIST: Record<string, string> = {
  'GOA (DABOLIM)': 'GOA',
  KOLKATA: 'KOLKATA (NSCBI)',
  KOZHIKODE: 'CALICUT',
  'BHUNTAR (KULLU MANALI)': 'KULLU MANALI (BHUNTAR)',
  COOCHBEHER: 'COOCH BEHAR',
  CUDDAPAH: 'KADAPA',
  'GAGGAL (KANGRA)': 'KANGRA (GAGGAL)',
  HINDON: 'HINDAN',
  HUBBALI: 'HUBBALLI',
  'ITANAGAR (HOLONGI)': 'DONYI POLO (ITANAGAR)',
  'KALABURAGI (GULBARGA)': 'KALABURAGI',
  'LAKHIMPUR (LILABARI)': 'LILABARI (NORTH LAKHIMPUR)',
  'MOHANBARI (DIBRUGARH)': 'DIBRUGARH (MOHANBARI)',
  SHOLAPUR: 'SOLAPUR',
}

/**
 * Airports that are not on AAI's own list (leased, joint venture, state or private), with the
 * state or union territory each one is in. Checked against AAI's state totals in the tests.
 */
export const NOT_ON_AAI_LIST: Record<string, string> = {
  AHMEDABAD: 'Gujarat',
  GUWAHATI: 'Assam',
  JAIPUR: 'Rajasthan',
  LUCKNOW: 'Uttar Pradesh',
  MANGALURU: 'Karnataka',
  THIRUVANANTHAPURAM: 'Kerala',
  'BENGALURU (BIAL)': 'Karnataka',
  'DELHI (DIAL)': 'Delhi',
  'HYDERABAD (GHIAL)': 'Telangana',
  'KANNUR (KIAL)': 'Kerala',
  KOCHI: 'Kerala',
  'MUMBAI (MIAL)': 'Maharashtra',
  NAGPUR: 'Maharashtra',
  'GOA (MOPA)': 'Goa',
  'NAVI MUMBAI (NMIAL)': 'Maharashtra',
  'NOIDA (NIAL)': 'Uttar Pradesh',
  SHIRDI: 'Maharashtra',
  DAMAN: 'Dadra and Nagar Haveli and Daman and Diu',
  // AAI's list has a "LUDHIANA" airport run by AAI; Halwara is a different airfield, so it is not matched to it.
  'LUDHIANA (HALWARA)': 'Punjab',
  'VISAKHAPATNAM (GVIAL)': 'Andhra Pradesh',
  'AIZAWL(LENGPUI)': 'Mizoram',
  AMBIKAPUR: 'Chhattisgarh',
  AMRAVATI: 'Maharashtra',
  'BENGALURU (HAL)': 'Karnataka',
  BIDAR: 'Karnataka',
  BILASPUR: 'Chhattisgarh',
  DURGAPUR: 'West Bengal',
  JAGDALPUR: 'Chhattisgarh',
  JAMSHEDPUR: 'Jharkhand',
  JEYPORE: 'Odisha',
  KURNOOL: 'Andhra Pradesh',
  MUNDRA: 'Gujarat',
  NANDED: 'Maharashtra',
  'NASIK (HAL OZAR)': 'Maharashtra',
  PASIGHAT: 'Arunachal Pradesh',
  ROURKELA: 'Odisha',
  SHIVAMOGGA: 'Karnataka',
  SINDHUDURG: 'Maharashtra',
  UTKELA: 'Odisha',
  VIJAYANAGAR: 'Karnataka',
  ZIRO: 'Arunachal Pradesh',
}

const norm = (s: string) => s.toUpperCase().replace(/\s+/g, ' ').trim()
const LIST_BY_NAME = new Map(AAI_LIST.map((a) => [norm(a.name), a]))

/** The entry on AAI's own airport list for a traffic-table airport, if there is one. */
export function listedAirport(trafficName: string): ListedAirport | undefined {
  return LIST_BY_NAME.get(norm(TRAFFIC_TO_LIST[trafficName] ?? trafficName))
}

/** The state of a traffic-table airport: AAI's list first, then the table above. */
export function airportState(trafficName: string): string | undefined {
  return listedAirport(trafficName)?.state ?? NOT_ON_AAI_LIST[trafficName]
}

/** Kal: new airports Bharat Build tracks, with the row AAI uses for each in its traffic tables. */
export const KAL_AIRPORTS: Array<{ projectId: string; aaiName: string | null; note?: string; notComparable?: boolean }> = [
  { projectId: 'navi-mumbai-airport', aaiName: 'NAVI MUMBAI (NMIAL)' },
  { projectId: 'jewar-airport', aaiName: 'NOIDA (NIAL)' },
  {
    projectId: 'bhogapuram-airport',
    aaiName: 'VISAKHAPATNAM (GVIAL)',
    notComparable: true,
    note: 'AAI reports one Visakhapatnam row under the name of the Bhogapuram operator (GVIAL). Its year-earlier figure is from before Bhogapuram opened, so the two months are not like for like.',
  },
  { projectId: 'mopa-airport', aaiName: 'GOA (MOPA)' },
]
