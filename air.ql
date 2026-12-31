[out:json][timeout:300];
area["ISO3166-1"="IN"][admin_level=2]->.in;
nwr["aeroway"="aerodrome"]["iata"](area.in);
out center tags;
