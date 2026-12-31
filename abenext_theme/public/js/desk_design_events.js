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

/* Opening a report takes four or five requests, one after another. The first two
 * (the Report and its DocType) are the same for every filter, so fetch them
 * while the pointer rests on a report link. Frappe keeps both and skips the
 * requests when the report opens. Nothing is run and no report data is read. */
(() => {
    "use strict";
    if (!/^\/app(?:\/|$)/.test(location.pathname) || !window.frappe) return;
    const done = new Set();
    let timer = 0, waiting = null;
    function fetchReport(name) {
        if (done.has(name) || !frappe.model?.with_doc || navigator.connection?.saveData) return;
        done.add(name);
        const forget = () => done.delete(name);
        Promise.resolve(frappe.model.with_doc("Report", name)).then(() => {
            const type = frappe.get_doc("Report", name)?.ref_doctype;
            if (type) return frappe.model.with_doctype(type);
            forget();
        }).catch(forget);
    }
    document.addEventListener("pointerover", (event) => {
        const link = event.target.closest?.('a[href*="/query-report/"]');
        if (link === waiting) return;
        clearTimeout(timer);
        waiting = link || null;
        if (!link) return;
        timer = setTimeout(() => {
            const part = new URL(link.href, location.href).pathname.split("/query-report/")[1];
            try { if (part) fetchReport(decodeURIComponent(part.split("/")[0])); } catch (_) { /* not a report address */ }
        }, 90);
    }, {passive: true});
})();
