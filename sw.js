/* Bharat Build service worker. A Shenick Jain Product. */
'use strict';
var CACHE='bb-sw-2';
var PRECACHE=["/","/projects","/transit","/states","/leaderboard","/countdown","/budget","/vande-bharat","/kya-badla","/timeline","/accountability","/data","/offline","/app","/static.css","/static.js","/manifest.webmanifest","/favicon.svg","/icon-192.png","/icon-512.png"];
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
      return caches.match(req,{ignoreSearch:true}).then(function(hit){return hit||caches.match('/offline')});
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
