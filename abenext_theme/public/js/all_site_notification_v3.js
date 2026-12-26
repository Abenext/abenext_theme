/* Abenext central announcements. Only plain text is rendered. */
(function(){
"use strict";
if(window.__abeAllSiteNotification||!/^\/app(?:\/|$)/.test(location.pathname))return;
window.__abeAllSiteNotification=true;
const endpoint="/api/method/abenext_theme.all_site_notification.current";
const leftSelector=".navbar-home, .navbar-brand, #navbar-breadcrumbs, .navbar-breadcrumbs, .breadcrumb";
const rightSelector=".search-bar, #navbar-search, .navbar-nav:not(#navbar-breadcrumbs):not(.navbar-breadcrumbs), .navbar-actions, .navbar-right, .navbar-collapse .indicator-pill, .navbar-toggler";
const MAX=10,MAX_TEXT=500;
let notices=[],button,label,count,viewport,dialog,host=null,ownedPosition=null,nav=null,observer=null,resizeObserver=null,queued=false,pending=false,timer=0,lastSuccess=0,lastAttempt=0,onlineGeneration=0,available=false;

const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
let activeIndex=0,tickerKey="",motionDisabled=false,dialogVisible=false;
const motionOff=()=>motionDisabled||!!reducedMotion?.matches;
function updateMotion(){
 if(!button)return;
 button.classList.toggle("abe-notice-motion-off",motionOff());
 button.classList.toggle("abe-notice-suspended",document.hidden||dialogVisible);
}
function stopTicker(){
 tickerKey="";
 if(label)label.style.animation="none";
}
function syncTicker(force=false){
 if(!button?.isConnected||!notices.length)return;
 updateMotion();
 button.classList.toggle("abe-site-notice-wide",button.clientWidth>=340);
 const width=viewport.clientWidth;
 if(width<1)return;
 const distance=Math.max(0,Math.ceil(label.scrollWidth-width));
 const scroll=!motionOff()&&distance>2,rotate=!motionOff()&&notices.length>1;
 const duration=scroll?Math.max(6,3+distance/46):7;
 const key=[activeIndex,width,distance,scroll,rotate].join(":");
 if(!force&&key===tickerKey)return;
 tickerKey=key;
 label.style.animation="none";
 label.style.setProperty("--abe-ticker-distance",(-distance)+"px");
 if(scroll||rotate){
  // Restart only on a new announcement, actual width change or user action,
  // never on an identical polling response.
  void label.offsetWidth;
  label.style.animation=(scroll?"abe-notice-travel":"abe-notice-hold")+" "+duration.toFixed(2)+"s linear both";
 }
}
function showNotice(){
 if(!notices.length)return;
 const n=notices[activeIndex];
 label.textContent=n.notification.replace(/\s+/g," ");
 count.hidden=notices.length===1;
 count.textContent=(activeIndex+1)+" / "+notices.length;
 button.title=n.notification+(notices.length>1?" — "+notices.length+" active notifications":"");
 button.setAttribute("aria-label","All Site Notification "+(activeIndex+1)+" of "+notices.length+": "+n.notification+". Click to read all.");
 tickerKey="";
 syncTicker(true);
}
function nextNotice(e){
 if(e.target!==label||!["abe-notice-travel","abe-notice-hold"].includes(e.animationName)||motionOff()||!button.isConnected||!notices.length)return;
 activeIndex=(activeIndex+1)%notices.length;showNotice();
}
function cleanFeed(value){
 if(!value||value.available!==true||!Array.isArray(value.notices)||value.notices.length>MAX)return null;
 const result=[];
 for(const n of value.notices){
  if(!n||typeof n.notification!=="string"||!n.notification.trim()||Array.from(n.notification).length>MAX_TEXT||typeof n.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(n.date))return null;
  result.push({notification:n.notification.trim(),date:n.date});
 }
 return result;
}
function make(){
 if(button)return;
 button=document.createElement("button");
 button.id="abenext-all-site-notice";button.className="abe-site-notice";button.type="button";
 button.setAttribute("aria-haspopup","dialog");
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 for(const [k,v] of Object.entries({viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",focusable:"false"}))svg.setAttribute(k,v);
 const bell=document.createElementNS("http://www.w3.org/2000/svg","path");
 bell.setAttribute("d","M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4");
 svg.append(bell);
 const chip=document.createElement("span");chip.className="abe-site-notice-chip";
 const kicker=document.createElement("span");kicker.className="abe-site-notice-kicker";kicker.textContent="NOTICE";
 chip.append(svg,kicker);chip.setAttribute("aria-hidden","true");
 viewport=document.createElement("span");viewport.className="abe-site-notice-window";
 label=document.createElement("span");label.className="abe-site-notice-text";label.setAttribute("aria-hidden","true");
 label.addEventListener("animationend",nextNotice);viewport.append(label);
 count=document.createElement("span");count.className="abe-site-notice-count";count.hidden=true;count.setAttribute("aria-hidden","true");
 const chevron=document.createElement("span");chevron.className="abe-site-notice-chevron";chevron.textContent="›";chevron.setAttribute("aria-hidden","true");
 button.append(chip,viewport,count,chevron);
 button.addEventListener("click",openDialog);
}
function fillDialog(){
 if(!dialog)return;
 const wrapper=dialog.fields_dict.notices.$wrapper[0];
 if(!wrapper)return;
 const list=document.createElement("div");list.className="abe-site-notice-list";
 if(notices.length){
  const toolbar=document.createElement("div");toolbar.className="abe-notice-dialog-tools";
  const toggle=document.createElement("button");toggle.type="button";toggle.className="btn btn-default btn-sm";
  toggle.textContent=motionOff()?"Resume animation":"Pause animation";
  if(reducedMotion?.matches){toggle.textContent="Reduced motion enabled";toggle.disabled=true;}
  toggle.addEventListener("click",()=>{motionDisabled=!motionDisabled;updateMotion();syncTicker(true);fillDialog();});
  toolbar.append(toggle);list.append(toolbar);
 }
 if(!notices.length){const p=document.createElement("p");p.textContent=available?"No active notifications.":"Notifications are temporarily unavailable.";list.append(p);}
 for(const row of notices){
  const item=document.createElement("article"),time=document.createElement("time"),p=document.createElement("p");
  item.className="abe-site-notice-item";time.dateTime=row.date;time.textContent=row.date;
  p.textContent=row.notification;item.append(time,p);list.append(item);
 }
 wrapper.replaceChildren(list);
}
function openDialog(){
 if(!notices.length)return;
 if(!window.frappe?.ui?.Dialog){window.alert(notices.map(n=>n.date+"\n"+n.notification).join("\n\n"));return;}
 if(!dialog){
  dialog=new frappe.ui.Dialog({title:"All Site Notification",fields:[{fieldtype:"HTML",fieldname:"notices"}],size:"small"});
  dialog.$wrapper?.on?.("hidden.bs.modal",()=>{dialogVisible=false;updateMotion();});
 }
 dialogVisible=true;updateMotion();fillDialog();dialog.show();
}
function render(next,ok){
 const changed=JSON.stringify(next)!==JSON.stringify(notices)||available!==ok;
 notices=next;available=ok;
 if(!notices.length){stopTicker();activeIndex=0;if(button?.isConnected)button.remove();clearPosition();if(changed)fillDialog();return;}
 make();
 if(changed||!label.textContent){activeIndex=0;showNotice();fillDialog();}
 queueLayout();
}
function rect(el){
 if(!el||!el.isConnected||el.hidden)return null;
 const s=getComputedStyle(el),r=el.getBoundingClientRect();
 if(s.display==="none"||s.visibility==="hidden"||s.visibility==="collapse"||r.width<1||r.height<1||r.right<=0||r.left>=window.innerWidth)return null;
 // Hidden ancestors can return zero-size rectangles; opacity and invisible
 // collapses also must not reserve space in the navbar.
 for(let p=el.parentElement;p&&p!==nav;p=p.parentElement){const q=getComputedStyle(p);if(p.hidden||q.display==="none"||q.visibility==="hidden")return null;}
 return r;
}
function computeGap(h,ls,rs,width){
 const a=Math.max(h.left+8,8,...ls.map(r=>r.right+12));
 const b=Math.min(h.right-8,width-8,...rs.map(r=>r.left-12));
 if(b-a<140||h.height<32)return null;
 const w=Math.min(620,b-a),center=Math.max(a+w/2,Math.min((h.left+h.right)/2,b-w/2));
 return {left:Math.round(center-w/2-h.left),width:Math.floor(w)};
}
function clearPosition(){
 if(ownedPosition){ownedPosition.classList.remove("abe-site-notice-position");ownedPosition=null;}
 host=null;
}
function watch(newNav,newHost){
 if(nav===newNav&&host===newHost)return;
 resizeObserver?.disconnect();clearPosition();nav=newNav;host=newHost;
 if(typeof ResizeObserver==="function"&&nav){
  resizeObserver=new ResizeObserver(queueLayout);resizeObserver.observe(nav);
  if(host&&host!==nav)resizeObserver.observe(host);
  for(const el of nav.querySelectorAll(leftSelector+", "+rightSelector))resizeObserver.observe(el);
 }
}
function setStyle(k,v){if(button.style[k]!==v)button.style[k]=v;}
function layout(){
 queued=false;if(!notices.length||!button)return;
 const navbar=document.querySelector("header.navbar[role='navigation'], header.navbar, .navbar[role='navigation'], .navbar");
 if(!navbar){stopTicker();button.remove();watch(null,null);return;}
 const box=Array.from(navbar.children).find(el=>el.matches(".container,.container-fluid"));
 watch(navbar,box||navbar);
 const nr=rect(navbar);if(!nr){stopTicker();button.remove();return;}
 const h=box&&rect(box);
 const ls=Array.from(navbar.querySelectorAll(leftSelector),rect).filter(Boolean);
 const rs=Array.from(navbar.querySelectorAll(rightSelector),rect).filter(Boolean);
 const gap=h&&ls.length&&rs.length?computeGap(h,ls,rs,window.innerWidth):null;
 if(gap){
  if(getComputedStyle(box).position==="static"){box.classList.add("abe-site-notice-position");ownedPosition=box;}
  if(button.parentElement!==box)box.append(button);
  button.classList.remove("abe-site-notice-below");button.classList.add("abe-site-notice-center");
  // Correct for a positioned container's border (normally zero in Desk).
  setStyle("left",(gap.left-box.clientLeft)+"px");setStyle("width",gap.width+"px");
 }else{
  if(ownedPosition){ownedPosition.classList.remove("abe-site-notice-position");ownedPosition=null;}
  // Do not change the navbar height token or obscure Desk controls. The
  // compact fallback is a normal-flow row after the sticky header wrapper.
  const wrapper=navbar.closest(".sticky-top")||navbar;
  if(button.previousElementSibling!==wrapper)wrapper.insertAdjacentElement("afterend",button);
  button.classList.remove("abe-site-notice-center");button.classList.add("abe-site-notice-below");
  setStyle("left","");setStyle("width","");
 }
 syncTicker();
}
function queueLayout(){if(queued)return;queued=true;requestAnimationFrame(layout);}
function own(n){return !!button&&(n===button||button.contains(n));}
function init(){
 make();
 observer=new MutationObserver(records=>{
  if(!notices.length)return;
  if(!nav?.isConnected||!button.isConnected||records.some(r=>!own(r.target)&&!r.target.closest?.(".form-grid,.grid-form")&&(r.type==="attributes"?r.target===document.documentElement||!!nav?.contains(r.target):[...r.addedNodes,...r.removedNodes].some(n=>!own(n))&&(nav?.contains(r.target)||Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.(".navbar")||n.querySelector?.(".navbar")))))))queueLayout();
 });
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style","hidden"]});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","style"]});
 window.addEventListener("resize",queueLayout,{passive:true});
 window.addEventListener("offline",()=>{onlineGeneration++;lastSuccess=0;render([],false);});
 window.addEventListener("online",()=>{lastAttempt=0;refresh(true);});
 document.addEventListener("visibilitychange",()=>{updateMotion();if(!document.hidden){queueLayout();refresh(true);}});
 const onMotionChange=()=>{updateMotion();syncTicker(true);fillDialog();};
 if(reducedMotion?.addEventListener)reducedMotion.addEventListener("change",onMotionChange);else reducedMotion?.addListener?.(onMotionChange);
 document.fonts?.ready?.then(()=>queueLayout());
 window.addEventListener("pagehide",()=>{clearTimeout(timer);});
 window.addEventListener("pageshow",()=>{refresh(true);});
 refresh(true);
}
function schedule(delay){clearTimeout(timer);timer=setTimeout(()=>refresh(false),delay);}
async function refresh(immediate){
 if(pending)return;
 if(document.hidden||!navigator.onLine){if(!navigator.onLine){lastSuccess=0;render([],false);}schedule(60000);return;}
 // Avoid extra requests when users switch tabs or pageshow fires twice.
 const elapsed=Date.now()-lastAttempt;
 if(immediate&&elapsed<20000){schedule(20000-elapsed);return;}
 clearTimeout(timer);pending=true;lastAttempt=Date.now();
 const generation=onlineGeneration,controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
 let retry=false;
 try{
  const response=await fetch(endpoint,{method:"GET",credentials:"same-origin",cache:"no-store",headers:{Accept:"application/json"},signal:controller.signal});
  if(response.status===401||response.status===403){lastSuccess=0;render([],false);throw Error("ERP session required");}
  if(!response.ok)throw Error("Feed unavailable");
  const body=await response.json(),next=cleanFeed(body.message);
  if(next===null)throw Error("Invalid or unavailable feed");
  if(generation!==onlineGeneration||!navigator.onLine)return;
  lastSuccess=Date.now();render(next,true);
 }catch(_){
  retry=true;
  // A transient cache refresh should not flash the notice. Never retain
  // a stale announcement beyond 65 seconds after the last successful poll.
  if(!navigator.onLine||!lastSuccess||Date.now()-lastSuccess>=65000)render([],false);
 }finally{
  clearTimeout(timeout);pending=false;
  // Keep active notices responsive. Empty and unavailable feeds use a
  // slower, jittered polling interval to reduce load across all Desk users.
  const delay=retry?(notices.length?30000:60000):(notices.length?25000:60000);
  schedule(delay+Math.floor(Math.random()*(notices.length?5000:15000)));
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
