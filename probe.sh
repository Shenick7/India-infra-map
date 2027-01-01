#!/usr/bin/env bash
set -u
OUT="$1"; mkdir -p "$OUT"
node cdp.mjs "$OUT/cdp" https://aai.aero.in/operational-airports https://aai.aero.in/traffic-news
cd "$OUT"
# keep only the two JSON answers we need, under clear names
for f in cdp/resp-*.txt; do
  u=$(grep -F " $(basename "$f") " cdp/cdp-log.txt | awk '{print $NF}')
  case "$u" in
    */operational-airports) cp "$f" operational-airports.json ;;
    */list-aai-traffic-news-data) cp "$f" traffic-news-2026.json ;;
  esac
done
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
mkdir -p traffic
python3 ../pick.py traffic-news-2026.json | while IFS='|' read -r name url; do
  curl -sSL --max-time 90 -A "$UA" -o "traffic/$name" -w "%{http_code} %{size_download} %{content_type} $url\n" "$url" >> fetch-log.txt
  echo "  traffic/$name <- $url" >> fetch-log.txt
done
# the October 2026 annexures found at the old address too
mkdir -p old
for a in Annex2 Annex3 Annex4; do
  curl -sSL --max-time 60 -A "$UA" -o "old/Oct2k26$a.pdf" -w "%{http_code} %{size_download} %{url_effective}\n" "https://www.aai.aero/sites/default/files/traffic-news/Oct2k26$a.pdf" >> fetch-log.txt
done
sha256sum traffic/* old/* operational-airports.json traffic-news-2026.json > SHA256SUMS
rm -rf cdp
printf '%s\n' "# AAI raw files for the Bharat Build Airports page" "" "Fetched by a temporary workflow on probe/airports from aai.aero.in (Airports Authority of India). Government of India content; credit AAI." "operational-airports.json: what https://aai.aero.in/operational-airports loads. traffic-news-2026.json: what https://aai.aero.in/traffic-news loads. traffic/: the monthly Traffic News PDFs for the two newest months, from aaimgmt.aai.aero.in." > README.md
