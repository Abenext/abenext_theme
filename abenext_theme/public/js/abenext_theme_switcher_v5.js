/* Preserve the original Frappe v15 catalogue and append the eight Abenext themes. */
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
        // In native Desk, only this small switcher is loaded. Give the eight
        // custom thumbnails representative colors without loading their CSS.
        if(nativeAtLoad && colors[theme.name]) {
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

// Desk theme enhancement: resolve icons from actual Workspace widget labels.
(function installWorkspaceIcons(classifyIcon) {
    "use strict";
    // Native Desk must not install Abenext workspace observers.
    if(["light","dark","automatic"].includes(String(document.documentElement.dataset.themeMode||document.documentElement.dataset.theme||"light").toLowerCase()))return;
    const routeSelector = '[data-page-route="Workspaces"]';
    const onForm=()=>{const route=window.frappe?.get_route?.();return Array.isArray(route)&&route.length?route[0]==="Form":!!document.body?.dataset.route?.startsWith("Form/");};
    const widgetSelector = ".widget.shortcut-widget-box, .widget.links-widget-box";
    const label = (element) => {
        if (!element) return "";
        const copy = element.cloneNode(true);
        copy.querySelectorAll("svg, button, .indicator-pill, .widget-control, .widget-actions").forEach((node) => node.remove());
        return (copy.textContent || "").trim();
    };
    function classifyNumberCard(label){
        const s=String(label||"").normalize("NFKC").toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ").trim();
        const incoming=/\b(incoming|received|inward|inbound|receipts?)\b/.test(s);
        const outgoing=/\b(outgoing|paid|outward|outbound|disbursements?)\b/.test(s);
        if(/\b(bill|bills|invoice|invoices|billing)\b/.test(s)){
            if(incoming)return "billin";
            if(outgoing)return "billout";
            return "invoice";
        }
        if(/\b(payment|payments|receipts?|disbursements?)\b/.test(s)){
            if(incoming)return "paymentin";
            if(outgoing)return "paymentout";
            return "payment";
        }
        if(/\b(outstanding|receivables?|payables?|cash|bank|balance|expense|expenses|revenue|income|profit)\b/.test(s))return "payment";
        if(/\b(employee|employees|staff|attendance|hr|leave)\b/.test(s))return "hr";
        if(/\b(salary|salaries|payroll|wages)\b/.test(s))return "payroll";
        if(/\b(customer|customers|client|clients)\b/.test(s))return "customer";
        if(/\b(supplier|suppliers|vendor|vendors)\b/.test(s))return "supplier";
        if(/\b(stock|inventory|warehouse|warehouses)\b/.test(s))return "stock";
        if(/\b(purchase|purchases|buying|procurement)\b/.test(s))return "buying";
        if(/\b(sale|sales|selling|orders?|quotations?)\b/.test(s))return "selling";
        if(/\b(item|items|product|products)\b/.test(s))return "item";
        if(/\b(project|projects|task|tasks)\b/.test(s))return "projects";
        if(/\b(manufacturing|production|bom)\b/.test(s))return "manufacturing";
        if(/\b(asset|assets|equipment)\b/.test(s))return "assets";
        if(/\b(tax|taxes|accounts?|accounting|ledger)\b/.test(s))return "accounting";
        return "reports";
    }
    function applyIcons() {
        if(onForm())return;
        document.querySelectorAll(routeSelector).forEach((page) => {
            const moduleLabel = label(page.querySelector(".desk-sidebar .standard-sidebar-item.selected .sidebar-item-label"));
            const moduleIcon = classifyIcon(moduleLabel);
            page.querySelectorAll(".layout-main-section").forEach((canvas) => {
                // Number Cards: classify the actual title, not the displayed amount.
                canvas.querySelectorAll(".widget.number-widget-box").forEach((card) => {
                    const title = label(card.querySelector(".widget-title")) || card.getAttribute("data-widget-name");
                    const icon = classifyNumberCard(title);
                    if (card.getAttribute("data-ab-number-icon") !== icon) {
                        card.setAttribute("data-ab-number-icon", icon);
                    }
                });
                canvas.querySelectorAll(widgetSelector).forEach((widget) => {
                    const block = widget.closest(".ce-block");
                    const labels = [
                        widget.getAttribute("aria-label"),
                        label(widget.querySelector(".widget-title")),
                        widget.getAttribute("data-widget-name"),
                        widget.getAttribute("data-widget-label"),
                        widget.getAttribute("shortcut_name"),
                        widget.getAttribute("card_name"),
                        block && block.getAttribute("shortcut_name"),
                        block && block.getAttribute("card_name"),
                    ];
                    const icon = labels.map(classifyIcon).find(Boolean) ||
                        (moduleIcon !== "home" && moduleIcon) ||
                        (widget.classList.contains("shortcut-widget-box") ? "shortcut" : "masters");
                    if (widget.getAttribute("data-ab-workspace-icon") !== icon) {
                        widget.setAttribute("data-ab-workspace-icon", icon);
                    }
                });
            });
        });
    }
    let scheduled = false;
    function schedule() {
        if (scheduled||onForm()) return;
        scheduled = true;
        // Coalesce a full batch of widget construction instead of rescanning every frame.
        window.setTimeout(() => {
            scheduled = false;
            applyIcons();
        }, 90);
    }
    function isWorkspaceNode(node) {
        const element = node.nodeType === 1 ? node : node.parentElement;
        return !!(element && (element.closest(routeSelector) || element.querySelector(routeSelector)));
    }
    function start() {
        schedule();
        const observer = new MutationObserver((records) => {
            // Workspaces do not need icon scans while a form is active.
            if(onForm())return;
            if (records.some((record) => {
                if (record.type === "attributes") {
                    if (record.attributeName === "class" &&
                        !record.target.matches(".standard-sidebar-item, .layout-main-section, .widget")) return false;
                    return isWorkspaceNode(record.target);
                }
                const target=record.target.nodeType===1?record.target:record.target.parentElement;
                // Changes to displayed amounts do not alter icon classifications.
                if(record.type==="characterData")return !!target?.closest(routeSelector)&&!!target?.closest(".widget-title,.sidebar-item-label");
                if(target?.closest(routeSelector)&&target.closest(".widget-title,.sidebar-item-label"))return true;
                return Array.from(record.addedNodes||[]).some(node=>node.nodeType===1&&(
                    node.matches(routeSelector+", .widget, .widget-title, .standard-sidebar-item, .layout-main-section")||
                    !!node.querySelector(routeSelector+", .widget, .widget-title, .standard-sidebar-item")
                )&&isWorkspaceNode(node));
            })) schedule();
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["aria-label", "data-widget-name", "data-widget-label", "data-page-route", "class"],
        });
        const router = window.frappe && window.frappe.router;
        if (router && typeof router.on === "function") router.on("change", schedule);
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
        start();
    }
})(function classifyIcon(label) {
    const text = String(label || "").normalize("NFKC").toLowerCase().replace(/[_–—-]+/g, " ").replace(/\s+/g, " ").trim();
    const groups = [
        ["leaderboard", /\b(leaderboard|rankings?|performance|kpi)\b/],
        ["invoice", /\b(invoices?|billing|bills?)\b/],
        ["payment", /\b(payments?|receipts?|bank|banking|cash|reconciliation)\b/],
        ["customer", /\b(customers?|clients?|contacts?)\b/],
        ["supplier", /\b(suppliers?|vendors?)\b/],
        ["warehouse", /\b(warehouses?|storage|bins?)\b/],
        ["item", /\b(items?|products?|materials?|brands?|unit of measure|uom)\b/],
        ["accounting", /\b(accounting|accounts?|finance|financial|ledger|tax|taxes|budget|cost center|costing|general ledger|chart of accounts)\b/],
        ["stock", /\b(stock|inventory|reorder|batch|serial)\b/],
        ["crm", /\b(crm|leads?|opportunities|prospects?|campaigns?|customer relationship)\b/],
        ["buying", /\b(buying|purchas(e|ing)|procurement|material request|supplier quotation)\b/],
        ["selling", /\b(selling|sales|quotations?|orders?|pos|point of sale|retail)\b/],
        ["manufacturing", /\b(manufactur(e|ing)|production|bom|bill of materials|work orders?|workstations?|job cards?)\b/],
        ["payroll", /\b(payroll|salary|salaries|wages?|compensation)\b/],
        ["hr", /\b(hr|hrms|human resources|employees?|attendance|leave|recruitment|appraisals?|staff)\b/],
        ["assets", /\b(assets?|equipment|depreciation|maintenance)\b/],
        ["quality", /\b(quality|inspections?|testing|non conformity|compliance)\b/],
        ["projects", /\b(projects?|tasks?|timesheets?|milestones?)\b/],
        ["support", /\b(support|helpdesk|issues?|tickets?|service|warranty)\b/],
        ["users", /\b(users?|roles?|permissions?|security|access)\b/],
        ["website", /\b(websites?|web pages?|web forms?|ecommerce|e commerce|portal|blog)\b/],
        ["loans", /\b(loans?|lending|credit|borrowers?)\b/],
        ["import", /\b(import|export|upload|download|data migration|data import and settings)\b/],
        ["settings", /\b(settings?|configuration|setup|preferences?|customization|tools?|automation|integrations?)\b/],
        ["reports", /\b(reports?|analytics|dashboards?|charts?|statistics|analysis)\b/],
        ["masters", /\b(masters?|reference|records?|lists?|documents?|doctype)\b/],
        ["healthcare", /\b(healthcare|hospital|patients?|clinical|medical|appointments?|pharmacy)\b/],
        ["education", /\b(education|students?|courses?|schools?|training)\b/],
        ["company", /\b(company|companies|organization|organisation|branches?)\b/],
        ["calendar", /\b(calendar|events?|meetings?|schedule)\b/],
        ["delivery", /\b(delivery|shipment|shipping|logistics|transport)\b/],
        ["home", /\b(home|overview|workspace)\b/],
    ];
    // Specific work orders must not be picked up by generic sales "orders".
    if (/\b(work orders?|job cards?|bill of materials)\b/.test(text)) return "manufacturing";
    if (/\b(customer groups?|customer relationship)\b/.test(text)) return "crm";
    if (/\b(supplier quotation)\b/.test(text)) return "buying";
    for (const [key, pattern] of groups) {
        if (pattern.test(text)) return key;
    }
    return "";
});
