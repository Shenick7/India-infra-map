/** Stylesheet and script shared by the static pages (written to dist/static.css and dist/static.js). */

export const STATIC_CSS = `
:root{--bg:#07090d;--panel:#0f141b;--line:#243041;--text:#e8eef7;--muted:#9fb0c3;--accent:#3ee0ff;--ok:#3dffa8;--warn:#f0b429;--focus:#ffd166;--btn-text:#04121a;color-scheme:dark}
@media (prefers-color-scheme:light){:root{--bg:#f7f8fa;--panel:#fff;--line:#d5dce5;--text:#10161e;--muted:#4b5a6b;--accent:#006c80;--ok:#08754a;--warn:#8a5a00;--focus:#b35c00;--btn-text:#ffffff;color-scheme:light}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.skip{position:absolute;left:-999px;top:0;background:var(--panel);padding:8px 12px;z-index:9}
.skip:focus{left:8px}
.site-head{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;justify-content:space-between;padding:12px 20px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:5}
.brand{display:flex;gap:10px;align-items:center;color:var(--text);text-decoration:none}
.brand b{display:block;font-size:17px}.brand small{color:var(--muted);font-size:12px}
.mark{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#f0b429,#3ee0ff 60%,#3dffa8)}
.site-head nav{display:flex;flex-wrap:wrap;gap:4px}
.site-head nav a{padding:8px 10px;border-radius:8px;color:var(--text);text-decoration:none;font-size:14px;min-height:40px;display:inline-flex;align-items:center}
.site-head nav a[aria-current=page]{background:var(--panel);outline:1px solid var(--line)}
main{max-width:1080px;margin:0 auto;padding:20px}
h1{font-size:clamp(26px,4vw,36px);line-height:1.2;margin:8px 0 12px}
h2{font-size:21px;margin:28px 0 10px}h3{font-size:17px;margin:18px 0 8px}
.muted,.hint{color:var(--muted)}.hint{font-size:13px;flex-basis:100%;margin:0}
.warn{border-left:4px solid var(--warn);padding:8px 12px;background:var(--panel)}
.intro p{max-width:72ch}
.crumbs{font-size:14px;color:var(--muted)}
.badges{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.st,.cat,.conf,.tag{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:13px;background:var(--panel)}
.st i{width:11px;height:11px;border-radius:50%;display:inline-block;border:2px solid currentColor}
.st-operational i{background:currentColor}
.st-partially-open i{background:linear-gradient(90deg,currentColor 50%,transparent 50%)}
.st-under-construction i{border-style:dashed}
.st-planned i{border-style:dotted}
.cat i{width:10px;height:10px;border-radius:3px;background:var(--c)}
.conf-high{border-color:var(--ok)}.conf-low{border-style:dashed}
.tag{font-size:11px;padding:0 6px}
.nv{color:var(--muted);font-style:italic}
.filters{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:16px 0}
.filters label{display:flex;flex-direction:column;font-size:13px;color:var(--muted);gap:4px}
input,select,button{font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-height:44px}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:10px;background:var(--accent);color:var(--btn-text);border:0;text-decoration:none;font-weight:600;cursor:pointer}
.btn.ghost{background:transparent;color:var(--accent);border:1px solid var(--line)}
.count{color:var(--muted)}
.cards{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px}
.card h2{font-size:17px;margin:0 0 4px}
.mini{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:8px 0 0;font-size:14px}
.mini dt,.facts dt{color:var(--muted);font-size:12px}.mini dd,.facts dd{margin:0}
.facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px 20px}
.facts div{border-bottom:1px solid var(--line);padding-bottom:8px}
.facts small{color:var(--muted)}
.src{font-size:12px;white-space:nowrap}
.timeline{list-style:none;padding:0;border-left:2px solid var(--line);margin-left:6px}
.tl{position:relative;padding:4px 0 12px 18px}
.tl::before{content:"";position:absolute;left:-7px;top:9px;width:12px;height:12px;border-radius:50%;border:2px solid var(--accent);background:var(--accent)}
.tl-target::before{background:var(--bg);border-style:dashed}
.tl-date{font-weight:700;margin-right:8px}.tl-kind{font-size:12px;color:var(--muted);margin-right:6px;text-transform:uppercase;letter-spacing:.04em}
.calc,.acct{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:4px 16px 16px;margin-top:24px}
.calc-form fieldset{border:1px solid var(--line);border-radius:10px;display:flex;flex-wrap:wrap;gap:10px 14px;margin:10px 0}
.calc-form label{display:flex;flex-direction:column;font-size:13px;color:var(--muted);gap:4px;flex:1 1 160px}
.calc-out{display:block;font-size:18px;font-weight:600;margin:8px 0}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px}
table{border-collapse:collapse;width:100%;font-size:14px}caption{text-align:left;padding:8px 10px;color:var(--muted)}
th,td{border-top:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
thead th{background:var(--panel);position:sticky;top:0}
.kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}
.kpis div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px}
.kpis b{display:block;font-size:28px}.kpis span{color:var(--muted);font-size:13px}
.bar-row{display:grid;grid-template-columns:140px 1fr 40px;gap:10px;align-items:center;margin:6px 0}
.bar{height:12px;background:var(--line);border-radius:6px;overflow:hidden;display:block}.bar i{display:block;height:100%}
.plain{padding-left:18px}.events{list-style:none;padding:0}.events li{padding:6px 0;border-bottom:1px solid var(--line)}
details{border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:8px 0;background:var(--panel)}
summary{cursor:pointer;min-height:32px}
.site-foot{border-top:1px solid var(--line);color:var(--muted);font-size:13px;padding:16px 20px;text-align:center}
.side-tabs{display:flex;gap:6px;margin:4px 0 14px;flex-wrap:wrap}
.side-tabs a{padding:8px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--text);font-size:14px;min-height:40px;display:inline-flex;align-items:center}
.side-tabs a[aria-current=page]{background:linear-gradient(135deg,#f0b42933,#3ee0ff33);border-color:var(--accent);font-weight:600}
.transit-hero{border-left:4px solid #f0b429;padding-left:14px}
.stamp{display:inline-block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--warn);border:1px dashed var(--warn);border-radius:6px;padding:2px 8px;margin:0}
.signature{font-weight:600;background:linear-gradient(90deg,#f0b429,#3ee0ff 60%,#3dffa8);-webkit-background-clip:text;background-clip:text;color:transparent}
.swatch{display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:8px;vertical-align:-1px}
.fl{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.chip{display:inline-flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:6px 12px;min-width:120px}
.chip small{color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.05em}.chip b{font-size:22px;font-variant-numeric:tabular-nums}
table.board{background:#0b0d10;color:#ffcf5a;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
table.board caption{font-family:Inter,system-ui,sans-serif}
table.board th,table.board td{border-color:#2a2410}
table.board thead th{background:#14110a;color:#ffcf5a}
table.board th[scope=row]{color:#fff;width:4.5em}
.mins{word-spacing:.5em;letter-spacing:.02em}
.hours{margin:8px 0 16px}
.dir{border-top:1px solid var(--line);margin-top:20px}
.line-fig{margin:12px 0;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px}
.line-fig svg{width:100%;height:auto;max-height:420px;display:block}
.term-label{font:600 13px Inter,system-ui,sans-serif;fill:var(--text)}
.az{columns:3 180px;padding-left:18px}
.results{list-style:none;padding:0;margin:0;flex-basis:100%}
.results li{padding:6px 0;border-top:1px solid var(--line)}.results small{color:var(--muted)}
.fare table{font-size:12px}.fare td,.fare th{padding:4px 6px;text-align:center;white-space:nowrap}
.vert{writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;max-height:140px}
.cards.one-col{grid-template-columns:1fr}.metro-card h3{margin-bottom:4px}.metro-board td:nth-child(2){color:#fff;font-weight:600}.chip-link{text-decoration:none;border-color:#f0b429}.chip-link b{font-size:16px}.chip-link:hover{background:#f0b42922}
.future-wrap{margin-top:28px;border-top:2px dashed var(--line);padding-top:6px}
.card.future{border-style:dashed}
.motto{color:var(--text)}
.more-free-tools{margin:12px auto 0;max-width:720px;text-align:left}
.more-free-tools ul{margin:8px 0 0;padding-left:18px}
.more-free-tools li{margin:6px 0}
.more-free-tools a{color:var(--text)}
@media (min-width:720px){.more-free-tools ul{columns:2;column-gap:24px}.more-free-tools li{break-inside:avoid}}
@media (min-width:1100px){.more-free-tools ul{columns:3}}
.sister{margin:28px 0 8px;border:1px solid var(--line);border-left:4px solid #f0b429;border-radius:12px;padding:12px 14px;background:linear-gradient(135deg,#f0b4290d,#3ee0ff0d)}
.sister-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px}.sister h3{font-size:15px;margin:10px 0 4px}.sister ul{margin:4px 0}
.credits{margin-top:28px;border-top:1px solid var(--line)}
.hash{word-break:break-all;font-size:12px}
@media (prefers-color-scheme:light){table.board{background:#111;color:#ffcf5a}}
[hidden]{display:none!important}
@media (max-width:560px){main{padding:14px}.site-head{position:static}.mini{grid-template-columns:1fr}.bar-row{grid-template-columns:100px 1fr 32px}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
`

