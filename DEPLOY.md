# Deploying Bharat Build

Live site: https://bharatbuild-site.pages.dev

Cloudflare Pages project: `bharatbuild-site` (Git-connected to this repo). It auto-deploys from `main` with `npm run build` and output `dist`. No manual uploads are needed.

Do not direct-upload to the old Cloudflare Pages project `bharatbuild`. That project is now only a 301 redirect from `https://bharatbuild.pages.dev` to the live origin.

Previous addresses 301-redirect to the live origin: `https://bharatbuild.pages.dev`, and earlier `https://bharatbuild.darshancalendar.workers.dev`. Do not put those hosts, or any other old origin, back into canonicals, Open Graph tags, the sitemap, robots.txt, JSON-LD, share text or calendar files. The single origin lives in `src/lib/site.ts` (`SITE_URL`).

## Build output

```bash
npm install
npm run build
```

`npm run build` writes `dist/`. Cloudflare Pages publishes that folder from `main`. The output must include:

- `_headers` — security headers, CSP, and cache rules
- `_redirects` — 301s from duplicate `/index.html` URLs to the clean paths
- `404.html`
- both Google Search Console tags on the homepage:
  - `<meta name="google-site-verification" content="C8j1IMQNul5LTM-EijtcLEOZbebk_mgaPHedAntpj6Y" />`
  - `<meta name="google-site-verification" content="SzFfE4HTutb4m8DavqUH1b9DY9-WirBRvpdgAMt0JDQ" />`

Keep existing ICS event UIDs (for example ones ending `@bharatbuild-in.vercel.app`) unchanged; they identify calendar events already saved by users.

The time machine’s current year is the calendar year in Asia/Kolkata. 2026 stays on the slider as history, and `?year=` links keep working.
