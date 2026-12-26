/* Local queues are scoped to a verified ERP profile, never trusted for auth. */
(function(){
"use strict";
const api="/api/method/abenext_theme.game_zone.";
const valid=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
const fragment=new URLSearchParams(location.hash.slice(1));
let owner=valid(fragment.get("profile"))?fragment.get("profile"):"guest", csrf="", onlineStats={}, busy=false, storageOK=true, linked=false, verifiedOwner=null;
const memory=new Map();
const root="abe-game-zone:v2:";
const key=(id,k)=>root+id+":"+k;
const themes=new Set(["water","abenext","amna","elastic","royal","emerald","titanium","channeltek","test","light","dark","automatic"]);
function normalTheme(value){const t=typeof value==="string"?value.trim().toLowerCase():"";return themes.has(t)?t:null;}
function deskTheme(){return normalTheme(get(key(owner,"desk-theme")));}
function get(k){if(memory.has(k))return memory.get(k);try{return localStorage.getItem(k);}catch(_){storageOK=false;return null;}}
function put(k,v){try{localStorage.setItem(k,v);memory.delete(k);}catch(_){storageOK=false;memory.set(k,v);}}
function del(k){memory.delete(k);try{localStorage.removeItem(k);}catch(_){storageOK=false;}}
const offlineKey=root+"trusted-offline-profile";
function rememberedOffline(){const v=get(offlineKey);return valid(v)?v:null;}
function standalone(){return navigator.standalone===true||window.matchMedia?.("(display-mode: standalone)")?.matches===true||window.matchMedia?.("(display-mode: window-controls-overlay)")?.matches===true;}
// The manifest launch URL never contains a user ID. Restore only an explicitly
// trusted local profile, only on an offline installed launch. Never authenticate
// from the remembered ID: server profile verification remains mandatory.
if(owner==="guest"&&!navigator.onLine&&standalone())owner=rememberedOffline()||"guest";
function rememberOfflineProfile(enabled){
 if(!enabled){try{localStorage.removeItem(offlineKey);memory.delete(offlineKey);emit();return true;}catch(_){storageOK=false;emit();return false;}}
 if(!navigator.onLine||!linked||verifiedOwner!==owner||!valid(owner))return false;
 try{localStorage.setItem(offlineKey,owner);memory.delete(offlineKey);emit();return true;}catch(_){storageOK=false;emit();return false;}
}
function entries(id){
 const prefix=key(id,"round:"),keys=new Set([...memory.keys()].filter(k=>k.startsWith(prefix)));
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix))keys.add(k);}}catch(_){storageOK=false;}
 return [...keys].flatMap(k=>{try{const v=JSON.parse(get(k));return v&&v.id&&v.game?[v]:[];}catch(_){return [];}});
}
function summary(id=owner){
 let result={};try{result=JSON.parse(get(key(id,"server"))||"{}")||{};}catch(_){}
 // Unsynced rounds are not yet included in the confirmed server snapshot.
 for(const row of entries(id)){const a=result[row.game]||(result[row.game]={played:0,seconds:0,wins:0,losses:0,best:null});
  a.level=Math.max(1,Number(a.level||1),Number(row.level||1));a.played++;a.seconds+=row.seconds;a.wins+=Number(row.outcome==="won");a.losses+=Number(row.outcome==="lost");
  if(row.game==="cards"){if(row.outcome==="won")a.best=a.best==null?row.score:Math.min(a.best,row.score);}
  else a.best=Math.max(a.best??0,row.score);
 }
 return result;
}
function displayName(){return owner==="guest"?"":((verifiedOwner===owner||!navigator.onLine)?(get(key(owner,"display-name"))||""):"");}
function emit(){window.dispatchEvent(new CustomEvent("abe-game-records",{detail:snapshot()}));}
function save(row,id){if(!row||!id)return;put(key(id,"round:"+row.id),JSON.stringify({...row,recorded_at:row.recorded_at||new Date().toISOString()}));emit();if(id===owner&&navigator.onLine)sync();}
function randomID(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");}
async function call(method,options={}){
 const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),15000);
 let res;try{res=await fetch(api+method,{credentials:"same-origin",cache:"no-store",signal:controller.signal,...options});}finally{window.clearTimeout(timer);}
 if(!res.ok){const err=Error("Server unavailable or login required");err.status=res.status;throw err;}
 const body=await res.json();if(body.exc||!Object.hasOwn(body,"message"))throw Error("Server rejected request");return body.message;
}
async function sync(){
 if(busy||!navigator.onLine)return;
 busy=true;emit();
 try{
  const p=await call("profile");
  if(!valid(p.profile)||typeof p.csrf!=="string")throw Error("Invalid profile");
  if(rememberedOffline()&&rememberedOffline()!==p.profile)del(offlineKey);
  if(owner!==p.profile){
   // Preserve pending results under the old account. The UI closes any active
   // round before changing profile. Guests are deliberately not imported.
   window.dispatchEvent(new CustomEvent("abe-game-profile-changing",{detail:{from:owner,to:p.profile}}));
   owner=p.profile;
  }
  // The name is returned by the authenticated ERP endpoint, not a URL parameter.
  verifiedOwner=owner;
  if(typeof p.display_name==="string"&&p.display_name.trim())put(key(owner,"display-name"),p.display_name.trim().slice(0,200));else del(key(owner,"display-name"));
  // A bookmark made after online setup keeps the same local profile offline.
  fragment.set("profile",owner);
  const desk=normalTheme(p.desk_theme);
  if(desk){put(key(owner,"desk-theme"),desk);fragment.set("theme",desk);}
  try{window.history.replaceState(null,"",location.pathname+location.search+"#"+fragment.toString());}catch(_){}
  linked=true;csrf=p.csrf;onlineStats=p.stats||{};put(key(owner,"server"),JSON.stringify(onlineStats));
  const target=owner;let batch=entries(target).slice(0,100);
  for(let attempts=0;batch.length&&attempts<5;attempts++){
   const body=new URLSearchParams({profile_id:target,rounds:JSON.stringify(batch)});
   const result=await call("sync",{method:"POST",headers:{"X-Frappe-CSRF-Token":csrf,"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body});
   if(!Array.isArray(result.ack)||!batch.every(row=>result.ack.includes(row.id)))throw Error("Sync not acknowledged");
   // Persist server snapshot before removing the acknowledged local records.
   // Retrying is safe because round IDs are idempotent on the server.
   onlineStats=result.stats||{};put(key(target,"server"),JSON.stringify(onlineStats));
   for(const id of result.ack)if(batch.some(row=>row.id===id))del(key(target,"round:"+id));
   batch=entries(target).slice(0,100);
  }
 }catch(err){if(err?.status===401||err?.status===403)del(offlineKey);linked=false;csrf="";verifiedOwner=null;}finally{busy=false;emit();}
}
async function leaderboard(game){if(!navigator.onLine)throw Error("Offline");return call("leaderboard?game="+encodeURIComponent(game));}
async function history(game="all",outcome="all",page=1){
 if(!navigator.onLine||!linked)throw Error("ERP connection required");
 const target=owner,p=await call("history?"+new URLSearchParams({game,outcome,page:String(page)}).toString());
 if(target!==owner||!linked||p?.profile!==target||p.game!==game||p.outcome!==outcome||p.page!==page||!Array.isArray(p.rows))throw Error("History profile changed");
 if(page===1&&game==="all"&&outcome==="all")put(key(target,"history"),JSON.stringify({saved_at:new Date().toISOString(),rows:p.rows.slice(0,25)}));
 return p;
}
function historyCache(){try{if(navigator.onLine&&!linked&&owner!=="guest")return null;return JSON.parse(get(key(owner,"history"))||"null");}catch(_){return null;}}
function pendingHistory(){
 if(navigator.onLine&&!linked&&owner!=="guest")return [];
 return entries(owner).map(r=>({id:r.id,game:r.game,score:r.score,seconds:r.seconds,level:r.level||1,outcome:r.outcome,recorded_at:r.recorded_at||null,mode:"pending"})).sort((a,b)=>String(b.recorded_at||"").localeCompare(String(a.recorded_at||"")));
}
function snapshot(){return {owner,displayName:displayName(),deskTheme:deskTheme(),linked,busy,storageOK,pending:entries(owner).length,offlineRemembered:!!rememberedOffline(),canRememberOffline:!!(navigator.onLine&&linked&&verifiedOwner===owner&&valid(owner)&&storageOK)};}
window.AbeGameRecords=Object.freeze({owner:()=>owner,summary,save,randomID,sync,leaderboard,history,historyCache,pendingHistory,snapshot,rememberOfflineProfile});
window.addEventListener("online",sync);
window.addEventListener("offline",emit);
window.addEventListener("storage",e=>{if(e.key?.startsWith(root))emit();});
window.addEventListener("focus",()=>{if(navigator.onLine)sync();});
window.setInterval(()=>{if(!document.hidden&&navigator.onLine&&(entries(owner).length||!linked))sync();},45000);
})();
