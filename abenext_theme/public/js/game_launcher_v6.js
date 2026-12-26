/* Desk-only lightweight Game Zone launcher. Game preparation belongs to the game page, never Desk startup. */
(function(){
"use strict";
if(window.__abeGameLauncher||!/^\/app(?:\/|$)/.test(location.pathname))return;
window.__abeGameLauncher=true;
const base="/assets/abenext_theme/games/",themes=new Set(["water","abenext","amna","elastic","royal","emerald","titanium","channeltek","test","light","dark","automatic"]);
const slotId="abe-game-launcher-slot";
let item,link,label,queued=false,observer;
function make(){
 if(item)return;
 item=document.createElement("li");item.id=slotId;item.className="abe-game-nav-item nav-item";
 link=document.createElement("a");link.className="abe-game-launcher";link.target="_blank";link.rel="noopener noreferrer";
 link.setAttribute("aria-label","Abenext Game Zone");
 // Capture the current palette only when the player opens the game.
 // Support ordinary clicks, middle clicks and the browser context menu.
 for(const event of ["click","auxclick","contextmenu"])link.addEventListener(event,()=>update(true));
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 for(const [k,v] of Object.entries({viewBox:"0 0 24 24",width:"20",height:"20",fill:"none",stroke:"currentColor","stroke-width":"1.85","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",focusable:"false"}))svg.setAttribute(k,v);
 const outline=document.createElementNS(ns,"path");outline.setAttribute("d","M7.1 6.5h9.8a4.6 4.6 0 0 1 4.4 3.8l.9 5a3 3 0 0 1-5 2.8L15 16h-6l-2.2 2.1a3 3 0 0 1-5-2.8l.9-5a4.6 4.6 0 0 1 4.4-3.8Z");
 const controls=document.createElementNS(ns,"path");controls.setAttribute("d","M7.5 10v4m-2-2h4m6-1h.01m2.5 2.5h.01");controls.setAttribute("stroke-width","2.1");
 svg.append(outline,controls);label=document.createElement("span");link.append(svg,label);item.append(link);
}
function visible(el){
 if(!el?.isConnected)return false;
 const r=el.getBoundingClientRect();
 if(r.width<1||r.height<1||r.right<=0||r.bottom<=0||r.left>=window.innerWidth||r.top>=window.innerHeight)return false;
 for(let a=el;a&&a.nodeType===1;a=a.parentElement){
  const s=getComputedStyle(a);
  if(a.hidden||s.display==="none"||s.visibility==="hidden"||s.visibility==="collapse"||Number(s.opacity)===0)return false;
 }
 return true;
}
function fullyVisible(el){
 if(!visible(el))return false;
 const r=el.getBoundingClientRect(),tolerance=1;
 if(r.left< -tolerance||r.right>window.innerWidth+tolerance||r.top< -tolerance||r.bottom>window.innerHeight+tolerance)return false;
 for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){
  const s=getComputedStyle(a),b=a.getBoundingClientRect();
  const clipped=v=>/^(hidden|clip|scroll|auto|overlay)$/.test(v);
  if(clipped(s.overflowX)&&(r.left<b.left-tolerance||r.right>b.right+tolerance))return false;
  if(clipped(s.overflowY)&&(r.top<b.top-tolerance||r.bottom>b.bottom+tolerance))return false;
 }
 return true;
}
const anchorSelector=".dropdown-notifications, .dropdown-help, .dropdown-avatar, .navbar-notifications, [data-menu='notifications']";
function candidates(){
 return Array.from(document.querySelectorAll(".navbar .navbar-nav, .navbar ul.nav, .navbar .navbar-right, .navbar .navbar-actions"))
  .filter(n=>!n.closest("#navbar-breadcrumbs, .navbar-breadcrumbs, .breadcrumb, .dropdown-menu")&&!n.matches("#navbar-breadcrumbs, .navbar-breadcrumbs, .breadcrumb")&&visible(n))
  .sort((a,b)=>Number(!!b.querySelector(anchorSelector))-Number(!!a.querySelector(anchorSelector))||b.getBoundingClientRect().right-a.getBoundingClientRect().right);
}
function setFloating(on){
 item.classList.toggle("abe-game-floating",on);
 if(on){item.classList.remove("abe-game-icon-only");if(item.parentNode!==document.body)document.body.append(item);}
}
// Capture only the applied Desk palette for this authenticated boot profile.
const colorKey="abe-game-zone:desk-colors:v1:";
const hex=v=>/^#[0-9a-f]{6}$/i.test(v||"")?v.toLowerCase():null;
function capturePalette(theme,profile){
 if(!/^[a-f0-9]{64}$/.test(profile||""))return;
 const root=document.documentElement;
 const custom=root.dataset.abStudio==="on"&&root.dataset.abStudioTheme===root.dataset.theme;
 const computed=getComputedStyle(document.body);
 const primary=custom?hex(root.style.getPropertyValue("--abts-accent").trim()):hex(computed.getPropertyValue("--ab-workspace-accent").trim());
 const secondary=custom?hex(root.style.getPropertyValue("--abts-accent2").trim()):null;
 const data=JSON.stringify({theme,primary,secondary});
 try{const key=colorKey+profile;if(localStorage.getItem(key)!==data)localStorage.setItem(key,data);}catch(_){}
}
function update(capture=false){
 const t=String(document.documentElement.dataset.theme||"").toLowerCase(),theme=themes.has(t)?t:"abenext",profile=window.frappe?.boot?.abenext_game_profile;
 if(capture)capturePalette(theme,profile);
 const href=base+"play.html#theme="+theme+(/^[a-f0-9]{64}$/.test(profile||"")?"&profile="+profile:"");
 if(link.getAttribute("href")!==href)link.setAttribute("href",href);
 const online=navigator.onLine,txt=online?"Game Zone":"Offline Games";
 if(label.textContent!==txt)label.textContent=txt;
 const title=online?"Open Abenext Game Zone in a new tab":"Open offline games in a new tab";
 if(link.title!==title)link.title=title;
 item.classList.toggle("abe-game-offline",!online);
}
function mount(){
 if(!document.body)return;
 make();update();
 const choices=candidates();
 for(const nav of choices){
  setFloating(false);
  // Prefer the visible notification/help/profile group, before its first control.
  const anchor=Array.from(nav.children).find(n=>n!==item&&(n.matches(anchorSelector)||n.querySelector(anchorSelector)))||Array.from(nav.children).find(n=>n!==item);
  if(item.parentNode!==nav)nav.insertBefore(item,anchor||null);
  item.classList.toggle("abe-game-icon-only",window.innerWidth<1080);
  if(fullyVisible(link))return;
  item.classList.add("abe-game-icon-only");
  if(fullyVisible(link))return;
 }
 // Some custom pages hide or clip the navbar. Remain usable without changing it.
 setFloating(true);
}
// Avoid a layout scan for every frame while ERP is rebuilding its navbar.
function queue(){if(queued)return;queued=true;window.setTimeout(()=>{queued=false;mount();},100);}
function ownNode(n){return n===item||!!(item&&n&&item.contains(n));}
function init(){
 mount();
 observer=new MutationObserver(records=>{
  // Unrelated form/list mutations must not trigger synchronous layout reads
  // and a fresh scan of all navbar candidates.
  if(!item?.isConnected||records.some(r=>{
   if(ownNode(r.target)||r.target.closest?.(".form-grid,.grid-form"))return false;
   if(r.type==="attributes")return r.target===document.documentElement||!!r.target.closest?.(".navbar, .navbar-collapse");
   const changed=[...r.addedNodes,...r.removedNodes].filter(n=>!ownNode(n));
   if(!changed.length)return false;
   if(r.target.closest?.(".navbar, .navbar-collapse"))return true;
   return changed.some(n=>n.nodeType===1&&(n.matches?.(".navbar, .navbar-collapse")||n.querySelector?.(".navbar, .navbar-collapse")));
  }))queue();
 });
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style","hidden"]});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","data-ab-studio","data-ab-studio-theme","style"]});
 window.frappe?.router?.on?.("change",queue);
 window.addEventListener("focus",queue);
 window.addEventListener("resize",queue,{passive:true});
 window.addEventListener("online",queue);
 window.addEventListener("offline",queue);
 // No service worker registration, cache warming or game downloads here.
 // game-zone-v2.js prepares the offline cache when play.html is opened.
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
