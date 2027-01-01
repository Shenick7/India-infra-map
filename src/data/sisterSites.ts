/**
 * The maker's two other sites, linked from Bharat Build.
 *
 * DarshanSlot (temple darshan and seva slot planning) and SJ Tours and Travels (travel agency)
 * are both Shenick Jain's own sites, so the links carry one plain tag, utm_source=bharatbuild,
 * and nothing else.
 *
 * The temple list below was read on 1 Jan 2027 from DarshanSlot's own source, the public repo
 * github.com/Shenick7/Darshancalendar (file src/data/temples.ts, commit eff8326, 31 Dec 2026),
 * which Cloudflare Pages builds into darshanslot.pages.dev. Each temple's page is built at
 * /temple/<id>/ by that repo's scripts/prerender.mjs. Only temple ids, short names, cities and
 * states are copied; nothing else from DarshanSlot is shown here.
 */

export const SISTER_UTM = 'utm_source=bharatbuild'

/** Date the DarshanSlot temple list was read, YYYY-MM-DD. */
export const DARSHANSLOT_READ_ON = '2027-01-01'

export const DARSHANSLOT_SOURCE = {
  label: 'DarshanSlot source, src/data/temples.ts (commit eff8326)',
  url: 'https://github.com/Shenick7/Darshancalendar/blob/eff83262c02b139ae501b7e67f5da9caed51fe02/src/data/temples.ts',
}

export interface SisterSite {
  name: string
  /** Home page, exactly as the site serves it. */
  home: string
  /** What the site is for, in a few words. */
  blurb: string
}

export const DARSHANSLOT: SisterSite = {
  name: 'DarshanSlot',
  home: 'https://darshanslot.pages.dev/',
  blurb: 'temple darshan slots',
}

export const SJ_TRAVEL: SisterSite = {
  name: 'SJ Tours and Travels',
  home: 'https://sjtravel.in/',
  blurb: 'plan the trip',
}

export interface DarshanTemple {
  /** DarshanSlot's own temple id; its page is /temple/<id>/. */
  id: string
  name: string
  /** Town as DarshanSlot writes it. */
  city: string
  /** State or UT, spelt as DarshanSlot and Bharat Build both spell it. */
  state: string
}

export const DARSHAN_TEMPLES: DarshanTemple[] = [
  { id: 'tirumala', name: 'Tirumala TTD', city: 'Tirumala', state: 'Andhra Pradesh' },
  { id: 'ayodhya', name: 'Ayodhya Ram Mandir', city: 'Ayodhya', state: 'Uttar Pradesh' },
  { id: 'kashi', name: 'Kashi Vishwanath', city: 'Varanasi', state: 'Uttar Pradesh' },
  { id: 'mahakal', name: 'Mahakaleshwar', city: 'Ujjain', state: 'Madhya Pradesh' },
  { id: 'shirdi', name: 'Shirdi Sai Baba', city: 'Shirdi', state: 'Maharashtra' },
  { id: 'vaishno-devi', name: 'Vaishno Devi', city: 'Katra', state: 'Jammu and Kashmir' },
  { id: 'sabarimala', name: 'Sabarimala', city: 'Sabarimala', state: 'Kerala' },
  { id: 'somnath', name: 'Somnath', city: 'Prabhas Patan', state: 'Gujarat' },
  { id: 'jagannath', name: 'Jagannath Puri', city: 'Puri', state: 'Odisha' },
  { id: 'rameswaram', name: 'Rameswaram', city: 'Rameswaram', state: 'Tamil Nadu' },
  { id: 'meenakshi', name: 'Meenakshi Amman', city: 'Madurai', state: 'Tamil Nadu' },
  { id: 'padmanabhaswamy', name: 'Padmanabhaswamy', city: 'Thiruvananthapuram', state: 'Kerala' },
  { id: 'guruvayur', name: 'Guruvayur', city: 'Guruvayur', state: 'Kerala' },
  { id: 'siddhivinayak', name: 'Siddhivinayak', city: 'Mumbai', state: 'Maharashtra' },
  { id: 'kedarnath-badrinath', name: 'Kedarnath & Badrinath', city: 'Kedarnath / Badrinath', state: 'Uttarakhand' },
  { id: 'golden-temple', name: 'Golden Temple', city: 'Amritsar', state: 'Punjab' },
  { id: 'kamakhya', name: 'Kamakhya', city: 'Guwahati', state: 'Assam' },
  { id: 'khatu-shyam', name: 'Khatu Shyam Ji', city: 'Khatu', state: 'Rajasthan' },
  { id: 'dwarka', name: 'Dwarkadhish', city: 'Dwarka', state: 'Gujarat' },
  { id: 'banke-bihari', name: 'Banke Bihari', city: 'Vrindavan', state: 'Uttar Pradesh' },
  { id: 'srisailam', name: 'Srisailam', city: 'Srisailam', state: 'Andhra Pradesh' },
  { id: 'omkareshwar', name: 'Omkareshwar', city: 'Omkareshwar', state: 'Madhya Pradesh' },
  { id: 'amarnath', name: 'Amarnath Yatra', city: 'Amarnath Cave', state: 'Jammu and Kashmir' },
]
