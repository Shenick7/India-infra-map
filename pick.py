# Reads the traffic-news list the AAI page loaded and prints "<month>-<title>|<url>" for the two newest months.
import json, re, sys
d = json.load(open(sys.argv[1]))
base = d['filePath'].rstrip('/')
for m in d['data'][:2]:
    for x in m['news_data']:
        slug = re.sub(r'[^A-Za-z0-9]+', '-', x['title']).strip('-')[:40]
        print(f"{m['month_name']}{x['news_date']}-{slug}.pdf|{base}/{x['upload_file']}")
