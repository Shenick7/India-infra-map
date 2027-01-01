(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function hav(a,b){var R=6371,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t,h=Math.pow(Math.sin(dLa/2),2)+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.pow(Math.sin(dLo/2),2);return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function segDist(p,a,b){var dx=b[1]-a[1],dy=b[0]-a[0],l=dx*dx+dy*dy;if(!l)return hav(p,a);var t=Math.max(0,Math.min(1,((p[1]-a[1])*dx+(p[0]-a[0])*dy)/l));return hav(p,[a[0]+t*dy,a[1]+t*dx])}
function lineDist(p,line){if(line.length===1)return hav(p,line[0]);var m=Infinity;for(var i=0;i<line.length-1;i++)m=Math.min(m,segDist(p,line[i],line[i+1]));return m}
function fmtH(h){var m=Math.round(h*60),H=Math.floor(m/60),M=m%60;return H?(M?H+'h '+M+'m':H+'h'):M+'m'}
function rupees(n){return '\u20b9'+Math.round(n).toLocaleString('en-IN')}
var dataEl=$('#bb-data');var data=dataEl?JSON.parse(dataEl.textContent):{};

/* directory */
var form=$('#dir-filters');
if(form){
  var cards=$$('#dir-list .card'),point=null;
  var apply=function(){
    var q=form.q.value.trim().toLowerCase(),cat=form.cat.value,st=form.status.value,state=form.state.value,shown=0;
    var dist={};
    if(point&&data.geo){data.geo.forEach(function(g){dist[g.id]=Math.min.apply(null,g.lines.map(function(l){return lineDist(point,l)}))})}
    cards.forEach(function(c){
      var ok=(!q||c.dataset.text.indexOf(q)>=0)&&(!cat||c.dataset.cat===cat)&&(!st||c.dataset.status===st)&&(!state||c.dataset.states.split('|').indexOf(state)>=0);
      var near=$('.near',c);
      if(point){var d=dist[c.dataset.id];ok=ok&&d<=100;near.hidden=!ok;near.textContent=ok?'About '+Math.round(d)+' km (straight line to the indicative line)':'';c.style.order=ok?Math.round(d):9999}else{near.hidden=true;c.style.order=''}
      c.hidden=!ok;if(ok)shown++;
    });
    $('#dir-count').textContent=shown+' project'+(shown===1?'':'s')+(point?' within 100 km':'');
    $('#dir-empty').hidden=shown>0;
  };
  form.addEventListener('input',function(e){if(e.target.name==='city'){point=e.target.value?e.target.value.split(',').map(Number):null}apply()});
  form.addEventListener('submit',function(e){e.preventDefault()});
  var nm=$('#near-me');
  if(nm){if(!('geolocation' in navigator)){nm.hidden=true}else nm.addEventListener('click',function(){
    nm.textContent='Locating\u2026';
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
    if(bk>0&&ak>0&&kp>0&&pr>0){var fb=bk/kp*pr,fa=ak/kp*pr,s=(fb-fa)*trips;txt+=' Fuel: '+rupees(fb)+' \u2192 '+rupees(fa)+' a trip; '+(s>=0?'saves ':'costs ')+rupees(Math.abs(s))+' a month and '+rupees(Math.abs(s*12))+' a year.'}
    out.textContent=txt;
  };
  f.addEventListener('input',run);f.addEventListener('submit',function(e){e.preventDefault()});run();
});
/* transit search: loads the index only when someone types */
var ts=$('#transit-search');
if(ts){var box=ts.q,list=$('#transit-results'),idx=null,loading=false;
  var norm=function(s){return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')};
  var show=function(){var q=norm(box.value.trim());list.textContent='';if(!q||!idx)return;var parts=q.split(/\s+/),hits=[];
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
(function(){
var els=document.querySelectorAll('[data-deadline]');if(!els.length)return;
var ist=new Date(Date.now()+19800000),today=Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth(),ist.getUTCDate());
Array.prototype.forEach.call(els,function(el){
  var p=el.getAttribute('data-deadline').split('-').map(Number),d=Math.round((Date.UTC(p[0],p[1]-1,p[2])-today)/86400000);
  var t=el.querySelector('[data-cd-text]');if(t)t.textContent=d>1?d.toLocaleString('en-IN')+' days left':d===1?'1 day left':d===0?'Last day today':'Date missed';
  el.className=el.className.replace(/cd-(counting|today|missed)/,'cd-'+(d>0?'counting':d===0?'today':'missed'));
  var m=el.querySelector('.cd-missed');if(m)m.hidden=d>=0;
});
})();

/* follow a project: list kept in localStorage only */
(function(){
var KEY='bb-follow';
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return {}}}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function diff(a,b){var o=[];if(a.status!==b.status)o.push('Status: '+a.status+' → '+b.status);if(a.target!==b.target)o.push('Target: '+a.target+' → '+b.target);return o}
var data=null;
function getData(cb){if(data)return cb(data);fetch('/follow/data.json',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(d){data=d;cb(d)}).catch(function(){})}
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
  bar.innerHTML='<p><b>'+changed.length+' project'+(changed.length>1?'s':'')+' you follow changed:</b> '+changed.map(function(id){return esc(m[id].name)}).join(', ')+'</p><a class="btn" href="/follow">See what changed</a>';
  var head=document.querySelector('.site-head');if(head&&head.parentNode)head.parentNode.insertBefore(bar,head.nextSibling);
  if(!shown&&'Notification' in window&&Notification.permission==='granted'){try{new Notification('Bharat Build',{body:changed.length+' project'+(changed.length>1?'s':'')+' you follow changed','icon':'/apple-touch-icon.png'})}catch(e){}sessionStorage.setItem('bb-follow-shown','1')}
})}
})();
