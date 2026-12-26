/* Heading-specific Section Break icons for all Abenext themes.
 * The existing enhanced native Saved notification remains Test-only. */
(function installFormSectionIcons(classify, groups) {
    "use strict";
    const root=document.documentElement;
    const sectionSelector=".std-form-layout .form-section:not(.form-grid *, .grid-form *)";
    const alertSelector="#alert-container .desk-alert";
    let pending=false;
    const supported=new Set(["water","abenext","amna","royal","emerald","titanium","test"]);
    const enabled=()=>supported.has(root.dataset.theme);
    const translated=text=>typeof window.__==="function"?window.__(text):text;
    function refreshSections() {
        document.querySelectorAll(sectionSelector).forEach(section=>{
            const heading=section.querySelector(":scope > .section-head");
            if(!heading)return;
            const label=heading.cloneNode(true);
            label.querySelectorAll(".collapse-indicator, svg, button").forEach(node=>node.remove());
            const icon=classify(label.textContent,section.dataset.fieldname,groups);
            if(section.dataset.abTestSectionIcon!==icon)section.dataset.abTestSectionIcon=icon;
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
    function refresh(){
        pending=false;
        if(!enabled())return;
        refreshSections();
        refreshAlerts();
    }
    function schedule(){
        if(!enabled()||pending)return;
        pending=true;
        window.setTimeout(refresh,100);
    }
    function relevant(node) {
        const el=node.nodeType===1?node:node.parentElement;
        if(!el||el.closest(".form-grid,.grid-form"))return false;
        return !!el&&(!!el.closest(".std-form-layout .section-head, #alert-container")||
            el.matches(".form-section,.section-head,.std-form-layout,#alert-container,.desk-alert")||
            !!el.querySelector(".form-section,.section-head,.std-form-layout,#alert-container,.desk-alert"));
    }
    function start(){
        const observer=new MutationObserver(records=>{
            if(!enabled())return;
            if(records.some(record=>{
                const el=record.target.nodeType===1?record.target:record.target.parentElement;
                if(!el||el.closest(".form-grid,.grid-form"))return false;
                // Only actual heading/alert changes or newly inserted sections.
                // Never scan an entire form merely because a field was edited.
                if(el.closest(".std-form-layout .section-head,#alert-container"))return true;
                return record.type==="childList"&&Array.from(record.addedNodes).some(relevant);
            }))schedule();
        });
        observer.observe(document.body,{childList:true,subtree:true,characterData:true});
        new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:["data-theme"]});
        window.frappe?.router?.on?.("change",schedule);
        schedule();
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
