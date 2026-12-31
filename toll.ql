[out:json][timeout:300];
area["ISO3166-1"="IN"][admin_level=2]->.in;
nwr["barrier"="toll_booth"](area.in);
out center tags;
