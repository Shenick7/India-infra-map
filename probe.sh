#!/usr/bin/env bash
set -u
OUT="$1"; mkdir -p "$OUT"; cd "$OUT"
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
get() { # name url
  curl -sSL --max-time 60 -A "$UA" -D "$1.headers" -o "$1" -w "%{http_code} %{url_effective} %{size_download} %{content_type}\n" "$2" >> fetch-log.txt 2>>fetch-err.txt || echo "FAIL $2" >> fetch-log.txt
  echo "  $1 <- $2" >> fetch-log.txt
}
for c in PageLayout-CRb4JXjr Archive-DR9vEgZr OperationalAirports-DRqbkuLT Home-CBIrGJHj Sitemap-Dx496y5x SearchPage-CSB_kYrx; do
  get "$c.js" "https://aai.aero.in/assets/$c.js"
done
get sitemap.xml https://aai.aero.in/sitemap.xml
get robots.txt https://aai.aero.in/robots.txt
# Old Drupal file paths for monthly traffic annexures
mkdir -p old
for m in Nov2k26 Oct2k26 Sep2k26 Mar2k26 Nov2k25 Mar2k25; do
  for a in Annex2 Annex3 Annex4; do
    get "old/$m$a.pdf" "https://www.aai.aero/sites/default/files/traffic-news/$m$a.pdf"
  done
done
get old/aaidocs.html "https://www.aai.aero/sites/default/files/"
get mgmt-root.html "https://aaimgmt.aai.aero.in/"
# keep only real PDFs
for f in old/*.pdf; do head -c 4 "$f" | grep -q '%PDF' || mv "$f" "$f.notpdf"; done
# drop big non-pdf duplicates of the SPA shell
for f in old/*.notpdf; do [ "$(wc -c < "$f")" = 8736 ] && rm -f "$f"; done
ls -la . old >> fetch-log.txt
