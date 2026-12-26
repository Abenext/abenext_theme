/* Keep designer assets out of the initial Desk load. */
(function(){
    let assetsPromise=null;
    const base="/assets/abenext_theme/";
    function loadAsset(tag,url){
        return new Promise((resolve,reject)=>{
            const el=document.createElement(tag);
            if(tag==="link"){el.rel="stylesheet";el.href=url;}
            else{el.src=url;el.async=true;}
            el.onload=()=>resolve();
            el.onerror=()=>{el.remove();reject(new Error("Could not load "+url));};
            document.head.append(el);
        });
    }
    let cssPromise=null,jsPromise=null;
    function loadDesigner(){
        if(!cssPromise)cssPromise=loadAsset("link",base+"css/themes/login-designer-v4.css").catch(e=>{cssPromise=null;throw e;});
        if(!jsPromise)jsPromise=window.abenextLoginDesigner?Promise.resolve():loadAsset("script",base+"js/login_designer_v6.js").then(()=>{
            if(!window.abenextLoginDesigner)throw Error("Login Designer did not initialize");
        }).catch(e=>{jsPromise=null;throw e;});
        if(!assetsPromise)assetsPromise=Promise.all([cssPromise,jsPromise]).catch(e=>{assetsPromise=null;throw e;});
        return assetsPromise;
    }
    function showStudio(wrapper){
        const host=wrapper.abtsHost;
        if(!host)return;
        if(wrapper.abtsMounted){window.abenextThemeStudio?.refresh(host);return;}
        if(wrapper.abtsLoading)return;
        wrapper.abtsLoading=true;
        const loading=document.createElement("p");loading.className="text-muted";loading.textContent=__("Loading Theme Studio...");
        host.replaceChildren(loading);
        loadDesigner().then(()=>{
            if(!window.abenextThemeStudio)throw Error("Theme Studio runtime missing");
            window.abenextThemeStudio.mount(host);
            wrapper.abtsMounted=true;
        }).catch(error=>{
            console.error("ABE Theme Studio loading failed",error);
            loading.textContent=__("Theme Studio assets could not load. Please retry.");
            const retry=document.createElement("button");retry.type="button";retry.className="btn btn-default";retry.textContent=__("Retry");
            retry.addEventListener("click",()=>showStudio(wrapper));
            host.replaceChildren(loading,retry);
        }).finally(()=>{wrapper.abtsLoading=false;});
    }
    frappe.pages["theme-studio"].on_page_load=function(wrapper){
        const page=frappe.ui.make_app_page({parent:wrapper,title:__("ABE Theme Studio"),single_column:true});
        wrapper.abtsHost=page.main[0];showStudio(wrapper);
    };
    frappe.pages["theme-studio"].on_page_show=showStudio;
})();
