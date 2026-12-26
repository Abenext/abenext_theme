/* Test-only Workspace Navigator. Search only current native public workspace links. */
(function installNavigator(){
    "use strict";
    const root=document.documentElement;
    const selector='[data-page-route="Workspaces"] .desk-sidebar';
    const states=new WeakMap();
    let queued=false;
    const onForm=()=>{const route=window.frappe?.get_route?.();return Array.isArray(route)&&route.length?route[0]==="Form":!!document.body?.dataset.route?.startsWith("Form/");};
    const tr=s=>typeof window.__==="function"?window.__(s):s;
    function el(tag,cls,txt){
        const e=document.createElement(tag);
        if(cls)e.className=cls;
        if(txt!==undefined)e.textContent=txt;
        return e;
    }
    function enabled(side){
        const user=window.frappe?.session?.user||window.frappe?.boot?.user?.name;
        return root.dataset.theme==="test"&&root.dataset.abTestSidebar!=="compact"&&
            typeof user==="string"&&!!user&&user!=="Guest"&&
            !(root.dataset.abStudio==="on"&&root.dataset.abStudioTheme==="test"&&root.dataset.abStudioTestSearch==="off")&&
            !side.querySelector(".show-control")&&!side.closest(".layout-main")?.querySelector(".layout-main-section.edit-mode");
    }
    function entries(side){
        const list=[];
        for(const item of side.querySelectorAll(".standard-sidebar-section > .sidebar-item-container[item-public='1'][item-is-hidden='0']")){
            if(item.hidden||item.classList.contains("hidden")||item.classList.contains("hide"))continue;
            const row=item.querySelector(":scope > .standard-sidebar-item"),anchor=row?.querySelector(":scope > a.item-anchor");
            const name=item.getAttribute("item-name");
            if(!name||!anchor||!anchor.getAttribute("href")?.startsWith("/app/")||anchor.hidden||row.hidden)continue;
            const label=anchor.getAttribute("title")||anchor.querySelector(".sidebar-item-label")?.textContent?.trim()||name;
            list.push({name,label,anchor,icon:anchor.querySelector(".sidebar-item-icon svg"),selected:row.classList.contains("selected")});
        }
        return list;
    }
    const fold=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase();
    function matching(side,q){
        const words=fold(q).trim().split(/\s+/).filter(Boolean);
        return words.length?entries(side).filter(x=>words.every(w=>fold(x.name+" "+x.label).includes(w))):[];
    }
    function searchIcon(){
        const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
        svg.setAttribute("viewBox","0 0 24 24");
        svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");
        svg.setAttribute("stroke-width","1.8");svg.setAttribute("stroke-linecap","round");svg.setAttribute("aria-hidden","true");
        const circle=document.createElementNS("http://www.w3.org/2000/svg","circle");
        circle.setAttribute("cx","10.8");circle.setAttribute("cy","10.8");circle.setAttribute("r","6.8");
        const path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d","m16 16 4 4");
        svg.append(circle,path);return svg;
    }
    function cleanup(side){
        const st=states.get(side);
        if(st){st.box.remove();st.results.remove();states.delete(side);}
        side.querySelectorAll(":scope > .ab-nav-search,:scope > .ab-nav-results").forEach(x=>x.remove());
        if(side.hasAttribute("data-ab-nav-searching"))side.removeAttribute("data-ab-nav-searching");
    }
    function clear(side,st,focus=false){
        st.input.value="";
        render(side,st);
        if(focus)st.input.focus();
    }
    function open(side,st,name){
        if(!enabled(side))return;
        const entry=entries(side).find(e=>e.name===name);
        if(!entry)return;
        clear(side,st);
        entry.anchor.click();
    }
    function render(side,st){
        if(!enabled(side)){cleanup(side);return;}
        const q=st.input.value.trim();
        if(st.clear.hidden!==!q)st.clear.hidden=!q;
        if(!q){
            if(side.hasAttribute("data-ab-nav-searching"))side.removeAttribute("data-ab-nav-searching");
            if(st.signature!==""){st.results.replaceChildren();st.signature="";}
            if(!st.results.hidden)st.results.hidden=true;return;
        }
        if(side.dataset.abNavSearching!=="yes")side.dataset.abNavSearching="yes";
        if(st.results.hidden)st.results.hidden=false;
        const hits=matching(side,q);
        const signature=JSON.stringify([q,hits.map(e=>[e.name,e.label,e.selected,e.icon?.querySelector("use")?.getAttribute("href")||""])]);
        if(st.signature===signature)return;
        st.signature=signature;
        const head=el("div","ab-nav-results-heading");
        head.append(el("span","",tr("SEARCH RESULTS")),el("span","ab-nav-result-count",String(hits.length)));
        head.setAttribute("role","status");head.setAttribute("aria-live","polite");
        const list=[head];
        if(!hits.length){
            list.push(el("div","ab-nav-empty",tr("No matching workspaces. Try another name.")));
        }else for(const e of hits){
            const b=el("button","ab-nav-result"+(e.selected?" selected":""));
            b.type="button";b.title=e.label;
            b.setAttribute("aria-label",e.label);
            if(e.selected)b.setAttribute("aria-current","page");
            const icon=el("span","ab-nav-result-icon");icon.setAttribute("aria-hidden","true");
            if(e.icon){
                const copy=e.icon.cloneNode(true);copy.removeAttribute("id");
                copy.querySelectorAll("[id]").forEach(x=>x.removeAttribute("id"));icon.append(copy);
            }else icon.textContent="•";
            const arrow=el("span","ab-nav-result-arrow","›");arrow.setAttribute("aria-hidden","true");
            b.append(icon,el("span","ab-nav-result-label",e.label),arrow);
            b.addEventListener("click",()=>open(side,st,e.name));
            b.addEventListener("keydown",event=>{
                if(event.key==="Escape"){event.preventDefault();clear(side,st,true);}
            });
            list.push(b);
        }
        st.results.replaceChildren(...list);
    }
    function mount(side){
        if(!enabled(side)){cleanup(side);return;}
        const old=states.get(side);
        if(old&&old.box.parentElement===side&&old.results.parentElement===side){render(side,old);return;}
        cleanup(side);
        const before=side.querySelector(":scope > .ab-test-favorites")||side.querySelector(":scope > .standard-sidebar-section");
        if(!before)return;
        const box=el("div","ab-nav-search"),input=el("input","ab-nav-search-input"),clearButton=el("button","ab-nav-clear","×"),results=el("div","ab-nav-results");
        input.type="search";input.placeholder=tr("Find a workspace");input.autocomplete="off";input.maxLength=100;
        input.setAttribute("aria-label",tr("Search public workspaces"));
        clearButton.type="button";clearButton.title=tr("Clear search");clearButton.setAttribute("aria-label",tr("Clear search"));clearButton.hidden=true;
        results.hidden=true;
        const st={box,input,clear:clearButton,results,signature:""};
        box.append(searchIcon(),input,clearButton);
        side.insertBefore(box,before);side.insertBefore(results,before);states.set(side,st);
        input.addEventListener("input",()=>render(side,st));
        clearButton.addEventListener("click",()=>clear(side,st,true));
        input.addEventListener("keydown",event=>{
            if(event.key==="Escape"){event.preventDefault();clear(side,st,true);}
            else if(event.key==="ArrowDown"&&input.value.trim()){
                const first=results.querySelector(".ab-nav-result");
                if(first){event.preventDefault();first.focus();}
            }else if(event.key==="Enter"&&input.value.trim()){
                const first=results.querySelector(".ab-nav-result");
                if(first){event.preventDefault();first.click();}
            }
        });
        render(side,st);
    }
    function sync(){queued=false;for(const side of document.querySelectorAll(selector))mount(side);}
    function schedule(){if(!queued){queued=true;window.requestAnimationFrame(sync);}}
    function relevant(n){
        const e=n.nodeType===1?n:n.parentElement;
        return !!e&&(!!e.closest(selector)||e.matches(selector)||!!e.querySelector(selector));
    }
    function start(){
        new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:["data-theme","data-ab-test-sidebar","data-ab-studio","data-ab-studio-theme","data-ab-studio-test-search"]});
        new MutationObserver(records=>{
            if(root.dataset.theme!=="test"||onForm())return;
            if(records.some(r=>relevant(r.target)||Array.from(r.addedNodes||[]).some(relevant)||(r.type==="attributes"&&r.target.matches?.(".layout-main-section"))))schedule();
        }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","item-public","item-is-hidden","item-name","href","title","hidden"]});
        window.frappe?.router?.on?.("change",schedule);schedule();
    }
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
