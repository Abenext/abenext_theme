/* Theme Studio panel. Loaded on first use. The real page is the preview. */
(function(){
"use strict";
const studio=window.abeStudio;
if(!studio||studio.edit)return;
const BASE={water:["#007ca8","#007ca8","#24b9df"],abenext:["#5546c4","#243c79","#6955d8"],amna:["#a30d26","#320710","#a3102b"],royal:["#7944bc","#49267c","#8654cb"],emerald:["#087657","#087657","#10a879"],titanium:["#45566d","#303b4b","#65768a"],channeltek:["#b84a08","#8d3109","#c04b0b"],test:["#a30d26","#5d091b","#a30d26"]};
const PRESETS=[["Ocean","#0b6fa4"],["Indigo","#4338ca"],["Violet","#7c3aed"],["Berry","#a21359"],["Ruby","#b0182f"],["Copper","#b4530a"],["Olive","#5b6b12"],["Forest","#15703f"],["Teal","#0f766e"],["Slate","#475569"]];
const RANGES=[["fieldHeight","Field height",28,44,32],["radius","Rounded corners",0,16,8],["rowHeight","List row height",32,56,40]];
const CSS=`
#abe-studio{position:fixed;top:0;right:0;bottom:0;width:320px;max-width:100vw;z-index:1045;display:flex;flex-direction:column;background:#fff;color:#27313b;border-left:1px solid #dfe3e9;box-shadow:-8px 0 28px rgba(20,33,49,.16);font-size:13px}
#abe-studio header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #e6e9ef}
#abe-studio h2{margin:0;font-size:16px;font-weight:600;color:inherit}
#abe-studio .abe-st-sub{color:#596272;font-size:12px}
#abe-studio .abe-st-body{flex:1;overflow:auto;padding:4px 16px 16px}
#abe-studio h3{margin:18px 0 8px;font-size:13px;font-weight:600;color:inherit}
#abe-studio .abe-st-row>span:last-child{white-space:nowrap}
#abe-studio .abe-st-swatches{margin-bottom:8px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
#abe-studio .abe-st-swatch{height:36px;border:2px solid #fff;border-radius:8px;box-shadow:0 0 0 1px #d4d9e0;cursor:pointer;padding:0}
#abe-studio .abe-st-swatch[aria-pressed=true]{box-shadow:0 0 0 2px #27313b}
#abe-studio .abe-st-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px;margin:0;font-weight:400}
#abe-studio input[type=color]{width:52px;height:28px;padding:2px;border:1px solid #cfd5dd;border-radius:6px;background:#fff;cursor:pointer}
#abe-studio input[type=range]{width:104px;vertical-align:middle;accent-color:#27313b}
#abe-studio output{display:inline-block;width:52px;text-align:right;font-variant-numeric:tabular-nums;color:#596272}
#abe-studio select{height:30px;border:1px solid #cfd5dd;border-radius:6px;background:#fff;color:inherit;padding:0 8px}
#abe-studio .abe-st-note{margin:8px 0 0;padding:8px 10px;border-radius:6px;background:#fff6e0;color:#6b4a00;font-size:12px}
#abe-studio footer{display:flex;gap:8px;padding:12px 16px;border-top:1px solid #e6e9ef}
#abe-studio footer button{flex:1;height:34px;border-radius:8px;border:1px solid #cfd5dd;background:#fff;color:#27313b;font-weight:500;cursor:pointer}
#abe-studio footer .abe-st-save{background:#27313b;border-color:#27313b;color:#fff}
#abe-studio footer button:disabled{opacity:.5;cursor:default}
#abe-studio .abe-st-close{width:32px;height:32px;border:0;border-radius:8px;background:transparent;font-size:20px;line-height:1;color:inherit;cursor:pointer}
#abe-studio .abe-st-close:hover{background:#eef0f3}
#abe-studio :is(button,input,select):focus-visible{outline:2px solid #27313b;outline-offset:2px}`;
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;};
const light=h=>{const [r,g,b]=[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4;});return 1.05/(.2126*r+.7152*g+.0722*b+.05)<4;};
let panel=null,theme="",draft={},returnTo=null;

