import type { Source } from './types'

/** A month (YYYY-MM) or, when only the year was given, a year (YYYY). */
export type When = string

export interface PromiseEntry {
  projectId: string
  /** What was promised, in plain words, e.g. "December 2023". */
  promisedLabel: string
  promised: When
  /** Who gave the date and when it was reported. */
  promisedBy: string
  promisedSource: Source
  /** Opened = the project (or the part promised) has opened; target = today's announced target. */
  nowKind: 'opened' | 'target'
  nowLabel: string
  now: When
  nowSource: Source
  /** Set when "now" covers less than what was promised. */
  scopeNote?: string
}

/**
 * Original promised dates versus today, as of 25 Dec 2026. Only projects where both the
 * earlier promise and today's date have a cited report are listed.
 */
export const PROMISES: PromiseEntry[] = [
  {
    projectId: 'mahsr',
    promisedLabel: 'December 2023',
    promised: '2023-12',
    promisedBy: 'Indian Railways’ original target, reported Sep 2020',
    promisedSource: {
      label: 'The Federal (Sep 2020)',
      url: 'https://thefederal.com/news/indias-bullet-train-project-could-be-delayed-by-at-least-five-years',
    },
    nowKind: 'target',
    nowLabel: 'Whole line by 2029',
    now: '2029',
    nowSource: {
      label: 'Deccan Herald: Railway Minister (Sep 2025)',
      url: 'https://www.deccanherald.com/amp/story/india%2Fentire-mumbai-ahmedabad-section-of-bullet-train-project-will-open-by-2029-ashwini-vaishnaw-3745449',
    },
  },
  {
    projectId: 'delhi-mumbai-expressway',
    promisedLabel: 'January 2023',
    promised: '2023-01',
    promisedBy: 'Centre’s target for the full corridor, reported Jul 2021',
    promisedSource: {
      label: 'Business Standard (Jul 2021)',
      url: 'https://www.business-standard.com/article/economy-policy/all-efforts-being-made-to-complete-delhi-mumbai-expressway-gadkari-121071900818_1.html',
    },
    nowKind: 'target',
    nowLabel: 'Full corridor 2028',
    now: '2028',
    nowSource: {
      label: 'Business Today (Nov 2026)',
      url: 'https://www.businesstoday.in/latest/trends/photo/delhi-mumbai-expressway-whats-open-what-isnt-and-when-it-may-finish-565752-2026-11-05',
    },
  },
  {
    projectId: 'jewar-airport',
    promisedLabel: '29 September 2024',
    promised: '2024-09',
    promisedBy: 'Original Phase 1 deadline, reported Oct 2025',
    promisedSource: {
      label: 'India TV: timeline of delays (Oct 2025)',
      url: 'https://www.indiatvnews.com/business/news/jewar-airport-inauguration-noida-international-airport-a-look-at-the-mega-project-s-timeline-delays-and-milestones-2025-10-27-1014600',
    },
    nowKind: 'opened',
    nowLabel: 'Commercial flights from 15 June 2026',
    now: '2026-06',
    nowSource: {
      label: 'News On AIR (Jun 2026)',
      url: 'https://newsonair.gov.in/noida-international-airport-in-jewar-begins-commercial-flight-operations-this-morning/',
    },
  },
  {
    projectId: 'bengaluru-chennai-expressway',
    promisedLabel: 'March 2024',
    promised: '2024-03',
    promisedBy: 'Nitin Gadkari, Jan 2023',
    promisedSource: {
      label: 'Deccan Herald (Jan 2023)',
      url: 'https://www.deccanherald.com/amp/national/south/bengaluru-chennai-expressway-will-be-ready-by-march-2024-nitin-gadkari-1178183.html',
    },
    nowKind: 'target',
    nowLabel: 'Full road early 2028 (reported)',
    now: '2028',
    nowSource: {
      label: 'OneIndia, citing Deccan Herald (Sep 2026)',
      url: 'https://www.oneindia.com/chennai/chennai-bengaluru-in-3-hours-expressway-may-not-be-fully-ready-before-2028-8200183.html',
    },
  },
  {
    projectId: 'ganga-expressway',
    promisedLabel: 'December 2024',
    promised: '2024-12',
    promisedBy: 'Target before the 2025 Maha Kumbh, reported May 2024',
    promisedSource: {
      label: 'Swarajya (May 2024)',
      url: 'https://swarajyamag.com/news-brief/traffic-on-ganga-expressway-to-commence-by-december-in-time-for-mahakumbh-2025',
    },
    nowKind: 'opened',
    nowLabel: 'Opened 29 April 2026',
    now: '2026-04',
    nowSource: {
      label: 'News On AIR (Apr 2026)',
      url: 'https://newsonair.gov.in/pm-modi-inaugurates-594-km-long-ganga-expressway-connecting-meerut-to-prayagraj/',
    },
  },
  {
    projectId: 'mumbai-line-4',
    promisedLabel: 'July 2021',
    promised: '2021-07',
    promisedBy: 'Original completion date, reported Jan 2025',
    promisedSource: {
      label: 'Free Press Journal (Jan 2025)',
      url: 'https://www.freepressjournal.in/mumbai/mumbai-construction-cost-of-metro-line-4-surges-by-127480-crore-project-delayed-by-5-years',
    },
    nowKind: 'target',
    nowLabel: 'First stretch Jan–Feb 2027',
    now: '2027-01',
    nowSource: {
      label: 'Free Press Journal (Dec 2026)',
      url: 'https://www.freepressjournal.in/mumbai/thane-metro-connectivity-gets-closer-as-cmrs-trials-begin-on-lines-4-and-4a-joint-launch-with-lines-5-and-9-possible',
    },
    scopeNote: 'Today’s target is for the first stretch only; the whole line comes later.',
  },
  {
    projectId: 'namma-pink',
    promisedLabel: '2020',
    promised: '2020',
    promisedBy: 'Then Chief Minister Siddaramaiah’s original deadline, reported Apr 2025',
    promisedSource: {
      label: 'Deccan Herald (Apr 2025)',
      url: 'https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-s-metro-mess-deadlines-and-delays-3500512',
    },
    nowKind: 'opened',
    nowLabel: 'First 7.5 km opened November 2026',
    now: '2026-11',
    nowSource: {
      label: 'Siasat (Nov 2026)',
      url: 'https://www.siasat.com/pink-lines-7-5-km-stretch-to-open-for-commuters-on-november-14-3576124/',
    },
    scopeNote: 'Only the elevated first stretch is open; the underground section is still being built.',
  },
  {
    projectId: 'namma-blue',
    promisedLabel: 'June 2026',
    promised: '2026-06',
    promisedBy: 'Target reported Apr 2025',
    promisedSource: {
      label: 'Deccan Herald (Apr 2025)',
      url: 'https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-s-metro-mess-deadlines-and-delays-3500512',
    },
    nowKind: 'target',
    nowLabel: 'Airport section March 2028',
    now: '2028-03',
    nowSource: {
      label: 'Construction World (2026)',
      url: 'https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/bengaluru-metro-pink-and-blue-lines-get-fresh-deadlines/100969',
    },
  },
]
