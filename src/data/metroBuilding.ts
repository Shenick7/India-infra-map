/**
 * Metro projects being built or newly sanctioned, city by city, exactly as listed in Annexure I of
 * the Ministry of Housing and Urban Affairs' reply to Lok Sabha unstarred question 1943
 * (30 Jul 2026). Lengths and progress are copied as the annexure states them; nothing is added.
 *
 * The list covers projects "implemented under this Ministry". Metro lines that a state builds on
 * its own (for example MMRDA's lines in Mumbai) are not in it, so a city missing here may still
 * have metro under construction.
 *
 * No imports, so scripts can use it directly with Node.
 */

export interface MetroBuildingRow {
  /** Transit city id. */
  city: string
  /** Annexure I serial number. */
  sl: number
  /** Project name as the annexure gives it. */
  project: string
  km: number
  /** Physical progress as of June 2026, or the sanction date, in the annexure's words. */
  progress: string
}

export const METRO_BUILDING_SOURCE = {
  label: 'Lok Sabha unstarred question 1943, Ministry of Housing and Urban Affairs, 30 Jul 2026, Annexure I',
  url: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU1943_vmUqd2.pdf',
  note: 'Physical progress is as of June 2026. The list covers projects under the Ministry only; lines a state builds on its own, such as MMRDA’s in Mumbai, are not in it.',
}

/** Cities in the annexure that have no running metro page yet, with an approximate centre used only to find nearby tracked projects. */
export const METRO_BUILDING_ONLY_CITIES: { id: string; name: string; state: string; near: [number, number] }[] = [
  { id: 'surat', name: 'Surat', state: 'Gujarat', near: [21.1702, 72.8311] },
  { id: 'thane', name: 'Thane', state: 'Maharashtra', near: [19.2183, 72.9781] },
]

const done = (pct: string) => `${pct}% built (June 2026)`
const sanctioned = (date: string) => `sanctioned ${date}`

export const METRO_BUILDING: MetroBuildingRow[] = [
  { city: 'bengaluru', sl: 1, project: 'Bangalore Metro Rail Project Phase-2', km: 72.09, progress: done('95.70') },
  { city: 'pune', sl: 2, project: 'Pune Metro Line 3 (Maan-Hinjawadi-Shivajinagar, PPP)', km: 23.2, progress: done('95.73') },
  { city: 'delhi', sl: 3, project: 'Delhi Metro Phase IV (3 priority corridors)', km: 65.202, progress: done('82.20') },
  { city: 'kanpur', sl: 4, project: 'Kanpur Metro Rail Project', km: 32.4, progress: done('82.00') },
  { city: 'surat', sl: 5, project: 'Surat Metro Rail Project', km: 40.35, progress: done('81.10') },
  { city: 'bengaluru', sl: 6, project: 'Bangalore Metro Rail Project Phase-2A & 2B', km: 58.19, progress: done('72.75') },
  { city: 'agra', sl: 7, project: 'Agra Metro Rail Project', km: 29.4, progress: done('72.00') },
  { city: 'indore', sl: 8, project: 'Indore Metro Rail Project', km: 31.15, progress: done('64.15') },
  { city: 'bhopal', sl: 9, project: 'Bhopal Metro Rail Project', km: 30.9, progress: done('59.94') },
  { city: 'patna', sl: 10, project: 'Patna Metro Rail Project', km: 32.5, progress: done('53.00') },
  { city: 'chennai', sl: 11, project: 'Chennai Metro Rail Project Phase 2', km: 118.9, progress: done('54.62') },
  { city: 'jaipur', sl: 12, project: 'Jaipur Metro Phase 1D', km: 1.35, progress: done('49') },
  { city: 'pune', sl: 13, project: 'Pune Metro Phase-1 Extension (PCMC to Nigdi)', km: 4.4, progress: done('47.17') },
  { city: 'nagpur', sl: 14, project: 'Nagpur Metro Rail Project Phase-II', km: 43.8, progress: done('40.86') },
  { city: 'kochi', sl: 15, project: 'Kochi Metro Phase II', km: 11.2, progress: done('39.56') },
  { city: 'thane', sl: 16, project: 'Thane Metro Rail Project', km: 29.0, progress: done('9.49') },
  { city: 'pune', sl: 17, project: 'Pune Metro Phase-1 Extension (Swargate to Katraj)', km: 5.464, progress: done('6.2') },
  { city: 'delhi', sl: 18, project: 'Delhi Metro Phase V (A)', km: 16.076, progress: done('5.63') },
  { city: 'bengaluru', sl: 19, project: 'Bangalore Metro Rail Project Phase-3', km: 44.65, progress: done('3.60') },
  { city: 'gurugram', sl: 20, project: 'Millennium City Centre to Cyber City Gurugram', km: 28.5, progress: done('3.3') },
  { city: 'delhi', sl: 21, project: 'Delhi Metro Phase IV (2 remaining corridors)', km: 20.762, progress: done('4.29') },
  { city: 'delhi', sl: 22, project: 'Delhi Metro Phase IV Rithala-Kundli corridor', km: 26.463, progress: done('3.02') },
  { city: 'pune', sl: 23, project: 'Pune Metro Phase 2 (Vanaz to Chandni Chowk, Ramwadi to Wagholi)', km: 12.75, progress: done('1.88') },
  { city: 'pune', sl: 24, project: 'Pune Metro Phase 2, Line 4 (Kharadi to Khadakwasla)', km: 31.63, progress: done('1.30') },
  { city: 'noida', sl: 25, project: 'Noida Metro Aqua Line extension, Depot Station to Boraki MMTH', km: 2.6, progress: sanctioned('24 Jul 2025') },
  { city: 'lucknow', sl: 26, project: 'Lucknow Metro Rail Project Phase 1B', km: 11.165, progress: sanctioned('3 Sep 2025') },
  { city: 'noida', sl: 27, project: 'Noida Metro, Sector 142 to Botanical Garden', km: 11.56, progress: sanctioned('17 Mar 2026') },
  { city: 'ahmedabad', sl: 28, project: 'Ahmedabad Metro Phase 2B', km: 3.33, progress: sanctioned('17 Mar 2026') },
  { city: 'jaipur', sl: 29, project: 'Jaipur Metro Phase 2', km: 41.0, progress: sanctioned('28 Apr 2026') },
  { city: 'ahmedabad', sl: 30, project: 'Ahmedabad Metro Phase 2A', km: 6.032, progress: sanctioned('7 Jul 2026') },
]
