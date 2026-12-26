/* Test V7: hover-expand compact navigation; persistent pin and native Desk controls. */
(function installTestDesk() {
    "use strict";
    const root = document.documentElement;
    const defaults = Object.freeze({density:"compact",animation:true,sidebar:true,hoverExpand:true,icons:true,appearance:"light"});
    const menuSelector = "#toolbar-user";
    const sidebarSelector = '[data-page-route="Workspaces"] .desk-sidebar';
    const cardSelector = '[data-page-route="Workspaces"] .widget.number-widget-box';
    const active = () => root.dataset.theme === "test";
    const tr = s => typeof window.__ === "function" ? window.__(s) : s;
    let prefs = {...defaults}, loadedKey = null, scheduled = false, dialog = null;
    const keys = ["abTestDensity","abTestAnimation","abTestSidebar","abTestIcons","abTestAppearance"];
    const desktop = window.matchMedia("(min-width: 992px)");
    const hoverMedia = window.matchMedia("(min-width: 992px) and (hover: hover) and (pointer: fine)");
    const boundSidebars = new WeakSet();
    let pointerSide = null, keyboardSide = null;
    function clearTransient(){pointerSide=null;keyboardSide=null;}
    function usable(side){
        return !!side && side.isConnected && side.getClientRects().length>0 &&
            !side.querySelector(".show-control") &&
            !side.closest(".layout-main")?.querySelector(".layout-main-section.edit-mode");
    }
    function autoMode(){return active() && prefs.sidebar && prefs.hoverExpand && desktop.matches;}
    function expanded(){
        if(!autoMode()){clearTransient();return false;}
        if(!hoverMedia.matches||!usable(pointerSide))pointerSide=null;
        if(!usable(keyboardSide))keyboardSide=null;
        return !!(pointerSide||keyboardSide);
    }
    function bindSidebar(side){
        if(boundSidebars.has(side))return;
        boundSidebars.add(side);
        side.addEventListener("pointerenter",event=>{
            if(event.pointerType==="mouse"&&autoMode()&&hoverMedia.matches&&usable(side)){
                pointerSide=side;keyboardSide=null;apply();
            }
        });
        side.addEventListener("pointerleave",()=>{
            if(pointerSide===side){pointerSide=null;apply();}
        });
        side.addEventListener("pointercancel",()=>{
            if(pointerSide===side){pointerSide=null;apply();}
        });
        side.addEventListener("focusin",event=>{
            // Keyboard access without making mouse-clicked links keep the rail open.
            if(autoMode()&&!pointerSide&&usable(side)&&event.target.matches?.(":focus-visible")){
                keyboardSide=side;apply();
            }
        });
        side.addEventListener("focusout",event=>{
            if(keyboardSide===side&&!side.contains(event.relatedTarget)){
                keyboardSide=null;apply();
            }
        });
    }
    function normalize(value) {
        const o = value && typeof value === "object" ? value : {};
        return {
            density: ["compact","normal","comfortable"].includes(o.density) ? o.density : defaults.density,
            animation: typeof o.animation === "boolean" ? o.animation : defaults.animation,
            sidebar: typeof o.sidebar === "boolean" ? o.sidebar : defaults.sidebar,
            hoverExpand: typeof o.hoverExpand === "boolean" ? o.hoverExpand : defaults.hoverExpand,
            icons: typeof o.icons === "boolean" ? o.icons : defaults.icons,
            appearance: o.appearance === "dark" ? "dark" : "light",
        };
    }
    function storageKey() {
        const user = window.frappe?.session?.user || window.frappe?.boot?.user?.name;
        return typeof user === "string" && user && user !== "Guest" ? "abenext:desk-test:v6:" + user : "";
    }
    function load() {
        const key = storageKey();
        if (key === loadedKey) return;
        loadedKey = key;
        clearTransient();
        prefs = {...defaults};
        if (key) {
            try { prefs = normalize(JSON.parse(window.localStorage.getItem(key))); }
            catch (_) { /* Browsers may block storage or contain invalid JSON. */ }
        }
    }
    function persist() {
        if (!loadedKey) return false;
        try {
            window.localStorage.setItem(loadedKey, JSON.stringify(prefs));
            return true;
        } catch (_) { return false; }
    }
    function setDataset(key, value) {
        if (root.dataset[key] !== value) root.dataset[key] = value;
    }
    function apply() {
        if (!active()) return;
        setDataset("abTestDensity",prefs.density);
        setDataset("abTestAnimation",prefs.animation ? "on" : "off");
        const temporary=expanded();
        setDataset("abTestSidebar",desktop.matches&&prefs.sidebar&&!temporary?"compact":"normal");
        setDataset("abTestIcons",prefs.icons ? "on" : "off");
        setDataset("abTestAppearance",prefs.appearance);
        document.querySelectorAll(".ab-test-sidebar-toggle").forEach(button => {
            const title = tr(prefs.sidebar ? (temporary?"Keep sidebar expanded":"Expand sidebar") : "Compact sidebar");
            if (button.getAttribute("aria-label") !== title) button.setAttribute("aria-label",title);
            if(button.title!==title)button.title=title;
            if(button.getAttribute("aria-pressed")!==String(prefs.sidebar))button.setAttribute("aria-pressed",String(prefs.sidebar));
            const label = button.querySelector(".ab-test-sidebar-toggle-label");
            if (label && label.textContent !== title) label.textContent = title;
        });
    }
    function save(next, notify) {
        if (!active()) return;
        load();
        prefs = normalize(next);
        clearTransient();
        const persisted = persist();
        apply();
        if (notify && typeof window.frappe?.show_alert === "function") {
            window.frappe.show_alert({message:tr(persisted ? "Theme settings saved for this browser" : "Theme settings applied for this session"),indicator:"green"});
        }
    }
    function openSettings() {
        if (!active() || typeof window.frappe?.ui?.Dialog !== "function") return;
        load();
        if (dialog) { dialog.hide(); dialog = null; }
        const density = {compact:tr("Compact"),normal:tr("Normal"),comfortable:tr("Comfortable")};
        const appearance = {light:tr("Light"),dark:tr("Dark preview (List / Workspace)")};
        const checked = value => value === true || value === 1 || value === "1";
        dialog = new window.frappe.ui.Dialog({
            title:tr("ABE Theme Settings"),
            fields:[
                {fieldtype:"Select",fieldname:"density",label:tr("Display Density"),options:Object.values(density).join("\n"),default:density[prefs.density],reqd:1},
                {fieldtype:"Check",fieldname:"animation",label:tr("Navbar Animation"),default:prefs.animation ? 1 : 0},
                {fieldtype:"Check",fieldname:"sidebar",label:tr("Compact Sidebar"),default:prefs.sidebar ? 1 : 0,description:tr("Icon-only workspace sidebar on desktop; click the top icon to pin it open.")},
                {fieldtype:"Check",fieldname:"hoverExpand",label:tr("Auto Expand on Hover"),default:prefs.hoverExpand ? 1 : 0,description:tr("When compact, expand on mouse entry and collapse on mouse exit.")},
                {fieldtype:"Check",fieldname:"icons",label:tr("Section Heading Icons"),default:prefs.icons ? 1 : 0},
                {fieldtype:"Select",fieldname:"appearance",label:tr("Appearance Preview"),options:Object.values(appearance).join("\n"),default:appearance[prefs.appearance],reqd:1,description:tr("Dark preview is limited to Lists and Workspaces. Preferences are saved in this browser.")},
            ],
            primary_action_label:tr("Save Settings"),
            primary_action(values) {
                if (!active()) { dialog?.hide(); return; }
                save({
                    density:Object.keys(density).find(k => density[k] === values.density) || "compact",
                    animation:checked(values.animation),sidebar:checked(values.sidebar),hoverExpand:checked(values.hoverExpand),icons:checked(values.icons),
                    appearance:values.appearance === appearance.dark ? "dark" : "light",
                },true);
                dialog?.hide();
            },
        });
        dialog.show();
    }
    function createMenu() {
        const menu = document.querySelector(menuSelector);
        if (!menu || menu.querySelector(".ab-test-settings-entry")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dropdown-item ab-test-settings-entry";
        button.textContent = tr("ABE Theme Settings");
        button.addEventListener("click", openSettings);
        menu.insertBefore(button,menu.firstChild);
    }
    function createSidebarToggles() {
        document.querySelectorAll(sidebarSelector).forEach(sidebar => {
            bindSidebar(sidebar);
            if (sidebar.querySelector(".ab-test-sidebar-toggle")) return;
            const button = document.createElement("button");
            button.type = "button";
            button.className = "btn btn-default btn-xs ab-test-sidebar-toggle";
            const icon = document.createElement("span");
            icon.className = "ab-test-sidebar-toggle-glyph";
            icon.setAttribute("aria-hidden","true");
            icon.textContent = "⇆";
            const label = document.createElement("span");
            label.className = "ab-test-sidebar-toggle-label";
            button.append(icon,label);
            button.addEventListener("click", () => {
                if (active()) { load(); save({...prefs,sidebar:!prefs.sidebar},false); }
            });
            sidebar.insertBefore(button,sidebar.firstChild);
        });
    }
    function cardIcon(label) {
        const s = String(label || "").toLowerCase().replace(/[_-]+/g," ");
        if (/\b(outstanding|receivable|payable|payment|cash|bank|balance|expense|revenue|income)\b/.test(s)) return "payment";
        if (/\b(invoice|invoices|billing)\b/.test(s)) return "invoice";
        if (/\b(customer|customers|client|clients|employee|employees|staff)\b/.test(s)) return "customer";
        if (/\b(stock|inventory|warehouse|warehouses)\b/.test(s)) return "stock";
        if (/\b(purchase|buying|procurement|supplier|suppliers)\b/.test(s)) return "buying";
        if (/\b(sale|sales|selling|order|orders)\b/.test(s)) return "selling";
        if (/\b(item|items|product|products)\b/.test(s)) return "item";
        if (/\b(project|projects|task|tasks)\b/.test(s)) return "projects";
        return "reports";
    }
    function decorateCards() {
        document.querySelectorAll(cardSelector).forEach(card => {
            const label = card.querySelector(".widget-title")?.textContent || card.getAttribute("data-widget-name");
            const icon = cardIcon(label);
            if (card.dataset.abTestCardIcon !== icon) card.dataset.abTestCardIcon = icon;
        });
    }
    function sync() {
        scheduled = false;
        if (!active()) {
            clearTransient();
            keys.forEach(key => { delete root.dataset[key]; });
            document.querySelectorAll(".ab-test-settings-entry,.ab-test-sidebar-toggle").forEach(el => el.remove());
            if (dialog) { dialog.hide(); dialog = null; }
            return;
        }
        load();
        createMenu();
        createSidebarToggles();
        decorateCards();
        apply();
    }
    function schedule() {
        if (scheduled) return;
        scheduled = true;
        window.requestAnimationFrame(sync);
    }
    const relevantSelector = menuSelector+", "+sidebarSelector+", "+cardSelector;
    function relevant(node) {
        const el = node.nodeType === 1 ? node : node.parentElement;
        if(!el||el.closest(".form-grid,.grid-form"))return false;
        return !!el && (!!el.closest(relevantSelector) || el.matches(relevantSelector) || !!el.querySelector(relevantSelector));
    }
    function start() {
        if (active()) { load(); apply(); }
        new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:["data-theme"]});
        const observer = new MutationObserver(records => {
            if (!active()) return;
            if (records.some(record => {
                const el=record.target.nodeType===1?record.target:record.target.parentElement;
                if(!el||el.closest(".form-grid,.grid-form"))return false;
                return relevant(el)||Array.from(record.addedNodes||[]).some(relevant);
            })) schedule();
        });
        observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["class","style","hidden"]});
        const onMediaChange=()=>{clearTransient();schedule();};
        desktop.addEventListener("change",onMediaChange);
        hoverMedia.addEventListener("change",onMediaChange);
        window.addEventListener("blur",()=>{clearTransient();if(active())apply();});
        window.frappe?.router?.on?.("change",schedule);
        schedule();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
    else start();
})();
