/**
 * "Follow a project": a Follow button on every project page, a /follow page, a small JSON file of
 * each project's current status and target, and a free Atom feed per project.
 *
 * Privacy: the follow list lives only in the visitor's browser (localStorage). Nothing about them
 * is sent anywhere or stored on a server. Because nothing is stored, alerts cannot be pushed to a
 * closed browser: they show when the visitor next opens Bharat Build (as a banner, and as a
 * browser notification if they allowed one). For alerts while away, each project has a feed that
 * any feed reader can watch, and many projects have a calendar reminder.
 */
import type { Project } from '../data/types'
import { STAGE_LABEL } from '../data/types'
import { formatDate, recordFor } from './insights'
import { SITE_URL } from './share'
import { directoryPath, esc, layout } from './staticPages'

export const followPath = '/follow'
export const followDataPath = '/follow/data.json'
export const feedPath = (id: string) => `/feeds/${id}.xml`
export const allFeedPath = '/feeds/all.xml'

/** What a visitor's browser remembers about a followed project, and compares on the next visit. */
export interface FollowSnapshot {
  id: string
  name: string
  status: string
  stage: string
  target: string
  verified: string
  path: string
}

export function snapshot(project: Project): FollowSnapshot {
  const record = recordFor(project)
  return {
    id: project.id,
    name: project.name,
    status: project.status,
    stage: STAGE_LABEL[record.stage],
    target: record.latestTarget?.text ?? 'Not publicly verified',
    verified: record.lastVerified,
    path: directoryPath(project),
  }
}

export function followData(projects: Project[]): { generated: string; projects: FollowSnapshot[] } {
  const verified = projects.map((p) => recordFor(p).lastVerified).sort()
  return { generated: verified.at(-1) ?? '', projects: projects.map(snapshot) }
}

/** Human list of what differs between what was saved and what is on the site now. */
export function changesBetween(before: Pick<FollowSnapshot, 'status' | 'target'>, now: Pick<FollowSnapshot, 'status' | 'target'>): string[] {
  const out: string[] = []
  if (before.status !== now.status) out.push(`Status: ${before.status} → ${now.status}`)
  if (before.target !== now.target) out.push(`Target: ${before.target} → ${now.target}`)
  return out
}

/** The button placed on each project page. Works only with JavaScript; says so without it. */
export function followButton(project: Project): string {
  return `<span class="fw-wrap"><button class="btn ghost fw-btn" type="button" data-follow="${esc(project.id)}" hidden>☆ Follow</button><a class="btn ghost" href="${feedPath(
    project.id,
  )}" title="Feed of status changes for any feed reader">Feed</a></span>`
}

function xmlEsc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function entry(p: FollowSnapshot): string {
  const url = `${SITE_URL}${p.path}`
  const summary = `${p.status} (${p.stage}). Latest stated target: ${p.target}. Checked against official and listed sources on ${formatDate(p.verified)}.`
  return `  <entry>
    <id>${xmlEsc(`${url}#checked-${p.verified}`)}</id>
    <title>${xmlEsc(`${p.name}: ${p.status}`)}</title>
    <link href="${xmlEsc(url)}"/>
    <updated>${p.verified}T00:00:00+05:30</updated>
    <summary>${xmlEsc(summary)}</summary>
  </entry>`
}

/**
 * Atom feed. Each entry's id carries the date the record was last checked, so a feed reader shows
 * a new item whenever the project's status or target is re-checked and updated on Bharat Build.
 */
export function atomFeed(snaps: FollowSnapshot[], title: string, selfPath: string): string {
  const updated = snaps.map((s) => s.verified).sort().at(-1) ?? '2026-12-25'
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${xmlEsc(title)}</title>
  <subtitle>Status and stated targets from Bharat Build, checked against official sources. A Shenick Jain Product.</subtitle>
  <id>${xmlEsc(`${SITE_URL}${selfPath}`)}</id>
  <link rel="self" href="${xmlEsc(`${SITE_URL}${selfPath}`)}"/>
  <link href="${SITE_URL}/projects"/>
  <updated>${updated}T00:00:00+05:30</updated>
  <author><name>Bharat Build</name></author>
${snaps.map(entry).join('\n')}
</feed>
`
}

