#!/usr/bin/env bash
set -u
OUT="$1"; mkdir -p "$OUT"
node cdp.mjs "$OUT/cdp" https://aai.aero.in/operational-airports https://aai.aero.in/traffic-news https://aai.aero.in/aai-airports
cd "$OUT"
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
mkdir -p old
for m in Nov2k26 NOV2k26 November2k26 Sep2k26 Aug2k26; do for a in Annex3; do
  curl -sSL --max-time 60 -A "$UA" -o "old/$m$a.pdf" -w "%{http_code} %{url_effective} %{size_download}\n" "https://www.aai.aero/sites/default/files/traffic-news/$m$a.pdf" >> fetch-log.txt
done; done
for f in old/*.pdf; do head -c 4 "$f" | grep -q '%PDF' || rm -f "$f"; done
ls -la cdp old >> fetch-log.txt
