/* Same-site opt-in presence, direct challenges, and verified online XP. */
(function(){
"use strict";
const $=id=>document.getElementById(id),R=window.AbeGameRecords;
const api="/api/method/abenext_theme.game_social.",profileAPI="/api/method/abenext_theme.game_zone.profile";
const names={tic:"Tic-Tac-Toe",ludo:"Ludo",chess:"Chess",car:"Car Racing",hockey:"Air Hockey",pool:"8 Ball Pool",carrom:"Carrom",cricket:"Cricket",four:"Connect 4",paanch:"Pakki Paanch"};
const validProfile=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const validInvite=s=>typeof s==="string"&&/^[A-F0-9]{24}$/.test(s);
const validRoom=s=>typeof s==="string"&&/^[A-F0-9]{12}$/.test(s);
let owner=null,csrf="",epoch=0,want=false,busy=false,rankBusy=false,rankTicket=0,data=null,rankData=null,heartbeat=0,disposed=false;
function linked(){const s=R.snapshot();return navigator.onLine&&s.linked&&validProfile(s.owner)&&s.owner===owner;}
function lobby(){return !document.hidden&&$("arena").hidden&&$("room-match").hidden;}
function msg(s){if($("social-status").textContent!==s)$("social-status").textContent=s;}
function el(tag,text,cls){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
function button(label,handler,kind="quiet"){const n=el("button",label,kind);n.type="button";n.disabled=!linked()||busy;n.addEventListener("click",handler);return n;}
function initials(s){return String(s||"Player").trim().split(/\s+/).slice(0,2).map(x=>x.slice(0,1)).join("").toUpperCase()||"P";}
function row(label,detail){const wrapper=el("div",undefined,"social-row"),avatar=el("div",initials(label),"social-avatar"),info=el("div",undefined,"social-row-info"),actions=el("div",undefined,"social-row-actions");avatar.setAttribute("aria-hidden","true");info.append(el("strong",label),el("small",detail));wrapper.append(avatar,info,actions);return {wrapper,actions};}
async function request(url,params={},post=false){
 if(!navigator.onLine)throw Error("Offline. Reconnect to use online features.");
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const body=new URLSearchParams(params),opts={credentials:"same-origin",cache:"no-store",signal:controller.signal};
  if(post){opts.method="POST";opts.headers={"X-Frappe-CSRF-Token":csrf,"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"};opts.body=body;}
  else if(body.toString())url+="?"+body.toString();
  const res=await fetch(url,opts),j=await res.json();
  if(!res.ok||j.exc||!Object.hasOwn(j,"message")){
   let error="Online request failed. Check your ERP login.";
   if(j._server_messages){try{const a=JSON.parse(j._server_messages),m=JSON.parse(a[0]).message;if(typeof m==="string")error=m.replace(/<[^>]*>/g,"").slice(0,180);}catch(_){}}
   if(res.status===401||res.status===403){csrf="";error="Sign in with the correct ERP user.";}
   throw Error(error);
  }
  return j.message;
 }finally{clearTimeout(timer);}
}
async function auth(mark){
 if(!linked()||mark!==epoch)throw Error("ERP login required.");
 if(csrf)return;
 const p=await request(profileAPI);
 if(mark!==epoch||!linked()||p.profile!==owner||typeof p.csrf!=="string")throw Error("ERP account changed.");
 csrf=p.csrf;
}
function verify(result,mark){
 return mark===epoch&&linked()&&result?.profile===owner;
}
function controls(){
 const ok=linked();
 $("social-toggle").disabled=!ok||busy||(!lobby()&&!want&&!data?.available);
 $("social-toggle").setAttribute("aria-pressed",String(!!data?.available));
 $("social-toggle").textContent=data?.available||want?"Go unavailable":"Go available";
 $("social-refresh").disabled=!ok||busy;
 $("social-game").disabled=!ok||busy;
 $("comp-refresh").disabled=!ok||rankBusy;
}
function renderSocial(){
 controls();
 const players=$("social-players"),invites=$("social-invites");players.replaceChildren();invites.replaceChildren();
 const list=linked()&&data?.available?data.players.filter(p=>validProfile(p.id)&&p.id!==owner):[];
 const requests=linked()&&data?data.challenges.filter(q=>validInvite(q.id)&&Object.hasOwn(names,q.game)):[];
 $("social-player-count").textContent=String(list.length);
 $("social-invite-count").textContent=String(requests.filter(q=>q.status==="Pending"&&q.direction==="incoming").length);
 if(!list.length)players.append(el("p",data?.available?"No other available players yet.":"Turn on availability to see other players."));
 for(const p of list){
  const r=row(p.name,"Available in Game Zone");
  r.actions.append(button("Challenge",()=>send(p.id),"primary"));players.append(r.wrapper);
 }
 if(!requests.length)invites.append(el("p","No recent challenges."));
 for(const q of requests){
  const direction=q.direction==="incoming"?"From":"To";
  const r=row(q.player||"Player",direction+" · "+names[q.game]+" · "+q.status);
  if(q.status==="Pending"&&q.direction==="incoming"){
   r.actions.append(button("Accept",()=>respond(q.id,"accept"),"primary"),button("Decline",()=>respond(q.id,"decline")));
  }else if(q.status==="Pending"&&q.direction==="outgoing")r.actions.append(button("Cancel",()=>respond(q.id,"cancel")));
  else if(q.status==="Accepted"&&validRoom(q.room))r.actions.append(button("Open match",()=>openMatch(q.room),"primary"));
  invites.append(r.wrapper);
 }
}
function installSnapshot(result,mark){
 if(!verify(result,mark)||!Array.isArray(result.players)||!Array.isArray(result.challenges))return false;
 data=result;renderSocial();return true;
}
function schedule(){
 clearTimeout(heartbeat);heartbeat=0;
 if(!disposed&&linked())heartbeat=setTimeout(pulse,25000);
}
async function snapshot(quiet=false){
 if(busy||!linked()||!lobby())return;
 const mark=epoch;busy=true;controls();
 if(!quiet)msg("Refreshing players and challenges…");
 try{
  const result=await request(api+"snapshot");
  if(installSnapshot(result,mark))msg(result.available?"Available for challenges.":"You are unavailable. Turn on availability to appear in the player list.");
 }catch(e){if(mark===epoch){data=null;msg(e.message);}}
 finally{if(mark===epoch){busy=false;renderSocial();schedule();}}
}
async function setAvailable(value,quiet=false){
 if(busy||!linked()||value&&!lobby())return;
 const mark=epoch;busy=true;controls();
 if(!quiet)msg(value?"Going available…":"Going unavailable…");
 try{
  await auth(mark);
  const result=await request(api+"availability",{profile_id:owner,available:value?"1":"0"},true);
  if(installSnapshot(result,mark)){want=value;msg(value?"Available for challenges. Stay in the lobby to remain visible.":"You are unavailable. Your name will not appear in the player list.");}
 }catch(e){if(mark===epoch){csrf="";data=null;want=false;msg(e.message);}}
 finally{if(mark===epoch){busy=false;renderSocial();schedule();}}
}
function pulse(){
 if(disposed)return;
 if(linked()&&lobby()&&!busy){if(want)setAvailable(true,true);else snapshot(true);}
 schedule();
}
async function send(target){
 if(!linked()||busy||!data?.available||!validProfile(target))return;
 const game=$("social-game").value;if(!Object.hasOwn(names,game))return;
 const mark=epoch;busy=true;renderSocial();msg("Sending challenge…");
 try{await auth(mark);const result=await request(api+"challenge",{profile_id:owner,target,game},true);if(installSnapshot(result,mark))msg("Challenge sent. Wait for the player to accept.");}
 catch(e){if(mark===epoch)msg(e.message);}
 finally{if(mark===epoch){busy=false;renderSocial();schedule();}}
}
async function respond(id,decision){
 if(!linked()||busy||!validInvite(id))return;
 const mark=epoch;busy=true;renderSocial();msg("Updating challenge…");
 try{
  await auth(mark);const result=await request(api+"respond",{profile_id:owner,challenge_id:id,decision},true);
  if(!verify(result,mark)||!result.challenge||result.challenge.id!==id)return;
  if(data)data={...data,challenges:data.challenges.map(q=>q.id===id?result.challenge:q)};
  msg(decision==="accept"?"Challenge accepted. Open match when you are ready.":decision==="decline"?"Challenge declined.":"Challenge cancelled.");
 }catch(e){if(mark===epoch)msg(e.message);}
 finally{if(mark===epoch){busy=false;renderSocial();schedule();}}
}
async function openMatch(code){
 if(!linked()||busy||!validRoom(code))return;
 const mark=epoch;busy=true;renderSocial();
 try{const opened=await window.AbeRoomLobby.open(code);if(mark===epoch&&!opened)msg("Return from your current game or lobby match, then try Open match again.");}
 catch(e){if(mark===epoch)msg(e.message||"Unable to open match.");}
 finally{if(mark===epoch){busy=false;renderSocial();schedule();}}
}
function renderRank(){
 controls();const p=rankData?.progress;
 $("comp-level").textContent=p?String(p.level):"—";$("comp-xp").textContent=p?Number(p.xp).toLocaleString()+" XP":"— XP";
 $("comp-progress").max=p?Number(p.next_level):250;$("comp-progress").value=p?Number(p.progress):0;
 $("comp-next").textContent=p?(p.next_level-p.progress)+" XP to next level":"Sign in to load";
 $("comp-wins").textContent=p?String(p.wins):"—";$("comp-played").textContent=p?String(p.played):"—";
 const badges=$("comp-badges"),rows=$("comp-rankings");badges.replaceChildren();rows.replaceChildren();
 if(!p)badges.append(el("p","Connect to ERP to view your achievements."));
 else for(const b of p.badges){const n=el("div",undefined,"comp-badge");n.dataset.unlocked=String(!!b.unlocked);n.append(el("strong",b.name),el("small",b.unlocked?"Unlocked":"Locked"));badges.append(n);}
 for(const r of rankData?.rankings||[]){const tr=el("tr");if(r.player==="You")tr.dataset.self="true";for(const v of [r.rank,r.player,r.played,r.wins,r.draws,r.xp])tr.append(el("td",v));rows.append(tr);}
}
async function loadRank(){
 if(!linked())return;
 const mark=epoch,ticket=++rankTicket,period=$("comp-period").value,game=$("comp-game").value;rankBusy=true;controls();$("comp-status").textContent="Loading online rankings…";
 try{
  const result=await request(api+"competition",{period,game});
  if(ticket!==rankTicket||!verify(result,mark)||result.period!==period||result.game!==game||!Array.isArray(result.rankings)||!Array.isArray(result.progress?.badges))return;
  rankData=result;$("comp-status").textContent=result.rankings.length?"Ranked by online XP for this period.":"No completed online matches in this period.";renderRank();
 }catch(e){if(ticket===rankTicket&&mark===epoch){rankData=null;$("comp-status").textContent=e.message;renderRank();}}
 finally{if(ticket===rankTicket&&mark===epoch){rankBusy=false;controls();}}
}
function clear(){
 epoch++;rankTicket++;clearTimeout(heartbeat);heartbeat=0;owner=null;csrf="";want=false;busy=false;rankBusy=false;data=null;rankData=null;renderSocial();renderRank();msg(navigator.onLine?"Sign in to ERP to discover available players.":"Offline. Online challenges are unavailable.");$("comp-status").textContent="Connect to ERP to view rankings.";
}
function account(){
 const s=R.snapshot();
 if(!navigator.onLine||!s.linked||!validProfile(s.owner)){
  if(owner)clear();else controls();return;
 }
 if(owner===s.owner){controls();return;}
 clear();owner=s.owner;controls();snapshot();loadRank();schedule();
}
$("social-toggle").addEventListener("click",()=>setAvailable(!(data?.available||want)));
$("social-refresh").addEventListener("click",()=>want?setAvailable(true):snapshot());
$("comp-refresh").addEventListener("click",loadRank);$("comp-period").addEventListener("change",loadRank);$("comp-game").addEventListener("change",loadRank);
window.addEventListener("abe-game-profile-changing",clear);
window.addEventListener("abe-game-records",account);
window.addEventListener("abe-match-finished",loadRank);
window.addEventListener("abe-zone-section",e=>{if(e.detail?.section==="competition-panel"&&!rankBusy)loadRank();else if(e.detail?.section==="online-lobby"&&!busy)pulse();});
window.addEventListener("offline",clear);
window.addEventListener("online",()=>{account();schedule();});
document.addEventListener("visibilitychange",()=>{if(document.hidden){clearTimeout(heartbeat);heartbeat=0;}else{account();pulse();}});
window.addEventListener("pagehide",()=>{disposed=true;clearTimeout(heartbeat);heartbeat=0;});
window.addEventListener("pageshow",()=>{disposed=false;account();schedule();});
renderSocial();renderRank();account();
})();