export function feeds(projects: Project[]): { path: string; xml: string }[] {
  const snaps = projects.map(snapshot)
  return [
    { path: allFeedPath, xml: atomFeed(snaps, 'Bharat Build: all tracked projects', allFeedPath) },
    ...snaps.map((s) => ({ path: feedPath(s.id), xml: atomFeed([s], `Bharat Build: ${s.name}`, feedPath(s.id)) })),
  ]
}

export function followPage(projects: Project[]): string {
  const options = projects
    .map((p) => `<li><a href="${directoryPath(p)}">${esc(p.name)}</a> <a class="src" href="${feedPath(p.id)}">feed</a></li>`)
    .join('')
  const body = `<section class="intro fw-hero">
      <p class="stamp"><span lang="hi">Nazar rakhiye</span> · Follow a project</p>
      <h1>Projects you follow</h1>
      <p>Tap <b>☆ Follow</b> on any project page. When its status or stated target changes on Bharat Build, you see it here and on top of any page the next time you open the site. Free, no login.</p>
      <p class="fw-private"><b>Nothing about you is stored.</b> Your list stays in this browser only. Clearing your browser data clears it.</p>
    </section>
    <section aria-labelledby="fw-h">
      <h2 id="fw-h">Your list</h2>
      <div id="fw-list" aria-live="polite"><p class="muted">Your follow list shows here. It needs JavaScript, because it lives in your browser.</p></div>
      <p class="fw-alerts" hidden><button class="btn" type="button" id="fw-notify">Allow alerts in this browser</button> <span class="muted" id="fw-notify-note"></span></p>
    </section>
    <section class="credits" aria-labelledby="fw-how">
      <h2 id="fw-how">How alerts work, honestly</h2>
      <ul class="plain">
        <li><b>When you open Bharat Build:</b> the site compares each project you follow with what it remembered and tells you what changed. If you allow alerts, your browser shows a notification too.</li>
        <li><b>When the site is closed:</b> pushing an alert to a closed browser needs a server that keeps your browser’s address. Bharat Build doesn’t keep anything about you, so it doesn’t do that.</li>
        <li><b>To hear while away:</b> add a project’s <b>feed</b> to any free feed reader, which checks it for you. There is also <a href="${allFeedPath}">one feed for all projects</a>. Projects with an official target also offer a calendar reminder on their page.</li>
        <li>Changes come only from Bharat Build’s own checks against official sources, shown with the date they were checked.</li>
      </ul>
    </section>
    <details class="fw-all"><summary>All project feeds (${projects.length})</summary><ul class="plain fw-feeds">${options}</ul></details>`
  return layout({
    meta: {
      path: followPath,
      title: 'Follow a project: alerts when status or targets change | Bharat Build',
      description: 'Follow any Indian infrastructure project on Bharat Build and see when its status or stated target changes. Free, no login, nothing stored about you.',
      image: `${SITE_URL}/og/home.png`,
      imageAlt: 'Bharat Build',
    },
    active: followPath,
    body,
  })
}

export const FOLLOW_CSS = `
.fw-hero{border-left:4px solid var(--accent);padding-left:14px}
.fw-private{border:1px dashed var(--ok);border-radius:10px;padding:8px 12px;display:inline-block}
.fw-wrap{display:inline-flex;gap:8px}
.fw-btn[aria-pressed=true]{background:var(--accent);color:var(--btn-text)}
.fw-banner{background:var(--panel);border-bottom:2px solid var(--accent);padding:10px 20px;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.fw-banner p{margin:0}
.fw-item{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:flex-start}
.fw-item h3{margin:0 0 4px;font-size:17px}.fw-chg{color:var(--warn);font-weight:600;margin:4px 0}
.fw-feeds{columns:2 240px;font-size:14px}
`