/** Vanilla script: directory filters + near me, timeline filters, travel calculator. No network calls. */
export const STATIC_JS = `(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function hav(a,b){var R=6371,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t,h=Math.pow(Math.sin(dLa/2),2)+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.pow(Math.sin(dLo/2),2);return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function segDist(p,a,b){var dx=b[1]-a[1],dy=b[0]-a[0],l=dx*dx+dy*dy;if(!l)return hav(p,a);var t=Math.max(0,Math.min(1,((p[1]-a[1])*dx+(p[0]-a[0])*dy)/l));return hav(p,[a[0]+t*dy,a[1]+t*dx])}
function lineDist(p,line){if(line.length===1)return hav(p,line[0]);var m=Infinity;for(var i=0;i<line.length-1;i++)m=Math.min(m,segDist(p,line[i],line[i+1]));return m}
function fmtH(h){var m=Math.round(h*60),H=Math.floor(m/60),M=m%60;return H?(M?H+'h '+M+'m':H+'h'):M+'m'}
function rupees(n){return '\\u20b9'+Math.round(n).toLocaleString('en-IN')}
var dataEl=$('#bb-data');var data=dataEl?JSON.parse(dataEl.textContent):{};

/* directory */
var form=$('#dir-filters');
if(form){
  var cards=$$('#dir-list .card'),point=null,HI=document.documentElement.lang==='hi';
  var apply=function(){
    var q=form.q.value.trim().toLowerCase(),cat=form.cat.value,st=form.status.value,state=form.state.value,shown=0;
    var dist={};
    if(point&&data.geo){data.geo.forEach(function(g){dist[g.id]=Math.min.apply(null,g.lines.map(function(l){return lineDist(point,l)}))})}
    cards.forEach(function(c){
      var ok=(!q||c.dataset.text.indexOf(q)>=0)&&(!cat||c.dataset.cat===cat)&&(!st||c.dataset.status===st)&&(!state||c.dataset.states.split('|').indexOf(state)>=0);
      var near=$('.near',c);
      if(point){var d=dist[c.dataset.id];ok=ok&&d<=100;near.hidden=!ok;near.textContent=ok?(HI?'\\u0932\\u0917\\u092d\\u0917 '+Math.round(d)+' km (\\u0938\\u0902\\u0915\\u0947\\u0924\\u093e\\u0924\\u094d\\u092e\\u0915 \\u0930\\u0947\\u0916\\u093e \\u0924\\u0915 \\u0938\\u0940\\u0927\\u0940 \\u0926\\u0942\\u0930\\u0940)':'About '+Math.round(d)+' km (straight line to the indicative line)'):'';c.style.order=ok?Math.round(d):9999}else{near.hidden=true;c.style.order=''}
      c.hidden=!ok;if(ok)shown++;
    });
    $('#dir-count').textContent=HI?shown+' \\u092a\\u0930\\u093f\\u092f\\u094b\\u091c\\u0928\\u093e\\u090f\\u0901'+(point?' (100 km \\u0915\\u0947 \\u092d\\u0940\\u0924\\u0930)':''):shown+' project'+(shown===1?'':'s')+(point?' within 100 km':'');
    $('#dir-empty').hidden=shown>0;
  };
  form.addEventListener('input',function(e){if(e.target.name==='city'){point=e.target.value?e.target.value.split(',').map(Number):null}apply()});
  form.addEventListener('submit',function(e){e.preventDefault()});
  var nm=$('#near-me');
  if(nm){if(!('geolocation' in navigator)){nm.hidden=true}else nm.addEventListener('click',function(){
    nm.textContent='Locating\\u2026';
    navigator.geolocation.getCurrentPosition(function(pos){point=[pos.coords.latitude,pos.coords.longitude];form.city.value='';nm.textContent='Using your location';apply()},function(){nm.textContent='Location unavailable'},{maximumAge:600000,timeout:10000,enableHighAccuracy:false});
  })}
  var params=new URLSearchParams(location.search);['q','cat','status','state'].forEach(function(k){if(params.get(k)&&form[k])form[k].value=params.get(k)});
  apply();
}

/* timeline */
var tf=$('#tl-filters');
if(tf){var tApply=function(){var cat=tf.cat.value,state=tf.state.value,st=tf.status.value;
  $$('.events li').forEach(function(li){li.hidden=!((!cat||li.dataset.cat===cat)&&(!state||li.dataset.states.split('|').indexOf(state)>=0)&&(!st||li.dataset.status===st))});
  $$('.year').forEach(function(y){y.hidden=!$$('li',y).some(function(li){return !li.hidden})});};
  tf.addEventListener('input',tApply);tApply();}

/* calculator */
$$('form[data-calc]').forEach(function(f){
  var out=$('.calc-out',f);
  var num=function(n){var v=parseFloat(f[n].value);return isFinite(v)?v:NaN};
  var run=function(){
    var b=num('before'),a=num('after'),t=num('trips');
    if(!(b>=0)||!(a>=0)){out.textContent='Enter both journey times to see the saving.';return}
    var per=Math.max(0,b-a),trips=t>0?t:0;
    var txt='Saves '+fmtH(per)+' a trip, '+fmtH(per*trips)+' a month and '+fmtH(per*trips*12)+' a year.';
    if(b<a)txt='With these times the project would not save time on this trip.';
    var bk=num('beforeKm'),ak=num('afterKm'),kp=num('kmpl'),pr=num('price');
    if(bk>0&&ak>0&&kp>0&&pr>0){var fb=bk/kp*pr,fa=ak/kp*pr,s=(fb-fa)*trips;txt+=' Fuel: '+rupees(fb)+' \\u2192 '+rupees(fa)+' a trip; '+(s>=0?'saves ':'costs ')+rupees(Math.abs(s))+' a month and '+rupees(Math.abs(s*12))+' a year.'}
    out.textContent=txt;
  };
  f.addEventListener('input',run);f.addEventListener('submit',function(e){e.preventDefault()});run();
});
/* transit search: loads the index only when someone types */
var ts=$('#transit-search');
if(ts){var box=ts.q,list=$('#transit-results'),idx=null,loading=false;
  var norm=function(s){return s.toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'')};
  var show=function(){var q=norm(box.value.trim());list.textContent='';if(!q||!idx)return;var parts=q.split(/\\s+/),hits=[];
    for(var i=0;i<idx.length&&hits.length<25;i++){var e=idx[i],hay=norm(e.n+' '+e.c+' '+e.t);if(parts.every(function(p){return hay.indexOf(p)>=0}))hits.push(e)}
    if(!hits.length){var li=document.createElement('li');li.textContent='Nothing found in the official data on this site.';list.appendChild(li);return}
    hits.forEach(function(e){var li=document.createElement('li'),a=document.createElement('a'),sm=document.createElement('small');a.href=e.u;a.textContent=e.n;sm.textContent=' '+e.t+' · '+e.c;li.appendChild(a);li.appendChild(sm);list.appendChild(li)})};
  var load=function(){if(idx||loading)return;loading=true;fetch('/transit/search.json').then(function(r){return r.json()}).then(function(d){idx=d;show()}).catch(function(){list.textContent='Search could not load. Browse the cities below.'})};
  box.addEventListener('focus',load);box.addEventListener('input',function(){load();show()});
  ts.addEventListener('submit',function(e){e.preventDefault()});
  var q0=new URLSearchParams(location.search).get('q');if(q0){box.value=q0;load()}
}
/* table filters: <input data-filter="table-id">, rows carry data-q */
$$('[data-filter]').forEach(function(inp){var t=document.getElementById(inp.getAttribute('data-filter'));if(!t)return;var rows=$$('tbody tr',t),cnt=$('[data-filter-count="'+t.id+'"]');
  var run=function(){var q=inp.value.trim().toLowerCase(),n=0;rows.forEach(function(r){var ok=!q||(r.getAttribute('data-q')||'').indexOf(q)>=0;r.hidden=!ok;if(ok)n++});if(cnt)cnt.textContent=q?(n+' of '+rows.length+' shown'):''};
  inp.addEventListener('input',run);run()});
$$('form[data-nosubmit]').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault()})});
/* copy buttons: <button data-copy="id-of-textarea"> */
$$('[data-copy]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById(b.getAttribute('data-copy'));if(!t)return;var done=function(){var o=b.textContent;b.textContent='Copied';setTimeout(function(){b.textContent=o},1800)};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value).then(done).catch(function(){t.select();document.execCommand('copy');done()})}else{t.select();document.execCommand('copy');done()}})});
/* countdowns: <div data-countdown="YYYY-MM-DD"><b data-days></b></div>, counted in India time */
$$('[data-countdown]').forEach(function(el){var t=Date.parse(el.getAttribute('data-countdown')+'T00:00:00+05:30');var n=Math.ceil((t-Date.now())/86400000);var b=$('[data-days]',el);if(b&&!isNaN(n))b.textContent=String(Math.max(0,n))});
})();
`
