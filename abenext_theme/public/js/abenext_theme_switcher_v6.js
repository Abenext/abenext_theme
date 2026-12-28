/* Fast Desk: native theme switcher + eight saved Abenext palettes. No workspace observers. */
(function(){
"use strict";
const native = new Set(["light", "dark", "automatic"]);
const colors = {water:"#007ca8",abenext:"#243c79",amna:"#a30d26",royal:"#49267c",emerald:"#087657",titanium:"#303b4b",channeltek:"#b84a08",test:"#a30d26"};
const root = document.documentElement;
const initialMode = String(root.dataset.themeMode || root.dataset.theme || "light").toLowerCase();
const nativeAtLoad = native.has(initialMode);
const isNative = theme => native.has(String(theme || "").toLowerCase());
const savedName = theme => isNative(theme) ? theme.charAt(0).toUpperCase()+theme.slice(1) : theme;
frappe.ui.ThemeSwitcher = class AbenextThemeSwitcher extends frappe.ui.ThemeSwitcher {
    async fetch_themes() {
        const original = await super.fetch_themes();
        const standard = Array.isArray(original) ? original : (this.themes || []);
        const custom = [
            { name: "water", label: __("Water") },
            { name: "abenext", label: __("Abenext") },
            { name: "amna", label: __("Elastic") },
            { name: "royal", label: __("Royal") },
            { name: "emerald", label: __("Emerald") },
            { name: "titanium", label: __("Titanium") },
            { name: "channeltek", label: __("ChannelTek") },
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
        return html;
    }
    select_current() {
        for(const item of this.themes||[])item.$html?.toggleClass("selected",item.name===this.current_theme);
    }
    toggle_theme(theme) {
        theme=String(theme||"").toLowerCase();
        this.select_current();
        if(this.abeSwitchPending||theme===this.current_theme||(!isNative(theme)&&!Object.prototype.hasOwnProperty.call(colors,theme)))return;
        const reload = isNative(theme)!==nativeAtLoad;
        const dirty = () => frappe.get_route?.()?.[0]==="Form" && window.cur_frm?.is_dirty?.();
        if(reload && dirty()) {
            frappe.msgprint(__("Save your document before switching between native and Abenext themes."));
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
