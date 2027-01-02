# Bharat Build

A free, zero-login map and directory of India’s major infrastructure: expressways, high-speed rail, regional and freight rail, metro lines, airports, bridges and ports, with sourced status, costs and targets.

**Bharat Build — A Shenick Jain Product**

## What it does

- Opens straight onto a dark India map with glowing, color-coded corridors (solid = open, dashed = being built, dotted = planned)
- Filter by category, status, city and opening year; "List" shows every project on the map
- Tap any project for status, opening target, before/after travel time (only where a like-for-like comparison is sourced) and its sources
- Every project and city has its own link (`/p/:id`, `/city/:id`) with its own preview image for WhatsApp and X
- **Projects near me** (`/near-me`): use your location or a six-digit PIN code, pick a 10/25/50/100 km radius, and share the nearby list. Location stays in the browser; PIN codes use the bundled India Post directory
- **My City card**: pick a city and share a 1080×1080 image of the projects near it
- **Time machine**: slide from now to 2030 and watch corridors open by their target year; share the year as an image (`/?year=2028`)

## Static pages (work without JavaScript)

- `/projects` directory with search, category, status, state and “near me” filters (location stays in the browser)
- `/projects/:id` project page: key facts, approved and revised cost, original and latest target, timeline, delays and cost changes, travel calculator, limitations and sources
- `/states` and `/states/:slug` dashboards counted from the dataset, with coverage notes instead of rankings
- `/timeline` documented events by year, kept apart from stated targets
- `/accountability` targets that moved and cost changes, with sources and no speculation
- `/data` methods, confidence levels, completeness and the full source inventory

## Data

`src/data/projects.ts` holds map-facing facts; `src/data/records.ts` holds one verification record per project (authority, stage, costs, targets, milestones, sources, last-verified date, confidence, limitations). Costs and sources shown anywhere come only from the records. Missing figures show as “Not publicly verified”. `src/lib/records.test.ts` enforces the schema: every figure must point at a listed https source, actual events cannot be dated after the review date, “high” confidence needs an official source, and map status must match the stage.

## Stack

Static client-side React + Leaflet. Basemap tiles come from Esri World Dark Gray Canvas and need no API key. Project facts are a curated public dataset checked on 25 Dec 2026; each project lists its sources.

The live site is https://bharatbuild-site.pages.dev (Cloudflare Pages project `bharatbuild-site`, which auto-deploys from `main`). See [DEPLOY.md](DEPLOY.md) for the origin, verification tags, and the `_headers` / `_redirects` files that every build must keep.

`npm run build` also runs `scripts/prerender.ts`, which writes static share pages (`dist/p/*.html`, `dist/city/*.html`), preview images (`dist/og/**`), `sitemap.xml`, `robots.txt`, `_headers`, `_redirects` and `404.html`. Images are rendered at build time with resvg and the bundled Inter font (SIL OFL). Nothing runs on a server.

## Scripts

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Completion percentages are shown only where official (operational projects). Opening dates are targets and may shift with official agency updates. Map lines are indicative sketches, not surveyed alignments.
