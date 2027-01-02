/**
 * Projects near me: tap "Use my location" or type a six-digit PIN code, then see tracked
 * projects sorted by straight-line distance, with a radius of 10, 25, 50 or 100 km.
 *
 * Location stays in the browser. A PIN is looked up in the bundled India Post directory
 * already served as /pin/<first three digits>.json (same origin). Nothing is sent to a
 * third-party geocoder. Distances use each project's indicative line, not a surveyed alignment.
 */
import { PROJECTS } from '../data/projects'
import { CATEGORY_META, type LatLng, type Project } from '../data/types'
import { distanceToCorridorKm } from './geo'
import { DATA_AS_OF, formatDate, recordFor } from './insights'
import { PINS, pinDataDir, type PinFile, type PinRow } from './pincode'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const nearMePath = '/near-me'
export const RADII_KM = [10, 25, 50, 100] as const
export type RadiusKm = (typeof RADII_KM)[number]
export const DEFAULT_RADIUS_KM: RadiusKm = 25
export const NOT_PUBLISHED = 'not published'
export const PIN_PATTERN = /^[1-9][0-9]{5}$/
export const PIN_LOAD_ERROR = "Couldn't load PIN data right now, please try again"

export function isRadiusKm(n: number): n is RadiusKm {
  return (RADII_KM as readonly number[]).includes(n)
}

export function parseRadius(value: string | null | undefined): RadiusKm {
  const n = Number(value)
  return isRadiusKm(n) ? n : DEFAULT_RADIUS_KM
}

export function isPinCode(value: string): boolean {
  return PIN_PATTERN.test(value)
}

export function formatKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return NOT_PUBLISHED
  if (km < 1) return 'under 1 km'
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

export function progressLabel(pct: number | null | undefined): string {
  return pct == null ? NOT_PUBLISHED : `${pct}%`
}

export function openingLabel(text: string | null | undefined): string {
  const t = text?.trim()
  return t ? t : NOT_PUBLISHED
}

export function categoryLabel(project: Pick<Project, 'category'>): string {
  return CATEGORY_META[project.category]?.label ?? NOT_PUBLISHED
}

export function statusLabel(status: string | null | undefined): string {
  const t = status?.trim()
  return t ? t : NOT_PUBLISHED
}

export interface PinHit {
  pin: string
  lat: number
  lon: number
  district: string
  state: string
}

export type PinLookup =
  | { ok: true; hit: PinHit }
  | { ok: false; reason: 'invalid' | 'unknown' | 'no-location' }

export function lookupPin(pin: string, file: PinFile = PINS): PinLookup {
  const code = pin.trim()
  if (!isPinCode(code)) return { ok: false, reason: 'invalid' }
  const row = file.pins.find((r) => r[0] === code)
  if (!row) return { ok: false, reason: 'unknown' }
  return pinFromRow(row)
}

export function pinFromRow(row: PinRow): PinLookup {
  const [pin, lat, lon, district, state] = row
  if (lat == null || lon == null) return { ok: false, reason: 'no-location' }
  return { ok: true, hit: { pin, lat, lon, district, state } }
}

export function corridorDistanceKm(point: LatLng, project: Pick<Project, 'waypoints' | 'segments'>): number {
  const lines = project.segments ?? [project.waypoints]
  return Math.min(...lines.map((line) => distanceToCorridorKm(point, line)))
}

export interface NearbyHit {
  project: Project
  km: number
}

export function projectsNearPoint(point: LatLng, radiusKm: number, projects: Project[] = PROJECTS): NearbyHit[] {
  const out: NearbyHit[] = []
  for (const project of projects) {
    const km = corridorDistanceKm(point, project)
    if (km <= radiusKm) out.push({ project, km })
  }
  return out.sort((a, b) => a.km - b.km || a.project.name.localeCompare(b.project.name))
}

export interface NearMeSource {
  label: string
  url: string
  published: string
}

export interface NearMeProject {
  id: string
  name: string
  cat: string
  status: string
  pct: number | null
  opening: string
  verified: string
  agency: string
  source: NearMeSource | null
  page: string
  map: string
  lines: LatLng[][]
}

export function nearMeCatalog(projects: Project[] = PROJECTS): NearMeProject[] {
  return projects.map((project) => {
    const record = recordFor(project)
    const source = record.sources.find((s) => s.official) ?? record.sources[0]
    return {
      id: project.id,
      name: project.name,
      cat: categoryLabel(project),
      status: statusLabel(project.status),
      pct: project.completionPct,
      opening: openingLabel(project.expectedOpening),
      verified: formatDate(record.lastVerified),
      agency: project.sourceAgency,
      source: source ? { label: source.publisher, url: source.url, published: source.published } : null,
      page: directoryPath(project),
      map: `/p/${project.id}`,
      lines: project.segments ?? [project.waypoints],
    }
  })
}

