[out:json][timeout:600];
area["ISO3166-1"="IN"][admin_level=2]->.in;
(
  nwr["railway"="station"]["station"!~"^(subway|light_rail|monorail)$"]["subway"!="yes"]["name"](area.in);
  nwr["railway"="halt"]["name"](area.in);
);
out center tags;
