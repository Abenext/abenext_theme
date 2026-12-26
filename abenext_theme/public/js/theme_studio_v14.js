/* ABE Theme Studio v9: independent Login Page Designer preview. */
(function installStudio(){
    "use strict";
    const root=document.documentElement;
    const presets={
        water:{label:"Water",accent:"#007ca8",accent2:"#064766"},
        abenext:{label:"Abenext",accent:"#5546c4",accent2:"#243c79"},
        amna:{label:"Elastic",accent:"#a30d26",accent2:"#4a0b19"},
        royal:{label:"Royal",accent:"#7944bc",accent2:"#49267c"},
        emerald:{label:"Emerald",accent:"#087657",accent2:"#064b3b"},
        titanium:{label:"Titanium",accent:"#45566d",accent2:"#303b4b"},
        channeltek:{label:"ChannelTek",accent:"#b84a08",accent2:"#8d3109"}
    };
    const motionDurations=Object.freeze({"water":18,"abenext":13,"amna":8,"royal":17,"emerald":24,"titanium":14,"channeltek":16,"aurora":16,"particles":20,"sweep":12,"flow":14});
    const alternateMotion=new Set(["amna","royal","titanium","aurora","sweep","flow"]);
    const motionStyle=p=>p.motionStyle==="auto"?p.preset:p.motionStyle;
    const groups=[
        {id:"theme",icon:"palette",name:"Appearance",desc:"Choose a preset and personalize the light interface.",fields:[
            ["accent","Primary color","color","#a30d26"],["accent2","Gradient start","color","#4a0b19"],["heading","Card heading","color","#292929"],["amount","Number card amount","color","#a30d26"],["canvas","Page background","color","#f4f6f9"]]},
        {id:"navbar",icon:"nav",name:"Navbar",desc:"Branding, sizing and theme-specific motion.",fields:[
            ["navHeight","Navbar height","range",56,56,88,2],["logoSize","Logo maximum height","range",42,28,64,2],["navGradient","Gradient background","check",true],["navGlow","Glass shine","check",true]]},
        {id:"animation",icon:"spark",name:"Animation",desc:"Choose an independent navbar motion and tune it in the live preview.",fields:[
            ["navMotion","Enable animation","check",true],
            ["motionStyle","Animation style","choice","auto",[["auto","Theme Default"],["water","Water Waves"],["abenext","Digital Circuit"],["amna","Elastic Motion"],["royal","Royal Silk"],["emerald","Green Leaves"],["titanium","Metallic Shine"],["channeltek","ChannelTek Pixel Flow"],["aurora","Aurora Glow"],["particles","Floating Particles"],["sweep","Light Sweep"],["flow","Gradient Flow"]]],
            ["motionSpeed","Animation speed","range",100,25,200,5,"%"],
            ["motionIntensity","Effect intensity","range",100,0,100,5,"%"],
            ["motionDirection","Direction","choice","forward",[["forward","Forward"],["reverse","Reverse"]]],
            ["motionColor","Custom effect color","color","#ffffff"]]},
        {id:"sidebar",icon:"sidebar",name:"Sidebar",desc:"Workspace navigation, active color and icon appearance.",fields:[
            ["sidebarWidth","Desktop sidebar width","range",220,180,280,5],["sidebarRadius","Menu corner radius","range",8,0,24,2],["sidebarStyle","Selected menu style","choice","soft",[["soft","Soft"],["solid","Solid"],["line","Minimal"]]],["iconTiles","Icon background tiles","check",false]]},
        {id:"buttons",icon:"button",name:"Buttons",desc:"Style native page actions, Save and grid buttons.",fields:[
            ["customButtonCorners","Use custom button corners","check",false],["buttonRadius","Custom corner radius","range",8,0,24,1],["buttonShadow","Button shadow","choice","soft",[["none","None"],["soft","Soft"],["deep","Deep"]]],["buttonHover","Button hover effect","check",true]]},
        {id:"cards",icon:"cards",name:"Workspace Cards",desc:"Number Cards, Shortcuts and Reports & Masters.",fields:[
            ["cardRadius","Card corner radius","range",8,0,24,1],["cardShadow","Card shadow","choice","soft",[["none","Flat"],["soft","Soft"],["deep","Deep"]]],["cardBorder","Show card border","check",true],["lift","Hover lift","check",false]]},
        {id:"form",icon:"form",name:"Form Design",desc:"Compact fields, section headers and tabs.",fields:[
            ["fieldHeight","Field minimum height","range",32,28,44,2],["fieldGap","Field spacing","range",5,3,16,1],["fieldRadius","Field corner radius","range",6,0,14,1],["sectionRadius","Section corner radius","range",8,0,18,1]]},
        {id:"list",icon:"list",name:"List View",desc:"Adjust list density and alternate row colors.",fields:[
            ["rowHeight","List row height","range",32,28,52,2],["stripeRows","Alternate row colors","check",true]]},
        {id:"typography",icon:"type",name:"Typography",desc:"Readable text in headings, forms and lists.",fields:[
            ["fontSize","Interface font size","range",13,12,17,1],["headingWeight","Heading weight","choice","650",[["500","Medium"],["650","Semibold"],["700","Bold"]]]]},
        {id:"splash",icon:"spark",name:"Splash Screen",desc:"Customize the native company logo loading screen.",fields:[
            ["splashSize","Splash logo frame size","range",48,36,96,2],["splashMotion","Splash animation","check",true]]},
        {id:"login",icon:"form",name:"Login Page",desc:"Nine login designs, site logo, image upload and animated previews. Publish site login separately.",fields:[]}
    ];
    const testSideFields=[
        ["testSideRow","Menu row height","range",32,28,44,2],
        ["testSideFont","Menu font size","range",13,11,16,1],
        ["testSideIcon","Menu icon size","range",22,20,26,1],
        ["testSideInk","Menu icon color","choice","neutral",[["neutral","Neutral gray"],["theme","Theme color"],["black","Black"]]],
        ["testSideHover","Hover highlight","check",true],
        ["testSideMotion","Sidebar animation","check",true],
        ["testSideFavorites","Show favorites","check",true],
        ["testSideSearch","Workspace search","check",true]
    ];
    const testListFields=[
        ["testListHover","Animated row hover","check",true],
        ["testListSticky","Sticky list header","check",true],
        ["testListIcons","DocType-wise icons","check",true]
    ];
    const fields=groups.flatMap(g=>g.fields), defs=Object.freeze(Object.fromEntries([["preset","amna"],...fields.map(f=>[f[0],f[3]])]));
    const testSideDefaults=Object.freeze(Object.fromEntries(testSideFields.map(f=>[f[0],f[3]])));
    const testListDefaults=Object.freeze(Object.fromEntries(testListFields.map(f=>[f[0],f[3]])));
    const activeFields=()=>root.dataset.theme==="test"?[...fields,...testSideFields,...testListFields]:fields;
    const groupFields=g=>root.dataset.theme==="test"?(g.id==="sidebar"?[...g.fields,...testSideFields]:g.id==="list"?[...g.fields,...testListFields]:g.fields):g.fields;
    const validPreset=k=>Object.prototype.hasOwnProperty.call(presets,k);
    const active=()=>root.dataset.theme==="test"||validPreset(root.dataset.theme);
    const themeName=()=>root.dataset.theme==="test"?"Test":validPreset(root.dataset.theme)?presets[root.dataset.theme].label:"Unsupported";
    function themeDefaults(){
        if(root.dataset.theme==="test")return {...defs,sidebarWidth:232,rowHeight:40,...testSideDefaults,...testListDefaults};
        if(!active())return {...defs};
        const p=presets[root.dataset.theme];
        // Start with the active production palette and its existing 72px navbar.
        return {...defs,preset:root.dataset.theme,accent:p.accent,accent2:p.accent2,navHeight:72,logoSize:58,fieldHeight:36,rowHeight:40,fieldGap:9};
    }
    function normalize(input){
        const v=input && typeof input==="object" && !Array.isArray(input)?input:{};
        const out=themeDefaults();
        out.useDefault=v.useDefault===true;
        const preset=v.preset ?? v.theme;
        if(typeof preset==="string" && validPreset(preset==="elastic"?"amna":preset)){
            out.preset=preset==="elastic"?"amna":preset;
            out.accent=presets[out.preset].accent;
            out.accent2=presets[out.preset].accent2;
        }
        for(const [key,,kind,,min,max,step] of activeFields()){
            if(!Object.prototype.hasOwnProperty.call(v,key))continue;
            const x=v[key];
            if(kind==="color" && typeof x==="string" && /^#[0-9a-f]{6}$/i.test(x))out[key]=x.toLowerCase();
            else if(kind==="check" && typeof x==="boolean")out[key]=x;
            else if(kind==="range" && typeof x==="number" && Number.isFinite(x))out[key]=Math.max(min,Math.min(max,min+Math.round((x-min)/step)*step));
            else if(kind==="choice" && min.some(([k])=>k===x))out[key]=x;
        }
        return out;
    }
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
    const hex=a=>"#"+a.map(n=>Math.round(n).toString(16).padStart(2,"0")).join("");
    const lum=h=>rgb(h).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
    const mix=(a,b,t)=>hex(rgb(a).map((x,i)=>x*(1-t)+rgb(b)[i]*t));
    function readable(h){let c=h;for(let i=0;i<20 && 1.05/(lum(c)+.05)<4.5;i++)c=mix(c,"#000000",.09);return c;}
    function tokens(p){
        const a=readable(p.accent), b=readable(p.accent2), soft=mix(a,"#ffffff",.91), head=mix(a,"#ffffff",.88), stroke=mix(a,"#ffffff",.69);
        const canvas=lum(p.canvas)<.65?mix(p.canvas,"#ffffff",.80):p.canvas;
        const shadow=(kind)=>kind==="none"?"none":kind==="deep"?"0 8px 20px rgba(31,41,55,.15)":"0 2px 6px rgba(31,41,55,.055)";
        const nav=p.navGradient?"linear-gradient(110deg, "+b+", "+a+")":a;
        const motion=motionStyle(p), duration=motionDurations[motion]||18;
        const reverse=p.motionDirection==="reverse";
        return {
            "--abts-accent":a,"--abts-accent2":b,"--abts-rgb":rgb(a).join(", "), "--abts-soft":soft,"--abts-head":head,"--abts-stroke":stroke,
            "--abts-heading":readable(p.heading),"--abts-amount":readable(p.amount),"--abts-canvas":canvas,
            "--abts-nav-bg":nav,"--abts-nav-height":p.navHeight+"px","--abts-logo-size":Math.min(p.logoSize,p.navHeight-10)+"px",
            "--abts-nav-shine":p.navGlow?"inset 0 1px 0 rgba(255,255,255,.3)":"none","--abts-motion-opacity":String((p.navGlow?1:.58)*p.motionIntensity/100),
            "--abts-motion-duration":(Math.round(duration*10000/p.motionSpeed)/100)+"s",
            "--abts-motion-direction":alternateMotion.has(motion)?(reverse?"alternate-reverse":"alternate"):(reverse?"reverse":"normal"),
            "--abts-motion-rgb":rgb(p.motionColor).join(", "),
            "--abts-side-width":p.sidebarWidth+"px","--abts-side-radius":p.sidebarRadius+"px",
            "--abts-side-bg":p.sidebarStyle==="solid"?a:p.sidebarStyle==="line"?"transparent":soft,
            "--abts-side-ink":p.sidebarStyle==="solid"?"#ffffff":a,
            "--abts-side-shadow":p.sidebarStyle==="line"?"inset 3px 0 0 "+a:p.sidebarStyle==="solid"?"0 2px 6px rgba(31,41,55,.08)":"inset 3px 0 0 "+stroke,
            "--abts-icon-tile":p.iconTiles?"rgba("+rgb(a).join(",")+",.09)":"transparent",
            "--abts-button-radius":p.customButtonCorners?p.buttonRadius+"px":"8px","--abts-button-shadow":shadow(p.buttonShadow),
            "--abts-button-hover":p.buttonHover?soft:"#ffffff","--abts-primary-hover":p.buttonHover?mix(a,"#000000",.13):a,
            "--abts-card-radius":p.cardRadius+"px","--abts-card-shadow":shadow(p.cardShadow),
            "--abts-card-border":p.cardBorder?"#dfe3e9":"transparent","--abts-hover-border":p.cardBorder?a:"transparent",
            "--abts-lift":p.lift?"translateY(-2px)":"none",
            "--abts-field-height":p.fieldHeight+"px","--abts-field-gap":p.fieldGap+"px","--abts-field-radius":p.fieldRadius+"px","--abts-section-radius":p.sectionRadius+"px",
            "--abts-row-height":p.rowHeight+"px","--abts-stripe":p.stripeRows?"#f8f9fb":"#ffffff",
            "--abts-font":p.fontSize+"px","--abts-weight":p.headingWeight,
            "--abts-splash-size":p.splashSize+"px","--abts-orbit-size":(p.splashSize+16)+"px",
            ...(typeof p.testSideRow==="number"?{
                "--abts-test-side-row":p.testSideRow+"px",
                "--abts-test-side-font":p.testSideFont+"px",
                "--abts-test-side-icon":p.testSideIcon+"px",
                "--abts-test-side-ink":p.testSideInk==="theme"?a:p.testSideInk==="black"?"#292929":"#475467",
                "--abts-test-side-hover-bg":p.testSideHover?soft:"transparent",
                "--abts-test-side-hover-ink":p.testSideHover?a:"#344054",
                "--abts-test-side-hover-shadow":p.testSideHover?"inset 2px 0 0 "+stroke:"none",
                "--abts-test-side-transition":p.testSideMotion?"background-color .16s ease, color .16s ease, box-shadow .16s ease":"none"
            }:{})
        };
    }
    const tokenNames=Object.keys(tokens({...defs,...testSideDefaults}));
    const names=["abStudio","abStudioTheme","abStudioPreset","abStudioAnimation","abStudioMotion","abStudioSplash","abStudioTestFavorites","abStudioTestSearch","abStudioTestListHover","abStudioTestListSticky","abStudioTestListIcons"];
    function setTokens(node,p){
        const values=tokens(p);
        for(const k of tokenNames){
            if(Object.prototype.hasOwnProperty.call(values,k))node.style.setProperty(k,values[k]);
            else node.style.removeProperty(k);
        }
    }
    function setData(node,p){
        node.dataset.abStudioPreset=p.preset;node.dataset.abStudioAnimation=motionStyle(p);node.dataset.abStudioMotion=p.navMotion?"on":"off";node.dataset.abStudioSplash=p.splashMotion?"on":"off";
        if(typeof p.testSideFavorites==="boolean")node.dataset.abStudioTestFavorites=p.testSideFavorites?"on":"off";else delete node.dataset.abStudioTestFavorites;
        if(typeof p.testSideSearch==="boolean")node.dataset.abStudioTestSearch=p.testSideSearch?"on":"off";else delete node.dataset.abStudioTestSearch;
        for(const [key,attr] of [["testListHover","abStudioTestListHover"],["testListSticky","abStudioTestListSticky"],["testListIcons","abStudioTestListIcons"]]){
            if(typeof p[key]==="boolean")node.dataset[attr]=p[key]?"on":"off";else delete node.dataset[attr];
        }
    }
    let key=null, applied=null, draft=null, scheduled=false;
    const sessionState=new Map();
    const persistenceState=new Map();
    function userKey(){
        const user=window.frappe?.session?.user||window.frappe?.boot?.user?.name;
        if(!active()||typeof user!=="string"||!user||user==="Guest")return null;
        // Preserve existing Test preferences; never copy them into production.
        return root.dataset.theme==="test"?"abenext:theme-studio:v1:"+user:
            "abenext:theme-studio:v2:"+root.dataset.theme+":"+user;
    }
    function load(){
        const next=userKey();if(next===key)return false;
        key=next;applied=null;draft=null;
        if(!key)return true;
        try{
            const inSession=sessionState.has(key);
            const s=inSession?sessionState.get(key):JSON.parse(window.localStorage.getItem(key)||"null");
            if(!inSession)persistenceState.set(key,true);
            if(s?.version===1){applied=s.applied?normalize(s.applied):null;if(applied?.useDefault)applied=null;draft=s.draft?normalize(s.draft):null;}
        }catch(_){/* Storage can be disabled or corrupted. */}
        return true;
    }
    function persist(){
        if(!key)return false;
        sessionState.set(key,{version:1,applied,draft});
        try{
            const serialized=applied||draft?JSON.stringify({version:1,applied,draft}):null;
            if(serialized===null)window.localStorage.removeItem(key);
            else window.localStorage.setItem(key,serialized);
            const verified=window.localStorage.getItem(key)===serialized;
            persistenceState.set(key,verified);
            return verified;
        }catch(_){persistenceState.set(key,false);return false;}
    }
    function applyRuntime(){
        // Navigation frequently calls sync; never rewrite an identical applied palette.
        if(runtimeMatches())return;
        if(!active()||!applied||applied.useDefault||!key){
            names.forEach(k=>{delete root.dataset[k]});
            tokenNames.forEach(k=>root.style.removeProperty(k));return;
        }
        setTokens(root,applied);setData(root,applied);root.dataset.abStudioTheme=root.dataset.theme;root.dataset.abStudio="on";
    }
    function runtimeMatches(){
        if(!applied||applied.useDefault){
            return names.every(k=>root.dataset[k]===undefined)&&tokenNames.every(k=>root.style.getPropertyValue(k)==="");
        }
        return root.dataset.abStudio==="on"&&root.dataset.abStudioTheme===root.dataset.theme&&
            root.dataset.abStudioPreset===applied.preset&&root.dataset.abStudioAnimation===motionStyle(applied)&&
            root.dataset.abStudioMotion===(applied.navMotion?"on":"off")&&
            root.dataset.abStudioSplash===(applied.splashMotion?"on":"off")&&
            (typeof applied.testSideFavorites!=="boolean"||root.dataset.abStudioTestFavorites===(applied.testSideFavorites?"on":"off"))&&
            (typeof applied.testSideSearch!=="boolean"||root.dataset.abStudioTestSearch===(applied.testSideSearch?"on":"off"))&&
            [["testListHover","abStudioTestListHover"],["testListSticky","abStudioTestListSticky"],["testListIcons","abStudioTestListIcons"]].every(([k,a])=>typeof applied[k]!=="boolean"||root.dataset[a]===(applied[k]?"on":"off"))&&
            Object.entries(tokens(applied)).every(([k,v])=>root.style.getPropertyValue(k).trim()===String(v).trim());
    }
    const tr=s=>typeof window.__==="function"?window.__(s):s;
    function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
    function button(label,cls,fn){const e=node("button",cls||"abts-btn",label);e.type="button";if(fn)e.addEventListener("click",fn);return e;}
    const paths={
        palette:'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="7" r="1"/><circle cx="16" cy="9" r="1"/><circle cx="7" cy="14" r="1"/><path d="M14 21c-3 0-3-4 0-4h3"/>',
        nav:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',sidebar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',button:'<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h10"/>',
        cards:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
        form:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',list:'<path d="M8 5h13M8 12h13M8 19h13"/><circle cx="3" cy="5" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="3" cy="19" r="1"/>',
        type:'<path d="M4 7V5h16v2M12 5v15M8 20h8"/>',spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
        home:'<path d="m3 10 9-7 9 7v11H3zM9 21v-7h6v7"/>',account:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h2m4 0h2"/>',
        stock:'<path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v8"/>',people:'<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
        wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M21 11h-6a2 2 0 0 0 0 4h6"/>',arrow:'<path d="M6 18 18 6M9 6h9v9"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>'
    };
    function ico(name){
        const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
        svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.7");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");
        svg.innerHTML=paths[name]||paths.cards;return svg;
    }
    function company(){
        const info=window.frappe?.boot?.abenext_splash||{};
        return {name:typeof info.company_name==="string"?info.company_name:"Company ERP",logo:typeof info.company_logo==="string"?info.company_logo:null};
    }
    function brandImage(cls,fallback){
        const c=company(),wrap=node("span",cls);
        let url=null;try{const u=new URL(c.logo||"",window.location.origin);if(c.logo&&u.origin===window.location.origin&&/^https?:$/.test(u.protocol))url=u.href;}catch(_){}
        if(url){const img=node("img");img.src=url;img.alt=c.name;img.addEventListener("error",()=>{wrap.replaceChildren(node("span","",fallback));},{once:true});wrap.append(img);}
        else wrap.textContent=fallback;
        return wrap;
    }
    const mounted=new WeakMap();
    function mount(host){
        if(!host)return;if(mounted.has(host)){mounted.get(host)();return;}
        load();let editorKey=key,working=normalize(draft||applied||{...themeDefaults(),useDefault:true}),group="theme",view="home",device="desktop";
        const app=node("div","abts-root"),top=node("header","abts-top"),layout=node("div","abts-layout"),rail=node("nav","abts-rail"),settings=node("section","abts-settings"),stage=node("main","abts-stage"),frame=node("div","abts-preview"),notice=node("div","abts-status"),viewButtons=node("div","abts-segments"),deviceButtons=node("div","abts-segments");
        const file=node("input");file.type="file";file.accept=".json,application/json";file.hidden=true;
        const badge=node("span","abts-chip","LIVE THEMES"),brand=node("div","abts-brand");brand.append(node("div","abts-brandmark","A"),node("div","abts-brandtitle","Abenext Theme Studio"),badge);
        const actions=node("div","abts-actions");
        const stateBadge=node("span","abts-apply-state","Original theme");
        stateBadge.setAttribute("aria-live","polite");brand.append(stateBadge);
        let applyButton;
        const loginDesigner=window.abenextLoginDesigner?.create({palette:()=>({accent:working.accent,secondary:working.accent2}),company, onChange:()=>{if(view==="login")renderPreview();}});
        const canonical=p=>normalize(p||{...themeDefaults(),useDefault:true});
        function same(a,b){
            a=canonical(a);b=canonical(b);
            if(a.useDefault||b.useDefault)return a.useDefault===b.useDefault;
            return a.preset===b.preset&&activeFields().every(f=>a[f[0]]===b[f[0]]);
        }
        function differences(before,after){
            const a=canonical(before),b=canonical(after);
            if(a.useDefault&&b.useDefault)return [];
            const labels=[];
            if(a.preset!==b.preset)labels.push("Color preset: "+presets[a.preset].label+" → "+presets[b.preset].label);
            for(const [k,label,kind,,options,,,unit] of activeFields()){
                if(a[k]===b[k])continue;
                const format=v=>kind==="check"?(v?"On":"Off"):kind==="choice"?(options.find(([id])=>id===v)?.[1]||v):kind==="range"?v+(unit==="%"?"%":" px"):v;
                labels.push(label+": "+format(a[k])+" → "+format(b[k]));
            }
            return labels;
        }
        function pending(){return !same(working,applied);}
        function renderState(){
            if(group==="login"){stateBadge.dataset.state="pending";stateBadge.textContent="Login Designer";return;}
            const ok=active()&&!!userKey(),dirty=pending(),saved=persistenceState.get(key)!==false;
            const draftMatches=!!draft&&same(working,draft);
            const state=!ok?"locked":dirty?(draftMatches?"draft":"pending"):!saved?"session":applied?"applied":"default";
            const label={locked:"Unavailable",draft:saved?"Draft saved · Not applied":"Draft · Session only",pending:"Preview only · Not applied",session:"Active · Session only",applied:"Applied · Saved",default:"Original theme"}[state];
            stateBadge.dataset.state=state;stateBadge.textContent=label;
            if(applyButton){
                applyButton.dataset.state=state;
                applyButton.textContent=state==="applied"?"✓ Applied":state==="session"?"Applied (session)":"Apply to Me";
                applyButton.title=dirty?"Apply the preview to your actual ERP theme":"Confirm the current theme settings";
            }
        }
        const msg=(s,kind="")=>{notice.textContent=s;notice.dataset.kind=kind;renderState();};
        const status=()=>{
            if(group==="login")return "Login Page Designer: Save Draft for personal changes, or Publish Login Design for this site.";
            if(pending())return draft&&same(working,draft)?(persistenceState.get(key)===false?"Draft kept for this session only. Your actual ERP theme has not changed.":"Draft saved in editor. Your actual ERP theme has not changed."):"Preview changes are not applied to your ERP yet.";
            if(persistenceState.get(key)===false)return themeName()+" — active for this session only. Browser storage could not be verified.";
            return applied?themeName()+" — applied and saved in this browser. Open an actual ERP page to see the result.":themeName()+" — original theme active. Apply to Me updates your live ERP.";
        };
        function notify(title,message,indicator){
            // Native Frappe dialog is intentional: a small transient toast alone was easy to miss.
            try{
                if(typeof window.frappe?.msgprint==="function"){
                    window.frappe.msgprint({title:tr(title),message,indicator});return;
                }
                if(typeof window.frappe?.show_alert==="function")window.frappe.show_alert({message,indicator},8);
            }catch(_){/* The persistent inline banner remains available. */}
        }
        function refreshGuard(){
            const ok=active()&&!!userKey();
            app.dataset.locked=ok?"no":"yes";
            layout.inert=!ok;
            for(const b of actions.querySelectorAll("button"))b.disabled=!ok;
            badge.textContent=ok?(root.dataset.theme==="test"?"TEST":"LIVE · "+themeName().toUpperCase()):"THEME STUDIO";
            if(!ok)msg("Select one of the Abenext themes in Toggle Theme to edit and apply your design.","warn");
            else renderState();
        }
        const ensure=()=>{
            if(!active()||!userKey()){refreshGuard();return false;}
            load();
            if(editorKey!==key){refresh();msg("Theme changed. Review the new theme before applying.","warn");return false;}
            return true;
        };
        function saveDraft(){
            if(!ensure())return;draft=normalize(working);
            const saved=persist();
            msg(saved?"Draft saved. ERP appearance is unchanged.":"Draft kept for this session; browser storage could not be verified.",saved?"ok":"warn");
        }
        function commitDesign(clearDraft=false){
            const previousApplied=applied,previousDraft=draft;
            const changed=pending(),changes=differences(applied,working);
            const restore=working.useDefault;
            applied=restore?null:normalize(working);
            draft=clearDraft?null:normalize(working);
            try{
                applyRuntime();
                if(!runtimeMatches())throw Error("Theme styling could not be verified");
            }catch(_){
                applied=previousApplied;draft=previousDraft;
                try{applyRuntime();}catch(_){}
                const error="The live theme could not be applied. Previous settings were retained where possible. Reload and try again.";
                msg(error,"error");notify("Theme not applied",error,"red");return;
            }
            const saved=persist();
            if(clearDraft){renderSettings();renderPreview();}
            const title=!saved?"Theme active — session only":!changed&&!clearDraft?"No new changes":restore?"Default restored":"Theme applied successfully";
            const detail=restore
                ? "The original "+themeName()+" theme is active."
                : "Your "+themeName()+" theme settings are active in this browser.";
            const storage=saved?" Settings saved successfully.":" Browser storage could not be verified; settings may be lost after reload.";
            const summary=(!restore&&changed&&changes.length)?" Changed: "+changes.slice(0,5).join("; ")+(changes.length>5?"; and "+(changes.length-5)+" more":"")+".":"";
            const message=detail+storage+summary;
            msg(message,saved?"ok":"warn");
            notify(title,message,saved?"green":"orange");
        }
        function apply(){if(!ensure())return;commitDesign();}
        function reset(){
            if(!ensure()||!window.confirm("Restore the original "+themeName()+" theme and remove its Studio draft and applied settings in this browser?"))return;
            working=normalize({...themeDefaults(),useDefault:true});
            commitDesign(true);
        }
        function exportSettings(){
            if(!ensure())return;
            const blob=new Blob([JSON.stringify({product:"Abenext Theme Studio",version:1,settings:normalize(working)},null,2)],{type:"application/json"});
            const url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download="abenext-theme-settings.json";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);msg("Design settings exported. They do not contain ERP records.","ok");
        }
        file.addEventListener("change",async()=>{
            const selected=file.files?.[0];file.value="";
            if(!selected||!ensure())return;
            const importKey=key;
            try{
                if(selected.size>65536)throw Error("Settings file must be smaller than 64 KB.");
                const data=JSON.parse(await selected.text());const value=data?.settings||data;
                if(!value||typeof value!=="object"||Array.isArray(value)||!["preset","theme","useDefault",...activeFields().map(f=>f[0])].some(k=>Object.prototype.hasOwnProperty.call(value,k)))throw Error("This is not a Theme Studio settings file.");
                if(!ensure()||key!==importKey){msg("Theme changed during import. Select the file again.","warn");return;}
                working=normalize(value);renderSettings();renderPreview();msg("Settings imported into preview. Apply or Save Draft to keep them.","ok");
            }catch(e){msg("Import failed: "+(e instanceof SyntaxError?"Invalid JSON.":e.message),"warn");}
        });
        applyButton=button("Apply to Me","abts-btn abts-primary",apply);
        actions.append(button("Restore Default","abts-btn",reset),button("Import","abts-btn",()=>{if(ensure())file.click();}),button("Export","abts-btn",exportSettings),button("Save Draft","abts-btn",saveDraft),applyButton);
        top.append(brand,actions,file);notice.setAttribute("role","status");notice.setAttribute("aria-live","polite");
        rail.setAttribute("aria-label","Design sections");
        const previewHeader=node("div","abts-stage-head"),previewTitle=node("div","abts-stage-title");
        previewTitle.append(node("div","abts-eyebrow","LIVE DESIGN PREVIEW"),node("h2","","Your Workspace"),node("p","","Sample records only. Apply to Me updates your current live ERP theme."));
        previewHeader.append(previewTitle);
        const controls=node("div","abts-preview-tools");
        for(const [id,label] of [["home","Workspace"],["form","Form"],["list","List"],["splash","Splash"],["login","Login"]]){
            const b=button(label,"abts-seg",()=>{view=id;if(id==="login"||group==="login"){group=id==="login"?"login":id==="home"?"theme":id;renderSettings();}renderPreview();msg(status());});b.dataset.view=id;viewButtons.append(b);
        }
        for(const [id,label] of [["desktop","Desktop"],["mobile","Mobile"]]){
            const b=button(label,"abts-seg",()=>{device=id;renderPreview();});b.dataset.device=id;deviceButtons.append(b);
        }
        controls.append(viewButtons,deviceButtons);previewHeader.append(controls);stage.append(previewHeader,frame,node("div","abts-preview-footer","Preview only • Personal settings • No ERP transactions or records are modified"));
        layout.append(rail,settings,stage);app.append(top,notice,layout);host.replaceChildren(app);
        function change(k,v){
            working=normalize({...working,useDefault:false,[k]:v});setTokens(frame,working);setData(frame,working);
            const defaultButton=settings.querySelector(".abts-default-preset");
            if(defaultButton){defaultButton.classList.remove("active");defaultButton.setAttribute("aria-pressed","false");}
            const selectedPreset=settings.querySelector('[data-preset="'+working.preset+'"]');
            if(selectedPreset){selectedPreset.classList.add("active");selectedPreset.setAttribute("aria-pressed","true");}
            msg("Unsaved preview changes. Save Draft or Apply to Me.");
        }
        function renderSettings(){
            app.dataset.loginDesigner=group==="login"?"on":"off";
            rail.replaceChildren(node("div","abts-rail-label","EDIT"));
            for(const g of groups){
                const b=button("","abts-rail-btn"+(group===g.id?" active":""),()=>{group=g.id;if(g.id==="form"||g.id==="list"||g.id==="splash"||g.id==="login")view=g.id;else if(view==="login"||view==="splash"||g.id==="animation"||g.id==="navbar"||(root.dataset.theme==="test"&&g.id==="sidebar"))view="home";renderSettings();renderPreview();msg(status());});
                b.append(ico(g.icon),node("span","",g.name));b.title=g.name;b.setAttribute("aria-label",g.name);b.setAttribute("aria-pressed",String(group===g.id));rail.append(b);
            }
            const g=groups.find(x=>x.id===group);settings.replaceChildren(node("div","abts-eyebrow","DESIGN YOUR WORKSPACE"),node("h2","",g.name),node("p","abts-description",g.desc));
            if(group==="login"){
                if(loginDesigner)loginDesigner.renderSettings(settings);
                else settings.append(node("div","abts-note","Login Designer asset not loaded. Hard refresh the Desk."));
                renderState();return;
            }
            if(group==="theme"){
                const grid=node("div","abts-presets");
                const defaultButton=button("","abts-preset abts-default-preset"+(working.useDefault?" active":""),()=>{
                    working=normalize({...themeDefaults(),useDefault:true});renderSettings();renderPreview();
                    msg("Default selected. Apply to Me restores the original "+themeName()+" theme; preview is illustrative.");
                });
                const defaultSwatch=node("span","abts-swatch abts-default-swatch");
                defaultSwatch.append(ico("home"));defaultButton.append(defaultSwatch,node("span","","Default"));
                defaultButton.setAttribute("aria-pressed",String(working.useDefault));grid.append(defaultButton);
                for(const [id,p] of Object.entries(presets)){
                    const b=button("","abts-preset"+(!working.useDefault&&working.preset===id?" active":""),()=>{working=normalize({...working,useDefault:false,preset:id,accent:p.accent,accent2:p.accent2});renderSettings();renderPreview();msg("Preset selected in preview. Apply to Me to update ERP.");});
                    const swatch=node("span","abts-swatch");swatch.style.background="linear-gradient(115deg,"+p.accent2+","+p.accent+")";b.append(swatch,node("span","",p.label));b.dataset.preset=id;b.setAttribute("aria-pressed",String(!working.useDefault&&working.preset===id));grid.append(b);
                }settings.append(grid,node("div","abts-divider"),node("h3","","Customize palette"));
            }
            for(const [k,label,kind,,min,max,step,unit] of groupFields(g)){
                const field=node("label","abts-field"),head=node("span","abts-field-head");head.append(node("span","",label));field.append(head);
                if(kind==="choice"){
                    const sel=node("select","abts-input");for(const [value,caption] of min){const o=node("option","",caption);o.value=value;sel.append(o);}sel.value=working[k];sel.addEventListener("change",()=>change(k,sel.value));field.append(sel);
                }else{
                    const input=node("input");input.type=kind==="check"?"checkbox":kind;
                    if(kind==="check"){field.classList.add("abts-check");input.checked=working[k];input.addEventListener("change",()=>change(k,input.checked));field.append(input);}
                    else{
                        const value=node("span","abts-field-value",working[k]+(kind==="range"?(unit==="%"?"%":" px"):""));head.append(value);
                        if(kind==="range"){input.min=min;input.max=max;input.step=step;}
                        else input.className="abts-color";
                        input.value=working[k];
                        input.addEventListener("input",()=>{change(k,kind==="range"?Number(input.value):input.value);value.textContent=working[k]+(kind==="range"?(unit==="%"?"%":" px"):"");});field.append(input);
                    }
                }
                settings.append(field);
            }
            const hint=group==="theme"?"Default restores the original theme on Apply to Me. Other presets customize only the selected theme. Preview is illustrative."
                :group==="animation"?"Theme Default follows the selected color preset. Speed, intensity and direction work on all effects; custom color is used by Aurora, Particles, Light Sweep and Gradient Flow. Turn animation off for a static navbar."
                :group==="sidebar"?(root.dataset.theme==="test"?"Test only: search available public workspaces from the expanded sidebar, or turn search off here. Use the collapse icon for icon-only mode. Pin workspaces using their stars; favorites are saved separately in this browser.":"Width applies to the normal desktop sidebar; existing compact sidebar mode remains available separately.")
                :group==="list"&&root.dataset.theme==="test"?"Premium List: fresh defaults are 40px. Adjust the row size, stripes, hover, sticky header and record icons, then Apply to Me. Existing sort and filter actions are preserved. Studio applies to light mode."
                :group==="splash"?"Uses the actual company logo. Startup may show the default splash until the Desk assets load."
                :"The original ERP controls and record data remain unchanged.";
            settings.append(node("div","abts-note",hint));
        }
        function demoBtn(txt,primary=false){const b=button(txt,"abts-demo-btn"+(primary?" primary":""));b.disabled=true;b.title="Visual preview only";return b;}
        function card(label,icon,value,isNumber=false){
            const c=node("div","abts-demo-card"+(isNumber?" abts-number-card":"")),h=node("div","abts-demo-card-title");h.append(ico(icon),node("span","",label));c.append(h);
            if(isNumber)c.append(node("strong","abts-demo-amount",value));
            else{const foot=node("div","abts-demo-count");foot.append(ico("arrow"),node("span","",value));c.append(foot);}return c;
        }
        function renderPreview(){
            setTokens(frame,working);setData(frame,working);frame.dataset.device=device;frame.replaceChildren();
            for(const b of viewButtons.children){b.classList.toggle("active",b.dataset.view===view);b.setAttribute("aria-pressed",String(b.dataset.view===view));}
            for(const b of deviceButtons.children){b.classList.toggle("active",b.dataset.device===device);b.setAttribute("aria-pressed",String(b.dataset.device===device));}
            previewTitle.querySelector("h2").textContent={home:"Your Workspace",form:"Form Design",list:"List View",splash:"Company Splash",login:"Login Page Preview"}[view];
            previewTitle.querySelector("p").textContent=view==="login"?"Sample preview only. Publish Login Design applies styling to the native login.":"Sample records only. Apply to Me updates your current live ERP theme.";
            frame.dataset.loginPreview=view==="login"?"on":"off";
            if(view==="login"){
                try{
                    if(!loginDesigner)throw new Error("Login Designer asset not loaded");
                    loginDesigner.renderPreview(frame,device);
                }catch(error){
                    console.error("ABE Login Designer preview failed",error);
                    frame.replaceChildren(node("div","abts-note","Login preview could not render. Your draft is unchanged. Try selecting a preset or hard refresh the page."));
                }
                return;
            }
            if(view==="splash"){
                const s=node("div","abts-demo-splash"),panel=node("div","abts-demo-splash-panel"),orbit=node("div","abts-demo-orbit");orbit.append(brandImage("abts-demo-mark","A"));panel.append(orbit,node("div","abts-demo-progress"),node("small","","Preparing your workspace..."));s.append(panel);frame.append(s);return;
            }
            const nav=node("div","abts-preview-nav"),logo=brandImage("abts-demo-logo",company().name);
            const search=node("span","abts-demo-search");search.append(ico("search"),node("span","","Search or type a command"));
            nav.append(logo,node("span","abts-demo-crumb","›  "+(view==="home"?"Accounting":"Stock")),node("span","abts-flex"),search,node("span","abts-demo-avatar","A"));
            const toolbar=node("div","abts-demo-toolbar"),title=node("strong","",view==="home"?"Accounting":view==="form"?"New Item":"Item");
            toolbar.append(title,node("span","abts-flex"),demoBtn(view==="home"?"Customize":"Actions"),demoBtn(view==="form"?"Save":view==="list"?"+ Add Item":"New Shortcut",true));
            const area=node("div","abts-demo-area"),side=node("aside","abts-demo-side");
            if(root.dataset.theme==="test"){
                const header=node("div","abts-demo-navigator-head");
                header.append(node("span","","Navigation"),ico("sidebar"));
                const search=node("div","abts-demo-navigator-search");
                search.append(ico("search"),node("span","","Find a workspace"));
                side.append(header,search);
                const favorites=node("div","abts-demo-favorites");
                favorites.append(node("div","abts-demo-side-label","★ FAVORITES"));
                for(const [n,i] of [["Accounting","account"],["Stock","stock"]]){
                    const row=node("div","abts-demo-navitem"),tile=node("span","abts-demo-tile");
                    tile.append(ico(i));row.append(tile,node("span","abts-demo-label",n));favorites.append(row);
                }
                side.append(favorites);
            }
            side.append(node("div","abts-demo-side-label","PUBLIC"));
            for(const [name,icon] of [["Home","home"],["Accounting","account"],["Buying","stock"],["Selling","wallet"],["Stock","stock"],["Assets","cards"],["HR","people"],["Manufacturing","form"]]){
                const row=node("div","abts-demo-navitem"+(name===(view==="home"?"Accounting":"Stock")?" selected":""));const tile=node("span","abts-demo-tile");tile.append(ico(icon));row.append(tile,node("span","abts-demo-label",name));side.append(row);
            }
            const main=node("div","abts-demo-main");
            if(view==="home"){
                const nums=node("div","abts-demo-grid numbers");for(const [n,i,v] of [["Total Incoming Bills","form","Rs 0.00"],["Total Outgoing Payment","wallet","Rs 0.00"]])nums.append(card(n,i,v,true));
                const shortcuts=node("div","abts-demo-grid");for(const [n,i,v] of [["Chart of Accounts","account","195"],["Sales Invoice","form","0"],["Purchase Invoice","form","0"],["Payment Entry","wallet","0"]])shortcuts.append(card(n,i,v));
                const reports=node("div","abts-demo-grid");for(const [n,i,links] of [["Accounting","account",["Company","Chart of Accounts","General Ledger"]],["Stock","stock",["Item","Warehouse","Stock Ledger"]]]){
                    const c=node("div","abts-demo-card"),h=node("div","abts-demo-card-title");h.append(ico(i),node("span","",n));c.append(h);for(const l of links){const link=node("div","abts-demo-link",l);link.append(ico("arrow"));c.append(link);}reports.append(c);
                }
                main.append(nums,node("h3","","Shortcuts"),shortcuts,node("h3","","Reports & Masters"),reports);
            }else if(view==="form"){
                const tabs=node("div","abts-demo-tabs");["Details","Inventory","Accounting","Purchasing"].forEach((v,i)=>tabs.append(node("span",i===0?"selected":"",v)));
                const section=node("div","abts-demo-section"),head=node("div","abts-demo-section-head");head.append(ico("form"),node("span","","Item Details"));section.append(head);
                const cols=node("div","abts-demo-fields");
                for(const [l,v] of [["Item Name","Elastic Tape"],["Item Group","Finished Goods"],["Default Unit of Measure","Nos"],["Valuation Rate","0.00"]]){
                    const f=node("div","abts-demo-field");f.append(node("span","",l),node("div","abts-demo-input",v));cols.append(f);
                }section.append(cols);
                const items=node("div","abts-demo-section"),itemHead=node("div","abts-demo-section-head");itemHead.append(ico("stock"),node("span","","Item Defaults"));items.append(itemHead);
                const table=node("div","abts-demo-table");for(const [i,vs] of [["head",["Company","Warehouse","Price List"]],["",["Your Company","Stores","Standard"]]]){const row=node("div","abts-demo-table-row "+i);vs.forEach(v=>row.append(node("span","",v)));table.append(row);}items.append(table,demoBtn("+ Add Row"));main.append(tabs,section,items);
            }else{
                const filters=node("div","abts-demo-filters");["ID","Item Name","Item Group"].forEach(s=>filters.append(node("div","abts-demo-input",s)));main.append(filters);
                const list=node("div","abts-demo-list"),head=node("div","abts-demo-list-row head");["Item Code","Item Name","Status"].forEach(s=>head.append(node("span","",s)));list.append(head);
                for(const [id,n] of [["FG-001","Elastic Tape"],["RM-002","Polyester Yarn"],["FG-003","Knitted Fabric"],["RM-004","Packing Material"],["RM-005","Dye Chemical"]]){
                    const row=node("div","abts-demo-list-row");
                    const subject=node("strong","abts-demo-list-subject");
                    if(root.dataset.theme==="test") {const mark=node("span","abts-demo-list-icon");mark.append(ico("stock"));subject.append(mark);}
                    subject.append(node("span","",id));row.append(subject,node("span","",n),node("span","abts-demo-status","Enabled"));list.append(row);
                }main.append(list);
            }
            area.append(side,main);frame.append(nav,toolbar,area);
        }
        function refresh(){
            load();
            if(editorKey!==key){
                editorKey=key;working=normalize(draft||applied||{...themeDefaults(),useDefault:true});loginDesigner?.refreshUser();renderSettings();renderPreview();
            }
            refreshGuard();
            if(active()&&key)msg(status());
        }
        mounted.set(host,refresh);renderSettings();renderPreview();refresh();
        if(root.dataset.abTestAppearance==="dark")msg("Studio styles the light interface. Use ABE Theme Settings → Light to see Workspace and List changes.","warn");
    }
    // Local, per-user preference: no extra database calls or observers.
    const performanceModes=["Fast","Balanced","Premium"];
    let performanceKey=null,performanceMode="Fast";
    function setPerformance(){
        const value=active()?performanceMode.toLowerCase():null;
        if(value){if(root.dataset.abPerformance!==value)root.dataset.abPerformance=value;}
        else if(root.dataset.abPerformance!==undefined)delete root.dataset.abPerformance;
    }
    function loadPerformance(){
        const user=window.frappe?.session?.user||window.frappe?.boot?.user?.name;
        const next=typeof user==="string"&&user&&user!=="Guest"?"abenext:performance:v1:"+user:null;
        if(next!==performanceKey){
            performanceKey=next;performanceMode="Fast";
            if(next)try{const saved=localStorage.getItem(next);if(performanceModes.includes(saved))performanceMode=saved;}catch(_){}
        }
        setPerformance();
    }
    function openPerformance(){
        if(!active()||typeof window.frappe?.ui?.Dialog!=="function")return;
        loadPerformance();
        const dialog=new window.frappe.ui.Dialog({
            title:tr("ABE Performance Mode"),
            fields:[{fieldname:"mode",fieldtype:"Select",label:tr("Performance Mode"),options:performanceModes.join("\n"),default:performanceMode,reqd:1,description:tr("Fast: static navbar and lighter visual effects. Balanced: navbar motion with reduced blur. Premium: original theme effects. ERP features remain available.")}],
            primary_action_label:tr("Save"),
            primary_action(values){
                if(!performanceModes.includes(values.mode))return;
                performanceMode=values.mode;setPerformance();
                if(performanceKey)try{localStorage.setItem(performanceKey,performanceMode);}catch(_){}
                dialog.hide();
                window.frappe?.show_alert?.({message:tr("Performance mode applied"),indicator:"green"});
            }
        });
        dialog.show();
    }
    function syncPerformanceMenu(menu){
        loadPerformance();
        const existing=menu?.querySelector(".abe-performance-menu");
        if(active()&&performanceKey&&menu&&!existing){
            const b=button(tr("ABE Performance Mode"),"dropdown-item abe-performance-menu",openPerformance);
            menu.insertBefore(b,menu.firstChild);
        }else if((!active()||!performanceKey)&&existing)existing.remove();
    }
    function sync(){
        scheduled=false;load();applyRuntime();
        const editor=document.querySelector(".abts-root");
        if(editor?.parentElement)mounted.get(editor.parentElement)?.();
        const menu=document.querySelector("#toolbar-user"),existing=menu?.querySelector(".abts-menu-entry");
        syncPerformanceMenu(menu);
        if(active()&&key&&menu&&!existing){
            const b=button(tr("ABE Theme Studio"),"dropdown-item abts-menu-entry",()=>{if(active())window.frappe.set_route("theme-studio");});menu.insertBefore(b,menu.firstChild);
        }else if((!active()||!key)&&existing)existing.remove();
    }
    function schedule(){if(scheduled)return;scheduled=true;window.requestAnimationFrame(sync);}
    function start(){
        load();applyRuntime();loadPerformance();schedule();
        new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:["data-theme"]});
        new MutationObserver(records=>{if(!active())return;if(records.some(r=>!r.target.closest?.(".form-grid,.grid-form")&&Array.from(r.addedNodes||[]).some(n=>n.nodeType===1&&(n.id==="toolbar-user"||n.querySelector("#toolbar-user")))))schedule();}).observe(document.body,{childList:true,subtree:true});
        window.frappe?.router?.on?.("change",schedule);
        window.addEventListener("storage",e=>{
            if(performanceKey&&(e.key===performanceKey||e.key===null)){performanceKey=null;loadPerformance();}
            if(key&&(e.key===key||e.key===null)){sessionState.delete(key);persistenceState.delete(key);key=null;sync();}
        });
    }
    window.abenextThemeStudio={mount,refresh:host=>mounted.get(host)?.()};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
