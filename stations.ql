[out:json][timeout:300];
area["ISO3166-1"="IN"][admin_level=2]->.in;
(
  nwr["railway"="station"]["station"~"^(subway|light_rail|monorail)$"](area.in);
  nwr["public_transport"="station"]["subway"="yes"](area.in);
  nwr["public_transport"="station"]["light_rail"="yes"](area.in);
  nwr["public_transport"="station"]["monorail"="yes"](area.in);
)->.st;
.st out center tags;
