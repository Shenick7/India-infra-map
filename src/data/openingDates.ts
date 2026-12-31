/**
 * Official opening dates for the countdown. Only a date stated by an official source (a
 * government release, ministry or implementing agency) is listed, and it must be a target
 * already kept in the project's verification record (records.ts), which holds the link.
 * News-only dates are never used here.
 *
 * `deadline` is the last day the stated date allows: "by December 2026" is 2026-12-31 and
 * "by 2027" is 2027-12-31. `precision` says how the source put it, so the page can say so.
 */
export interface OpeningDate {
  projectId: string
  /** What is due, in our words, matching the record. */
  what: string
  /** Last day allowed by the stated date, YYYY-MM-DD. */
  deadline: string
  precision: 'day' | 'month' | 'year'
  /** Source id inside the project's record. */
  source: string
  /** The target as the record states it. */
  stated: string
}

export const OPENING_DATES: OpeningDate[] = [
  {
    projectId: 'delhi-phase-4',
    what: 'Priority corridors, opening in stages',
    deadline: '2026-12-31',
    precision: 'month',
    source: 'pib',
    stated: 'Priority corridors in stages by December 2026',
  },
  { projectId: 'chennai-c3', what: 'Chennai Metro Phase II', deadline: '2027-12-31', precision: 'year', source: 'pib', stated: 'Phase II planned to be completed by 2027' },
  { projectId: 'chennai-c4', what: 'Chennai Metro Phase II', deadline: '2027-12-31', precision: 'year', source: 'pib', stated: 'Phase II planned to be completed by 2027' },
  { projectId: 'chennai-c5', what: 'Chennai Metro Phase II', deadline: '2027-12-31', precision: 'year', source: 'pib', stated: 'Phase II planned to be completed by 2027' },
]
