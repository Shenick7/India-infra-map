/**
 * Vande Bharat and Namo Bharat tracker data. Official sources only: Lok Sabha answers and PIB
 * releases from the Ministry of Railways, Ministry of Housing and Urban Affairs and NCRTC.
 *
 * The full list of chair car services comes from the newest official list we could read
 * (src/data/vandeBharatList.ts, as on 5 Aug 2026). Services added after that date are listed
 * from the PIB release that announced them. A launch date is shown only where a PIB release
 * names that exact route; otherwise the page says the date is not linked yet.
 */
import { VB_CHAIR_CAR_AS_ON_2026_08_05 } from './vandeBharatList'

export interface OfficialSource {
  id: string
  publisher: string
  title: string
  url: string
  /** Posted or answered on, YYYY-MM-DD. */
  date: string
}

export const VB_SOURCES: Record<string, OfficialSource> = {
  ls4076: {
    id: 'ls4076',
    publisher: 'Lok Sabha, Ministry of Railways',
    title: 'Unstarred Question 4076: Occupancy rates of Vande Bharat Express trains in West Bengal (list as on 05.08.2026)',
    url: 'https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU4076_q8y5WY.pdf',
    date: '2026-08-12',
  },
  yer2026: {
    id: 'yer2026',
    publisher: 'PIB, Ministry of Railways',
    title: 'Year End Review 2026, Ministry of Railways',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355519&reg=3&lang=1',
    date: '2026-12-26',
  },
  backgrounder: {
    id: 'backgrounder',
    publisher: 'PIB',
    title: 'Vande Bharat Express: Modernising Inter-City Rail Mobility in India',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jan/doc2026116759101.pdf',
    date: '2026-01-16',
  },
  njp2022: {
    id: 'njp2022',
    publisher: 'PIB, Prime Minister’s Office',
    title: 'PM flags off Vande Bharat Express connecting Howrah to New Jalpaiguri via video conferencing',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1887506&reg=48&lang=2',
    date: '2022-12-30',
  },
  nine2023: {
    id: 'nine2023',
    publisher: 'PIB, Prime Minister’s Office',
    title: 'PM flags off nine Vande Bharat Express trains',
    url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1960095&reg=48&lang=2',
    date: '2023-09-24',
  },
  six2024: {
    id: 'six2024',
    publisher: 'PIB Bhubaneswar, Ministry of Railways',
    title: 'PM flagged off six new Vande Bharat Express including Brahmapur–Tatanagar via video conferencing from Jharkhand',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2055269',
    date: '2024-09-15',
  },
  ahd2024: {
    id: 'ahd2024',
    publisher: 'PIB, Prime Minister’s Office',
    title: 'PM inaugurates and lays the foundation stone for multiple development projects worth more than Rs 8,000 crore in Ahmedabad',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2055409&reg=48&lang=2',
    date: '2024-09-16',
  },
  madhubani2025: {
    id: 'madhubani2025',
    publisher: 'PIB, Prime Minister’s Office',
    title: 'PM launches development works worth over Rs 13,480 crore in Madhubani, Bihar',
    url: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2124029',
    date: '2025-04-24',
  },
  four2025: {
    id: 'four2025',
    publisher: 'PIB, Prime Minister’s Office',
    title: 'PM flags off four new Vande Bharat Express trains from Varanasi',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2187690&reg=3&lang=2',
    date: '2025-11-08',
  },
  sleeperBlr2026: {
    id: 'sleeperBlr2026',
    publisher: 'PIB, Ministry of Railways',
    title: 'Union Minister for Railways flags off Bengaluru–Mumbai Vande Bharat Sleeper Express',
    url: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2331297&reg=48&lang=2',
    date: '2026-11-01',
  },
  mohua2026: {
    id: 'mohua2026',
    publisher: 'PIB, Ministry of Housing and Urban Affairs',
    title: 'Year End Review of Ministry of Housing and Urban Affairs 2026',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352859&reg=3&lang=1',
    date: '2026-12-22',
  },
  nbDiwas2026: {
    id: 'nbDiwas2026',
    publisher: 'PIB, Ministry of Housing and Urban Affairs',
    title: 'NCRTC celebrates Namo Bharat Diwas 2026, marking three successful years of Namo Bharat operations',
    url: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2324914&reg=48&lang=2',
    date: '2026-10-18',
  },
}

