import { CITIES } from '../data/cities'
import type { City, Project } from '../data/types'
import { projectsNearCity } from './filters'
import { cityPath, cityUrl, projectPath, projectUrl, sizeLabel, SITE_URL, typeLabel } from './share'

export interface PageMeta {
  path: string
  title: string
  description: string
  image: string
  imageAlt: string
  jsonLd?: object
}

export function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export const HOME_META: PageMeta = {
  path: '/',
  title: 'Bharat Build — Flagship expressways, bullet trains, metros & airports',
  description:
    'Free map of India’s flagship expressways, bullet train corridors, metros, new airports and mega-bridges, with status, opening targets and sources. No login.',
  image: `${SITE_URL}/og/home.png`,
  imageAlt: 'Bharat Build: flagship corridors across India',
}

export function projectMeta(project: Project): PageMeta {
  const description = `${typeLabel(project)} · ${project.status}. Opens: ${project.expectedOpening}. ${sizeLabel(
    project,
  )} · ${project.sourceAgency}. Sources and status on Bharat Build.`
  return {
    path: projectPath(project),
    title: `${project.name} — status, opening and sources | Bharat Build`,
    description,
    image: `${SITE_URL}/og/p/${project.id}.png`,
    imageAlt: `${project.name} on Bharat Build`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: project.name,
      url: projectUrl(project),
      description,
      dateModified: '2026-12-25',
      isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
    },
  }
}

export function cityMeta(city: City, projects: Project[]): PageMeta {
  const nearby = projectsNearCity(projects, city.id)
  const description = `${nearby.length} flagship infrastructure projects near ${city.name}: expressways, metro, rail and airports, ranked by travel time saved.`
  return {
    path: cityPath(city),
    title: `Infrastructure projects near ${city.name} | Bharat Build`,
    description,
    image: `${SITE_URL}/og/city/${city.id}.png`,
    imageAlt: `Projects near ${city.name} on Bharat Build`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `Projects near ${city.name}`,
      url: cityUrl(city),
      itemListElement: nearby.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: project.name,
        url: projectUrl(project),
      })),
    },
  }
}

/** Replaces the head tags between the SEO markers in index.html. */
export function renderHead(meta: PageMeta): string {
  const url = `${SITE_URL}${meta.path === '/' ? '/' : meta.path}`
  const tags = [
    `<title>${escapeAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeAttr(meta.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="Bharat Build" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />`,
    `<meta property="og:image" content="${meta.image}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeAttr(meta.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${meta.image}" />`,
  ]
  if (meta.jsonLd) {
    tags.push(
      `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`,
    )
  }
  return tags.join('\n    ')
}

export const SEO_START = '<!-- seo:start -->'
export const SEO_END = '<!-- seo:end -->'

export function applyHead(template: string, meta: PageMeta): string {
  const start = template.indexOf(SEO_START)
  const end = template.indexOf(SEO_END)
  if (start < 0 || end < start) throw new Error('index.html is missing the seo markers')
  return `${template.slice(0, start + SEO_START.length)}\n    ${renderHead(meta)}\n    ${template.slice(end)}`
}

export const DIRECTORY_META: PageMeta = {
  path: '/projects',
  title: 'All tracked infrastructure projects in India | Bharat Build',
  description:
    'Directory of every flagship expressway, bullet train, metro, airport and mega-bridge tracked on Bharat Build, with status, opening target, authority and sources.',
  image: `${SITE_URL}/og/home.png`,
  imageAlt: 'Bharat Build project directory',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'All tracked projects',
    url: `${SITE_URL}/projects`,
    isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
  },
}

export const INSIGHTS_META: PageMeta = {
  path: '/insights',
  title: 'India infrastructure insights: status, states and openings | Bharat Build',
  description:
    'Computed from the Bharat Build dataset: projects by category, status and state, openings timeline, and an honest data-completeness report.',
  image: `${SITE_URL}/og/home.png`,
  imageAlt: 'Bharat Build insights',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Bharat Build insights',
    url: `${SITE_URL}/insights`,
    isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
  },
}

export function sitemapXml(projects: Project[]): string {
  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/projects`,
    `${SITE_URL}/insights`,
    ...CITIES.map((city) => cityUrl(city)),
    ...projects.map((project) => projectUrl(project)),
  ]
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${url}</loc><lastmod>2026-12-25</lastmod></url>`),
    '</urlset>',
    '',
  ].join('\n')
}

export function robotsTxt(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
}
