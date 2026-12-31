/* Default Fast Mode for consolidated Desk styling.
 * No observers, timers, storage writes, network requests or form hooks. */
(function(){
    "use strict";
    if(!/^\/app(?:\/|$)/.test(location.pathname))return;
    document.documentElement.dataset.abPerformance="fast";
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

/* Frappe runs a full HTML parse on every formatted grid and list value to look
 * for script, style and similar tags. Skip it when every "<" in the value starts
 * one of the plain tags below: such a value holds nothing to remove, and Frappe
 * returns it unchanged. Anything else still goes through Frappe's own check. */
(() => {
    "use strict";
    const dom = window.frappe?.dom;
    const original = dom?.remove_script_and_style;
    if (typeof original !== "function" || original.abPlainValues) return;
    const needsCheck = /<(?!\/?(?:div|span|a|b|i|p|br|strong|em|small)[\s>])/i;
    const check = function (txt) {
        if (typeof txt === "string" && !needsCheck.test(txt)) return txt;
        return original.apply(this, arguments);
    };
    check.abPlainValues = true;
    dom.remove_script_and_style = check;
})();

/* Opening a report takes four or five requests, one after another: the Report,
 * its DocType, its script, sometimes the accounting dimensions, then the data.
 * Ask for all but the last early: while the pointer rests on a report link, or
 * at the latest when the address changes. Frappe then finds the answers ready.
 * The answers are Frappe's own, used once, and any failure falls back to the
 * normal request. The report itself is never run early. */
(() => {
    "use strict";
    if (!/^\/app(?:\/|$)/.test(location.pathname) || !window.frappe || typeof frappe.xcall !== "function" || typeof frappe.call !== "function") return;
    const SCRIPT = "frappe.desk.query_report.get_script";
    const DIMENSIONS = {
        "erpnext.accounts.doctype.accounting_dimension.accounting_dimension.get_dimensions_for_user": "add_dimensions(",
        "erpnext.accounts.doctype.accounting_dimension.accounting_dimension.get_dimensions": "add_dimensions(",
        "erpnext.stock.doctype.inventory_dimension.inventory_dimension.get_inventory_dimensions": "add_inventory_dimensions(",
    };
    const KEEP = 60 * 1000, KEEP_DIMENSIONS = 10 * 60 * 1000;
    const scripts = new Map(), answers = new Map(), asked = new Set();
    const xcall = frappe.xcall, call = frappe.call;

    function askScript(name) {
        if (frappe.query_reports?.[name] || Date.now() - (scripts.get(name)?.at || 0) < KEEP) return;
        const answer = xcall.call(frappe, SCRIPT, {report_name: name});
        scripts.set(name, {at: Date.now(), answer});
        answer.then((settings) => {
            // Ask for dimensions that this report's script is going to need.
            for (const [method, use] of Object.entries(DIMENSIONS)) {
                if (known.has(method) && settings?.script?.includes(use) && !fresh(method)) call.call(frappe, {method, callback: (r) => remember(method, r)});
            }
        }).catch(() => scripts.delete(name));
    }
    // Which of the names above this ERPNext version uses is learned from its own first request.
    const known = new Set();
    const fresh = (method) => Date.now() - (answers.get(method)?.at || 0) < KEEP_DIMENSIONS;
    function remember(method, r) {
        if (r && !r.exc && r.message !== undefined) answers.set(method, {at: Date.now(), message: JSON.stringify(r.message)});
    }

    frappe.xcall = function (method, params) {
        const name = method === SCRIPT ? params?.report_name : null;
        const ready = name && scripts.get(name);
        if (ready) {
            scripts.delete(name);
            if (Date.now() - ready.at < KEEP) return ready.answer.catch(() => xcall.apply(this, arguments));
        }
        return xcall.apply(this, arguments);
    };
    frappe.call = function (opts) {
        const method = opts?.method;
        if (arguments.length === 1 && typeof method === "string" && Object.hasOwn(DIMENSIONS, method) &&
            typeof opts.callback === "function" && Object.keys(opts).length === 2) {
            known.add(method);
            if (fresh(method)) {
                const r = {message: JSON.parse(answers.get(method).message)};
                opts.callback(r);
                return Promise.resolve(r);
            }
            const callback = opts.callback;
            return call.call(this, {method, callback(r) { remember(method, r); return callback.apply(this, arguments); }});
        }
        return call.apply(this, arguments);
    };
    Object.assign(frappe.call, call);

    function askDefinition(name) {
        if (asked.has(name) || !frappe.model?.with_doc) return;
        asked.add(name);
        Promise.resolve(frappe.model.with_doc("Report", name)).then(() => {
            const type = frappe.get_doc("Report", name)?.ref_doctype;
            if (type) return frappe.model.with_doctype(type);
        }).catch(() => asked.delete(name));
    }
    let timer = 0, waiting = null;
    document.addEventListener("pointerover", (event) => {
        const link = event.target.closest?.('a[href*="/query-report/"]');
        if (link === waiting) return;
        clearTimeout(timer);
        waiting = link || null;
        if (!link || navigator.connection?.saveData) return;
        timer = setTimeout(() => {
            try {
                const name = decodeURIComponent(new URL(link.href, location.href).pathname.split("/query-report/")[1]?.split("/")[0] || "");
                if (name) { askDefinition(name); askScript(name); }
            } catch (_) { /* not a report address */ }
        }, 90);
    }, {passive: true});
    // Opened another way, such as the search bar: at least ask side by side.
    frappe.router?.on?.("change", () => {
        const route = frappe.get_route?.() || [];
        if (route[0] === "query-report" && route[1]) askScript(route[1]);
    });
})();

/* Give each workspace shortcut and link card an icon that fits what it opens.
 * Frappe builds every card through make_widget, so the icon is chosen once,
 * there: nothing watches the page. The theme's stylesheet draws it, in the
 * theme's colour, from --ab-workspace-card-icon. Without a match the kind of
 * link (list, report, page, dashboard, address) decides. */
(() => {
    "use strict";
    const make = window.frappe?.widget?.make_widget;
    if (typeof make !== "function" || make.abCardIcons) return;
    const p = (...d) => d.map((x) => `<path d="${x}"/>`).join("");
    const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    const r = (x, y, w, h, q = 1.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}"/>`;
    const FILE = "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8ZM14 3v5h5";
    const ICONS = {
        tree: r(9, 3, 6, 5) + r(3, 16, 6, 5) + r(15, 16, 6, 5) + p("M12 8v4M6 16v-4h12v4"),
        receipt: p("M5 3v18l2.3-1.5L9.7 21l2.3-1.5 2.3 1.5 2.4-1.5L19 21V3l-2.3 1.5L14.3 3 12 4.5 9.7 3 7.3 4.5ZM9 9h6M9 13h6"),
        cart: c(9.5, 19.5, 1.4) + c(17, 19.5, 1.4) + p("M3 4h2.5l2.3 11.5h9.7L20 8H6.3"),
        bag: p("M5.5 8h13l1 13h-15ZM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"),
        journal: p("M19 11V4.5A1.5 1.5 0 0 0 17.5 3h-11A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21H11M9 8h6M9 12h3M14 21l.7-2.7 5-5 2 2-5 5Z"),
        banknote: r(2.5, 6, 19, 12, 2) + c(12, 12, 2.7) + p("M6 12h.01M18 12h.01"),
        card: r(2.5, 5, 19, 14, 2) + p("M2.5 10h19M6.5 15h4"),
        incoming: p("M12 3v11M7.5 9.5 12 14l4.5-4.5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"),
        outgoing: p("M12 14V3M7.5 7.5 12 3l4.5 4.5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"),
        exchange: p("M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5"),
        book: p("M12 6.5C10.5 5 8 4.5 3 4.5V18c5 0 7.5.5 9 2 1.5-1.5 4-2 9-2V4.5c-5 0-7.5.5-9 2ZM12 6.5V20"),
        scales: p("M12 3v18M8 21h8M5 7l7-2 7 2M5 7l-3 7a3.2 3.2 0 0 0 6 0ZM19 7l-3 7a3.2 3.2 0 0 0 6 0Z"),
        gauge: p("M4.5 18.5a9 9 0 1 1 15 0M12 14l4-5") + c(12, 14, 1.3),
        calendar: r(3.5, 5, 17, 16, 2) + p("M3.5 10h17M8 3v4M16 3v4M8 14h3M8 17h6"),
        trend: p("M3 17l6-6 4 4 8-8M15.5 7H21v5.5"),
        coins: `<ellipse cx="12" cy="6" rx="8" ry="3"/>` + p("M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"),
        bank: p("M3 9.5 12 4l9 5.5ZM5.5 9.5V18M10 9.5V18M14 9.5V18M18.5 9.5V18M3 21h18M4 18h16"),
        percent: p("M19 5 5 19") + c(7, 7, 2.5) + c(17, 17, 2.5),
        box: p("M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9ZM3.5 7.5 12 12l8.5-4.5M12 12v9"),
        boxes: r(3, 12.5, 8, 8) + r(13, 12.5, 8, 8) + r(8, 3.5, 8, 8),
        warehouse: p("M3 21V9l9-5 9 5v12M7 21v-9h10v9M7 16h10"),
        truck: p("M2.5 6h11v11h-11ZM13.5 10h4l4 3.5V17h-8") + c(7, 18, 2) + c(17.5, 18, 2),
        user: c(12, 8, 4) + p("M4 21c.5-4.5 3.5-7 8-7s7.5 2.5 8 7"),
        users: c(9, 8, 3.5) + p("M2.5 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .8 3.2 2.7 3.5 5.5"),
        building: r(5, 3, 14, 18) + p("M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-5h4v5"),
        factory: p("M3 21V9l6 4V9l6 4V4h6v17ZM7 17h2M12 17h2M17 17h1"),
        tool: p("M14.5 6.5a4.5 4.5 0 0 1 5.8-1.5l-3 3 .7 2 2 .7 2-2a4.5 4.5 0 0 1-6 4.5L8 21a2.1 2.1 0 0 1-3-3l7.8-8a4.5 4.5 0 0 1 1.7-3.5Z"),
        clipboard: r(5, 4.5, 14, 16.5, 2) + p("M9 3h6v3.5H9ZM9 11h6M9 15h4"),
        check: r(4, 4, 16, 16, 2) + p("M8 12.5l2.7 2.7L16 9.5"),
        quote: p(FILE, "M9 12.5h6M9 16.5h4"),
        tag: p("M3 3.5h8.5L21 13l-8 8-9.5-9.5Z") + c(8, 8, 1.3),
        trophy: p("M7.5 3.5h9V9a4.5 4.5 0 0 1-9 0ZM7.5 5H4c0 3.5 1.3 5 3.8 5M16.5 5H20c0 3.5-1.3 5-3.8 5M12 13.5V17M8 20.5h8M9.5 17h5v3.5h-5Z"),
        target: c(12, 12, 9) + c(12, 12, 5) + c(12, 12, 1),
        headset: p("M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5ZM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5Z"),
        gear: c(12, 12, 3) + p("M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"),
        shield: p("M12 3l8 3v5.5c0 4.7-3 8-8 9.5-5-1.5-8-4.8-8-9.5V6ZM8.5 12l2.5 2.5 4.5-5"),
        pulse: p("M3 12h4l2.5-7 5 14 2.5-7h4"),
        bed: p("M3 5v15M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-8v6") + c(6.5, 11.5, 1.5),
        flask: p("M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9"),
        drop: p("M12 3c3.5 4.3 6 7.3 6 11a6 6 0 0 1-12 0c0-3.7 2.5-6.7 6-11Z"),
        egg: p("M12 3c3.5 0 6.5 5.5 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3Z"),
        mail: r(3, 5, 18, 14, 2) + p("M3.5 7l8.5 6.5L20.5 7"),
        globe: c(12, 12, 9) + p("M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"),
        clock: c(12, 12, 9) + p("M12 7v5.5l3.5 2"),
        lock: r(4.5, 10.5, 15, 10.5, 2) + p("M8 10.5V7a4 4 0 0 1 8 0v3.5"),
        bars: p("M4 21h16M6.5 17v-5M12 17V5M17.5 17V9"),
        pie: p("M11 4a8.5 8.5 0 1 0 9 9h-9ZM15 3a7 7 0 0 1 6 6h-6Z"),
        chart: r(3.5, 3.5, 17, 17, 2) + p("M7.5 15.5l3-4 3 2.5 3.5-5.5"),
        table: r(3.5, 4.5, 17, 15) + p("M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15"),
        reportfile: p(FILE, "M9 17.5V15M12 17.5v-5M15 17.5V14"),
        file: p(FILE, "M9 13h6M9 17h6"),
        layers: p("M12 3l9 5-9 5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5"),
        list: p("M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"),
        folder: p("M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"),
        window: r(3, 4, 18, 16, 2) + p("M3 9h18M6.5 6.5h.01M9.5 6.5h.01"),
        link: p("M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"),
    };
    // First match wins, so the exact names come before the general words.
    const WORDS = [
        ["tree", /chart of (accounts|cost)|cost cent|item group|territory|\btree\b/],
        ["gear", /setting|setup|configur|customi[sz]/],
        ["gauge", /dashboard/], ["trophy", /leaderboard/],
        ["scales", /trial balance|balance sheet|reconcil/],
        ["trend", /profit|loss|cash flow|gross|analytic|trend|growth/],
        ["book", /ledger/],
        ["incoming", /receivable|collection/], ["outgoing", /payable|expense|claim/],
        ["exchange", /inter.?company|transfer|exchange|stock entry|return/],
        ["journal", /journal/],
        ["percent", /tax|vat\b|gst\b|fbr|zakat|commission|discount/],
        ["bank", /\bbank|loan|cheque/], ["card", /payment request|payment order|\bpos\b|point of sale/],
        ["banknote", /payment|salary|payroll|advance|\bcash|payout|wage/],
        ["calendar", /booking|appointment|calendar|holiday|leave|schedule|event/],
        ["truck", /delivery|shipment|dispatch|vehicle|transport|purchase receipt|goods receipt/],
        ["bag", /purchase order|material request|buying/], ["cart", /purchase|supplier quotation/],
        ["quote", /quotation|contract|agreement|proposal/],
        ["receipt", /invoice|billing|\bbill/], ["clipboard", /sales order|order\b/],
        ["warehouse", /warehouse|\bstore|godown/], ["boxes", /stock|inventory|\bbatch|serial/],
        ["tag", /price|pricing|brand|coupon/],
        ["factory", /\bbom\b|bill of material|work order|job card|manufactur|production|workstation/],
        ["tool", /maintenance|repair|\basset|tools?\b|equipment/],
        ["bed", /inpatient|\bward|\bbed\b|\broom/], ["flask", /\blab\b|laboratory|\btest\b|recipe|dyeing/],
        ["pulse", /patient|health|clinic|hospital|doctor|practitioner|procedure|medic/],
        ["drop", /water|\boil\b|fuel/], ["egg", /\begg|flock|poultry|hatch/],
        ["clock", /attendance|shift|timesheet|check.?in|overtime/],
        ["target", /\blead|opportunit|campaign|\bcrm\b|deal/],
        ["headset", /support|issue|ticket|helpdesk|complain/],
        ["lock", /permission|\brole|security|password/],
        ["users", /customer|employee|\busers\b|\bhr\b|human|partner|contact|group/],
        ["building", /supplier|vendor|company|branch|department|propert|tenant/],
        ["user", /\buser|profile|member/],
        ["shield", /quality|inspection|audit|warranty/],
        ["check", /\btask|to.?do|approval|checklist/], ["folder", /project|\bfile/],
        ["mail", /mail|newsletter|notification|message|\bsms\b/],
        ["globe", /website|web page|portal|blog/],
        ["coins", /account|financ|asset|budget|fiscal|currency/],
        ["bars", /summary|statistic|statement/], ["cart", /selling|\bsales\b/], ["box", /\bitem|product|material/],
        ["reportfile", /report/],
        ["list", /master|register|\blist/],
    ];
    const KINDS = {
        Report: ["bars", "pie", "chart", "table", "reportfile"], Page: ["window"], Dashboard: ["gauge"], URL: ["link"],
        links: ["folder", "layers", "list", "file"], DocType: ["file", "layers", "list", "table"],
    };
    function choose(opts) {
        if (opts.type === "Dashboard") return "gauge";
        const words = `${opts.link_to || ""} | ${opts.label || ""}`.toLowerCase();
        const hit = WORDS.find(([, test]) => test.test(words));
        if (hit) return hit[0];
        const kinds = KINDS[opts.widget_type === "links" ? "links" : opts.type] || KINDS.DocType;
        let sum = 0;
        for (const ch of String(opts.label || "")) sum += ch.codePointAt(0);
        return kinds[sum % kinds.length];
    }
    const uri = (name) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)}")`;
    const wrapped = function (opts) {
        const made = make.apply(this, arguments);
        try {
            if (made && (opts.widget_type === "shortcut" || opts.widget_type === "links")) {
                made.widget[0].style.setProperty("--ab-workspace-card-icon", uri(choose(opts)));
            }
        } catch (_) { /* the card keeps the theme's plain icon */ }
        return made;
    };
    wrapped.abCardIcons = {choose, names: Object.keys(ICONS), uri};
    frappe.widget.make_widget = wrapped;
})();
