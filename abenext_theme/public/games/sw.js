/* Scope and cache allowlist: game assets only, never ERP pages or API data. */
"use strict";
const CACHE="abe-game-zone-v1";
const PREFIX="abe-game-zone-";
const FILES=["index.html","game-zone.css","game-engine.js","game-zone.js"];
const urls=FILES.map(name=>new URL(name,self.registration.scope).href);
const types=["text/html","text/css","javascript","javascript"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(let i=0;i<urls.length;i++){
  const res=await fetch(new Request(urls[i],{cache:"reload",credentials:"omit",redirect:"error"}));
  if(!res.ok||!String(res.headers.get("Content-Type")||"").toLowerCase().includes(types[i]))throw Error("Game asset unavailable: "+FILES[i]);
  await cache.put(urls[i],res);
 }
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET"||!urls.includes(event.request.url))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(event.request.url);return hit||fetch(event.request);})());
});
