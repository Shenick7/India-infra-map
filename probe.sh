#!/usr/bin/env bash
set -u
OUT="$1"; mkdir -p "$OUT"; cd "$OUT"
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
get() { # name url
  curl -sSL --max-time 60 -A "$UA" -D "$1.headers" -o "$1" -w "%{http_code} %{url_effective} %{size_download}\n" "$2" >> fetch-log.txt 2>>fetch-err.txt || echo "FAIL $2" >> fetch-log.txt
  echo "$1 <- $2" >> fetch-log.txt
}
get home.html https://aai.aero.in/
get config.js https://aai.aero.in/config.js
JS=$(grep -oE '/assets/index-[A-Za-z0-9_-]+\.js' home.html | head -1)
[ -n "$JS" ] && get index.js "https://aai.aero.in$JS"
get old-traffic.html https://www.aai.aero/en/business-opportunities/aai-traffic-news
get old-home.html https://www.aai.aero/
if [ -f index.js ]; then
  grep -oE 'https?://[A-Za-z0-9./_?=&%-]+' index.js | sort -u > js-urls.txt
  grep -oE '"/[A-Za-z0-9/_-]*(api|Api|API)[A-Za-z0-9/_?=&-]*"' index.js | sort -u > js-api-paths.txt
  grep -oE '"/[a-z0-9-]+(/[a-z0-9-]+){0,3}"' index.js | sort -u > js-paths.txt
  grep -oiE '.{120}traffic.{160}' index.js | head -200 > js-traffic-context.txt
  grep -oiE '.{120}(airport-list|airportlist|list-of-airports|airports list).{160}' index.js | head -100 > js-airportlist-context.txt
  # other chunks
  grep -oE 'assets/[A-Za-z0-9_-]+\.js' index.js | sort -u > js-chunks.txt
fi
cat config.js > /dev/null 2>&1
ls -la >> fetch-log.txt
