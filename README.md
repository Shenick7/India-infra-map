# India Infra Map

A free, zero-login interactive map of India’s flagship upcoming and recently opened mega-infrastructure: expressways, high-speed rail, metro expansions, greenfield airports and mega-bridges.

**India Infra Map — A Shenick Jain Product**

## What it does

- Opens straight onto a dark India map with glowing, color-coded corridors (solid = open, dashed = being built, dotted = planned)
- Filter by category, status, city and opening year; "List" shows every project on the map
- Tap any project for status, opening target, before/after travel time (only where a like-for-like comparison is sourced) and its sources
- Every project and city has its own link (`/p/:id`, `/city/:id`) with its own preview image for WhatsApp and X
- **My City card**: pick a city and share a 1080×1080 image of the projects near it
- **Time machine**: slide from now to 2030 and watch corridors open by their target year; share the year as an image (`/?year=2028`)

## Stack

Static client-side React + Leaflet. Basemap tiles come from Esri World Dark Gray Canvas and need no API key. Project facts are a curated public dataset checked on 25 Dec 2026; each project lists its sources.

`npm run build` also runs `scripts/prerender.ts`, which writes static share pages (`dist/p/*.html`, `dist/city/*.html`), preview images (`dist/og/**`), `sitemap.xml` and `robots.txt`. Images are rendered at build time with resvg and the bundled Inter font (SIL OFL). Nothing runs on a server, so Vercel Hobby stays free.

## Scripts

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Completion percentages are shown only where official (operational projects). Opening dates are targets and may shift with official agency updates. Map lines are approximate.
