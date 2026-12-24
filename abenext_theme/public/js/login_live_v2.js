/* Apply saved appearance only; do not handle authentication. */
(function(){
    "use strict";
    const q=new URLSearchParams(location.search);
    if(location.pathname.replace(/\/+$/,"")!=="/login"||q.get("abenext_login_default")==="1")return;
    const debug=q.get("abenext_login_debug")==="1";
    let banner;
    function status(code,message){
        document.documentElement.dataset.abeLoginStatus=code;
        if(!debug)return;
        if(!banner){banner=document.createElement("div");banner.className="abld-login-diagnostic";banner.setAttribute("role","status");document.body.prepend(banner);}
        banner.textContent="ABE Login: "+message;
    }
    async function load(){
        status("loading","Checking published design...");
        try{
            const response=await fetch("/api/method/abenext_theme.login_design.public_design",{credentials:"same-origin",cache:"no-store",headers:{Accept:"application/json"}});
            if(!response.ok){status("api-error","Design API returned HTTP "+response.status+". Original login retained.");return;}
            const data=await response.json(),p=data?.message?.settings;
            if(!p){status("not-published","No valid published design is saved on this site.");return;}
            if(typeof window.abenextLoginDesigner?.decorateNative!=="function"){status("missing-asset","Designer script is missing. Check the asset build.");return;}
            let applied=window.abenextLoginDesigner.decorateNative(p);
            if(!applied){
                if(document.readyState!=="complete")await new Promise(resolve=>window.addEventListener("load",resolve,{once:true}));
                await new Promise(resolve=>window.setTimeout(resolve,250));
                applied=window.abenextLoginDesigner.decorateNative(p);
            }
            status(applied?"applied":"unsupported-template",applied?"Published "+p.preset+" design applied.":"Design saved, but this login template is not recognized. Original login retained.");
        }catch(error){
            console.warn("ABE Login appearance unavailable",error);
            status("load-error","Design could not be loaded. Original login retained.");
        }
    }
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load,{once:true});
    else load();
})();