/** Headline counts, as the Railways stated them. */
export const VB_TOTALS = {
  asOn: '2026-12-20',
  chairCar: 164,
  sleeper: 6,
  source: 'yer2026',
} as const

export interface LaunchEvent {
  date: string
  what: string
  /** Routes exactly as the release names them. */
  routes: string[]
  source: string
}

/** Launch events read in official releases, oldest first. */
export const VB_LAUNCHES: LaunchEvent[] = [
  { date: '2019-02-15', what: 'First Vande Bharat Express starts', routes: ['New Delhi – Kanpur – Prayagraj – Varanasi'], source: 'backgrounder' },
  { date: '2022-09-30', what: 'First Vande Bharat 2.0 trainset flagged off', routes: ['Gandhinagar – Mumbai Central'], source: 'backgrounder' },
  { date: '2022-12-30', what: 'Vande Bharat for West Bengal flagged off', routes: ['Howrah – New Jalpaiguri'], source: 'njp2022' },
  {
    date: '2023-09-24',
    what: 'Nine Vande Bharat trains flagged off together',
    routes: ['Udaipur – Jaipur', 'Tirunelveli – Madurai – Chennai', 'Hyderabad – Bengaluru', 'Vijayawada – Chennai (via Renigunta)', 'Patna – Howrah', 'Kasaragod – Thiruvananthapuram', 'Rourkela – Bhubaneswar – Puri', 'Ranchi – Howrah', 'Jamnagar – Ahmedabad'],
    source: 'nine2023',
  },
  {
    date: '2024-09-15',
    what: 'Six Vande Bharat trains flagged off from Jharkhand',
    routes: ['Brahmapur – Tata', 'Rourkela – Howrah', 'Tata – Patna', 'Deoghar – Varanasi', 'Gaya – Howrah', 'Bhagalpur – Howrah'],
    source: 'six2024',
  },
  {
    date: '2024-09-16',
    what: 'Vande Bharat trains flagged off from Ahmedabad, with India’s first Namo Bharat Rapid Rail',
    routes: ['Nagpur – Secunderabad', 'Kolhapur – Pune', 'Agra Cantt – Banaras', 'Durg – Visakhapatnam', 'Pune – Hubballi', 'Varanasi – Delhi (first 20-coach Vande Bharat)'],
    source: 'ahd2024',
  },
  { date: '2025-11-08', what: 'Four Vande Bharat trains flagged off from Varanasi', routes: ['Banaras – Khajuraho', 'Firozpur – Delhi', 'Lucknow – Saharanpur', 'Ernakulam – Bengaluru'], source: 'four2025' },
  { date: '2026-01-22', what: 'First Vande Bharat Sleeper starts regular service', routes: ['Howrah – Kamakhya (27575/27576)'], source: 'ls4076' },
  { date: '2026-10-31', what: 'Vande Bharat Sleeper flagged off, as the next day’s release reports', routes: ['Varanasi – New Delhi'], source: 'sleeperBlr2026' },
  { date: '2026-11-01', what: 'Vande Bharat Sleeper flagged off by the Railways Minister', routes: ['SMVT Bengaluru – CSMT Mumbai'], source: 'sleeperBlr2026' },
  { date: '2026-12-17', what: 'Third Vande Bharat between Jammu Tawi and Srinagar flagged off', routes: ['Jammu Tawi – Srinagar'], source: 'yer2026' },
]

/**
 * Launch date for a service in the official list, only where a release above names the same two
 * end stations. Keyed by train number pair.
 */
export const VB_LAUNCH_BY_NUMBER: Record<string, { date: string; source: string }> = {
  '22435/22436': { date: '2019-02-15', source: 'backgrounder' },
  '20901/20902': { date: '2022-09-30', source: 'backgrounder' },
  '22301/22302': { date: '2022-12-30', source: 'njp2022' },
  '20665/20666': { date: '2023-09-24', source: 'nine2023' },
  '22347/22348': { date: '2023-09-24', source: 'nine2023' },
  '20835/20836': { date: '2023-09-24', source: 'nine2023' },
  '20897/20898': { date: '2023-09-24', source: 'nine2023' },
  '20891/20892': { date: '2024-09-15', source: 'six2024' },
  '20871/20872': { date: '2024-09-15', source: 'six2024' },
  '22499/22500': { date: '2024-09-15', source: 'six2024' },
  '22303/22304': { date: '2024-09-15', source: 'six2024' },
  '20101/20102': { date: '2024-09-16', source: 'ahd2024' },
  '20673/20674': { date: '2024-09-16', source: 'ahd2024' },
  '20175/20176': { date: '2024-09-16', source: 'ahd2024' },
  '20829/20830': { date: '2024-09-16', source: 'ahd2024' },
  '20669/20670': { date: '2024-09-16', source: 'ahd2024' },
  '26505/26506': { date: '2025-11-08', source: 'four2025' },
  '26461/26462': { date: '2025-11-08', source: 'four2025' },
  '26651/26652': { date: '2025-11-08', source: 'four2025' },
}

