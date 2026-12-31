/* Scope and cache allowlist: game assets only, never ERP pages or API data. */
"use strict";
const CACHE="abe-game-zone-v40";
const PREFIX="abe-game-zone-";
const FILES=["index.html","play.html","game-zone-v2.css","game-engine.js","game-extra.js","game-graphic.js","game-arcade-v9.js","chess-lib.js","game-adventure.js","game-new.js","game-more.js","game-pool.js","game-styles.js","game-records.js","game-audio.js","game-help.js","game-zone-v2.js","game-live.js","game-multiplayer.js","game-social.js","game-experience.js","game-install.js","manifest.json","icon-192.png","icon-512.png","icon-180.png"];
const urls=FILES.map(name=>new URL(name,self.registration.scope).href);
const types=FILES.map(f=>f.endsWith(".html")?"text/html":f.endsWith(".css")?"text/css":f.endsWith(".json")?"json":f.endsWith(".png")?"image/png":"javascript");
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(let i=0;i<urls.length;i++){
  const res=await fetch(new Request(urls[i],{cache:"reload",credentials:"same-origin",redirect:"error"}));
  if(!res.ok||!String(res.headers.get("Content-Type")||"").toLowerCase().includes(types[i]))throw Error("Game asset unavailable: "+FILES[i]+" ("+res.status+", "+res.headers.get("Content-Type")+")");
  await cache.put(urls[i],res);
 }
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 // ERP opens play.html#theme=...; the request's address keeps that part.
 const url=event.request.url.split("#")[0];
 if(event.request.method!=="GET"||!urls.includes(url))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(url);return hit||fetch(event.request);})());
});
