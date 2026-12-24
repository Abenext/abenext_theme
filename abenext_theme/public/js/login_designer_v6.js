/* ABE Login Page Designer: isolated Desk preview; never renders a real login form. */
(function(){
    "use strict";
    const choices=Object.freeze({
        corporate:{name:"Corporate Split",caption:"Factory image + right-side white card",position:"right",layout:"split",mode:"image",effect:"none",card:"light",overlay:25,opacity:98,width:400,heading:"Connected by craft.",subheading:"People, precision and progress."},
        glass:{name:"Glass Premium",caption:"Floating glass card",position:"center",layout:"full",mode:"ai",effect:"particles",card:"glass",overlay:15,opacity:82,width:360,heading:"Welcome back",subheading:"Your business. Your workspace."},
        neural:{name:"Neural Network",caption:"Dark digital circuit design",position:"left",layout:"full",mode:"ai",effect:"neural",card:"dark",overlay:20,opacity:96,width:380,heading:"Connected intelligence",subheading:"A smarter workspace starts here."},
        aurora:{name:"Aurora",caption:"Flowing light and color",position:"right",layout:"full",mode:"ai",effect:"aurora",card:"glass",overlay:10,opacity:88,width:380,heading:"A new perspective",subheading:"Designed for the way you work."},
        liquid:{name:"Liquid Waves",caption:"Animated brand-colored waves",position:"center",layout:"full",mode:"ai",effect:"waves",card:"light",overlay:10,opacity:96,width:380,heading:"Welcome to ERP",subheading:"Everything connected."},
        immersive:{name:"Image Immersive",caption:"Full photo + animated pixel overlay",position:"left",layout:"full",mode:"both",effect:"pixels",card:"glass",overlay:45,opacity:88,width:400,heading:"Built for tomorrow",subheading:"Your company, your digital workspace."},
        minimal:{name:"Minimal Professional",caption:"Clean white and brand accents",position:"center",layout:"full",mode:"solid",effect:"none",card:"light",overlay:0,opacity:100,width:360,heading:"Welcome back",subheading:"Sign in to your workspace."},
        business:{name:"Business Portal",caption:"Blue / gold dashboard gradient",position:"right",layout:"split",mode:"ai",effect:"neural",card:"light",overlay:0,opacity:100,width:400,heading:"Welcome to your workspace.",subheading:"Forever connected.",accent:"#337fc2",secondary:"#12335f",highlight:"#e4bb32",showLogo:false,buttonText:"Login"},
        modern:{name:"Modern Gradient",caption:"Purple / blue waves and product showcase",position:"right",layout:"split",mode:"ai",effect:"waves",card:"light",overlay:0,opacity:100,width:420,heading:"Welcome to ERP",subheading:"Empowering businesses through smart technology",accent:"#9635dc",secondary:"#3b8cdd",highlight:"#f08035",showLogo:true,buttonText:"LOGIN"}
    });
    const sample="/assets/abenext_theme/images/login-designer-sample.svg";
    const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
    const clamp=(v,lo,hi,d)=>typeof v==="number"&&Number.isFinite(v)?Math.min(hi,Math.max(lo,Math.round(v))):d;
    const color=(v,d)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d;
    const text=(v,d,n)=>typeof v==="string"?v.slice(0,n):d;
    const imageData=v=>typeof v==="string"&&v.length<=1600000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)?v:"";
    const select=(v,allowed,d)=>allowed.includes(v)?v:d;
    function safeURL(v){
        if(typeof v!=="string"||!v)return "";
        try{const u=new URL(v,window.location.origin);return u.origin===window.location.origin&&/^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:"";}catch(_){return "";}
    }
    function defaults(id,palette){
        id=own(choices,id)?id:"corporate";
        const c=choices[id];
        return {preset:id,accent:c.accent||color(palette?.accent,"#a30d26"),secondary:c.secondary||color(palette?.secondary,"#4a0b19"),highlight:c.highlight||"#e4bb32",serviceTitle:"Products & services",serviceText:"Business solutions",feature1:"Cloud based",feature2:"Secure & reliable",feature3:"Scalable for growth",feature4:"Dedicated support",position:c.position,layout:c.layout,mode:c.mode,effect:c.effect,card:c.card,overlay:c.overlay,opacity:c.opacity,width:c.width,radius:id==="minimal"?10:18,logoSize:170,blur:0,speed:100,intensity:70,direction:"normal",buttonRadius:8,showHeroLogo:true,showLogo:c.showLogo??true,heading:c.heading,subheading:c.subheading,footer:"Powered by VentureForce Global",buttonText:c.buttonText||"Sign in securely",photo:"",customLogo:""};
    }
    function normalize(input,palette){
        const v=input&&typeof input==="object"&&!Array.isArray(input)?input:{};
        const d=defaults(v.preset,palette);
        for(const [k,opts] of Object.entries({position:["left","center","right"],layout:["split","full"],mode:["ai","image","both","solid"],effect:["none","neural","aurora","waves","particles","pixels"],card:["light","dark","glass"],direction:["normal","reverse"]}))d[k]=select(v[k],opts,d[k]);
        for(const k of ["accent","secondary","highlight"])d[k]=color(v[k],d[k]);
        for(const [k,limits] of Object.entries({overlay:[0,85],opacity:[70,100],width:[280,480],radius:[0,32],logoSize:[70,240],blur:[0,14],speed:[25,200],intensity:[0,100],buttonRadius:[0,24]}))d[k]=clamp(v[k],limits[0],limits[1],d[k]);
        for(const k of ["showHeroLogo","showLogo"])if(typeof v[k]==="boolean")d[k]=v[k];
        for(const [k,n] of Object.entries({heading:90,subheading:180,footer:100,buttonText:32,serviceTitle:70,serviceText:90,feature1:60,feature2:60,feature3:60,feature4:60}))d[k]=text(v[k],d[k],n);
        d.photo=imageData(v.photo);d.customLogo=imageData(v.customLogo);
        return d;
    }
    function readable(h){
        const a=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
        const lum=()=>a.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
        for(let i=0;i<24&&1.05/(lum()+.05)<4.5;i++)for(let j=0;j<3;j++)a[j]=Math.floor(a[j]*.90);
        return "#"+a.map(x=>x.toString(16).padStart(2,"0")).join("");
    }
    function node(tag,cls,txt){
        const e=document.createElement(tag);
        if(cls)e.className=cls;
        if(txt!==undefined)e.textContent=txt;
        return e;
    }
    // Standalone SVGs: no dependency on Frappe's icon sprite or icon font.
    function fieldIcon(password){
        const ns="http://www.w3.org/2000/svg";
        const svg=document.createElementNS(ns,"svg");
        for(const [k,v] of Object.entries({class:"abld-field-icon",viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",focusable:"false"}))svg.setAttribute(k,v);
        const parts=password
            ? [["rect",{x:"5",y:"10",width:"14",height:"11",rx:"2"}],["path",{d:"M8 10V7a4 4 0 0 1 8 0v3M12 14v3"}]]
            : [["rect",{x:"3",y:"5",width:"18",height:"14",rx:"2"}],["path",{d:"m3 7 9 6 9-6"}]];
        for(const [tag,attrs] of parts){
            const el=document.createElementNS(ns,tag);
            for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
            svg.append(el);
        }
        return svg;
    }
    function btn(label,fn,primary=false){
        const e=node("button","abts-btn"+(primary?" abts-primary":""),label);
        e.type="button";e.addEventListener("click",fn);return e;
    }
    async function readImage(file,logo){
        if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024)throw Error("Choose a PNG, JPEG or WebP image up to 12 MB.");
        const url=URL.createObjectURL(file);
        try{
            const img=new Image();
            await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("Image could not be decoded."));img.src=url;});
            if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40000000)throw Error("Image dimensions are too large.");
            const limit=logo?512:1440, scale=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight));
            const canvas=node("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
            const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image processing is unavailable.");
            if(!logo){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);}
            ctx.drawImage(img,0,0,canvas.width,canvas.height);
            let data=canvas.toDataURL(logo?"image/png":"image/jpeg",.84);
            if(!imageData(data))data=canvas.toDataURL("image/webp",.72);
            if(!imageData(data))throw Error("Image is too large to keep in this browser. Use a smaller image.");
            return data;
        }finally{URL.revokeObjectURL(url);}
    }
    function buildDecor(p,logo,name,device){
        const preview=node("div","abld-preview");Object.assign(preview.dataset,{position:p.position,layout:p.layout,mode:p.mode,effect:p.effect,card:p.card,device:device||"desktop",preset:p.preset});
        const vars={"--abld-highlight":p.highlight,"--abld-button-end":readable(p.secondary),"--abld-accent":readable(p.accent),"--abld-brand-color":p.accent,"--abld-secondary":p.secondary,"--abld-width":p.width+"px","--abld-radius":p.radius+"px","--abld-btn-radius":p.buttonRadius+"px","--abld-opacity":String(p.opacity/100),"--abld-overlay":String(p.overlay/100),"--abld-logo-width":p.logoSize+"px","--abld-blur":p.blur+"px","--abld-speed":(18*100/p.speed)+"s","--abld-intensity":String(p.intensity/100),"--abld-direction":p.direction};
        for(const [k,v] of Object.entries(vars))preview.style.setProperty(k,v);
        const backdrop=node("div","abld-backdrop");backdrop.setAttribute("aria-hidden","true");
        if(p.mode==="image"||p.mode==="both"){
            const photo=node("img","abld-photo");photo.src=p.photo||sample;photo.alt="";backdrop.append(photo);
        }
        backdrop.append(node("div","abld-shade"));
        if((p.mode==="ai"||p.mode==="both")&&p.effect!=="none")backdrop.append(node("div","abld-effect"));
        preview.append(backdrop);
        function logoNode(){
            const wrap=node("div","abld-logo");
            if(logo){
                const img=node("img");img.src=logo;img.alt=name;
                img.addEventListener("error",()=>wrap.replaceChildren(node("strong","",name)),{once:true});wrap.append(img);
            }else wrap.append(node("strong","",name));
            return wrap;
        }
        const portal=["business","modern"].includes(p.preset);
        const hero=node("div","abld-hero");
        if(p.showHeroLogo)hero.append(logoNode());
        const heroCopy=node("div","abld-hero-copy");heroCopy.append(node("small","","BUSINESS PORTAL"),node("h2","",p.heading),node("p","",p.subheading));
        if(p.preset==="business"){
            const graph=node("div","abld-business-graph");graph.setAttribute("aria-hidden","true");
            graph.append(node("div","abld-business-line"));
            const bars=node("div","abld-business-bars");
            for(const height of [24,43,34,62,49,72,60,86]){const bar=node("i");bar.style.height=height+"%";bars.append(bar);}
            graph.append(bars);hero.append(graph);
            heroCopy.append(node("div","abld-service-label",p.serviceTitle));
            const service=node("div","abld-service-card");service.append(node("span","abld-service-icon","▤"),node("strong","",p.serviceText),node("span","abld-service-arrow","→"));
            heroCopy.append(service);
        }
        if(p.preset==="modern"){
            const showcase=node("div","abld-modern-showcase"),features=node("div","abld-modern-features");
            for(const [i,mark] of ["☁","✓","▥","◉"].entries()){const label=p["feature"+(i+1)];if(!label)continue;const item=node("div");item.append(node("span","abld-feature-icon",mark),node("span","",label));features.append(item);}
            const devices=node("div","abld-product-demo");devices.setAttribute("aria-hidden","true");
            for(const kind of ["phone","terminal","monitor"]){const d=node("div","abld-product-"+kind),screen=node("div","abld-product-screen");for(let i=0;i<12;i++)screen.append(node("i"));d.append(screen);devices.append(d);}
            showcase.append(features,devices);heroCopy.append(showcase);
        }
        hero.append(heroCopy);
        return {preview,hero,portal,logoNode};
    }
    function create({palette,company,onChange}){
        let key=null,state,settingsHost=null,message="Preview only. Save a personal draft when ready.",statusNode=null,epoch=0;
        const user=()=>{const u=window.frappe?.session?.user||window.frappe?.boot?.user?.name;return typeof u==="string"&&u&&u!=="Guest"?u:null;};
        const storageKey=()=>user()?"abenext:login-designer:v1:"+user():null;
        function refreshUser(){
            const next=storageKey();if(next===key&&state)return;
            key=next;epoch++;state=defaults("corporate",palette());message="Preview only. Changes remain a draft until published.";
            if(key)try{const data=JSON.parse(window.localStorage.getItem(key)||"null");if(data?.version===1){state=normalize(data.settings,palette());message="Personal draft loaded from this browser.";}}catch(_){message="Browser storage is unavailable or the saved draft could not be read.";}
        }
        refreshUser();
        function say(s){message=s;if(statusNode)statusNode.textContent=s;}
        function repaint(){onChange?.();}
        const canPublish=()=>user()==="Administrator"||[window.frappe?.user_roles,window.frappe?.boot?.user?.roles].some(roles=>Array.isArray(roles)&&roles.includes("System Manager"));
        let publishing=false;
        async function publishLive(restore=false){
            refreshUser();
            if(!canPublish()||publishing)return;
            const question=restore?"Restore the original public login on this site?":"Publish this design to the public login on this site? All users will see it. Uploaded images and branding text will become public.";
            if(!window.confirm(question))return;
            publishing=true;say(restore?"Restoring original login…":"Publishing login design…");
            try{
                const result=await window.frappe.call({method:"abenext_theme.login_design."+ (restore?"restore_default":"publish"),type:"POST",args:restore?{}:{settings:JSON.stringify(state)},freeze:true});
                if(result?.message?.published!==!restore)throw Error("Unexpected server response");
                say(restore?"Original public login restored.":"Design saved on this site. Verify actual login in an incognito window; a signed-in browser redirects to Desk.");
            }catch(_){say("Request failed or could not be confirmed. Check the server response and reload the public login before retrying.");}
            finally{publishing=false;}
        }
        function update(k,v){refreshUser();state=normalize({...state,[k]:v},palette());say("Unsaved preview changes. Changes remain a draft until published.");repaint();}
        function renderAgain(){if(settingsHost?.isConnected&&settingsHost.querySelector(".abld-settings"))renderSettings(settingsHost);}
        function applyPreset(id){
            refreshUser();
            const old=state, next=defaults(id,palette());state=normalize({...next,...(choices[id].accent?{}:{accent:old.accent,secondary:old.secondary}),photo:old.photo,customLogo:old.customLogo},palette());
            say("Preset selected. Customize it or save a personal draft.");renderAgain();repaint();
        }
        function save(){
            refreshUser();if(!key){say("Sign in before saving a draft.");return;}
            try{
                const data=JSON.stringify({version:1,settings:state});window.localStorage.setItem(key,data);
                if(window.localStorage.getItem(key)!==data)throw Error("Storage verification failed");
                say("Draft saved in this browser. Publishing is a separate action.");
            }catch(_){say("Draft could not be saved: browser storage is full or unavailable. Export the design instead.");}
        }
        function reset(){
            refreshUser();if(!window.confirm("Restore the original Corporate Split preview and remove your saved login draft in this browser?"))return;
            epoch++;state=defaults("corporate",palette());
            try{if(key)window.localStorage.removeItem(key);say("Default preview restored. Changes remain a draft until published.");}catch(_){say("Preview reset; saved browser storage could not be cleared.");}
            renderAgain();repaint();
        }
        function exportDesign(){
            refreshUser();
            const blob=new Blob([JSON.stringify({product:"ABE Login Designer",version:1,settings:state},null,2)],{type:"application/json"});
            const url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download="abenext-login-design.json";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
            say("Design exported with its uploaded image copies. No credentials are included.");
        }
        async function importDesign(file){
            refreshUser();const startKey=key,startEpoch=epoch;
            if(!file)return;
            try{
                if(file.size>3500000)throw Error("Settings file is too large.");
                const data=JSON.parse(await file.text());
                if(data?.product!=="ABE Login Designer"||data.version!==1||!data.settings||!own(choices,data.settings.preset))throw Error("Choose an ABE Login Designer export.");
                refreshUser();if(key!==startKey||epoch!==startEpoch)return;
                state=normalize(data.settings,palette());say("Design imported into preview. Save Draft to keep it.");renderAgain();repaint();
            }catch(e){say("Import failed: "+(e instanceof SyntaxError?"Invalid JSON":e.message));}
        }
        function upload(k,file){
            refreshUser();const startKey=key,startEpoch=epoch;
            readImage(file,k==="customLogo").then(data=>{
                refreshUser();if(key!==startKey||epoch!==startEpoch)return;
                update(k,data);
                if(k==="photo"&&!["image","both"].includes(state.mode))update("mode","both");
                renderAgain();
            }).catch(e=>{if(key===startKey&&epoch===startEpoch)say(e.message);});
        }
        function renderSettings(host){
            refreshUser();settingsHost=host;
            // Replace only our panel; the enclosing Studio owns the heading.
            host.querySelector(".abld-settings")?.remove();
            const panel=node("div","abld-settings");
            const presets=node("div","abld-presets");
            for(const [id,p] of Object.entries(choices)){
                const b=btn("",()=>applyPreset(id));
                b.className="abld-preset"+(state.preset===id?" selected":"");b.setAttribute("aria-pressed",String(state.preset===id));
                const thumb=node("span","abld-thumb");thumb.dataset.preset=id;thumb.dataset.position=p.position;thumb.dataset.card=p.card;
                thumb.append(node("span","abld-thumb-card"));
                b.append(thumb,node("strong","",p.name),node("small","",p.caption));presets.append(b);
            }
            panel.append(node("h3","","Ready-made designs"),presets,node("div","abts-divider"));
            function title(t){panel.append(node("h3","",t));}
            function field(k,label,kind,options){
                const wrap=node("label","abts-field"),head=node("span","abts-field-head");head.append(node("span","",label));wrap.append(head);
                let e;
                if(kind==="select"){
                    e=node("select","abts-input");
                    for(const [value,caption] of options){const o=node("option","",caption);o.value=value;e.append(o);}
                    e.value=state[k];e.addEventListener("change",()=>update(k,e.value));
                }else{
                    e=node("input",kind==="color"?"abts-color":kind==="text"?"abts-input":"");e.type=kind;
                    if(kind==="checkbox"){wrap.classList.add("abts-check");e.checked=state[k];e.addEventListener("change",()=>update(k,e.checked));}
                    else{
                        e.value=state[k];if(kind==="range"){
                            [e.min,e.max,e.step]=options.slice(0,3);
                            const v=node("span","abts-field-value",String(state[k])+(options[3]||""));head.append(v);
                            e.addEventListener("input",()=>{update(k,Number(e.value));v.textContent=state[k]+(options[3]||"");});
                        }else{
                            if(kind==="text")e.maxLength=options;
                            e.addEventListener("input",()=>update(k,e.value));
                        }
                    }
                }
                wrap.append(e);panel.append(wrap);
            }
            function uploadField(k,label){
                const wrap=node("label","abts-field");wrap.append(node("span","",label));
                const f=node("input","abld-file");f.type="file";f.accept="image/png,image/jpeg,image/webp";
                f.addEventListener("change",()=>{const file=f.files?.[0];f.value="";if(file)upload(k,file);});wrap.append(f);panel.append(wrap);
                if(state[k])panel.append(btn(k==="photo"?"Remove uploaded background":"Restore original site logo",()=>{update(k,"");renderAgain();}));
            }
            title("Layout & palette");
            field("position","Login box position","select",[["left","Left"],["center","Center"],["right","Right"]]);
            field("layout","Page layout","select",[["split","Corporate split"],["full","Full background"]]);
            field("accent","Primary / button color","color");field("secondary","Background gradient start","color");
            if(["business","modern"].includes(state.preset))field("highlight","Highlight color","color");
            panel.append(btn("Use Studio palette",()=>{state=normalize({...state,accent:palette().accent,secondary:palette().secondary},palette());say("Studio palette copied to the login preview.");renderAgain();repaint();}));
            title("Background & AI-style motion");
            field("mode","Background mode","select",[["ai","AI-style animation"],["image","Image"],["both","Image + animation"],["solid","Solid / gradient"]]);
            uploadField("photo","Upload background image");
            panel.append(node("small","abld-help",state.photo?"Your uploaded image is stored locally in the draft.":"Image presets use a sample illustration until you upload a real photo."));
            field("blur","Image blur","range",[0,14,1,"px"]);field("overlay","Dark overlay","range",[0,85,5,"%"]);
            field("effect","Animation","select",[["none","None"],["neural","Neural network"],["aurora","Aurora lights"],["waves","Liquid waves"],["particles","Floating particles"],["pixels","Pixel flow"]]);
            field("speed","Animation speed","range",[25,200,5,"%"]);field("intensity","Animation intensity","range",[0,100,5,"%"]);
            field("direction","Animation direction","select",[["normal","Forward"],["reverse","Reverse"]]);
            panel.append(node("small","abld-help","AI-style effects are built-in animations, not a connected AI image-generation service."));
            title("Login card & branding");
            field("card","Card style","select",[["light","White / light"],["dark","Dark"],["glass","Glass"]]);
            field("width","Card width","range",[280,480,10,"px"]);field("opacity","Card opacity","range",[70,100,5,"%"]);field("radius","Card corner radius","range",[0,32,2,"px"]);
            field("showLogo","Show logo on card","checkbox");field("showHeroLogo","Show logo in branding panel","checkbox");field("logoSize","Logo maximum width","range",[70,240,10,"px"]);
            uploadField("customLogo","Optional custom logo");
            title("Text & button");
            field("heading","Branding heading","text",90);field("subheading","Branding subtitle","text",180);field("footer","Footer text","text",100);field("buttonText","Login button label","text",32);field("buttonRadius","Button corner radius","range",[0,24,1,"px"]);
            if(state.preset==="business"){title("Business portal content");field("serviceTitle","Service section heading","text",70);field("serviceText","Service card text","text",90);}
            if(state.preset==="modern"){title("Product showcase features");for(let i=1;i<=4;i++)field("feature"+i,"Feature "+i,"text",60);}
            title("Keep your design");
            const importFile=node("input");importFile.type="file";importFile.accept=".json,application/json";importFile.hidden=true;
            importFile.addEventListener("change",()=>{const f=importFile.files?.[0];importFile.value="";importDesign(f);});
            const actions=node("div","abld-actions");actions.append(btn("Save Draft",save,true),btn("Restore Default",reset),btn("Import",()=>importFile.click()),btn("Export",exportDesign));
            statusNode=node("div","abts-note abld-status",message);statusNode.setAttribute("role","status");
            panel.append(actions,importFile);
            title("Site login");
            const live=node("div","abld-actions");
            if(canPublish())live.append(btn("Publish Login Design",()=>publishLive(false),true),btn("Restore Live Default",()=>publishLive(true)));
            else live.append(node("small","abld-help","Only Administrator or System Manager can publish."));
            live.append(btn("Open Login Page",()=>window.open("/login","_blank","noopener,noreferrer")),btn("Login Diagnostics",()=>window.open("/login?abenext_login_debug=1","_blank","noopener,noreferrer")));
            panel.append(live,statusNode,node("div","abld-help","Save Draft is personal. Publish changes this site's public login. Test in an incognito window. Bypass: /login?abenext_login_default=1"));

            host.append(panel);
        }
        function renderPreview(frame,device){
            refreshUser();
            const p=state,brand=window.frappe?.boot?.abenext_login_brand||{},fallback=company?.()||{};
            const name=fallback.name&&fallback.name!=="Company ERP"?fallback.name:(brand.name||"ERP");
            const original=safeURL(brand.logo)||safeURL(fallback.logo);
            const logo=p.customLogo||original;
            const {preview,hero,portal,logoNode}=buildDecor(p,logo,name,device);
            const zone=node("div","abld-zone"),card=node("div","abld-card");
            if(p.showLogo)card.append(logoNode());
            if(p.preset==="business")card.append(node("div","abld-portal-kicker","SECURE PORTAL"));
            card.append(node("h3","",p.preset==="business"?"Welcome Back":p.preset==="modern"?"Login Your Account":"Login to ERP"),node("p","abld-welcome",p.preset==="business"?"Sign in to continue to your ERP dashboard.":"Sign in to your workspace"));
            for(const [label,value] of [["Email or username","Email address"],["Password","••••••••"]]){
                const field=node("div","abld-preview-field"),input=node("div","abld-faux-input");
                const password=label==="Password";
                input.append(fieldIcon(password),node("span","abld-field-value",value));
                if(portal&&password)input.append(node("span","abld-password-show","Show"));
                field.append(node("span","",label),input);card.append(field);
            }
            card.append(node("span","abld-forgot","Forgot password?"),node("div","abld-signin",p.buttonText+(portal?"":" →")));
            if(p.footer)card.append(node("small","abld-footer",p.footer));
            zone.append(card);
            if(portal){const shell=node("div","abld-portal-shell");shell.append(hero,zone);preview.append(shell);}
            else preview.append(hero,zone);
            frame.append(preview,node("div","abld-preview-note",(p.mode==="image"||p.mode==="both")&&!p.photo?"Sample illustration · Upload your own background image · Preview only":"Preview only · Not a real login form"));
        }
        return {renderSettings,renderPreview,refreshUser};
    }
    function decorateNative(raw){
        if(window.location.pathname.replace(/\/+$/,"")!=="/login"||new URLSearchParams(window.location.search).get("abenext_login_default")==="1")return false;
        const native=document.querySelector("section.for-login");
        if(document.querySelector(".abld-live-root"))return true;
        if(!native)return decorateAbx(raw);
        const host=native.parentElement, parent=host.parentElement;
        // Accept only the native Frappe layout. Custom login templates stay intact.
        if(!parent||!host.querySelector(":scope > section.for-forgot")||!native.querySelector("form.form-login")||!native.querySelector(".page-card-head"))return false;
        const p=normalize(raw,{accent:"#a30d26",secondary:"#4a0b19"});
        const nativeLogo=native.querySelector(".page-card-head img.app-logo");
        const original=safeURL(nativeLogo?.getAttribute("src"));
        const name=nativeLogo?.alt||"ERP";
        const {preview,hero,portal}=buildDecor(p,p.customLogo||original,name,"desktop");
        const root=node("div","abld-live-root"),zone=node("div","abld-zone abld-native-zone");
        const footer=node("div","abld-footer",p.footer);footer.classList.add("abld-live-footer");
        const originalNext=host.nextSibling;
        const focused=host.contains(document.activeElement)?document.activeElement:null;
        const images=Array.from(host.querySelectorAll(".page-card-head img.app-logo")).map(img=>({img,src:img.getAttribute("src"),hidden:img.classList.contains("abld-live-logo-hidden")}));
        const primary=native.querySelector(".btn-login:not(.btn-ldap-login)");
        const originalLabel=primary?.textContent;
        try{
            root.append(preview);
            if(portal){const shell=node("div","abld-portal-shell");shell.append(hero,zone);preview.append(shell);}
            else preview.append(hero,zone);
            parent.insertBefore(root,host);
            // Move the native section container intact: all IDs, listeners, forms,
            // links, visibility classes and authentication routes are retained.
            zone.append(host);
            if(p.footer)zone.append(footer);
            host.classList.add("abld-native-sections");
            for(const {img} of images){
                if(p.customLogo){img.src=p.customLogo;}
                if(!p.showLogo)img.classList.add("abld-live-logo-hidden");
            }
            if(primary&&p.buttonText&&!primary.disabled)primary.textContent=p.buttonText;
            if(focused)focused.focus({preventScroll:true});
            return true;
        }catch(_){
            host.classList.remove("abld-native-sections");
            for(const {img,src,hidden} of images){if(src===null)img.removeAttribute("src");else img.setAttribute("src",src);img.classList.toggle("abld-live-logo-hidden",hidden);}
            if(primary)primary.textContent=originalLabel;
            parent.insertBefore(host,originalNext);
            root.remove();
            if(focused)focused.focus({preventScroll:true});
            return false;
        }
    }
    // Abenext website: preserve the existing card, panels and event handlers.
    function decorateAbx(raw){
        const card=document.querySelector("#abx-auth.abx-auth__card");
        const wrap=card?.parentElement;
        const story=wrap?.querySelector(":scope > .abx-auth__story");
        if(!card||!wrap?.classList.contains("abx-auth__wrap")||!story||!card.querySelector("#panel-login")||!card.querySelector('[data-panel="otp"]')||!card.querySelector('[data-panel="forgot"]'))return false;
        const p=normalize(raw,{accent:"#a30d26",secondary:"#4a0b19"});
        const original=safeURL(document.querySelector(".abx-auth-top__logo img")?.getAttribute("src"));
        const {preview,hero,portal,logoNode}=buildDecor(p,p.customLogo||original,"ERP","desktop");
        const root=node("div","abld-live-root abld-abx-root"),zone=node("div","abld-zone abld-native-zone");
        const next=card.nextSibling,focused=card.contains(document.activeElement)?document.activeElement:null;
        const wasHidden=story.hidden;
        const logo=p.showLogo?logoNode():null;
        const footer=p.footer?node("div","abld-footer abld-live-footer",p.footer):null;
        try{
            root.append(preview);
            if(portal){const shell=node("div","abld-portal-shell");shell.append(hero,zone);preview.append(shell);}
            else preview.append(hero,zone);
            wrap.insertBefore(root,card);
            if(logo)zone.append(logo);
            zone.append(card);
            if(footer)zone.append(footer);
            story.hidden=true;
            wrap.classList.add("abld-abx-wrap");
            if(focused)focused.focus({preventScroll:true});
            return true;
        }catch(_){
            wrap.insertBefore(card,next);
            story.hidden=wasHidden;
            wrap.classList.remove("abld-abx-wrap");
            root.remove();
            if(focused)focused.focus({preventScroll:true});
            return false;
        }
    }
    window.abenextLoginDesigner=Object.freeze({create,decorateNative});
})();