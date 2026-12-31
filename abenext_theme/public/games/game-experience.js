/* Premium portal controls and private user-scoped history; no network art. */
(function(){
"use strict";
const $=id=>document.getElementById(id),R=window.AbeGameRecords,valid=id=>/^[a-f0-9]{64}$/.test(id||"");
const names={snake:"Snake",hockey:"Air Hockey",pool:"8 Ball Pool",carrom:"Carrom",cricket:"Cricket",four:"Connect 4",paanch:"Pakki Paanch",car:"Car Racing",cards:"Card Match (Retired)",brick:"Brick Breaker",fruit:"Fruit Slice",bubble:"Bubble Shooter",galaxy:"Galaxy Blaster",tic:"Tic-Tac-Toe",ludo:"Ludo",chess:"Chess",snow:"Snow Adventure",ocean:"Ocean Adventure (Retired)",jungle:"Jungle Adventure (Retired)",runner:"Adventure Game (Legacy)",space:"Space Runner",fighter:"Arena Fighter",pinball:"Pinball",tiles:"2048",mines:"Mines"};
const descriptions={car:"Race through the city or challenge a friend.",hockey:"Quick reactions, icy tables and live rivals.",galaxy:"Pilot your ship and protect the galaxy.",chess:"Outthink the computer or a real opponent."};
const online=new Set(["car","hockey","tic","ludo","chess","pool","carrom","cricket","four","paanch"]),cards=Array.from(document.querySelectorAll("nav.premium-library .game-card"));
let feature="car",filter="all",historyPage=1,hasMore=false,historyBusy=false,historyTicket=0,historyOwner=null,historyLinked=false,historyReady=false,wasBusy=false,viewed=false;
const node=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=String(t);return n;};
function cardFor(id){return cards.find(b=>b.dataset.game===id);}
function showFeature(){
 $("featured-title").textContent=names[feature];$("featured-desc").textContent=descriptions[feature];
 for(const b of document.querySelectorAll("[data-feature-game]"))b.setAttribute("aria-pressed",String(b.dataset.featureGame===feature));
 const source=cardFor(feature)?.querySelector(".game-thumb"),canvas=$("featured-art"),c=canvas.getContext("2d");
 if(!c)return;
 c.fillStyle="#14263e";c.fillRect(0,0,canvas.width,canvas.height);
 if(source&&source.width&&source.height)c.drawImage(source,0,0,canvas.width,canvas.height);
}
function showLibrary(){
 const q=$("library-search").value.toLowerCase().trim();let count=0;
 for(const b of cards){
  const id=b.dataset.game,mode=online.has(id);
  const match=(filter==="all"||(filter==="online"?mode:!mode))&&(!q||(id+" "+b.textContent).toLowerCase().includes(q));
  b.hidden=!match;if(match)count++;
  const art=b.querySelector(".art");if(art)art.dataset.mode=mode?"SOLO + ONLINE":"SOLO";
 }
 for(const b of document.querySelectorAll("[data-library-filter]"))b.setAttribute("aria-pressed",String(b.dataset.libraryFilter===filter));
 $("library-count").textContent=count===0?"No games match your search.":count+" of "+cards.length+" games";
}
function overview(){
 const s=R.snapshot(),rows=Object.values(R.summary()),own=s.displayName||(s.owner==="guest"?"Local guest":s.linked?"ERP player":"Offline player");
 $("overview-player").textContent=own;
 $("overview-played").textContent=String(rows.reduce((n,r)=>n+Number(r.played||0),0));
 $("overview-wins").textContent=String(rows.reduce((n,r)=>n+Number(r.wins||0),0));
 const visible=!!s.linked&&navigator.onLine,count=visible?Number($("social-player-count").textContent||0):0,invites=visible?Number($("social-invite-count").textContent||0):0;
 $("overview-friends").textContent=visible?count+" available":"Offline";
 $("overview-invites").textContent=invites?invites+" pending invitation"+(invites===1?"":"s"):"No pending invitations";
 const xp=$("comp-xp").textContent,level=$("comp-level").textContent;
 $("overview-xp").textContent=visible&&level!=="—"?"Level "+level+" · "+xp:"Connect to ERP for XP";
}
function filters(){return {game:$("history-game").value||"all",outcome:$("history-outcome").value||"all"};}
function matches(r,f){return (f.game==="all"||r.game===f.game)&&(f.outcome==="all"||r.outcome===f.outcome);}
function duration(n){n=Math.max(0,Math.floor(Number(n)||0));return n>=3600?Math.floor(n/3600)+"h "+Math.floor(n%3600/60)+"m":Math.floor(n/60)+"m "+n%60+"s";}
function score(r){return String(Number(r.score)||0)+(r.game==="cards"?" moves":"");}
function result(r){return ({won:"Won",lost:"Lost",draw:"Draw",abandoned:"Abandoned"})[r.outcome]||"—";}
function pendingDate(value){if(!value)return "Local round";try{const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString():"Local round";}catch(_){return "Local round";}}
function renderPending(){
 const f=filters(),rows=R.pendingHistory().filter(r=>matches(r,f)),host=$("history-pending-rows");host.replaceChildren();$("history-pending").hidden=!rows.length;
 for(const r of rows.slice(0,25)){const item=node("div");item.className="history-pending-row";item.append(node("strong",names[r.game]||r.game),node("span",result(r)+" · "+score(r)+" · "+duration(r.seconds)),node("span",pendingDate(r.recorded_at)));host.append(item);}
 if(rows.length>25)host.append(node("p","Showing 25 of "+rows.length+" local pending rounds."));
}
function renderRows(rows){
 const host=$("history-rows");host.replaceChildren();
 for(const r of rows){const tr=node("tr"),mode=node("td",r.mode==="online"?"Online":"Solo"),out=node("td",result(r));out.dataset.outcome=r.outcome;if(r.opponent)mode.append(node("small",r.opponent));
  tr.append(node("td",r.recorded_at||"—"),node("td",names[r.game]||r.game),mode,out,node("td",score(r)),node("td",String(r.level||1)),node("td",duration(r.seconds)));host.append(tr);}
}
function pager(){const ok=historyLinked&&navigator.onLine&&!historyBusy;$("history-prev").disabled=!ok||historyPage<=1;$("history-next").disabled=!ok||!hasMore;$("history-page").textContent="Page "+historyPage;$("history-refresh").disabled=historyBusy;}
function showOffline(){
 const f=filters(),cache=R.historyCache(),rows=Array.isArray(cache?.rows)?cache.rows.filter(r=>matches(r,f)):[];
 historyPage=1;hasMore=false;renderRows(rows);renderPending();
 $("history-status").textContent=cache?(rows.length?"Offline cache · Most recent 25 synced rounds only.":"No matching rounds in the offline cache."):"No synced history cached. Local pending rounds appear above.";
 pager();
}
async function loadHistory(page=1){
 const s=R.snapshot();renderPending();const request=++historyTicket,f=filters();
 historyPage=page;hasMore=false;historyBusy=false;historyReady=true;
 if(!navigator.onLine){showOffline();return;}
 if(!s.linked||!valid(s.owner)){renderRows([]);$("history-status").textContent="Sign in to ERP to view your synced history.";pager();return;}
 historyBusy=true;renderRows([]);$("history-status").textContent="Loading your match history…";pager();
 try{
  const res=await R.history(f.game,f.outcome,page);
  if(request!==historyTicket||res.profile!==historyOwner)return;
  hasMore=res.has_more===true;renderRows(res.rows);$("history-status").textContent=res.rows.length?res.rows.length+" recorded rounds on this page.":"No matches for these filters.";
 }catch(e){if(request===historyTicket){renderRows([]);$("history-status").textContent="History unavailable. Reconnect or refresh after ERP sign-in.";}}
 finally{if(request===historyTicket){historyBusy=false;renderPending();pager();}}
}
function clearHistory(){
 historyTicket++;historyBusy=false;historyOwner=null;historyLinked=false;historyReady=false;historyPage=1;hasMore=false;
 renderRows([]);$("history-pending-rows").replaceChildren();$("history-pending").hidden=true;$("history-status").textContent="Sign in to ERP to view your synced history.";pager();
}
function account(){
 const s=R.snapshot(),changed=s.owner!==historyOwner,connected=!!s.linked&&navigator.onLine,linkedChanged=connected!==historyLinked,finished=wasBusy&&!s.busy;
 wasBusy=s.busy;
 if(changed){clearHistory();historyOwner=s.owner;}
 historyLinked=connected;overview();renderPending();
 if(!$("history-panel").hidden&&(viewed||historyReady)&&(changed||linkedChanged||finished&&!historyBusy&&historyPage===1))loadHistory(changed||linkedChanged?1:historyPage);
 else pager();
}
for(const b of document.querySelectorAll("[data-feature-game]"))b.addEventListener("click",()=>{if(Object.hasOwn(descriptions,b.dataset.featureGame)){feature=b.dataset.featureGame;showFeature();}});
$("featured-play").addEventListener("click",()=>cardFor(feature)?.click());
for(const b of document.querySelectorAll("[data-library-filter]"))b.addEventListener("click",()=>{filter=b.dataset.libraryFilter;showLibrary();});
$("library-search").addEventListener("input",showLibrary);
$("history-refresh").addEventListener("click",()=>{viewed=true;loadHistory(historyPage);});
$("history-prev").addEventListener("click",()=>{if(historyPage>1)loadHistory(historyPage-1);});
$("history-next").addEventListener("click",()=>{if(hasMore)loadHistory(historyPage+1);});
for(const id of ["history-game","history-outcome"])$(id).addEventListener("change",()=>{viewed=true;loadHistory(1);});
window.addEventListener("abe-game-records",account);window.addEventListener("abe-game-profile-changing",clearHistory);
window.addEventListener("abe-arcade-previews",showFeature);
window.addEventListener("abe-match-finished",()=>{if(!$("history-panel").hidden&&viewed&&historyPage===1&&!historyBusy)loadHistory(1);});
window.addEventListener("offline",()=>{historyTicket++;historyBusy=false;historyLinked=false;overview();if(viewed&&!$("history-panel").hidden)showOffline();});
window.addEventListener("online",()=>{account();if(viewed&&!$("history-panel").hidden&&!historyBusy)loadHistory(1);});
if(typeof MutationObserver!=="undefined"){const observer=new MutationObserver(overview);for(const id of ["social-player-count","social-invite-count","comp-level","comp-xp"])observer.observe($(id),{childList:true,characterData:true,subtree:true});}
window.addEventListener("abe-zone-section",e=>{
 if(e.detail?.section==="history-panel"){viewed=true;loadHistory(1);}
 else {historyTicket++;historyBusy=false;pager();}
});
viewed=!$("history-panel").hidden;
showFeature();showLibrary();account();
if(viewed&&!historyReady)loadHistory(1);
})();