export interface ShareListItem {
  name: string
  km: number
  status: string
}

export function shareListUrl(opts: { pin?: string; km: number }): string {
  const params = new URLSearchParams()
  if (opts.pin && isPinCode(opts.pin)) params.set('pin', opts.pin)
  params.set('km', String(opts.km))
  return `${SITE_URL}${nearMePath}?${params.toString()}`
}

export function shareListText(opts: {
  pin?: string
  place?: string
  km: number
  items: ShareListItem[]
}): string {
  const where = opts.pin
    ? `PIN ${opts.pin}${opts.place ? ` (${opts.place})` : ''}`
    : 'my location'
  const lines = [
    `Projects near ${where} within ${opts.km} km on Bharat Build`,
    opts.items.length
      ? opts.items.map((item, i) => `${i + 1}. ${item.name} — ${formatKm(item.km)} — ${item.status}`).join('\n')
      : `No tracked projects within ${opts.km} km.`,
    '',
    shareListUrl({ pin: opts.pin, km: opts.km }),
    'Bharat Build — A Shenick Jain Product',
  ]
  return lines.join('\n')
}

/**
 * Read a PIN prefix file. A missing file (404) means that prefix has no PIN codes.
 * Any other HTTP failure, or a body that is not a JSON object, is a load failure.
 */
