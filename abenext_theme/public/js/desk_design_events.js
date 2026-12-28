/* Abenext consolidated design: small event-driven visual helpers.
 * No document-wide MutationObserver. Native form/grid handling is unchanged.
 * Retain company splash, filter/group popup header, workspace and section icons.
 */
/* Default Fast Mode for consolidated Desk styling.
 * No observers, timers, storage writes, network requests or form hooks. */
(function(){
    "use strict";
    if(!/^\/app(?:\/|$)/.test(location.pathname))return;
    document.documentElement.dataset.abPerformance="fast";
})();


/**
 * Theme-wise company splash for the initial ERP desk boot.
 * Frappe provides frappe.boot before app_include_js is evaluated and removes
 * .splash when it is ready. We never add delays, API calls or fake percentages.
 */
(function () {
    "use strict";

    const boot = window.frappe && window.frappe.boot;
    const splash = document.querySelector("body > .splash");

    if (!boot || !splash || splash.classList.contains("abenext-company-splash")) {
        return;
    }

    const info = boot.abenext_splash || {};
    const first = (value) => Array.isArray(value) ? value[0] : value;
    const defaults = (boot.user && boot.user.defaults) || {};
    const system = boot.sysdefaults || {};
    const company = first(
        info.company_name ||
        defaults.Company ||
        defaults.company ||
        system.company ||
        system.default_company
    );

    // Do not invent branding if ERPNext has no configured Company.
    if (typeof company !== "string" || !company.trim()) {
        return;
    }

    const logo = splash.querySelector("img");
    if (!logo) {
        return;
    }

    // Actual Company company_logo takes precedence; otherwise use the
    // Splash Image defined in Website Settings already on the page.
    if (typeof info.company_logo === "string" && info.company_logo.trim()) {
        const previous = logo.getAttribute("src");
        logo.addEventListener("error", function () {
            if (previous && logo.getAttribute("src") !== previous) {
                logo.src = previous;
            }
        });
        logo.src = info.company_logo;
    }

    const panel = document.createElement("div");
    panel.className = "ab-company-panel";

    const orbit = document.createElement("div");
    orbit.className = "ab-company-orbit";

    const mark = document.createElement("div");
    mark.className = "ab-company-mark";
    mark.appendChild(logo);
    orbit.appendChild(mark);

    const progress = document.createElement("div");
    progress.className = "ab-company-progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Loading your workspace");

    const message = document.createElement("div");
    message.className = "ab-company-loading-text";
    message.textContent = "Preparing your workspace…";

    panel.append(orbit, progress, message);
    splash.appendChild(panel);
    splash.classList.add("abenext-company-splash");
})();


/* Decorate native FilterGroup Bootstrap popovers without replacing events.
 * Close deliberately uses the native hide path (which applies current filters).
 */
