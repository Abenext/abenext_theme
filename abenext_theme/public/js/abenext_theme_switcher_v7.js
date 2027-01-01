/* One CSS per theme. The new stylesheet is loaded beside the old one, then the
 * theme changes in place: no reload, and unsaved forms stay as they are. If that
 * is not possible (Lite, Classic, a failed request) the Desk reloads as before. */
(function(){
"use strict";
const native = new Set(["light", "dark", "automatic"]);
const colors = {water:"#007ca8",abenext:"#243c79",amna:"#a30d26",royal:"#49267c",emerald:"#087657",titanium:"#303b4b",channeltek:"#b84a08",test:"#a30d26"};
// Preview navbar of each card. Independent of the active theme's own navbar.
const bars = {light:"#fff",dark:"#171717",automatic:"linear-gradient(90deg,#fff 50%,#171717 50%)",water:"linear-gradient(105deg,#007ca8,#24b9df)",abenext:"linear-gradient(105deg,#243c79,#6955d8)",amna:"linear-gradient(105deg,#320710,#a3102b)",royal:"linear-gradient(105deg,#49267c,#8654cb)",emerald:"linear-gradient(105deg,#087657,#10a879)",titanium:"linear-gradient(105deg,#303b4b,#65768a)",channeltek:"linear-gradient(105deg,#8d3109,#c04b0b)",test:"linear-gradient(105deg,#320710,#a3102b)"};
const root = document.documentElement;
const cssPath = "/assets/abenext_theme/css/desk/";
let assets = null;
// Lite or Classic, also when chosen for this page only through the address.
const otherEngine = () => !!document.querySelector('link[href*="/css/themes/fast-desk-v1.css"],script[src*="/js/test_desk_v8.js"]');
function loadCss(url) {
    return new Promise((resolve,reject)=>{
        const link=document.createElement("link");
        link.rel="stylesheet";link.href=url;
        link.onload=()=>resolve(link);
        link.onerror=()=>{link.remove();reject(new Error("Theme stylesheet did not load"));};
        document.head.append(link);
    });
}
function loadScript(url) {
    if([...document.scripts].some(s=>s.src&&new URL(s.src).pathname===url.split("?")[0]))return;
    const script=document.createElement("script");
    script.src=url;script.async=false;
    document.head.append(script);
}
function preload(theme) {
    const url=assets?.css?.[theme];
    if(!url||document.querySelector(`link[href="${url}"]`))return;
    const link=document.createElement("link");
    link.rel="preload";link.as="style";link.href=url;
    document.head.append(link);
}
async function applyInPlace(theme) {
    window.abeStudio?.hide?.();
    const old=[...document.querySelectorAll(`link[rel="stylesheet"][href*="${cssPath}"]`)];
    if(!isNative(theme))await loadCss(assets.css[theme]);
    root.setAttribute("data-theme-mode",theme);
    frappe.ui.set_theme?.();
    old.forEach(link=>link.remove());
    if(!isNative(theme))assets.js.forEach(loadScript);
    // Game Zone and Theme Studio belong to the Abenext themes only.
    for(const id of ["abe-fast-game-slot","abe-fast-game-menu","abe-studio-menu"]) {
        const el=document.getElementById(id);
        if(el)el.style.display=isNative(theme)?"none":"";
    }
    if(frappe.boot)frappe.boot.desk_theme=savedName(theme);
    // Report tables measure the page once; ask them to measure it again.
    window.dispatchEvent(new Event("resize"));
}
const isNative = theme => native.has(String(theme || "").toLowerCase());
const savedName = theme => isNative(theme) ? theme.charAt(0).toUpperCase()+theme.slice(1) : theme;
frappe.ui.ThemeSwitcher = class AbenextThemeSwitcher extends frappe.ui.ThemeSwitcher {
    async fetch_themes() {
        frappe.xcall("abenext_theme.desk_engines.switch_assets").then(r=>{assets=r?.css?r:null;}).catch(()=>{assets=null;});
        const original = await super.fetch_themes();
        const standard = Array.isArray(original) ? original : (this.themes || []);
        const custom = [
            { name: "water", label: __("Water") },
            { name: "abenext", label: __("Abenext") },
            { name: "amna", label: __("Elastic") },
            { name: "royal", label: __("Royal") },
            { name: "emerald", label: __("Emerald") },
            { name: "titanium", label: __("Titanium") },
            { name: "channeltek", label: __("Amber") },
            { name: "test", label: __("Test") },
        ].map(theme=>({...theme,info:__("Abenext Theme")}));
        this.themes = [...standard,...custom.filter(theme=>!standard.some(item=>item.name===theme.name))];
        return this.themes;
    }
    get_preview_html(theme) {
        const html = super.get_preview_html(theme);
        // Preview palette independently of the active Desk theme.
        if(colors[theme.name]) {
            const color=colors[theme.name];
            html.children("[data-theme]").css({"--primary-color":color,"--navbar-bg":color,"--bg-color":"#f3f5f8","--card-bg":"#ffffff","--text-light":"#a6afbc"});
        }
        // Not ".navbar": the active theme's navbar rules would colour every card.
        if(bars[theme.name]) {
            const bar=html.find(".navbar").removeClass("navbar")[0];
            if(bar)bar.style.cssText="height:22px;background:"+bars[theme.name]+(theme.name==="light"?";border-bottom:1px solid #e2e2e2":"");
        }
        html.on("pointerenter",()=>preload(theme.name));
        return html;
    }
    render() {
        super.render();
        if(this.abeStudioButton)return;
        this.abeStudioButton=$(`<button type="button" class="btn btn-primary btn-sm">${__("Change colours and sizes")}</button>`)
            .on("click",()=>{this.hide();window.abeStudio?.open();});
        $('<div class="text-right" style="margin-bottom:14px"></div>').append(this.abeStudioButton).prependTo(this.dialog.$body);
        this.select_current();
    }
    select_current() {
        this.abeStudioButton?.toggle(!isNative(this.current_theme)&&!otherEngine());
        for(const item of this.themes||[])item.$html?.toggleClass("selected",item.name===this.current_theme);
    }
    toggle_theme(theme) {
        theme=String(theme||"").toLowerCase();
        this.select_current();
        if(this.abeSwitchPending||theme===this.current_theme||(!isNative(theme)&&!Object.prototype.hasOwnProperty.call(colors,theme)))return;
        if((!isNative(theme)&&!assets?.css?.[theme])||otherEngine()) {
            if(!isNative(theme)||!isNative(this.current_theme))return this.toggle_with_reload(theme);
        }
        const previous=this.current_theme;
        this.abeSwitchPending=true;
        return applyInPlace(theme).then(()=>{
            this.current_theme=theme;
            frappe.show_alert(__("Theme Changed"),3);
            this.save_theme(theme,previous);
        }).catch(error=>{
            console.warn("Abenext theme switch failed",error);
            frappe.show_alert({message:__("Theme could not be loaded. Please try again."),indicator:"red"},5);
        }).finally(()=>{this.abeSwitchPending=false;this.select_current();});
    }
    // Saved in the background, in order; the Desk already shows the new theme.
    save_theme(theme,previous) {
        this.abeSaving=(this.abeSaving||Promise.resolve()).then(async()=>{
            try {
                await frappe.xcall("frappe.core.doctype.user.user.switch_theme",{theme:savedName(theme)});
            } catch(error) {
                console.warn("Abenext theme was not saved",error);
                if(this.current_theme!==theme||(!isNative(previous)&&!assets?.css?.[previous]))return;
                await applyInPlace(previous);
                this.current_theme=previous;
                this.select_current();
            }
        }).catch(error=>console.warn("Abenext theme switch failed",error));
    }
    toggle_with_reload(theme) {
        const reload = !isNative(theme) || !isNative(this.current_theme);
        const dirty = () => frappe.get_route?.()?.[0]==="Form" && window.cur_frm?.is_dirty?.();
        if(reload && dirty()) {
            frappe.msgprint(__("Save your document before switching themes."));
            return;
        }
        this.abeSwitchPending=true;
        const apply = async () => {
            try {
                if(reload && dirty()) {
                    frappe.msgprint(__("Save your document before switching themes."));
                    return;
                }
                await frappe.xcall("frappe.core.doctype.user.user.switch_theme",{theme:savedName(theme)});
                if(reload) {
                    window.location.reload();
                    return;
                }
                this.current_theme=theme;
                if(frappe.boot)frappe.boot.desk_theme=savedName(theme);
                root.setAttribute("data-theme-mode",theme);
                frappe.ui.set_theme?.();
                frappe.show_alert(__("Theme Changed"),3);
            } catch(error) {
                // xcall presents the server error; retain the previous theme.
                console.warn("Abenext theme switch failed",error);
            } finally {
                this.abeSwitchPending=false;
                this.select_current();
            }
        };
        if(reload) {
            frappe.confirm(__("Switch theme and reload Desk?"),apply,()=>{this.abeSwitchPending=false;this.select_current();});
        } else {
            return apply();
        }
    }
};
})();
