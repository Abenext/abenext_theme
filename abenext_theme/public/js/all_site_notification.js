/* Announcements from the central Abenext site, in the navbar. Plain text only.
 * The browser lays it out as one more navbar item: no observers and no position
 * maths. The feed is read once, then every five minutes while the tab is used. */
(function(){
"use strict";
if(window.__abeAllSiteNotification||!window.frappe||!/^\/app(?:\/|$)/.test(location.pathname))return;
window.__abeAllSiteNotification=true;
const ENDPOINT="/api/method/abenext_theme.all_site_notification.current";
const EVERY=5*60*1000,MAX=10,MAX_TEXT=500;
const CSS=`
header.navbar .abe-notice{display:flex;align-items:center;gap:8px;flex:1 1 0;min-width:38px;max-width:460px;height:34px;margin:0 16px 0 auto;padding:0 10px 0 5px;border:1px solid var(--border-color,#d7dde5);border-radius:9px;background:var(--card-bg,#fff);color:var(--text-color,#233247);font-size:13px;font-weight:500;text-align:left;cursor:pointer;overflow:hidden}
header.navbar .abe-notice[hidden]{display:none}
@media(min-width:992px){header.navbar .abe-notice+.navbar-collapse{flex:0 0 auto}header.navbar .abe-notice+.navbar-collapse .search-bar{width:300px}header.navbar .abe-notice-row #navbar-breadcrumbs{flex:0 0 auto;flex-wrap:nowrap}}
.abe-notice-icon{display:flex;align-items:center;justify-content:center;flex:none;width:26px;height:24px;border-radius:6px;background:rgba(127,127,127,.16)}
.abe-notice-window{flex:1 1 0;min-width:0;overflow:hidden}
.abe-notice-text{display:block;width:max-content;white-space:nowrap}
.abe-notice-count{flex:none;font-size:11px;font-variant-numeric:tabular-nums;opacity:.85}
.abe-notice:focus-visible{outline:2px solid currentColor;outline-offset:2px}
html:is([data-theme="water"],[data-theme="abenext"],[data-theme="amna"],[data-theme="royal"],[data-theme="emerald"],[data-theme="titanium"],[data-theme="channeltek"],[data-theme="test"]) header.navbar .abe-notice{color:#fff;background:rgba(0,0,0,.2);border-color:rgba(255,255,255,.4)}
html:is([data-theme="water"],[data-theme="abenext"],[data-theme="amna"],[data-theme="royal"],[data-theme="emerald"],[data-theme="titanium"],[data-theme="channeltek"],[data-theme="test"]) header.navbar .abe-notice:hover{border-color:#fff;background:rgba(0,0,0,.3)}
.abe-notice:is(:hover,:focus-visible) .abe-notice-text{animation-play-state:paused!important}
.abe-notice-list{display:grid;gap:10px}
.abe-notice-item{border:1px solid var(--border-color,#d7dde5);border-radius:8px;padding:12px}
.abe-notice-item time{font-size:12px;color:var(--text-muted)}
.abe-notice-item p{margin:4px 0 0;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
@keyframes abe-notice-travel{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(var(--abe-notice-move,0px))}}
@keyframes abe-notice-hold{from,to{transform:none}}
.abe-notice-small :is(.abe-notice-window,.abe-notice-count){visibility:hidden;flex:0 0 0;width:0}
@media(max-width:991px){header.navbar .abe-notice{flex:0 0 auto;margin:0 4px;padding:0 4px}.abe-notice-window,.abe-notice-count{display:none}}
@media(prefers-reduced-motion:reduce){.abe-notice-text{animation:none!important;width:auto;overflow:hidden;text-overflow:ellipsis}}`;
let notices=[],index=0,button,text,count,box,dialog,last=0,busy=false;

function clean(value) {
    if(!value||value.available!==true||!Array.isArray(value.notices))return [];
    return value.notices.slice(0,MAX).filter(n=>n&&typeof n.notification==="string"&&n.notification.trim()&&n.notification.length<=MAX_TEXT&&/^\d{4}-\d{2}-\d{2}$/.test(n.date))
        .map(n=>({notification:n.notification.trim(),date:n.date}));
}
function make() {
    if(button)return;
    const style=document.createElement("style");
    style.id="abe-notice-style";style.textContent=CSS;document.head.append(style);
    button=document.createElement("button");
    button.type="button";button.className="abe-notice";button.id="abenext-all-site-notice";
    button.setAttribute("aria-haspopup","dialog");
    const icon=document.createElement("span");
    icon.className="abe-notice-icon";icon.setAttribute("aria-hidden","true");
    icon.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4h4l7 4V6L7 10H3Zm15-1a4 4 0 0 1 0 6"/></svg>';
    box=document.createElement("span");box.className="abe-notice-window";
    text=document.createElement("span");text.className="abe-notice-text";box.append(text);
    count=document.createElement("span");count.className="abe-notice-count";
    button.append(icon,box,count);
    button.addEventListener("click",open);
    // Each round ends here: go to the next notice, or repeat the only one.
    text.addEventListener("animationend",()=>{if(notices.length){index=(index+1)%notices.length;show();}});
}
function mount() {
    if(!notices.length)return;
    make();
    const container=document.querySelector("header.navbar > .container, header.navbar > .container-fluid");
    const before=container?.querySelector(":scope > .navbar-collapse");
    if(!before)return;
    if(button.nextElementSibling!==before)before.before(button);
    container.classList.add("abe-notice-row");
    show();
}
function show() {
    const n=notices[index];
    if(!n||!button.isConnected)return;
    text.style.animation="none";
    text.textContent=n.notification.replace(/\s+/g," ");
    count.textContent=notices.length>1?(index+1)+"/"+notices.length:"";
    button.title=n.notification;
    button.setAttribute("aria-label",__("Notice")+": "+n.notification);
    // Too little room beside a long title: only the icon, which still opens the list.
    button.classList.toggle("abe-notice-small",button.clientWidth<150);
    const move=Math.max(0,text.offsetWidth-box.clientWidth);
    if(!box.clientWidth||(move<3&&notices.length<2))return;
    text.style.setProperty("--abe-notice-move",-move+"px");
    text.style.animation=(move<3?"abe-notice-hold 8s":"abe-notice-travel "+Math.max(8,5+move/40).toFixed(1)+"s")+" linear both";
}
function open() {
    if(!dialog)dialog=new frappe.ui.Dialog({title:__("Notices"),fields:[{fieldtype:"HTML",fieldname:"list"}]});
    const list=document.createElement("div");list.className="abe-notice-list";
    for(const n of notices) {
        const item=document.createElement("article"),time=document.createElement("time"),p=document.createElement("p");
        item.className="abe-notice-item";time.dateTime=n.date;time.textContent=frappe.datetime?.str_to_user?.(n.date)||n.date;
        p.textContent=n.notification;item.append(time,p);list.append(item);
    }
    dialog.fields_dict.list.$wrapper[0].replaceChildren(list);
    dialog.show();
}
async function refresh() {
    if(busy||document.hidden||!navigator.onLine||Date.now()-last<EVERY)return;
    busy=true;last=Date.now();
    try {
        const response=await fetch(ENDPOINT,{credentials:"same-origin",cache:"no-store",headers:{Accept:"application/json"}});
        if(!response.ok)return;
        const next=clean((await response.json()).message);
        if(JSON.stringify(next)===JSON.stringify(notices))return;
        notices=next;index=0;
        if(notices.length)mount();else if(button) {button.parentElement?.classList.remove("abe-notice-row");button.remove();}
    } catch(_) { /* Announcements are optional; try again next time. */ }
    finally {busy=false;}
}
if(window.jQuery)window.jQuery(document).on("toolbar_setup.abeNotice",mount);
document.addEventListener("visibilitychange",refresh);
setInterval(refresh,60*1000+Math.random()*20000);
// Not in the way of the first page.
setTimeout(refresh,3000);
let resized=0;
window.addEventListener("resize",()=>{clearTimeout(resized);resized=setTimeout(()=>{if(notices.length&&button)show();},250);},{passive:true});
})();
