/**
 * "Kya badla is hafte" (what changed this week): one edition per week, newest first.
 *
 * Rules, same as the rest of Bharat Build:
 * - Every item comes from an official release (PIB, a ministry, an operator or a regulator) that
 *   was read on the edition's `checkedOn` date. No news reports, no estimates.
 * - Figures are copied as the release states them; the summary is in our own words.
 * - If a release does not give a date, the item says so instead of guessing one.
 * - An item links to the tracked project it touches, when there is one.
 *
 * How a new week is added: read that week's releases from the Ministries of Railways, Road
 * Transport & Highways, Civil Aviation, Housing & Urban Affairs and Ports, Shipping & Waterways
 * (and the PMO for inaugurations), add an edition at the top, and run `npm test`.
 */

export type ChangeKind = 'opened' | 'moved' | 'delayed' | 'approved' | 'milestone'

export const CHANGE_LABEL: Record<ChangeKind, { hi: string; en: string }> = {
  opened: { hi: 'Khula', en: 'Opened or started running' },
  moved: { hi: 'Aage badha', en: 'Moved forward or new target stated' },
  delayed: { hi: 'Der hui', en: 'Delayed or target pushed back' },
  approved: { hi: 'Manzoor', en: 'Approved' },
  milestone: { hi: 'Ginti', en: 'Count or progress figure' },
}

export interface OfficialRelease {
  publisher: string
  title: string
  url: string
  /** Date the release was posted, YYYY-MM-DD. */
  published: string
}

export interface ChangeItem {
  kind: ChangeKind
  /** Short headline in our own words. */
  title: string
  /** What the release says, in our own words, with its figures as stated. */
  summary: string
  /** Date of the event itself when the release gives one (YYYY-MM-DD or YYYY-MM); else omitted. */
  eventDate?: string
  /** Place or route, as named in the release. */
  where?: string
  /** Bharat Build project id this touches, if tracked. */
  projectId?: string
  source: OfficialRelease
}

export interface Edition {
  /** First and last day covered, YYYY-MM-DD (India time). */
  from: string
  to: string
  /** Day the releases were read. */
  checkedOn: string
  /** One-line note shown under the heading. */
  note?: string
  items: ChangeItem[]
}

const RAIL_YER: OfficialRelease = {
  publisher: 'PIB, Ministry of Railways',
  title: 'Year End Review 2026, Ministry of Railways',
  url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355519&reg=3&lang=1',
  published: '2026-12-26',
}

const MOHUA_YER: OfficialRelease = {
  publisher: 'PIB, Ministry of Housing and Urban Affairs',
  title: 'Year End Review of Ministry of Housing and Urban Affairs 2026',
  url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352859&reg=3&lang=1',
  published: '2026-12-22',
}

const PORTS_YER: OfficialRelease = {
  publisher: 'PIB, Ministry of Ports, Shipping and Waterways',
  title: 'Year End Review of Ministry of Ports Shipping and Waterways 2026',
  url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352853&reg=3&lang=1',
  published: '2026-12-22',
}

export const EDITIONS: Edition[] = [
  {
    from: '2026-12-21',
    to: '2026-12-31',
    checkedOn: '2026-12-31',
    note: 'First edition, so it covers the last eleven days of 2026, when ministries published their year-end reviews.',
    items: [
      {
        kind: 'opened',
        title: 'Third Vande Bharat between Jammu Tawi and Srinagar',
        summary:
          'The Railways review says a third Jammu Tawi–Srinagar Vande Bharat train was flagged off on 17 December 2026. Vande Bharat services were extended to Jammu Tawi in April 2026.',
        eventDate: '2026-12-17',
        where: 'Jammu Tawi – Srinagar',
        projectId: 'chenab-usbrl',
        source: RAIL_YER,
      },
      {
        kind: 'milestone',
        title: '170 Vande Bharat services running',
        summary:
          'As on 20 December 2026, 164 Vande Bharat chair car services and 6 Vande Bharat Sleeper services were running, 170 in all. The Sleeper trains carried 6,31,078 passengers between 22 January and 30 November 2026.',
        eventDate: '2026-12-20',
        source: RAIL_YER,
      },
      {
        kind: 'moved',
        title: 'Bullet train: track trials expected by June 2027',
        summary:
          'The Mumbai–Ahmedabad high-speed rail line was about 64% done overall as of November 2026, with all 1,389.5 hectares of land acquired. The Surat–Bilimora stretch (50 km) is energised. Track trials are expected by June 2027 and the first trainset by the end of 2027.',
        eventDate: '2026-11',
        where: 'Mumbai – Ahmedabad',
        projectId: 'mahsr',
        source: RAIL_YER,
      },
      {
        kind: 'milestone',
        title: '58 Amrit Bharat services added in 2026',
        summary:
          'The review counts 58 Amrit Bharat Express services introduced during 2026, taking the total running to 88. It gives no routes or dates for them.',
        source: RAIL_YER,
      },
      {
        kind: 'milestone',
        title: 'Kavach safety system on 2,010 more route km',
        summary:
          'Kavach was commissioned on 2,010 route km in 2026, for 4,309 route km in total, and fitted on 4,551 more locomotives (8,397 in total).',
        source: RAIL_YER,
      },
      {
        kind: 'milestone',
        title: '125.47 km of metro and Namo Bharat added in 2026',
        summary:
          'The Urban Affairs review lists 12 stretches opened in 2026, adding 125.47 km as on 11 December 2026. The latest two: Pune Metro Line 3, Hinjewadi to Shivaji Nagar (23.33 km, 2 November), and Bengaluru Metro Phase 2, Kalena Agrahara to SG Palya (7.5 km, 13 November).',
        eventDate: '2026-12-11',
        source: MOHUA_YER,
      },
      {
        kind: 'opened',
        title: 'Full Delhi–Meerut Namo Bharat corridor',
        summary:
          'The Urban Affairs review, published this week, dates the last two Namo Bharat stretches to 22 February 2026: Meerut South to Modipuram (21 km) and Ashok Nagar to Nizamuddin (6.15 km), completing the Delhi–Meerut corridor.',
        eventDate: '2026-02-22',
        where: 'Delhi – Meerut',
        projectId: 'delhi-meerut-rrts',
        source: MOHUA_YER,
      },
      {
        kind: 'approved',
        title: 'Second container terminal at Kamarajar Port',
        summary: 'The Ports review says the Cabinet approved a second container terminal at Kamarajar Port (Chennai) in November 2026, on a public-private partnership basis.',
        eventDate: '2026-11',
        where: 'Kamarajar Port, Chennai',
        source: PORTS_YER,
      },
    ],
  },
]