const same=(a,b)=>JSON.stringify(Object.entries(a||{}).sort())===JSON.stringify(Object.entries(b||{}).sort());
const changed=()=>!same(draft,studio.saved()[theme]);
const show=()=>studio.render({...studio.saved(),[theme]:draft});
function set(key,value) {
    if(value===null)delete draft[key];else draft[key]=value;
    show();sync();
}
let controls=[];
function sync() {
    controls.forEach(f=>f());
}
function colour(key,label,fallback) {
    const input=el("input",{type:"color"});
    input.addEventListener("input",()=>set(key,input.value.toLowerCase()));
    controls.push(()=>{input.value=draft[key]||fallback();});
    return el("label",{className:"abe-st-row"},el("span",{textContent:__(label)}),input);
}
function range([key,label,min,max,normal]) {
    const input=el("input",{type:"range",min,max,step:1}),out=el("output");
    input.addEventListener("input",()=>set(key,Number(input.value)));
    controls.push(()=>{input.value=draft[key]??normal;out.textContent=draft[key]===undefined?__("Default"):draft[key]+"px";});
    return el("label",{className:"abe-st-row"},el("span",{textContent:__(label)}),el("span",{},input,out));
}
function choice(key,label,options) {
    const select=el("select");
    options.forEach(([value,text])=>select.append(el("option",{value,textContent:__(text)})));
    select.addEventListener("change",()=>set(key,select.value||null));
    controls.push(()=>{select.value=draft[key]||"";});
    return el("label",{className:"abe-st-row"},el("span",{textContent:__(label)}),select);
}
function build() {
    controls=[];
    const base=BASE[theme];
    const swatches=el("div",{className:"abe-st-swatches"});
    for(const [name,hex] of PRESETS) {
        const b=el("button",{type:"button",className:"abe-st-swatch",title:__(name)});
        b.setAttribute("aria-label",__(name));b.style.background=hex;
        // One tap changes the whole theme; the navbar follows the main colour.
        b.addEventListener("click",()=>{delete draft.navStart;delete draft.navEnd;set("accent",hex);});
        controls.push(()=>b.setAttribute("aria-pressed",String(draft.accent===hex)));
        swatches.append(b);
    }
    const note=el("p",{className:"abe-st-note",textContent:__("This colour is light. White text on buttons will be hard to read.")});
    controls.push(()=>{note.hidden=!light(draft.accent||base[0]);});
    const save=el("button",{type:"button",className:"abe-st-save",textContent:__("Save")});
    const reset=el("button",{type:"button",textContent:__("Original theme")});
    controls.push(()=>{save.disabled=!changed();reset.disabled=!Object.keys(draft).length;});
    save.addEventListener("click",()=>{
        save.disabled=true;
        frappe.xcall("abenext_theme.theme_studio.save",{theme,settings:JSON.stringify(draft)}).then(saved=>{
            studio.store(saved||{});sync();
            frappe.show_alert({message:__("Your theme is saved"),indicator:"green"},3);
        }).catch(()=>sync());
    });
    reset.addEventListener("click",()=>{draft={};show();sync();});
    const close=el("button",{type:"button",className:"abe-st-close",textContent:"×"});
    close.setAttribute("aria-label",__("Close"));close.addEventListener("click",hide);
    const names={amna:"Elastic",channeltek:"Amber"};
    panel=el("aside",{id:"abe-studio"},
        el("header",{},el("div",{},el("h2",{textContent:__("Theme Studio")}),el("div",{className:"abe-st-sub",textContent:__("{0} theme, only for you",[__(names[theme]||theme[0].toUpperCase()+theme.slice(1))])})),close),
        el("div",{className:"abe-st-body"},
            el("h3",{textContent:__("Colour")}),swatches,
            colour("accent","Main colour",()=>base[0]),note,
            colour("navStart","Navbar, left",()=>draft.accent?studio.mix(draft.accent,.62,0):base[1]),
            colour("navEnd","Navbar, right",()=>draft.accent||base[2]),
            el("h3",{textContent:__("Navbar animation")}),
            choice("motion","Movement",[["","Normal"],["slow","Slow"],["fast","Fast"],["off","Off"]]),
            el("h3",{textContent:__("Size and shape")}),...RANGES.map(range),
            el("h3",{textContent:__("Child table")}),
            choice("stripes","Row stripes",[["","On"],["off","Off"]])),
        el("footer",{},reset,save));
    panel.setAttribute("role","dialog");panel.setAttribute("aria-label",__("Theme Studio"));
    panel.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();hide();}});
    document.body.append(panel);
    sync();close.focus({preventScroll:true});
}
function hide() {
    if(!panel)return;
    panel.remove();panel=null;
    if(changed())frappe.show_alert(__("Unsaved theme changes were removed"),3);
    studio.render(studio.saved());
    if(returnTo?.isConnected)returnTo.focus({preventScroll:true});
}
studio.hide=hide;
studio.edit=()=>{
    if(panel)return;
    returnTo=document.activeElement;
    theme=studio.theme();draft={...studio.saved()[theme]};
    if(!document.getElementById("abe-studio-panel-style"))document.head.append(el("style",{id:"abe-studio-panel-style",textContent:CSS}));
    build();
};
})();
