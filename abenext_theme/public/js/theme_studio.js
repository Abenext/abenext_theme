/* Theme Studio, the part that every themed Desk page loads. It turns the user's
 * saved settings into one small <style>, once. No observers and no timers. The
 * panel itself (theme_studio_editor.js) is loaded only when it is opened. */
(function(){
"use strict";
if(window.abeStudio||!window.frappe)return;
const themes=new Set(["water","abenext","amna","royal","emerald","titanium","channeltek","test"]);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(h,part,to=255)=>"#"+rgb(h).map(c=>Math.round(c*part+to*(1-part)).toString(16).padStart(2,"0")).join("");
const speeds={slow:2,fast:.5};

function css(theme,s) {
    // Repeated on purpose: stronger than the theme's own rules.
    const root=`html[data-theme="${theme}"][data-theme][data-theme]`,out=[];
    const start=s.navStart||(s.accent&&mix(s.accent,.62,0)),end=s.navEnd||s.accent;
    if(s.accent) {
        const a=s.accent,soft=mix(a,.08),line=mix(a,.3),ink=mix(a,.72,0);
        // Each theme also keeps its colours under its own name; Test uses Elastic's.
        const name=theme==="test"?"amna":theme;
        const own=`--${name}-red:${a};--${name}-purple:${a};--${name}-main:${a};--${name}-second:${a};--${name}-bg-light:${mix(a,.06)};--${name}-spectrum-gradient:linear-gradient(135deg,${ink},${a});`;
        out.push(`${root},${root} body{--ab-workspace-accent:${a};--ab-workspace-rgb:${rgb(a).join(", ")};--ab-workspace-soft:${soft};--ab-workspace-stroke:${line};${own}--border-color:rgba(${rgb(a).join(",")},.2)!important;--abenext-box-hover-bg:${soft};--abenext-box-hover-ink:${a};--ab-test-accent:${a};--ab-test-accent-dark:${ink};--ab-test-soft:${soft};--ab-test-icon:${mix(a,.7)};--ab-v6-accent:${a};--ab-v6-soft:${soft}}`);
        out.push(`${root} :is(.grid-field,.form-grid,.form-in-grid,.report-view,[data-page-route="query-report"]){--ab-ct-accent:${a};--ab-ct-ink:${ink};--ab-ct-head:${mix(a,.13)};--ab-ct-line:${mix(a,.2)};--ab-ct-tint:${mix(a,.075)};--ab-ct-zebra:${mix(a,.028)};--ab-ct-ring:${line};--ab-ct-field:${mix(a,.07)};--ab-ct-field-line:${mix(a,.28)};--ab-ct-button-line:${mix(a,.42)}}`);
    }
    if(start||end) {
        const from=start||mix(end,.62,0),to=end||mix(start,.75);
        out.push(`${root}{--abenext-navbar-base-start:${from};--abenext-navbar-base-end:${to};--abenext-navbar-line:${mix(to,.45)}}`);
        out.push(`${root} header.navbar{background-image:linear-gradient(105deg,${from},${to})!important;border-bottom-color:${mix(to,.45)}!important}`);
    }
    if(s.motion==="off")out.push(`${root} header.navbar::before,${root} header.navbar::after{animation:none!important}`);
    else if(speeds[s.motion])out.push(`${root} header.navbar::before{animation-duration:calc(var(--abe-nav-time,14s)*${speeds[s.motion]})!important}`);
    const field=`${root} body :is(.std-form-layout,.form-in-grid .grid-form-body) .frappe-control:not(.grid-field *)`;
    const inputs=`:is(input:not([type="checkbox"],[type="radio"],[type="range"],[type="color"],[type="file"]),select).form-control`;
    if(s.fieldHeight) {
        const grid=`${root} body .form-in-grid .grid-form-body`;
        out.push(`${root} body .std-form-layout .frappe-control ${inputs}:not(.form-grid *),${grid} ${inputs}{height:${s.fieldHeight}px!important;min-height:${s.fieldHeight}px!important}`);
        out.push(`${root} body .std-form-layout .link-btn:not(.form-grid *),${grid} .link-btn{top:${Math.round((s.fieldHeight-26)/2)}px!important}`);
    }
    if(s.radius!==undefined) {
        const r=s.radius+"px";
        out.push(`${root} body :is(.std-form-layout .frappe-control :is(.form-control,.like-disabled-input):not(.form-grid *),.form-in-grid .grid-form-body :is(.form-control,.like-disabled-input),.page-head .btn,.modal .btn:not(.btn-modal-close,.btn-modal-minimize),.grid-field .grid-footer .btn,.form-in-grid .row-actions .btn){border-radius:${r}!important}`);
    }
    if(s.rowHeight)out.push(`${root} .frappe-list .result .list-row-container>.list-row{height:${s.rowHeight}px!important;min-height:${s.rowHeight}px!important;padding-top:0!important;padding-bottom:0!important}`);
    if(s.stripes==="off")out.push(`${root} .form-grid{--ab-ct-zebra:#fff}`);
    return out.join("\n");
}
let style=null;
function render(settings) {
    const text=Object.entries(settings||{}).filter(([theme])=>themes.has(theme)).map(([theme,s])=>css(theme,s)).join("\n");
    if(!style&&!text)return;
    if(!style) {
        style=document.createElement("style");
        style.id="abe-studio-style";
        document.head.append(style);
    }
    if(style.textContent!==text)style.textContent=text;
}
const boot=()=>frappe.boot?.abenext_studio||{};
const studio=window.abeStudio={
    themes,render,mix,
    saved:()=>boot().saved||{},
    store(saved){if(frappe.boot)frappe.boot.abenext_studio={...boot(),saved};render(saved);},
    theme:()=>String(document.documentElement.dataset.theme||"").toLowerCase(),
    open() {
        if(!themes.has(studio.theme()))return;
        if(studio.edit)return studio.edit();
        const url=boot().editor;
        if(!url) {
            // Frappe caches hooks: a new install needs its cache cleared once.
            frappe.msgprint(__("Theme Studio is not ready on this site yet. Ask your administrator to clear the site cache, then refresh."));
            return;
        }
        const script=document.createElement("script");
        script.src=url;
        script.onload=()=>studio.edit?.();
        script.onerror=()=>{script.remove();frappe.show_alert({message:__("Theme Studio could not be loaded. Please try again."),indicator:"red"},5);};
        document.head.append(script);
    },
};
render(studio.saved());

function mount() {
    const menu=document.querySelector("#toolbar-user");
    if(!menu||menu.querySelector("#abe-studio-menu"))return;
    const link=document.createElement("button");
    link.type="button";link.id="abe-studio-menu";link.className="dropdown-item";link.textContent=__("Theme Studio");
    link.addEventListener("click",()=>studio.open());
    const game=menu.querySelector("#abe-fast-game-menu");
    game?game.after(link):menu.prepend(link);
}
// Frappe's own event after it builds the navbar.
if(window.jQuery)window.jQuery(document).on("toolbar_setup.abeStudio",mount);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