/** Browser code, appended to static.js. Stores {id: snapshot} under bb-follow in localStorage. */
export const FOLLOW_JS = `
/* follow a project: list kept in localStorage only */
(function(){
var KEY='bb-follow';
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return {}}}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function diff(a,b){var o=[];if(a.status!==b.status)o.push('Status: '+a.status+' → '+b.status);if(a.target!==b.target)o.push('Target: '+a.target+' → '+b.target);return o}
var data=null;
function getData(cb){if(data)return cb(data);fetch('${followDataPath}',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){data=d;cb(d)}).catch(function(){})}
function byId(d){var m={};d.projects.forEach(function(p){m[p.id]=p});return m}
var btns=document.querySelectorAll('[data-follow]');
Array.prototype.forEach.call(btns,function(b){var id=b.getAttribute('data-follow');b.hidden=false;
  var set=function(){var on=!!load()[id];b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'★ Following':'☆ Follow'};set();
  b.addEventListener('click',function(){var f=load();if(f[id]){delete f[id];save(f);set()}else{getData(function(d){var p=byId(d)[id];if(p){f[id]=p;save(f);set()}})}})});
var f=load(),ids=Object.keys(f);
var list=document.getElementById('fw-list');
function render(d){var m=byId(d),f=load(),ids=Object.keys(f);
  if(!ids.length){list.innerHTML='<p>You are not following any project yet. Open a project from the <a href="/projects">projects list</a> and tap ☆ Follow.</p>';return}
  list.innerHTML='<ul class="cards">'+ids.map(function(id){var was=f[id],now=m[id];if(!now)return '<li class="card"><h3>'+esc(was.name)+'</h3><p class="muted">No longer on the tracker.</p></li>';var c=diff(was,now);
    return '<li class="card fw-item"><div><h3><a href="'+esc(now.path)+'">'+esc(now.name)+'</a></h3><p>'+esc(now.status)+' · '+esc(now.target)+'</p>'+(c.length?c.map(function(x){return '<p class="fw-chg">Changed: '+esc(x)+'</p>'}).join(''):'<p class="muted">No change since you followed or last marked seen.</p>')+'<p class="muted">Checked '+esc(now.verified)+'</p></div><div>'+(c.length?'<button class="btn" type="button" data-seen="'+esc(id)+'">Mark as seen</button> ':'')+'<button class="btn ghost" type="button" data-unfollow="'+esc(id)+'">Unfollow</button></div></li>'}).join('')+'</ul>';
  Array.prototype.forEach.call(list.querySelectorAll('[data-seen]'),function(b){b.addEventListener('click',function(){var f=load(),id=b.getAttribute('data-seen');if(m[id]){f[id]=m[id];save(f);render(d)}})});
  Array.prototype.forEach.call(list.querySelectorAll('[data-unfollow]'),function(b){b.addEventListener('click',function(){var f=load();delete f[b.getAttribute('data-unfollow')];save(f);render(d)})});
}
if(list)getData(render);
var na=document.querySelector('.fw-alerts');
if(na&&'Notification' in window){na.hidden=false;var note=document.getElementById('fw-notify-note');var upd=function(){note.textContent=Notification.permission==='granted'?'Alerts are on in this browser.':Notification.permission==='denied'?'Alerts are blocked in this browser’s settings.':''};upd();
  document.getElementById('fw-notify').addEventListener('click',function(){Notification.requestPermission().then(upd)})}
if(ids.length&&!list){getData(function(d){var m=byId(d),changed=ids.filter(function(id){return m[id]&&diff(f[id],m[id]).length});if(!changed.length)return;
  var shown=sessionStorage.getItem('bb-follow-shown');
  var bar=document.createElement('div');bar.className='fw-banner';bar.setAttribute('role','status');
  bar.innerHTML='<p><b>'+changed.length+' project'+(changed.length>1?'s':'')+' you follow changed:</b> '+changed.map(function(id){return esc(m[id].name)}).join(', ')+'</p><a class="btn" href="${followPath}">See what changed</a>';
  var head=document.querySelector('.site-head');if(head&&head.parentNode)head.parentNode.insertBefore(bar,head.nextSibling);
  if(!shown&&'Notification' in window&&Notification.permission==='granted'){try{new Notification('Bharat Build',{body:changed.length+' project'+(changed.length>1?'s':'')+' you follow changed','icon':'/apple-touch-icon.png'})}catch(e){}sessionStorage.setItem('bb-follow-shown','1')}
})}
})();
`
