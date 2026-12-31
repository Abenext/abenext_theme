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
