/* Optional Desk launcher; game service worker is limited to its own folder. */
(function(){
"use strict";
if(window.__abeGameLauncher||!/^\/app(?:\/|$)/.test(location.pathname))return;
window.__abeGameLauncher=true;
const base="/assets/abenext_theme/games/",themes=new Set(["water","abenext","amna","elastic","royal","emerald","titanium","channeltek","test"]);
let item,link,label,queued=false,preparing=false;
function prewarm(){
 if(preparing||!navigator.onLine||!("serviceWorker" in navigator))return;
 preparing=true;
 navigator.serviceWorker.register(base+"sw.js",{scope:base,updateViaCache:"none"}).catch(()=>{}).finally(()=>{preparing=false;});
}
function mount(){
 if(!document.body)return;
 if(!item){
  item=document.createElement("li");item.className="abe-game-nav-item nav-item";
  link=document.createElement("a");link.className="abe-game-launcher";link.target="_blank";link.rel="noopener noreferrer";link.setAttribute("aria-label","Abenext Game Zone");
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  for(const [k,v] of Object.entries({viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))svg.setAttribute(k,v);
  const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d","M7 7h10a4 4 0 0 1 4 3l1 5a3 3 0 0 1-5 3l-2-2H9l-2 2a3 3 0 0 1-5-3l1-5a4 4 0 0 1 4-3Zm0 3v5m-2-2.5h4m6-.5h.01m3 2h.01");svg.append(p);label=document.createElement("span");link.append(svg,label);item.append(link);
 }
 const nav=Array.from(document.querySelectorAll(".navbar .navbar-nav")).filter(e=>e.isConnected).at(-1);
 const parent=nav||document.body;
 if(item.parentNode!==parent)parent.append(item);
 item.classList.toggle("abe-game-floating",!nav);
 const t=document.documentElement.dataset.theme,theme=themes.has(t)?t:"abenext",profile=window.frappe?.boot?.abenext_game_profile;
 const href=base+"play.html#theme="+theme+(/^[a-f0-9]{64}$/.test(profile||"")?"&profile="+profile:"");
 if(link.getAttribute("href")!==href)link.setAttribute("href",href);
 const online=navigator.onLine,txt=online?"Game Zone":"Offline Games";
 if(label.textContent!==txt)label.textContent=txt;
 link.title=online?"Open Abenext Game Zone in a new tab":"Open offline games without leaving ERP";
 item.classList.toggle("abe-game-offline",!online);
}
function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});}
function init(){mount();new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});new MutationObserver(queue).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});window.addEventListener("online",()=>{mount();prewarm();});window.addEventListener("offline",mount);if("requestIdleCallback" in window)window.requestIdleCallback(prewarm,{timeout:2500});else setTimeout(prewarm,800);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();