/* Game Zone link only. No mutation observers, layout reads, polling or cache prewarm.
 * Frappe v15 emits toolbar_setup after constructing its navbar. The game page
 * retains its existing user profile, score sync and scoped offline cache.
 */
(function(){
    "use strict";
    const custom=new Set(["water","abenext","amna","royal","emerald","titanium","channeltek","test"]);
    const root=document.documentElement;
    const theme=()=>String(root.dataset.theme||root.dataset.themeMode||"").toLowerCase();
    if(!/^\/app(?:\/|$)/.test(location.pathname)||!custom.has(theme())||window.__abeFastGame)return;
    window.__abeFastGame=true;
    const url=()=>{
        const selected=custom.has(theme())?theme():"abenext";
        const profile=window.frappe?.boot?.abenext_game_profile||"";
        return "/assets/abenext_theme/games/play.html#theme="+selected+
            (/^[a-f0-9]{64}$/.test(profile)?"&profile="+profile:"");
    };
    let item,link,menuLink;
    const label=()=>navigator.onLine?"Game Zone":"Offline Games";
    function update(){
        for(const a of [link,menuLink]){
            if(!a)continue;
            a.href=url();
            a.title=label();
            a.setAttribute("aria-label",label());
        }
        if(menuLink)menuLink.textContent=label();
    }
    function configure(a){
        a.target="_blank";
        a.rel="noopener noreferrer";
        // Refresh current theme and user-profile URL on direct use.
        for(const e of ["click","auxclick","contextmenu","focus","pointerenter"])a.addEventListener(e,update);
    }
    function mount(){
        if(!document.body)return;
        if(!item){
            item=document.createElement("li");
            item.id="abe-fast-game-slot";
            item.className="nav-item";
            link=document.createElement("a");
            link.id="abe-fast-game-link";
            configure(link);
            const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
            for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))svg.setAttribute(k,v);
            const p=document.createElementNS(ns,"path");
            p.setAttribute("d","M7 6.5h10a4.5 4.5 0 0 1 4.4 3.8l.8 5a3 3 0 0 1-5 2.8L15 16H9l-2.2 2.1a3 3 0 0 1-5-2.8l.8-5A4.5 4.5 0 0 1 7 6.5Zm0 3v4m-2-2h4m6-1h.01m2.5 2.5h.01");
            svg.append(p);link.append(svg);item.append(link);
        }
        const nav=document.querySelector("header.navbar .navbar-collapse > .navbar-nav");
        if(nav){
            const before=nav.querySelector(":scope > .dropdown-notifications, :scope > .dropdown-navbar-user");
            if(item.parentNode!==nav)nav.insertBefore(item,before||null);
            item.classList.remove("abe-fast-floating");
        }else{
            if(item.parentNode!==document.body)document.body.append(item);
            item.classList.add("abe-fast-floating");
        }
        const menu=document.querySelector("#toolbar-user");
        if(menu&&!menu.querySelector("#abe-fast-game-menu")){
            menuLink=document.createElement("a");
            menuLink.id="abe-fast-game-menu";
            menuLink.className="dropdown-item";
            configure(menuLink);
            menu.prepend(menuLink);
        }
        update();
    }
    // Verified v15 event, not a document-wide observer. One initial attempt
    // handles late inclusion; toolbar_setup handles normal Desk boot/rebuild.
    if(window.jQuery)window.jQuery(document).on("toolbar_setup.abeFastGame",mount);
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});
    else mount();
    window.addEventListener("online",update);
    window.addEventListener("offline",update);
})();
