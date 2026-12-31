[out:json][timeout:600][maxsize:1073741824];
area["ISO3166-1"="IN"][admin_level=2]->.in;
(
  nwr["railway"="station"]["station"~"^(subway|light_rail|monorail)$"](area.in);
  nwr["public_transport"="station"]["subway"="yes"](area.in);
)->.st;
(
  nwr(around.st:600)["amenity"~"^(hospital|bus_station|university|college|place_of_worship|marketplace|library|police|post_office|cinema|theatre)$"]["name"];
  nwr(around.st:600)["shop"="mall"]["name"];
  nwr(around.st:600)["tourism"~"^(attraction|museum|zoo|viewpoint)$"]["name"];
  nwr(around.st:600)["leisure"~"^(park|stadium)$"]["name"];
  nwr(around.st:600)["railway"="station"]["train"="yes"]["name"];
  nwr(around.st:600)["aeroway"="aerodrome"]["name"];
  nwr(around.st:600)["historic"~"^(monument|fort|memorial|castle)$"]["name"];
);
out center tags;
