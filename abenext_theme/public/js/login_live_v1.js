/* Read only published design, on the native login route. Fail open. */
(function(){
    "use strict";
    if(location.pathname!=="/login"||new URLSearchParams(location.search).get("abenext_login_default")==="1")return;
    async function load(){
        try{
            const response=await fetch("/api/method/abenext_theme.login_design.public_design",{credentials:"same-origin",cache:"no-store",headers:{Accept:"application/json"}});
            if(!response.ok)return;
            const data=await response.json();
            if(data?.message?.settings)window.abenextLoginDesigner?.decorateNative(data.message.settings);
        }catch(_){/* Original login remains available. */}
    }
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load,{once:true});
    else load();
})();