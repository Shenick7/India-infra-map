/**
 * Install as an app: a service worker that keeps pages people have opened, so they work
 * offline, an offline page, and an /app page that explains installing. Everything is static
 * and free: no push messages, no tracking, nothing sent anywhere.
 */
import { SITE_URL } from './share'
import { esc, layout } from './staticPages'

export const appPath = '/app'
export const offlinePath = '/offline'
/** Bump to make every installed copy drop its old cache on next visit. */
export const SW_VERSION = 'bb-sw-5'

/** Pages and files saved on install, so the core of the site opens with no connection. */
export const PRECACHE = [
  '/',
  '/projects',
  '/near-me',
  '/transit',
  '/states',
  '/leaderboard',
  '/countdown',
  '/compare',
  '/search',
  '/search-index.json',
  '/quiz',
  '/budget',
  '/vande-bharat',
  '/kya-badla',
  '/timeline',
  '/accountability',
  '/data',
  offlinePath,
  appPath,
  '/static.css',
  '/static.js',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
]

/**
 * The service worker. Pages: network first, saved copy when offline, offline page last.
 * Hashed build files: saved copy first. Other own files: saved copy, refreshed in the
 * background. Other sites (map tiles, source links) are never touched.
 */
export function serviceWorkerJs(precache: string[] = PRECACHE): string {
  return `/* Bharat Build service worker. A Shenick Jain Product. */
'use strict';
var CACHE='${SW_VERSION}';
var PRECACHE=${JSON.stringify(precache)};
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(PRECACHE.map(function(u){return c.add(new Request(u,{cache:'reload'})).catch(function(){})}))}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k!==CACHE&&k.indexOf('bb-sw-')===0}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
function put(req,res){if(res&&res.ok&&res.type==='basic'){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(req,copy)})}return res}
self.addEventListener('fetch',function(e){
  var req=e.request;if(req.method!=='GET')return;
  var url=new URL(req.url);if(url.origin!==self.location.origin)return;
  if(url.pathname.indexOf('/og/')===0||url.pathname.indexOf('/ics/')===0)return;
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(function(res){return put(req,res)}).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(hit){return hit||caches.match('${offlinePath}')});
    }));
    return;
  }
  if(url.pathname.indexOf('/assets/')===0){
    e.respondWith(caches.match(req).then(function(hit){return hit||fetch(req).then(function(res){return put(req,res)})}));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    var net=fetch(req).then(function(res){return put(req,res)}).catch(function(){return hit});
    return hit||net;
  }));
});
`
}

/** Registers the service worker and shows the install button where the browser offers it. */
export const INSTALL_JS = `(function(){
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}
var prompt=null,btns=document.querySelectorAll('[data-install]');
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();prompt=e;Array.prototype.forEach.call(btns,function(b){b.hidden=false})});
Array.prototype.forEach.call(btns,function(b){b.addEventListener('click',function(){if(!prompt)return;prompt.prompt();prompt.userChoice.then(function(){prompt=null;Array.prototype.forEach.call(btns,function(x){x.hidden=true})})})});
window.addEventListener('appinstalled',function(){Array.prototype.forEach.call(btns,function(x){x.hidden=true})});
var st=document.querySelector('[data-net]');
function net(){if(st){st.textContent=navigator.onLine?'You are online.':'You are offline. Pages you opened before still work.'}}
window.addEventListener('online',net);window.addEventListener('offline',net);net();
})();
`

export function appPage(): string {
  const body = `
    <section class="intro app-hero">
      <p class="stamp">Aaj aur kal, ek jagah · app</p>
      <h1>Bharat Build on your home screen</h1>
      <p>Install Bharat Build like an app. It opens full screen from its own icon, and the pages you have opened keep working with no internet, on a train or in a tunnel. It is free, there is no account, and it sends you nothing and tracks nothing.</p>
      <p><button type="button" class="btn" data-install hidden>Install Bharat Build</button></p>
      <p class="muted" data-net></p>
    </section>
    <section aria-labelledby="how-android"><h2 id="how-android">Android (Chrome, Edge, Samsung Internet)</h2>
      <ol><li>Tap <b>Install Bharat Build</b> above, if your browser shows it.</li><li>Or open the browser menu (⋮) and tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol></section>
    <section aria-labelledby="how-ios"><h2 id="how-ios">iPhone and iPad (Safari)</h2>
      <ol><li>Tap the <b>Share</b> button.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol></section>
    <section aria-labelledby="how-desktop"><h2 id="how-desktop">Computer (Chrome or Edge)</h2>
      <ol><li>Click <b>Install Bharat Build</b> above, or the install icon at the right of the address bar.</li></ol></section>
    <section aria-labelledby="offline-h"><h2 id="offline-h">What works offline</h2>
      <ul>
        <li>The main pages, saved when the app is installed: ${esc('Projects, Transit, Trains, Budget, States, Leaderboard, Countdown, Compare, Kya badla, Timeline, Delays & costs and Data & sources')}.</li>
        <li>Any other page you have opened once, such as a project, a city or a station.</li>
        <li>Not offline: the map's background tiles and the official source links, because they come from other websites.</li>
      </ul>
      <p class="muted">Saved pages show the facts as they were when you last opened them. Open them again when you are online to get the latest; each page shows the date its facts were checked.</p></section>`
  return layout({
    meta: {
      path: appPath,
      title: 'Install Bharat Build as an app: free, works offline | Bharat Build',
      description: 'Add Bharat Build to your phone’s home screen. Free, no account, and the pages you have opened keep working with no internet.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build as an app',
    },
    active: appPath,
    body,
  })
}

export function offlinePage(): string {
  const body = `
    <section class="intro app-hero">
      <p class="stamp">Offline</p>
      <h1>You are offline</h1>
      <p>This page has not been saved on this device yet. Pages you opened before still work: try <a href="/projects">Projects</a>, <a href="/transit">Transit</a> or <a href="/">the map</a>.</p>
      <p class="muted" data-net></p>
    </section>`
  return layout({
    meta: {
      path: offlinePath,
      title: 'Offline | Bharat Build',
      description: 'You are offline. Pages you opened before still work.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build',
    },
    active: '',
    body,
  })
}

export const INSTALL_CSS = `
.app-hero{border-left:4px solid #3ee0ff;padding-left:14px}
.foot-app{display:inline-flex;gap:6px;align-items:center}
`
