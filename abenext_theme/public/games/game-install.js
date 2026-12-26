/* Installable arcade shell. No ERP routes, session data or API responses are cached. */
(function(){
"use strict";
const $=id=>document.getElementById(id),R=window.AbeGameRecords;
const dialog=$("install-dialog"),nativeButton=$("install-native"),remember=$("install-remember");
const mode=window.matchMedia?.("(display-mode: standalone)"),overlayMode=window.matchMedia?.("(display-mode: window-controls-overlay)");
let deferred=null,installed=false,prompting=false;
const standalone=()=>navigator.standalone===true||!!mode?.matches||!!overlayMode?.matches;
function guidance(){
 if(standalone()||installed)return "Game Zone is installed on this device. Open it from your app icon, desktop menu or Dock.";
 if(!window.isSecureContext)return "Installation needs a secure HTTPS connection. Open the HTTPS version of this site first.";
 if(deferred)return "Install Game Zone in its own window. The browser will ask you to confirm.";
 const ua=navigator.userAgent||"",appleTouch=/iPhone|iPad|iPod/.test(ua)||(/Mac/.test(navigator.platform||"")&&(navigator.maxTouchPoints||0)>1);
 if(appleTouch)return "On iPhone or iPad: open in Safari, tap Share, choose Add to Home Screen, enable Open as Web App if offered, then tap Add.";
 if(/Android/.test(ua))return "On Android: open in Chrome or a supported browser, open the ⋮ menu and choose Install app or Add to Home screen.";
 if(/Mac/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Chromium|Edg|CriOS|FxiOS/.test(ua))return "On Mac Safari: choose Share or File → Add to Dock, then click Add. You can also use Chrome or Edge.";
 return "On Windows or Mac: in Chrome or Edge, use the install icon in the address bar or the browser menu's Install app option. If unavailable, try a supported browser or check whether Game Zone is already installed.";
}
function render(){
 const app=standalone()||installed,s=R.snapshot();
 $("install-app-label").textContent=app?"App Settings":"Install App";
 $("install-overview").textContent=app?"App Settings":"Install App";
 $("install-title").textContent=app?"Game Zone App Settings":"Install Abenext Game Zone";
 $("install-guidance").textContent=guidance();
 nativeButton.hidden=app||!deferred;
 nativeButton.disabled=prompting||!navigator.onLine;
 remember.checked=s.offlineRemembered;
 remember.disabled=!s.canRememberOffline&&!s.offlineRemembered;
 $("install-account-status").textContent=s.linked?"Connected to ERP: "+(s.displayName||"ERP player"):s.busy?"Checking ERP session…":!navigator.onLine?"Offline. Scores sync with the same ERP account when connected.":"Sign in to this ERP site to save scores and use multiplayer.";
 $("install-signin").hidden=s.linked||s.busy||!navigator.onLine;
 $("install-offline-status").textContent=$("offline-ready").textContent;
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;render();});
window.addEventListener("appinstalled",()=>{installed=true;deferred=null;$("install-feedback").textContent="Installed. Open Game Zone using its new app icon.";render();});
function open(){render();$("install-feedback").textContent="";if(!dialog.open){if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");}}
$("install-app").addEventListener("click",open);$("install-overview").addEventListener("click",open);
$("install-close").addEventListener("click",()=>{if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");});
nativeButton.addEventListener("click",async()=>{
 if(!deferred||prompting||!navigator.onLine)return;
 const event=deferred;deferred=null;prompting=true;render();
 try{
  const result=await event.prompt();
  const choice=result?.outcome?result:await event.userChoice;
  $("install-feedback").textContent=installed?"Installed. Open Game Zone using its new app icon.":choice?.outcome==="accepted"?"Installation accepted. Check your app list or desktop.":"Installation cancelled. You can try again from your browser's install menu.";
 }catch(_){$("install-feedback").textContent="The browser could not open the install prompt. Use its install menu instead.";}
 finally{prompting=false;render();}
});
remember.addEventListener("change",()=>{
 const enabled=remember.checked,ok=R.rememberOfflineProfile(enabled);
 $("install-feedback").textContent=ok?(enabled?"Offline profile saved for future installed launches on this device.":"Saved offline profile cleared for future launches. Existing game records remain intact."):"Could not save this preference. Sign in and allow browser storage first.";
 render();
});
for(const event of ["online","offline","abe-game-records","abe-game-offline-ready"])window.addEventListener(event,render);
mode?.addEventListener?.("change",render);overlayMode?.addEventListener?.("change",render);
render();
})();