export function readPinGroup(status: number, body: string): Record<string, unknown> | null {
  if (status === 404) return {}
  if (status < 200 || status >= 300) return null
  try {
    const parsed = JSON.parse(body) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

export function pinMessage(reason: 'invalid' | 'unknown' | 'no-location', pin: string): string {
  if (reason === 'invalid') return 'Please type a six-digit PIN code, like 110001.'
  if (reason === 'unknown') return `No post office with PIN code ${pin} is in India Post's directory.`
  return `India Post lists no usable location for PIN code ${pin}, so distances can't be worked out.`
}

const pinMeta = PINS

export function nearMePage(projects: Project[] = PROJECTS, file: PinFile = pinMeta): string {
  const catalog = nearMeCatalog(projects)
  const withProgress = catalog.filter((p) => p.pct != null).length
  const body = `
    <section class="near-hero">
      <p class="eyebrow">Projects near me</p>
      <h1>Infrastructure projects near you</h1>
      <p class="lede">Use your location, or type a six-digit PIN code, to see Bharat Build's tracked expressways, rail corridors, metros, airports, bridges and ports sorted by distance. Your location stays in this browser.</p>
    </section>
    <section class="near-controls" aria-labelledby="near-how">
      <h2 id="near-how" class="sr-only">Find projects</h2>
      <button type="button" id="near-locate" class="btn">Use my location</button>
      <form id="near-pin-form" class="near-pin-form" role="search" autocomplete="off" novalidate>
        <label for="near-pin">PIN code</label>
        <input id="near-pin" name="pin" inputmode="numeric" maxlength="6" placeholder="110001" />
        <button type="submit" class="btn">Show projects</button>
      </form>
      <fieldset class="near-radius">
        <legend>Radius</legend>
        ${RADII_KM.map(
          (km) =>
            `<label class="near-radius-opt"><input type="radio" name="km" value="${km}"${km === DEFAULT_RADIUS_KM ? ' checked' : ''} /> ${km} km</label>`,
        ).join('')}
      </fieldset>
      <p class="hint">Location is used only in this browser to measure straight-line distance to each project's indicative line. A PIN code is matched to India Post's bundled directory on this site. Nothing is sent to another server.</p>
    </section>
    <div class="near-toolbar">
      <p id="near-status" class="count" aria-live="polite">Choose a location or a PIN code to see nearby projects.</p>
      <button type="button" id="near-share" class="btn ghost" hidden>Share this list</button>
    </div>
    <ol id="near-list" class="near-list"></ol>
    <p id="near-empty" class="empty" hidden>No tracked projects fall inside this radius. Try 50 km or 100 km.</p>
    <noscript>
      <p class="warn">This list needs JavaScript so your location never has to leave the phone. You can still <a href="/projects">browse every project</a> or open <a href="/pincode">Mera pin code</a>.</p>
    </noscript>
    <section class="near-notes">
      <h2>How to read this</h2>
      <ul>
        <li>Distances are straight lines to each project's indicative map line, not road distances. Map lines are sketches, not surveyed alignments.</li>
        <li>A PIN code covers an area. Its location here is the average of its post offices' coordinates as India Post lists them, after leaving out any more than 40 km from the rest.</li>
        <li>Progress is shown only where an official completion percentage is in the dataset (${withProgress} of ${catalog.length} projects, all of them fully open). Every other project says “${NOT_PUBLISHED}”.</li>
        <li>Expected completion is the opening text already published on each project page. Targets are not guarantees.</li>
        <li>The directory filter on <a href="/projects">Projects</a> still has a shorter “Use my location” view. This page is the full list, with PIN codes, radius and sharing.</li>
      </ul>
    </section>
    <section class="near-sources">
      <h2>Where this comes from</h2>
      <ul>
        <li>Projects: Bharat Build's <a href="/projects">verified tracker</a>. Facts checked against linked sources on ${esc(formatDate(DATA_AS_OF))}. Each card names its source and the date the record was last verified.</li>
        <li>PIN codes: <a href="${esc(file.sourceUrl)}" rel="noopener" target="_blank">${esc(file.source)}</a>${file.datasetUpdated ? `, last updated by India Post on ${esc(formatDate(String(file.datasetUpdated).slice(0, 10)))}` : ''}${file.fetched ? `, read ${esc(formatDate(file.fetched))}` : ''}. Licence: <a href="${esc(file.licenceUrl)}" rel="noopener" target="_blank">${esc(file.licence)}</a>. ${file.pinCodes.toLocaleString('en-IN')} PIN codes; ${file.pinCodesWithoutLocation.toLocaleString('en-IN')} have no usable location, so no distances are shown for them.</li>
      </ul>
    </section>`
  return layout({
    meta: {
      path: nearMePath,
      title: 'Projects near me: India infrastructure by location or PIN code | Bharat Build',
      description:
        'See tracked Indian expressways, metros, rail corridors, airports, bridges and ports near your location or PIN code, sorted by distance, with status, progress and sources.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Projects near me on Bharat Build',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Projects near me',
        url: `${SITE_URL}${nearMePath}`,
        description:
          'Tracked Indian infrastructure projects near your location or PIN code, sorted by distance, with sourced status and targets.',
        isPartOf: { '@type': 'WebSite', name: 'Bharat Build', url: SITE_URL },
      },
    },
    active: nearMePath,
    body,
    data: { nearMe: catalog, pinDir: pinDataDir, radii: RADII_KM, defaultKm: DEFAULT_RADIUS_KM },
  })
}

export const NEAR_ME_CSS = `
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.near-hero .lede{max-width:68ch}
.near-controls{display:flex;flex-direction:column;gap:12px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px;margin:16px 0}
.near-controls .btn{width:100%;justify-content:center}
.near-pin-form{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}
.near-pin-form label{grid-column:1/-1;font-size:13px;color:var(--muted)}
.near-pin-form input{font-size:16px;letter-spacing:.12em;width:100%;min-height:48px}
.near-pin-form .btn{width:auto;min-width:8.5rem}
.near-radius{border:1px solid var(--line);border-radius:10px;margin:0;padding:10px;display:flex;flex-wrap:wrap;gap:8px}
.near-radius legend{padding:0 6px;color:var(--muted);font-size:13px}
.near-radius-opt{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:999px;background:var(--bg)}
.near-radius-opt input{min-height:auto;width:18px;height:18px}
.near-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:8px 0 12px}
.near-toolbar .btn{min-height:44px}
.near-list{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.near-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px}
.near-card h2{font-size:18px;margin:0 0 6px}
.near-card .near-km{font-weight:700;color:var(--accent);margin:0 0 8px}
.near-card dl{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin:8px 0}
.near-card dt{color:var(--muted);font-size:12px}
.near-card dd{margin:0}
.near-card .near-links{display:flex;flex-wrap:wrap;gap:10px 16px;margin:10px 0 0}
.near-card .near-links a,.near-card dd a{min-height:44px;display:inline-flex;align-items:center}
@media (min-width:720px){
  .near-controls{flex-direction:row;flex-wrap:wrap;align-items:flex-end}
  .near-controls .btn#near-locate{width:auto}
  .near-pin-form{flex:1 1 280px}
  .near-list{grid-template-columns:1fr 1fr}
}
@media (max-width:560px){
  .near-card dl{grid-template-columns:1fr}
  .near-pin-form{grid-template-columns:1fr}
  .near-pin-form .btn{width:100%}
}
`

/** Browser script: geolocation stays on the device; PIN lookup is a same-origin /pin/*.json fetch. */
export const NEAR_ME_JS = `(function(){
'use strict';
var root=document.getElementById('near-list');
if(!root)return;
var dataEl=document.getElementById('bb-data');
var data=dataEl?JSON.parse(dataEl.textContent):{};
var catalog=data.nearMe||[];
var pinDir=data.pinDir||'/pin';
var statusEl=document.getElementById('near-status');
var emptyEl=document.getElementById('near-empty');
var shareBtn=document.getElementById('near-share');
var locateBtn=document.getElementById('near-locate');
var form=document.getElementById('near-pin-form');
var pinInput=document.getElementById('near-pin');
var cache={};
var point=null,pin='',place='',km=data.defaultKm||25,lastItems=[];
function e(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function hav(a,b){var R=6371,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t,h=Math.pow(Math.sin(dLa/2),2)+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.pow(Math.sin(dLo/2),2);return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function segDist(p,a,b){var dx=b[1]-a[1],dy=b[0]-a[0],l=dx*dx+dy*dy;if(!l)return hav(p,a);var t=Math.max(0,Math.min(1,((p[1]-a[1])*dx+(p[0]-a[0])*dy)/l));return hav(p,[a[0]+t*dy,a[1]+t*dx])}
function lineDist(p,line){if(!line||!line.length)return Infinity;if(line.length===1)return hav(p,line[0]);var m=Infinity;for(var i=0;i<line.length-1;i++)m=Math.min(m,segDist(p,line[i],line[i+1]));return m}
function dist(p,proj){var m=Infinity,lines=proj.lines||[];for(var i=0;i<lines.length;i++)m=Math.min(m,lineDist(p,lines[i]));return m}
function fmtKm(n){if(!(n>=0)||!isFinite(n))return 'not published';if(n<1)return 'under 1 km';if(n<10)return n.toFixed(1)+' km';return Math.round(n)+' km'}
function published(v){return v==null||v===''?'not published':v}
function radius(){var el=document.querySelector('input[name=km]:checked');var n=el?Number(el.value):25;return n===10||n===25||n===50||n===100?n:25}
function setRadius(n){var el=document.querySelector('input[name=km][value="'+n+'"]');if(el)el.checked=true;km=radius()}
function say(msg){if(statusEl)statusEl.textContent=msg}
function writeUrl(){if(!history.replaceState)return;var q=new URLSearchParams();if(pin)q.set('pin',pin);q.set('km',String(km));history.replaceState(null,'',location.pathname+'?'+q.toString())}
function card(item){
  var src=item.source?'<a href="'+e(item.source.url)+'" rel="noopener" target="_blank">'+e(item.source.label)+'</a>':'not published';
  var verified=item.verified?e(item.verified):'not published';
  return '<li class="near-card"><h2><a href="'+e(item.page)+'">'+e(item.name)+'</a></h2>'+
    '<p class="near-km">'+fmtKm(item.km)+' away</p>'+
    '<dl>'+
    '<div><dt>Category</dt><dd>'+e(published(item.cat))+'</dd></div>'+
    '<div><dt>Status</dt><dd>'+e(published(item.status))+'</dd></div>'+
    '<div><dt>Progress</dt><dd>'+(item.pct==null?'not published':e(item.pct)+'%')+'</dd></div>'+
    '<div><dt>Expected completion</dt><dd>'+e(published(item.opening))+'</dd></div>'+
    '<div><dt>Data source</dt><dd>'+src+(item.agency?' · '+e(item.agency):'')+'</dd></div>'+
    '<div><dt>Last verified</dt><dd>'+verified+'</dd></div>'+
    '</dl>'+
    '<p class="near-links"><a href="'+e(item.page)+'">Project page</a><a href="'+e(item.map)+'">Open on the map</a></p></li>';
}
function render(){
  km=radius();
  if(!point){root.innerHTML='';if(emptyEl)emptyEl.hidden=true;if(shareBtn)shareBtn.hidden=true;return}
  var hits=[];
  for(var i=0;i<catalog.length;i++){var d=dist(point,catalog[i]);if(d<=km)hits.push({p:catalog[i],km:d})}
  hits.sort(function(a,b){return a.km-b.km||a.p.name.localeCompare(b.p.name)});
  lastItems=hits.map(function(h){return{name:h.p.name,km:h.km,status:h.p.status,page:h.p.page}});
  root.innerHTML=hits.map(function(h){var row=h.p;row.km=h.km;return card(row)}).join('');
  if(emptyEl)emptyEl.hidden=hits.length>0;
  if(shareBtn)shareBtn.hidden=false;
  var where=pin?('PIN '+pin+(place?' · '+place:'')):'your location';
  say(hits.length+' project'+(hits.length===1?'':'s')+' within '+km+' km of '+where+', nearest first. Straight-line distance to each indicative line.');
  writeUrl();
}
function usePoint(lat,lon,nextPin,nextPlace){
  point=[lat,lon];pin=nextPin||'';place=nextPlace||'';
  if(locateBtn&&!pin)locateBtn.textContent='Using your location';
  render();
}
function failPin(msg){point=null;pin='';place='';root.innerHTML='';if(emptyEl)emptyEl.hidden=true;if(shareBtn)shareBtn.hidden=true;say(msg)}
function lookupPin(code){
  if(!/^[1-9][0-9]{5}$/.test(code)){failPin('Please type a six-digit PIN code, like 110001.');return}
  var pre=code.slice(0,3);
  say('Looking up PIN '+code+'…');
  var done=function(group){
    var a=group&&group[code];
    if(!a){failPin('No post office with PIN code '+code+' is in India Post\\'s directory.');return}
    if(!a.ll){failPin('India Post lists no usable location for PIN code '+code+', so distances can\\'t be worked out.');return}
    usePoint(a.ll[0],a.ll[1],code,(a.d&&a.s)?(a.d+', '+a.s):'');
  };
  if(cache[pre])return done(cache[pre]);
  fetch(pinDir+'/'+pre+'.json').then(function(r){
    if(r.status===404)return {};
    if(!r.ok)throw new Error('pin-http');
    return r.text().then(function(t){
      var j=JSON.parse(t);
      if(!j||typeof j!=='object'||Array.isArray(j))throw new Error('pin-body');
      return j;
    });
  }).then(function(j){cache[pre]=j;done(j)}).catch(function(){failPin("Couldn't load PIN data right now, please try again")});
}
if(locateBtn){
  if(!('geolocation' in navigator)){locateBtn.hidden=true;say('This browser cannot share a location. Type a PIN code instead.')}
  else locateBtn.addEventListener('click',function(){
    locateBtn.textContent='Locating…';
    navigator.geolocation.getCurrentPosition(function(pos){
      if(pinInput)pinInput.value='';
      usePoint(pos.coords.latitude,pos.coords.longitude,'','');
    },function(err){
      locateBtn.textContent='Use my location';
      var msg='Location unavailable. Type a PIN code instead.';
      if(err&&err.code===1)msg='Location permission was denied. Type a PIN code instead.';
      say(msg);
    },{maximumAge:600000,timeout:12000,enableHighAccuracy:false});
  });
}
if(form)form.addEventListener('submit',function(ev){ev.preventDefault();lookupPin((pinInput&&pinInput.value||'').trim())});
document.querySelectorAll('input[name=km]').forEach(function(el){el.addEventListener('change',function(){if(point)render();else{km=radius();writeUrl()}})});
function shareText(){
  var where=pin?('PIN '+pin+(place?' ('+place+')':'')):'my location';
  var lines=['Projects near '+where+' within '+km+' km on Bharat Build'];
  if(!lastItems.length)lines.push('No tracked projects within '+km+' km.');
  else lastItems.forEach(function(item,i){lines.push((i+1)+'. '+item.name+' — '+fmtKm(item.km)+' — '+item.status)});
  var q=new URLSearchParams();if(pin)q.set('pin',pin);q.set('km',String(km));
  lines.push('',location.origin+'/near-me?'+q.toString(),'Bharat Build — A Shenick Jain Product');
  return lines.join('\\n');
}
if(shareBtn)shareBtn.addEventListener('click',function(){
  var text=shareText();
  var url=(function(){var q=new URLSearchParams();if(pin)q.set('pin',pin);q.set('km',String(km));return location.origin+'/near-me?'+q.toString()})();
  var done=function(){var o=shareBtn.textContent;shareBtn.textContent='List ready to share';setTimeout(function(){shareBtn.textContent=o},1800)};
  if(navigator.share){navigator.share({title:'Projects near me · Bharat Build',text:text,url:url}).then(done).catch(function(){})}
  else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){var o=shareBtn.textContent;shareBtn.textContent='Copied';setTimeout(function(){shareBtn.textContent=o},1800)}).catch(function(){window.prompt('Copy this list',text)})}
  else window.prompt('Copy this list',text);
});
var params=new URLSearchParams(location.search);
if(params.get('km'))setRadius(Number(params.get('km')));
var startPin=params.get('pin');
if(startPin){if(pinInput)pinInput.value=startPin;lookupPin(startPin)}
})();
`
