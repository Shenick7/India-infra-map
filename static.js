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
(function(){
var poolEl=document.getElementById('quiz-pool'),box=document.getElementById('quiz'),scoreBox=document.getElementById('qz-score');
if(!poolEl||!box||!scoreBox)return;
function quizHash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
function quizRand(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function quizShuffle(n,seed){var r=quizRand(seed),a=[],i,j,k,t;for(i=0;i<n;i++)a.push(i);for(j=n-1;j>0;j--){k=Math.floor(r()*(j+1));t=a[j];a[j]=a[k];a[k]=t}return a}
function quizWeek(ms){var d=new Date(ms+19800000),day=(d.getUTCDay()+6)%7,th=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())+(3-day)*86400000,y=new Date(th).getUTCFullYear(),w=Math.floor((th-Date.UTC(y,0,1))/604800000)+1;return y+'-W'+(w<10?'0':'')+w}
function quizPick(pool,week,n){var order=quizShuffle(pool.length,quizHash('bharat-build-quiz '+week)),out=[],kinds={},subj={},taken={},pass,i,q;
for(pass=0;pass<3&&out.length<n;pass++){for(i=0;i<order.length&&out.length<n;i++){q=pool[order[i]];if(taken[q.id])continue;if(pass<2&&subj[q.s])continue;if(pass<1&&kinds[q.k])continue;taken[q.id]=1;kinds[q.k]=1;subj[q.s]=1;out.push(order[i])}}return out}

var pool;try{pool=JSON.parse(poolEl.textContent)}catch(e){return}
var week=quizWeek(Date.now()),picked=quizPick(pool,week,5),L=['A','B','C','D','E','F'],answered=0,score=0;
var wk=document.querySelector('[data-quiz-week]');if(wk){var p=week.split('-W');wk.textContent='Week '+Number(p[1])+' of '+p[0]}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function link(href,text,ext){var a=el('a',null,text);a.href=href;if(ext){a.rel='noopener';a.target='_blank'}return a}
var list=el('ol','qz-list plain');
picked.forEach(function(idx,n){
  var q=pool[idx],li=el('li'),fs=el('fieldset','qz'),lg=el('legend'),fb=el('div','qz-feedback'),btns=el('div','qz-btns');
  lg.appendChild(el('span','qz-n','Question '+(n+1)));lg.appendChild(document.createTextNode(' '+q.q));fs.appendChild(lg);
  fb.setAttribute('aria-live','polite');
  q.o.forEach(function(opt,i){
    var b=el('button',null,L[i]+'. '+opt);b.type='button';
    b.addEventListener('click',function(){
      if(fs.getAttribute('data-done'))return;fs.setAttribute('data-done','1');answered++;
      var right=i===q.a;if(right)score++;
      Array.prototype.forEach.call(btns.querySelectorAll('button'),function(x,j){x.disabled=true;
        if(j===q.a){x.className='qz-right';x.appendChild(el('span','qz-mark',' \u2713 correct answer'))}
        else if(j===i){x.className='qz-wrong';x.appendChild(el('span','qz-mark',' \u2717 your answer'))}});
      var head=el('p');head.appendChild(el('b',null,right?'Correct!':'Not quite. The answer is '+L[q.a]+'. '+q.o[q.a]+'.'));fb.appendChild(head);
      fb.appendChild(el('p',null,q.e));
      var src=el('p','qz-links');src.appendChild(document.createTextNode('Source: '));src.appendChild(link(q.u,q.c,true));src.appendChild(document.createTextNode(' '));src.appendChild(el('span','tag','Official'));
      src.appendChild(document.createTextNode(' \u00b7 On Bharat Build: '));src.appendChild(link(q.h,q.t,false));fb.appendChild(src);
      if(answered===picked.length)showScore();
    });
    btns.appendChild(b);
  });
  fs.appendChild(btns);fs.appendChild(fb);li.appendChild(fs);list.appendChild(li);
});
box.textContent='';box.setAttribute('data-week',week);box.appendChild(list);
function showScore(){
  var url='https://bharatbuild.darshancalendar.workers.dev/quiz',text='I scored '+score+'/'+picked.length+' on the Bharat Build weekly quiz. '+url;
  scoreBox.textContent='';
  var p=el('p');p.appendChild(document.createTextNode('Your score: '));p.appendChild(el('b','big',score+' out of '+picked.length));scoreBox.appendChild(p);
  scoreBox.appendChild(el('p','muted','A new set of five comes next Monday.'));
  var share=el('button','btn','Share your score');share.type='button';var status=el('p','muted');status.setAttribute('role','status');
  share.addEventListener('click',function(){
    if(navigator.share){navigator.share({text:text}).catch(function(){});return}
    function manual(){var inp=el('input');inp.readOnly=true;inp.value=text;inp.setAttribute('aria-label','Your score to copy');status.textContent='Copy this text:';status.appendChild(inp);inp.select()}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){status.textContent='Copied: '+text},manual)}else manual();
  });
  scoreBox.appendChild(share);scoreBox.appendChild(status);scoreBox.hidden=false;
}
})();
