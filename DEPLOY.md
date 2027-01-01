# Deploying Bharat Build

Live site: https://bharatbuild-site.pages.dev

Cloudflare Pages project: `bharatbuild-site`, linked to this GitHub repo (production branch `main`, build `npm run build`, output `dist`). Every merge to `main` goes live by itself; pull requests get preview builds.

The older Direct Upload project `bharatbuild` (https://bharatbuild.pages.dev) is kept as a fallback and is no longer updated.

The previous address `https://bharatbuild.darshancalendar.workers.dev` 301-redirects to a Pages origin. Do not put that workers.dev host, the older `bharatbuild.pages.dev`, or any other old origin, back into canonicals, Open Graph tags, the sitemap, robots.txt, JSON-LD, share text or calendar files. The single origin lives in `src/lib/site.ts` (`SITE_URL`).

## Build output

```bash
npm install
npm run build
```

The `dist/` folder must include:

- `_headers` — security headers, CSP, and cache rules
- `_redirects` — 301s from duplicate `/index.html` URLs to the clean paths
- `404.html`
- both Google Search Console tags on the homepage:
  - `<meta name="google-site-verification" content="C8j1IMQNul5LTM-EijtcLEOZbebk_mgaPHedAntpj6Y" />`
  - `<meta name="google-site-verification" content="SzFfE4HTutb4m8DavqUH1b9DY9-WirBRvpdgAMt0JDQ" />`

Keep existing ICS event UIDs (for example ones ending `@bharatbuild-in.vercel.app`) unchanged; they identify calendar events already saved by users.

The time machine’s current year is the calendar year in Asia/Kolkata. 2026 stays on the slider as history, and `?year=` links keep working.
