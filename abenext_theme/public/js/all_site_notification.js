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
header.navbar .abe-notice{display:flex;align-items:center;gap:8px;flex:1 1 0;min-width:38px;max-width:600px;height:40px;margin:0 16px 0 auto;padding:0 12px 0 5px;border:1px solid var(--border-color,#d7dde5);border-radius:20px;background:#fff;color:var(--abe-ink,#16233a);font-size:15px;font-weight:700;letter-spacing:.005em;box-shadow:0 2px 8px rgba(0,0,0,.16);transition:box-shadow .15s;text-align:left;cursor:pointer;overflow:hidden}
header.navbar .abe-notice[hidden]{display:none}
@media(min-width:992px){header.navbar .abe-notice+.navbar-collapse{flex:0 0 auto}header.navbar .abe-notice+.navbar-collapse .search-bar{width:300px}header.navbar .abe-notice-row #navbar-breadcrumbs{flex:0 0 auto;flex-wrap:nowrap}}
.abe-notice-icon{display:flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;border-radius:50%;background:var(--abe-accent,#5546c4);color:#fff}
.abe-notice-window{flex:1 1 0;min-width:0;overflow:hidden;-webkit-mask:linear-gradient(90deg,transparent 0,#000 10px,#000 calc(100% - 26px),transparent);mask:linear-gradient(90deg,transparent 0,#000 10px,#000 calc(100% - 26px),transparent)}
.abe-notice-text{padding-inline:10px 26px}
.abe-notice-text{display:block;width:max-content;white-space:nowrap}
.abe-notice-count{flex:none;font-size:12px;font-variant-numeric:tabular-nums;color:var(--abe-accent,#5546c4)}
.abe-notice:focus-visible{outline:2px solid currentColor;outline-offset:2px}
header.navbar .abe-notice:hover{box-shadow:0 4px 16px rgba(0,0,0,.3)}
.abe-notice:is(:hover,:focus-visible) .abe-notice-text{animation-play-state:paused!important}
.abe-view{width:min(620px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:18px;background:#fff;color:#16233a;overflow:auto;box-shadow:0 24px 80px rgba(0,0,0,.5)}
.abe-view::backdrop{background:rgba(8,12,24,.72)}
.abe-view-picture{position:relative;display:block;width:100%;background:#0c1330}
.abe-view-picture>img{display:block;width:100%;max-height:calc(100dvh - 190px);object-fit:contain}
.abe-poster{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:min(400px,56dvh);padding:44px 28px 40px;box-sizing:border-box;color:#fff;text-align:center;overflow:hidden;background:radial-gradient(circle at 50% 0,rgba(255,255,255,.2),transparent 60%),linear-gradient(150deg,var(--abe-accent,#5546c4),var(--abe-deep,#1c2558))}
.abe-poster svg.abe-art{position:absolute;inset:0;width:100%;height:100%}
.abe-poster>:not(.abe-art){position:relative}
.abe-moon{padding-top:190px}
.abe-moon small{display:none}
.abe-poster small{font-size:15px;font-weight:700;letter-spacing:.32em;text-indent:.32em;text-transform:uppercase}
.abe-poster strong{font-size:clamp(34px,8vw,54px);line-height:1.08;font-weight:800;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 3px 18px rgba(0,0,0,.35)}
.abe-poster strong.abe-year{font-size:clamp(96px,26vw,164px);line-height:.95;letter-spacing:-.03em;color:#ffe08a}
.abe-poster em{margin-top:14px;font-style:normal;font-weight:800;letter-spacing:.24em;font-size:13px;opacity:.9}
.abe-scene{gap:2px;min-height:0;padding:26px 28px 30px}
.abe-scene strong.abe-year{font-size:clamp(52px,13vw,76px);line-height:1}
.abe-scene img{display:block;max-width:78%;max-height:min(340px,42dvh);margin-top:16px;border-radius:12px;object-fit:contain;filter:drop-shadow(0 12px 26px rgba(0,0,0,.45));animation:abe-arrive .7s cubic-bezier(.2,.9,.3,1.2) both}
@keyframes abe-arrive{from{transform:scale(.7);opacity:0}}
.abe-spark{animation:abe-spark 2.6s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes abe-spark{0%{transform:scale(.15);opacity:0}25%{opacity:1}70%{transform:scale(1);opacity:.95}100%{transform:scale(1.08);opacity:0}}
.abe-view-words{padding:18px 22px 6px;font-size:17px;font-weight:600;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.abe-view-foot{display:flex;align-items:center;gap:8px;padding:10px 22px 18px;font-size:13px;color:#5b6678}
.abe-view-foot time{flex:1}
.abe-view-foot button{min-width:40px;height:38px;padding:0 14px;border:1px solid #d5dbe5;border-radius:10px;background:#fff;color:#16233a;font-size:14px;font-weight:700;cursor:pointer}
.abe-view-foot button:hover{border-color:var(--abe-accent,#5546c4);color:var(--abe-accent,#5546c4)}
.abe-view-close{position:sticky;z-index:2;top:12px;float:right;margin:12px 12px -42px 0;width:30px;height:30px;border:0;border-radius:50%;background:rgba(0,0,0,.5);color:#fff;font-size:18px;line-height:1;cursor:pointer}
.abe-view:focus{outline:0}
.abe-view :is(button):focus-visible{outline:3px solid #ffd54a;outline-offset:2px}
@keyframes abe-notice-travel{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(var(--abe-notice-move,0px))}}
@keyframes abe-notice-hold{from,to{transform:none}}
@media(min-width:992px){header.navbar .abe-notice-tight .abe-notice+.navbar-collapse .search-bar{width:190px}}
header.navbar .abe-notice.abe-notice-small{flex:0 0 40px;min-width:40px;padding:0 4px}
.abe-notice-small :is(.abe-notice-window,.abe-notice-count){display:none}
@media(max-width:991px){header.navbar .abe-notice{flex:0 0 auto;margin:0 4px;padding:0 4px}.abe-notice-window,.abe-notice-count{display:none}}
@media(prefers-reduced-motion:reduce){.abe-spark,.abe-scene img{animation:none}.abe-notice-text{animation:none!important;width:auto;overflow:hidden;text-overflow:ellipsis}}`;
let notices=[],index=0,button,text,count,box,view,shown=0,last=0,busy=false;

function clean(value) {
    if(!value||value.available!==true||!Array.isArray(value.notices))return [];
    return value.notices.slice(0,MAX).filter(n=>n&&typeof n.notification==="string"&&n.notification.trim()&&n.notification.length<=MAX_TEXT&&/^\d{4}-\d{2}-\d{2}$/.test(n.date))
        .map(n=>({notification:n.notification.trim(),date:n.date,image:typeof n.image==="string"&&/^https:\/\/abenext\.com\/files\/[^\s"'<>\\]+\.(?:png|jpe?g|webp|gif)$/i.test(n.image)?n.image:""}));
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
    icon.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4h4l7 4V6L7 10H3Zm15-1a4 4 0 0 1 0 6"/></svg>';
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
    // First the search box gives way, then the words.
    const row=button.parentElement;
    button.classList.remove("abe-notice-small");row.classList.remove("abe-notice-tight");
    if(button.clientWidth<260)row.classList.add("abe-notice-tight");
    button.classList.toggle("abe-notice-small",button.clientWidth<150);
    paint(button);
    const move=Math.max(0,text.offsetWidth-box.clientWidth);
    if(!box.clientWidth||(move<3&&notices.length<2))return;
    text.style.setProperty("--abe-notice-move",-move+"px");
    text.style.animation=(move<3?"abe-notice-hold 8s":"abe-notice-travel "+Math.max(8,5+move/40).toFixed(1)+"s")+" linear both";
}
// The page's own theme colour, so a theme change or Theme Studio is followed.
function paint(el) {
    const accent=getComputedStyle(document.documentElement).getPropertyValue("--ab-workspace-accent").trim();
    if(!accent)return;
    el.style.setProperty("--abe-accent",accent);
    el.style.setProperty("--abe-deep","color-mix(in srgb,"+accent+" 42%,#070b1c)");
    el.style.setProperty("--abe-ink","color-mix(in srgb,"+accent+" 45%,#0b1220)");
}
const make1=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e;};
const yearOf=words=>/new year/i.test(words)&&(words.match(/\b20\d\d\b/)||[])[0];
const COLOURS=["#ffd54a","#ff7a90","#7fe3ff","#a6f5a0","#ffffff"];
function bursts(places) {
    return places.map(([x,y,z],k)=>{let rays="";for(let i=0;i<14;i++){const a=i*Math.PI/7,c=Math.cos(a),d=Math.sin(a);rays+=`<path d="M${(x+c*z*.35).toFixed(1)} ${(y+d*z*.35).toFixed(1)}L${(x+c*z*.86).toFixed(1)} ${(y+d*z*.86).toFixed(1)}"/><circle cx="${(x+c*z).toFixed(1)}" cy="${(y+d*z).toFixed(1)}" r="2.6" fill="${COLOURS[k%5]}" stroke="none"/>`;}return `<g class="abe-spark" style="animation-delay:${(k*.37).toFixed(2)}s" stroke="${COLOURS[k%5]}" stroke-width="2.4" stroke-linecap="round">${rays}</g>`;}).join("");
}
// A greeting with a picture: the picture stands in the middle of the fireworks.
function scene(n,img) {
    const p=make1("div","abe-poster abe-scene"),year=yearOf(n.notification);
    p.innerHTML='<svg class="abe-art" viewBox="0 0 600 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+bursts([[112,84,50],[488,76,54],[96,250,44],[506,236,48],[104,430,50],[498,416,46]])+"</svg>";
    if(year)p.append(make1("small","","Happy New Year"),make1("strong","abe-year",year));
    p.append(img);
    return p;
}
// A picture made from the words, for a notice that has none of its own.
function poster(n) {
    const words=n.notification.replace(/\s+/g," "),year=yearOf(words),moon=/\b(eid|ramadan|ramzan|ramazan)\b/i.test(words);
    const p=make1("div",moon&&!year?"abe-poster abe-moon":"abe-poster");let art="";
    if(year)art=bursts([[88,82,46],[512,70,54],[300,42,34],[60,250,34],[548,240,40],[170,330,30],[440,338,34]]);
    else if(moon)art='<path transform="translate(-182 -26)" d="M470 60a62 62 0 1 0 58 92 50 50 0 1 1-58-92Z" fill="#ffe08a"/>'+[[90,80],[150,132],[420,56],[60,300],[500,140],[545,320]].map(([x,y])=>`<path d="M${x} ${y-10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffe08a"/>`).join("");
    else art='<g fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="26"><circle cx="300" cy="200" r="150"/><circle cx="300" cy="200" r="230"/><circle cx="300" cy="200" r="310"/></g>';
    p.innerHTML='<svg class="abe-art" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+art+"</svg>";
    if(year)p.append(make1("small","","Happy New Year"),make1("strong","abe-year",year));
    else{const first=(words.match(/^.{3,70}?[.!?](?=\s|$)/)||[words.length>70?words.slice(0,67)+"…":words])[0];p.append(make1("small","",moon?"":__("Notice")),make1("strong","",first));}
    p.append(make1("em","","ABENEXT"));
    return p;
}
function fill() {
    const n=notices[shown=(shown+notices.length)%notices.length];if(!n)return view.close();
    const close=make1("button","abe-view-close","×"),picture=make1("div","abe-view-picture"),foot=make1("div","abe-view-foot"),time=make1("time","",frappe.datetime?.str_to_user?.(n.date)||n.date);
    close.type="button";close.setAttribute("aria-label",__("Close"));close.onclick=()=>view.close();time.dateTime=n.date;
    if(n.image){const img=new Image();img.alt=n.notification;img.referrerPolicy="no-referrer";img.onerror=()=>picture.replaceChildren(poster(n));img.src=n.image;picture.append(/\b(new year|eid|mubarak|happy|congratulations|ramadan|ramzan)\b/i.test(n.notification)?scene(n,img):img);}
    else picture.append(poster(n));
    foot.append(time);
    if(notices.length>1)for(const [t,d,l] of [["‹",-1,__("Previous")],["›",1,__("Next")]]){const b=make1("button","",t);b.type="button";b.setAttribute("aria-label",l);b.onclick=()=>{shown+=d;fill();view.querySelectorAll(".abe-view-foot button")[d>0?1:0]?.focus();};foot.append(b);}
    view.replaceChildren(close,picture,make1("div","abe-view-words",n.notification),foot);
}
function open() {
    if(!notices.length)return;
    if(!view){view=make1("dialog","abe-view");view.setAttribute("aria-label",__("Notices"));view.addEventListener("click",e=>{if(e.target===view)view.close();});document.body.append(view);}
    shown=index;paint(view);fill();
    if(!view.open){view.tabIndex=-1;view.showModal();view.focus();}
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