(() => {
    "use strict";
    const $ = window.jQuery;
    if (!$) return;
    const svgNS = "http://www.w3.org/2000/svg";
    const translate = (s) => typeof window.__ === "function" ? window.__(s) : s;
    function glyph(path, fill) {
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        const p = document.createElementNS(svgNS, "path");
        p.setAttribute("d", path);
        p.setAttribute("fill", fill ? "currentColor" : "none");
        if (!fill) {
            p.setAttribute("stroke", "currentColor");
            p.setAttribute("stroke-width", "2.6");
            p.setAttribute("stroke-linecap", "round");
        }
        svg.append(p);
        return svg;
    }
    function decorate(event) {
        const trigger = event.target;
        if (!trigger || typeof trigger.getAttribute !== "function") return;
        const id = trigger.getAttribute("aria-describedby");
        const popup = id && document.getElementById(id);
        if (!popup || !popup.matches(".filter-popover.popover,.group-by-popover.popover")) return;
        const groupBy = popup.classList.contains("group-by-popover");
        const body = popup.querySelector(":scope > .popover-body");
        if (!body || !body.querySelector(groupBy ? ":scope > .group-by-box" : ":scope > .filter-area") || body.querySelector(":scope > .ab-filter-heading")) return;
        const header = document.createElement("div");
        header.className = "ab-filter-heading";
        const symbol = groupBy ? glyph("M3 5h7l2 3h9v12H3Z", false) : glyph("M3 4h18l-7 8v6l-4 2v-8L3 4Z", true);
        symbol.setAttribute("class", "ab-filter-symbol");
        const title = document.createElement("span");
        title.className = "ab-filter-caption";
        title.textContent = translate(groupBy ? "Group By" : "Filters");
        const close = document.createElement("button");
        close.type = "button";
        close.className = "ab-filter-close";
        close.setAttribute("aria-label", translate(groupBy ? "Close group by" : "Close filters"));
        close.title = translate(groupBy ? "Close group by" : "Close filters");
        close.append(glyph("M6 6l12 12M18 6 6 18", false));
        close.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            $(trigger).popover("hide");
            if (trigger.isConnected) trigger.focus({preventScroll:true});
        });
        header.append(symbol, title, close);
        body.prepend(header);
        // Popper must account for the header height when it is inserted.
        // Bootstrap handles the first positioning pass after inserted.
        if (event.type === "shown") $(trigger).popover("update");
    }
    $(document).off("inserted.bs.popover.abFilterPremium shown.bs.popover.abFilterPremium")
        .on("inserted.bs.popover.abFilterPremium shown.bs.popover.abFilterPremium", decorate);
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
        const page = activePage();
        if (!page) return;
        [page].forEach((page) => {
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
    let observedPage=null, observer=null, retries=[];
    function activePage(){
        if(onForm())return null;
        return Array.from(document.querySelectorAll(routeSelector))
            .find(page=>page.isConnected && !page.hidden && page.getClientRects().length) || null;
    }
    function disconnect(){
        observer?.disconnect();
        observer=null;
        observedPage=null;
    }
    function bindPage(){
        const page=activePage();
        if(page===observedPage){if(page)schedule();return;}
        disconnect();
        if(!page)return;
        observedPage=page;
        // Observe only the visible Workspace, never document.body or a form.
        observer=new MutationObserver(records=>{
            if(onForm() || activePage()!==page){disconnect();return;}
            const relevant=records.some(record=>{
                const target=record.target.nodeType===1?record.target:record.target.parentElement;
                if(!target)return false;
                if(record.type==="characterData")return !!target.closest(".widget-title,.sidebar-item-label");
                if(record.type==="attributes")return target.matches(".widget,.widget-title,.standard-sidebar-item,.sidebar-item-label,.layout-main-section");
                if(target.closest(".widget-title,.sidebar-item-label"))return true;
                return Array.from(record.addedNodes||[]).some(node=>node.nodeType===1&&
                    (node.matches(".widget,.widget-title,.standard-sidebar-item,.sidebar-item-label,.layout-main-section")||
                    !!node.querySelector(".widget,.widget-title,.standard-sidebar-item,.sidebar-item-label")));
            });
            if(relevant)schedule();
        });
        observer.observe(page,{childList:true,subtree:true,characterData:true,attributes:true,
            attributeFilter:["aria-label","data-widget-name","data-widget-label","class"]});
        schedule();
    }
    function routeChanged(){
        retries.forEach(id=>clearTimeout(id));
        retries=[];
        disconnect();
        if(onForm())return;
        bindPage();
        // Bounded retries cover asynchronously constructed Workspace pages.
        for(const delay of [180,650,1200])retries.push(setTimeout(bindPage,delay));
    }
    function start(){
        if(window.jQuery)window.jQuery(document).on("page-change.abeWorkspaceDesign",routeChanged);
        window.frappe?.router?.on?.("change",routeChanged);
        routeChanged();
    }
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
    else start();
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


/* Heading-specific Section Break icons for all Abenext themes.
 * The existing enhanced native Saved notification remains Test-only. */
(function installFormSectionIcons(classify, groups) {
    "use strict";
    const root=document.documentElement;
    const sectionSelector=".std-form-layout .form-section:not(.form-grid *, .grid-form *)";
    const alertSelector="#alert-container .desk-alert";
    let pending=false;
    let sectionJob=null;
    let sectionGeneration=0;
    const supported=new Set(["water","abenext","amna","royal","emerald","titanium","channeltek","test"]);
    const enabled=()=>supported.has(root.dataset.theme);
    const translated=text=>typeof window.__==="function"?window.__(text):text;
    // A row editor uses Frappe's own freeze overlay. Do not decorate the
    // parent form while the editor is open. The existing icons stay in place.
    const sectionCache=new WeakMap();
    const gridOpen=()=>!!document.querySelector("#freeze.grid-form");
    function refreshSections() {
        if(gridOpen())return;
        const route=window.frappe?.get_route?.();
        const wrapper=window.cur_frm?.wrapper;
        const scope=wrapper?.[0] || wrapper;
        if(!Array.isArray(route)||route[0]!=="Form"||!scope?.querySelectorAll)return;
        scope.querySelectorAll(sectionSelector).forEach(section=>{
            const heading=section.querySelector(":scope > .section-head");
            if(!heading)return;
            const key=(heading.textContent||"")+"\u0000"+(section.dataset.fieldname||"");
            if(sectionCache.get(section)===key && section.dataset.abTestSectionIcon)return;
            const label=heading.cloneNode(true);
            label.querySelectorAll(".collapse-indicator, svg, button").forEach(node=>node.remove());
            const icon=classify(label.textContent,section.dataset.fieldname,groups);
            if(section.dataset.abTestSectionIcon!==icon)section.dataset.abTestSectionIcon=icon;
            sectionCache.set(section,key);
        });
    }
    function refreshAlerts() {
        if(root.dataset.theme!=="test")return;
        const route=window.frappe?.get_route?.();
        if(!Array.isArray(route)||route[0]!=="Form")return;
        const saved=new Set(["Saved",translated("Saved")].map(x=>String(x).trim()));
        document.querySelectorAll(alertSelector).forEach(alert=>{
            if(alert.classList.contains("ab-test-save-success"))return;
            const msg=alert.querySelector(".alert-message");
            if(!msg||!saved.has((msg.textContent||"").trim()))return;
            // Only enhance the existing native save confirmation. Never emit a
            // new success notification or convert a warning/error to success.
            const green=alert.matches(".green,.alert-success,[data-indicator='green']")||
                !!alert.querySelector(".indicator.green,.indicator-pill.green,.alert-success,.text-success,.green,[data-indicator='green']");
            if(!green)return;
            alert.classList.add("ab-test-save-success");
        });
    }
    function cancelSections(){
        sectionGeneration++;
        if(sectionJob!==null){
            if(typeof window.cancelIdleCallback==="function" && typeof window.requestIdleCallback==="function")window.cancelIdleCallback(sectionJob);
            else window.clearTimeout(sectionJob);
        }
        sectionJob=null;
        pending=false;
    }
    function schedule(){
        const route=window.frappe?.get_route?.();
        if(!enabled()||!Array.isArray(route)||route[0]!=="Form"||gridOpen())return;
        if(pending)return;
        pending=true;
        const generation=sectionGeneration;
        const run=()=>{
            if(generation!==sectionGeneration)return;
            pending=false;
            sectionJob=null;
            if(!enabled()||gridOpen())return;
            refreshSections();
            refreshAlerts();
        };
        // Decorative work yields to Frappe's initial field rendering and input.
        sectionJob=typeof window.requestIdleCallback==="function" && typeof window.cancelIdleCallback==="function"
            ?window.requestIdleCallback(run,{timeout:750})
            :window.setTimeout(run,150);
    }
    let alertObserver=null,alertTarget=null;
    function bindAlerts(){
        if(root.dataset.theme!=="test")return;
        const target=document.getElementById("alert-container");
        if(!target||target===alertTarget)return;
        alertObserver?.disconnect();
        alertTarget=target;
        // Only inspect native toast notifications, not form/grid mutations.
        alertObserver=new MutationObserver(refreshAlerts);
        alertObserver.observe(target,{childList:true,subtree:true,characterData:true});
    }
    function onRefresh(){
        bindAlerts();
        schedule();
    }
    function start(){
        if(!enabled())return;
        if(window.jQuery)window.jQuery(document).on("form-load.abeSectionDesign form-refresh.abeSectionDesign",onRefresh);
        window.frappe?.router?.on?.("change",()=>{cancelSections();onRefresh();});
        onRefresh();
    }
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
    else start();
})(function classify(label,fieldname,groups){
  const normalize=v=>String(v||"").normalize("NFKC").toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ").trim();
  for (const value of [normalize(label),normalize(fieldname)]) {
    for (const [key,re] of groups) if(re.test(value))return key;
  }
  return "default";
}, [
        ["dimensions", /\b(accounting dimensions?|dimensions?|cost centers?)\b/],
        ["units", /\b(units? of measure|uoms?|unit conversions?)\b/],
        ["description", /\b(descriptions?|details description|specifications?)\b/],
        ["variants", /\b(variants?|attributes?|options?)\b/],
        ["tax", /\b(tax|taxes|gst|vat|withholding|duties)\b/],
        ["discount", /\b(discounts?|deductions?)\b/],
        ["totals", /\b(totals?|summary|amounts?)\b/],
        ["payment", /\b(payments?|bank|banking|cash|receivables?|payables?)\b/],
        ["address", /\b(address(es)?|locations?|contact details)\b/],
        ["warehouse", /\b(warehouses?|storage|bins?)\b/],
        ["stock", /\b(inventory|stock|reorder|batches?|serials?|serial no|batch no)\b/],
        ["items", /\b(items?|products?|materials?|components?)\b/],
        ["pricing", /\b(pric(e|es|ing)|rates?|valuation|costing)\b/],
        ["manufacturing", /\b(manufacturing|production|bom|work orders?|operations?)\b/],
        ["quality", /\b(quality|inspections?|tests?|compliance)\b/],
        ["buying", /\b(purchasing|buying|procurement|purchase|supplier details)\b/],
        ["selling", /\b(selling|sales|quotations?|orders?)\b/],
        ["shipping", /\b(shipping|delivery|dispatch|transport|logistics)\b/],
        ["assets", /\b(assets?|equipment|depreciation)\b/],
        ["accounting", /\b(accounting|accounts?|finance|ledger|financial)\b/],
        ["people", /\b(customers?|suppliers?|employees?|users?|contacts?|personal|staff|hr)\b/],
        ["calendar", /\b(dates?|schedule|validity|periods?)\b/],
        ["clock", /\b(times?|duration|attendance)\b/],
        ["links", /\b(links?|references?|connections?)\b/],
        ["notes", /\b(notes?|remarks?|terms|conditions|comments?|instructions)\b/],
        ["settings", /\b(settings?|configuration|preferences?|defaults?|more info|additional information)\b/],
        ["website", /\b(website|web|portal|seo)\b/],
        ["health", /\b(healthcare|clinical|medical|patient|diagnosis|symptoms?|examination)\b/],
        ["project", /\b(projects?|tasks?|milestones?)\b/],
        ["security", /\b(permissions?|security|access|roles?)\b/]
    ]);
