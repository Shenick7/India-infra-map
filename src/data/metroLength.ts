/**
 * Metro rail running today, city by city, as the Union Government reported it.
 *
 * Source: Ministry of Housing and Urban Affairs press release "Metro rail network across the
 * country" on PIB (Release ID 2355883, 28 Dec 2026), giving the written reply of the Minister
 * of State in the Rajya Sabha, Annexure-I. Figures are copied as printed there; nothing is
 * rounded, estimated or added. The annexure gives one figure for Delhi and its NCR cities
 * together, so it cannot be split between Delhi, Haryana and Uttar Pradesh.
 */

export interface MetroLengthRow {
  id: string
  /** City or region exactly as the source groups it, in English. */
  name: string
  /** States or UTs the figure covers. More than one means it cannot be given to one state. */
  states: string[]
  /** Operational length in km, as printed. */
  km: number
  kind: 'metro' | 'rapid-rail'
  /** Transit page on Bharat Build, where one exists. */
  transitCity?: string
}

export const METRO_LENGTH_SOURCE = {
  publisher: 'Ministry of Housing and Urban Affairs (PIB)',
  title: 'Metro rail network across the country (Release ID 2355883)',
  url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2355883',
  published: '2026-12-28',
  basis:
    'Written reply by the Minister of State for Housing and Urban Affairs in the Rajya Sabha on 28 Dec 2026, Annexure-I (operational length as on that date). The release does not give the question number.',
  totalKm: 1216,
  cities: 26,
} as const

export const METRO_LENGTH: MetroLengthRow[] = [
  { id: 'delhi-ncr', name: 'Delhi and NCR (Delhi, Noida, Ghaziabad, Faridabad, Ballabgarh, Bahadurgarh, Greater Noida, Gurugram)', states: ['Delhi', 'Haryana', 'Uttar Pradesh'], km: 418.017, kind: 'metro', transitCity: 'delhi' },
  { id: 'rrts', name: 'Delhi–Ghaziabad–Meerut Namo Bharat (RRTS)', states: ['Delhi', 'Uttar Pradesh'], km: 82.15, kind: 'rapid-rail', transitCity: 'delhi' },
  { id: 'mumbai', name: 'Mumbai', states: ['Maharashtra'], km: 120.7, kind: 'metro', transitCity: 'mumbai' },
  { id: 'bengaluru', name: 'Bengaluru', states: ['Karnataka'], km: 103.6, kind: 'metro', transitCity: 'bengaluru' },
  { id: 'kolkata', name: 'Kolkata', states: ['West Bengal'], km: 72.98, kind: 'metro', transitCity: 'kolkata' },
  { id: 'hyderabad', name: 'Hyderabad', states: ['Telangana'], km: 69, kind: 'metro', transitCity: 'hyderabad' },
  { id: 'chennai', name: 'Chennai', states: ['Tamil Nadu'], km: 68.885, kind: 'metro', transitCity: 'chennai' },
  { id: 'ahmedabad', name: 'Ahmedabad–Gandhinagar', states: ['Gujarat'], km: 68.28, kind: 'metro', transitCity: 'ahmedabad' },
  { id: 'pune', name: 'Pune', states: ['Maharashtra'], km: 56.56, kind: 'metro', transitCity: 'pune' },
  { id: 'nagpur', name: 'Nagpur', states: ['Maharashtra'], km: 40.022, kind: 'metro', transitCity: 'nagpur' },
  { id: 'kochi', name: 'Kochi', states: ['Kerala'], km: 28.78, kind: 'metro', transitCity: 'kochi' },
  { id: 'lucknow', name: 'Lucknow', states: ['Uttar Pradesh'], km: 22.878, kind: 'metro', transitCity: 'lucknow' },
  { id: 'indore', name: 'Indore', states: ['Madhya Pradesh'], km: 17.9, kind: 'metro', transitCity: 'indore' },
  { id: 'kanpur', name: 'Kanpur', states: ['Uttar Pradesh'], km: 15.128, kind: 'metro', transitCity: 'kanpur' },
  { id: 'jaipur', name: 'Jaipur', states: ['Rajasthan'], km: 12.1, kind: 'metro', transitCity: 'jaipur' },
  { id: 'bhopal', name: 'Bhopal', states: ['Madhya Pradesh'], km: 6.942, kind: 'metro', transitCity: 'bhopal' },
  { id: 'agra', name: 'Agra', states: ['Uttar Pradesh'], km: 6, kind: 'metro', transitCity: 'agra' },
  { id: 'patna', name: 'Patna', states: ['Bihar'], km: 6, kind: 'metro', transitCity: 'patna' },
]
