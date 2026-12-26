/* Abenext central announcements. Only plain text is rendered. */
(function(){
"use strict";
if(window.__abeAllSiteNotification||!/^\/app(?:\/|$)/.test(location.pathname))return;
window.__abeAllSiteNotification=true;
const endpoint="/api/method/abenext_theme.all_site_notification.current";
const leftSelector=".navbar-home, .navbar-brand, #navbar-breadcrumbs, .navbar-breadcrumbs, .breadcrumb";
const rightSelector=".search-bar, #navbar-search, .navbar-nav:not(#navbar-breadcrumbs):not(.navbar-breadcrumbs), .navbar-actions, .navbar-right, .navbar-collapse .indicator-pill, .navbar-toggler";
const MAX=10,MAX_TEXT=500;
let notices=[],button,label,count,dialog,host=null,ownedPosition=null,nav=null,observer=null,resizeObserver=null,queued=false,pending=false,timer=0,lastSuccess=0,onlineGeneration=0,available=false;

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
 svg.append(bell);label=document.createElement("span");label.className="abe-site-notice-text";
 count=document.createElement("span");count.className="abe-site-notice-count";count.hidden=true;
 button.append(svg,label,count);
 button.addEventListener("click",openDialog);
}
function fillDialog(){
 if(!dialog)return;
 const wrapper=dialog.fields_dict.notices.$wrapper[0];
 if(!wrapper)return;
 const list=document.createElement("div");list.className="abe-site-notice-list";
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
 }
 fillDialog();dialog.show();
}
function render(next,ok){
 const changed=JSON.stringify(next)!==JSON.stringify(notices)||available!==ok;
 notices=next;available=ok;
 if(!notices.length){if(button?.isConnected)button.remove();clearPosition();if(changed)fillDialog();return;}
 make();
 if(changed||!label.textContent){
  const first=notices[0];
  label.textContent=first.notification.replace(/\s+/g," ");
  count.hidden=notices.length===1;count.textContent="+"+(notices.length-1);
  button.title=first.notification+(notices.length>1?" — "+notices.length+" active notifications":"");
  button.setAttribute("aria-label","All Site Notification: "+first.notification+(notices.length>1?". "+(notices.length-1)+" more.":"")+". Click to read.");
  fillDialog();
 }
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
 if(!navbar){button.remove();watch(null,null);return;}
 const box=Array.from(navbar.children).find(el=>el.matches(".container,.container-fluid"));
 watch(navbar,box||navbar);
 const nr=rect(navbar);if(!nr){button.remove();return;}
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
}
function queueLayout(){if(queued)return;queued=true;requestAnimationFrame(layout);}
function own(n){return !!button&&(n===button||button.contains(n));}
function init(){
 make();
 observer=new MutationObserver(records=>{
  if(!notices.length)return;
  if(!nav?.isConnected||!button.isConnected||records.some(r=>!own(r.target)&&(r.type==="attributes"?r.target===document.documentElement||!!nav?.contains(r.target):[...r.addedNodes,...r.removedNodes].some(n=>!own(n))&&(nav?.contains(r.target)||Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.(".navbar")||n.querySelector?.(".navbar")))))))queueLayout();
 });
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style","hidden"]});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","style"]});
 window.addEventListener("resize",queueLayout,{passive:true});
 window.addEventListener("offline",()=>{onlineGeneration++;lastSuccess=0;render([],false);});
 window.addEventListener("online",()=>{refresh(true);});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh(true);});
 window.addEventListener("pagehide",()=>{clearTimeout(timer);});
 window.addEventListener("pageshow",()=>{refresh(true);});
 refresh(true);
}
function schedule(delay){clearTimeout(timer);timer=setTimeout(()=>refresh(false),delay);}
async function refresh(immediate){
 if(pending){schedule(5000);return;}
 if(document.hidden||!navigator.onLine){if(!navigator.onLine){lastSuccess=0;render([],false);}schedule(30000);return;}
 clearTimeout(timer);pending=true;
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
  clearTimeout(timeout);pending=false;schedule(retry?10000:25000+Math.floor(Math.random()*5000));
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