export interface Service {
  numbers?: string
  name: string
  kind: 'chair-car' | 'sleeper'
  /** Where the service is listed. */
  listedIn: string
  launch?: { date: string; source: string }
}

/** Every service we can name from official sources: the 5 Aug 2026 list plus later additions. */
export function allServices(): Service[] {
  const chair: Service[] = VB_CHAIR_CAR_AS_ON_2026_08_05.map(([numbers, name]) => ({
    numbers,
    name,
    kind: 'chair-car',
    listedIn: 'ls4076',
    launch: VB_LAUNCH_BY_NUMBER[numbers],
  }))
  return [
    ...chair,
    { name: 'Jammu Tawi – Srinagar (third service)', kind: 'chair-car', listedIn: 'yer2026', launch: { date: '2026-12-17', source: 'yer2026' } },
    { numbers: '27575/27576', name: 'Howrah – Kamakhya', kind: 'sleeper', listedIn: 'ls4076', launch: { date: '2026-01-22', source: 'ls4076' } },
    { name: 'Varanasi – New Delhi', kind: 'sleeper', listedIn: 'sleeperBlr2026', launch: { date: '2026-10-31', source: 'sleeperBlr2026' } },
    { name: 'SMVT Bengaluru – CSMT Mumbai', kind: 'sleeper', listedIn: 'sleeperBlr2026', launch: { date: '2026-11-01', source: 'sleeperBlr2026' } },
  ]
}

/** Officially announced, not yet confirmed as running on this page. */
export const VB_ANNOUNCED: { what: string; status: string; source: string }[] = [
  { what: 'Vande Bharat Sleeper from Bengaluru towards Hubballi, then Pune and Mumbai', status: 'Named as the next Sleeper for Karnataka', source: 'sleeperBlr2026' },
  { what: 'Vande Bharat between Bengaluru and Mangaluru', status: 'Expected “within the next few weeks” after electrification and testing, as of 1 Nov 2026', source: 'sleeperBlr2026' },
  { what: '800 Vande Bharat trains by 2030 and 4,500 by 2047', status: 'Stated as a vision, not a schedule', source: 'backgrounder' },
]

export const NAMO_BHARAT = {
  corridor: {
    name: 'Delhi – Ghaziabad – Meerut Namo Bharat',
    km: 82,
    events: [
      { date: '2023-10-20', text: 'Prime Minister inaugurates the corridor’s first 17 km priority section, Sahibabad to Duhai Depot', source: 'nbDiwas2026' },
      { date: '2026-02-22', text: 'Meerut South to Modipuram (21 km) and Ashok Nagar to Nizamuddin (6.15 km) open; the Prime Minister dedicates the entire 82 km corridor', source: 'mohua2026' },
    ],
    riders: { text: 'Over 1.1 lakh commuters a day, with a one-day peak of about 1.68 lakh', asOf: '2026-10-18', source: 'nbDiwas2026' },
    projectId: 'delhi-meerut-rrts',
  },
  next: [
    { what: 'Delhi – Panipat – Karnal and Delhi – Gurugram – Behror', status: '“Likely to receive the approval soon”', source: 'nbDiwas2026' },
    { what: 'Ghaziabad – Jewar and Noida – Faridabad – Gurgaon', status: 'At the detailed project report (DPR) stage', source: 'nbDiwas2026' },
  ],
  rapidRail: {
    servicesRunning: 4,
    asOf: '2026-12-26',
    note: 'Four Namo Bharat Rapid Rail services run, on Bhuj – Ahmedabad and Jaynagar – Patna.',
    source: 'yer2026',
    events: [
      { date: '2024-09-16', text: 'India’s first Namo Bharat Rapid Rail inaugurated, Ahmedabad – Bhuj', source: 'ahd2024' },
      { date: '2025-04-24', text: 'Namo Bharat Rapid Rail flagged off between Jaynagar and Patna', source: 'madhubani2025' },
    ],
  },
}
