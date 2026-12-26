/* Test-only personal shortcuts; native public workspace links remain authoritative. */
(function installTestSidebar(){
    "use strict";
    const root=document.documentElement;
    const selector='[data-page-route="Workspaces"] .desk-sidebar';
    const itemSelector=".standard-sidebar-section > .sidebar-item-container[item-public='1'][item-is-hidden='0']";
    const tr=s=>typeof window.__==="function"?window.__(s):s;
    const session=new Map(),signatures=new WeakMap();
    let key=null,pins=[],queued=false;
    const active=()=>root.dataset.theme==="test";
    const onForm=()=>{const route=window.frappe?.get_route?.();return Array.isArray(route)&&route.length?route[0]==="Form":!!document.body?.dataset.route?.startsWith("Form/");};
    const enabled=()=>active()&&!(root.dataset.abStudio==="on"&&root.dataset.abStudioTheme==="test"&&root.dataset.abStudioTestFavorites==="off");
    function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
    function userKey(){const u=window.frappe?.session?.user||window.frappe?.boot?.user?.name;return typeof u==="string"&&u&&u!=="Guest"?"abenext:test-sidebar-favorites:v1:"+u:null;}
    function load(){
        const next=userKey();if(key===next)return;
        key=next;pins=[];if(!key)return;
        try{const raw=session.has(key)?session.get(key):JSON.parse(window.localStorage.getItem(key)||"[]");
            if(Array.isArray(raw))pins=[...new Set(raw.filter(x=>typeof x==="string"&&x.length<=250))].slice(0,20);
        }catch(_){}
    }
    function save(){
        if(!key)return false;session.set(key,pins.slice());
        try{const s=JSON.stringify(pins);window.localStorage.setItem(key,s);return window.localStorage.getItem(key)===s;}catch(_){return false;}
    }
    function editing(side){return !!(side.querySelector(".show-control")||side.closest(".layout-main")?.querySelector(".layout-main-section.edit-mode"));}
    function entries(side){
        const out=new Map();
        for(const item of side.querySelectorAll(itemSelector)){
            const id=item.getAttribute("item-name"),row=item.querySelector(":scope > .standard-sidebar-item"),anchor=row?.querySelector(":scope > a.item-anchor");
            if(!id||id.length>250||!anchor||!anchor.getAttribute("href")?.startsWith("/app/"))continue;
            out.set(id,{id,row,anchor,label:anchor.getAttribute("title")||anchor.querySelector(".sidebar-item-label")?.textContent?.trim()||id,icon:anchor.querySelector(".sidebar-item-icon svg"),selected:row.classList.contains("selected")});
        }
        return out;
    }
    function cleanup(side){side.querySelectorAll(".ab-test-pin,.ab-test-favorites").forEach(x=>x.remove());signatures.delete(side);}
    function toggle(id){
        load();if(!enabled()||!key)return;
        const old=pins.includes(id);
        if(old)pins=pins.filter(x=>x!==id);
        else if(pins.length<20)pins=[...pins,id];
        else{window.frappe?.show_alert?.({message:tr("Maximum 20 favorite workspaces"),indicator:"orange"});return;}
        const saved=save();sync();
        window.frappe?.show_alert?.({message:tr(old?"Workspace removed from favorites":"Workspace pinned to favorites")+(saved?"":" (session only)"),indicator:saved?"green":"orange"});
    }
    function render(side){
        if(!enabled()||!key||editing(side)){cleanup(side);return;}
        const current=entries(side);
        for(const b of side.querySelectorAll(".ab-test-pin"))if(current.get(b.dataset.workspace)?.row!==b.parentElement)b.remove();
        for(const e of current.values()){
            let b=e.row.querySelector(":scope > .ab-test-pin");
            if(!b){
                b=el("button","ab-test-pin");b.type="button";b.dataset.workspace=e.id;
                b.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();if(!editing(side)&&entries(side).has(e.id))toggle(e.id);});
                e.row.insertBefore(b,e.row.querySelector(":scope > .sidebar-item-control")||null);
            }
            const on=pins.includes(e.id),label=tr(on?"Remove from favorites":"Add to favorites")+": "+e.label;
            if(b.textContent!==(on?"★":"☆"))b.textContent=on?"★":"☆";
            if(b.getAttribute("aria-label")!==label)b.setAttribute("aria-label",label);
            if(b.getAttribute("aria-pressed")!==String(on))b.setAttribute("aria-pressed",String(on));
            if(b.title!==label)b.title=label;
        }
        const list=pins.map(id=>current.get(id)).filter(Boolean);
        let box=side.querySelector(":scope > .ab-test-favorites");
        if(!list.length){box?.remove();signatures.delete(side);return;}
        const signature=JSON.stringify(list.map(e=>[e.id,e.label,e.selected,e.icon?.querySelector("use")?.getAttribute("href")||""]));
        if(box&&signatures.get(side)===signature)return;
        if(!box){box=el("div","ab-test-favorites");box.setAttribute("role","group");box.setAttribute("aria-label",tr("Favorite workspaces"));side.insertBefore(box,side.querySelector(":scope > .standard-sidebar-section")||null);}
        const head=el("div","ab-test-favorites-heading"),star=el("span","ab-test-favorite-star","★");star.setAttribute("aria-hidden","true");head.append(star,el("span","ab-test-favorite-heading-label",tr("FAVORITES")));
        const children=[head];
        for(const e of list){
            const b=el("button","ab-test-favorite-link"+(e.selected?" selected":""));b.type="button";b.title=e.label;b.setAttribute("aria-label",e.label);if(e.selected)b.setAttribute("aria-current","page");
            const icon=el("span","ab-test-favorite-icon");icon.setAttribute("aria-hidden","true");
            if(e.icon){const copy=e.icon.cloneNode(true);copy.removeAttribute("id");copy.querySelectorAll("[id]").forEach(x=>x.removeAttribute("id"));copy.setAttribute("aria-hidden","true");icon.append(copy);}else icon.textContent="•";
            b.append(icon,el("span","ab-test-favorite-label",e.label));
            b.addEventListener("click",()=>{if(enabled()&&!editing(side))entries(side).get(e.id)?.anchor.click();});
            children.push(b);
        }
        box.replaceChildren(...children);signatures.set(side,signature);
    }
    function sync(){queued=false;load();for(const side of document.querySelectorAll(selector))render(side);}
    function schedule(){if(queued)return;queued=true;window.requestAnimationFrame(sync);}
    function relevant(n){const e=n.nodeType===1?n:n.parentElement;return !!e&&(!!e.closest(selector)||e.matches(selector)||!!e.querySelector(selector));}
    function start(){
        new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:["data-theme","data-ab-studio","data-ab-studio-theme","data-ab-studio-test-favorites"]});
        new MutationObserver(records=>{if(active()&&!onForm()&&records.some(r=>relevant(r.target)||Array.from(r.addedNodes||[]).some(relevant)||(r.type==="attributes"&&r.target.matches?.(".layout-main-section"))))schedule();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","item-public","item-is-hidden","item-name","href","title"]});
        window.frappe?.router?.on?.("change",schedule);
        window.addEventListener("storage",e=>{if(key&&(e.key===key||e.key===null)){session.delete(key);key=null;schedule();}});
        schedule();
    }
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
