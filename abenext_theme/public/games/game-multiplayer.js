/* Authenticated same-site board-game rooms, recovery and live turn polling. */
(function(){
"use strict";
const $=id=>document.getElementById(id),N=window.AbeNewGames,S=window.AbeGameStyles,R=window.AbeGameRecords;
const api="/api/method/abenext_theme.game_rooms.",profileApi="/api/method/abenext_theme.game_zone.profile";
const names={tic:"Tic-Tac-Toe",ludo:"Ludo",chess:"Chess"};
let current=null,csrf="",owner=null,epoch=0,timer=0,busy=false,polling=false,finalized=null,selected=null,rooms=[],listedProfile=null,listBusy=false,listRequest=0;
const canvas=$("room-board"),ctx=canvas.getContext("2d");
const live=()=>!!current&&["Waiting","Playing"].includes(current.status);
const turn=()=>!!current&&current.status==="Playing"&&current.board.turn===current.seat;
const validCode=s=>/^[A-F0-9]{12}$/.test(s);
const validProfile=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
function say(s){$("room-status").textContent=s;$("room-live-status").textContent=s;}
function cancelPoll(){if(timer)clearTimeout(timer);timer=0;}
function schedule(){cancelPoll();if(live()&&!document.hidden&&navigator.onLine)timer=setTimeout(refresh,2000);}
async function request(url,params={},post=false){
 if(!navigator.onLine)throw Error("You are offline. Reconnect to play with a friend.");
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),10000);
 try{
  const data=new URLSearchParams(params),opts={credentials:"same-origin",cache:"no-store",signal:ctl.signal};
  if(post){opts.method="POST";opts.headers={"X-Frappe-CSRF-Token":csrf,"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"};opts.body=data;}
  else if(data.toString())url+="?"+data.toString();
  const res=await fetch(url,opts),body=await res.json();
  if(!res.ok||body.exc||!Object.hasOwn(body,"message")){
   let message="Request failed. Check your ERP session or room code.";
   if(res.status===401||res.status===403)message="Sign in to ERP with the correct user.";
   else if(body._server_messages){try{const raw=JSON.parse(body._server_messages),msg=JSON.parse(raw[0]).message;if(typeof msg==="string")message=msg.replace(/<[^>]*>/g,"").slice(0,180);}catch(_){}}
   throw Error(message);
  }return body.message;
 }finally{clearTimeout(timeout);}
}
async function authenticate(mark){
 const p=await request(profileApi);
 if(mark!==epoch)return false;
 if(!validProfile(p.profile)||typeof p.csrf!=="string")throw Error("ERP login required.");
 if(current&&owner&&p.profile!==owner){reset();clearRooms();say("ERP account changed. Resume a room under your own user.");return false;}
 csrf=p.csrf;owner=p.profile;return true;
}
function skinKey(){return "abe-game-zone:online-style:"+owner+":"+current?.game;}
function styleValue(){if(!current)return "classic";try{return S.normal(current.game,localStorage.getItem(skinKey()));}catch(_){return "classic";}}
function setupStyle(){
 const el=$("room-style");if(!current)return;
 const key=owner+":"+current.game;
 if(el.dataset.roomStyle!==key){el.replaceChildren();for(const [value,label] of S.options(current.game)){const o=document.createElement("option");o.value=value;o.textContent=label;el.append(o);}el.dataset.roomStyle=key;el.value=styleValue();}
}
function controls(){
 const active=live(),yourTurn=turn();
 $("room-create").disabled=busy||active||!navigator.onLine;
 $("room-join").disabled=busy||active||!navigator.onLine;
 $("room-resume").disabled=busy||active||!navigator.onLine||!$("room-list").value;
 $("room-refresh").disabled=listBusy||!navigator.onLine;
 $("room-copy").disabled=!current;
 $("room-leave").disabled=busy||!current||!navigator.onLine;
 $("room-detach").disabled=busy||!current;
 $("room-promotion-label").hidden=current?.game!=="chess";
 $("room-promotion").disabled=busy||!yourTurn||!navigator.onLine;
 $("room-actions").replaceChildren();
 if(!yourTurn||busy||!navigator.onLine||current.game!=="ludo")return;
 const b=current.board,actions=b.phase==="roll"?[{type:"roll",label:"Roll dice"}]:N.ludoValid(b).map(i=>({type:"move",index:i,label:"Token "+(i+1)}));
 for(const a of actions){const button=document.createElement("button");button.type="button";button.className="quiet";button.textContent=a.label;button.addEventListener("click",()=>play({type:a.type,index:a.index}));$("room-actions").append(button);}
}
function paintBoard(){
 if(!current)return;
 ctx.save();try{ctx.setTransform(canvas.width/720,0,0,canvas.height/480,0,0);N.drawOnline(current.game,ctx,current.board,current.seat,selected,S.normal(current.game,$("room-style").value));}finally{ctx.restore();}
}
function paint(){
 if(!current){$("room-match").hidden=true;controls();return;}
 const b=current.board;
 $("room-match").hidden=false;$("room-code").textContent=current.code;
 $("room-code-input").value=current.code;$("room-title").textContent=names[current.game]+" • "+(current.opponent||"Waiting for friend");
 const seat=current.game==="tic"?(current.seat===1?"X":"O"):current.game==="chess"?(current.seat===1?"White":"Black"):(current.seat===1?"Blue":"Red");
 $("room-seat").textContent=(current.you||"You")+" • "+seat;
 setupStyle();paintBoard();
 if(!navigator.onLine)say("Offline. Reconnect to resume your match.");
 else if(current.status==="Waiting")say("Waiting for another ERP user. Share this room code.");
 else if(current.status==="Playing")say((turn()?"Your turn. ":"Opponent's turn. ")+(turn()?(current.game==="ludo"?b.message:current.game==="chess"?"Select a piece and highlighted square.":"Choose an empty square."):"The board refreshes automatically.")+(b.last_move?" Last move: "+b.last_move+".":""));
 else if(current.status==="Finished"){
  say((b.winner===0?"Draw!":b.winner===current.seat?"You won!":"Opponent won.")+(b.reason?" ("+b.reason+")":""));
  if(finalized!==current.code){finalized=current.code;R.sync();rooms=rooms.filter(r=>r.code!==current.code);renderRooms();}
 }else say("Room "+current.status.toLowerCase()+". Create or join another room.");
 controls();
}
function accept(result){
 if(!result||!Object.hasOwn(names,result.game)||!result.board||!Number.isInteger(result.revision)||!validCode(result.code)||result.profile!==owner)throw Error("Room response does not match your ERP account.");
 if(current&&result.code===current.code&&result.revision<current.revision)return;
 if(!current||current.code!==result.code||current.revision!==result.revision||result.status!=="Playing")selected=null;
 current=result;paint();schedule();
}
function renderRooms(){
 const sel=$("room-list"),old=sel.value;sel.replaceChildren();
 const empty=document.createElement("option");empty.value="";empty.textContent=rooms.length?"Choose an active room":"No active rooms";sel.append(empty);
 for(const room of rooms){const o=document.createElement("option");o.value=room.code;o.textContent=(names[room.game]||room.game)+" · "+(room.opponent||"Waiting")+" · "+(room.your_turn?"Your turn":room.status)+" · "+room.code;sel.append(o);}
 sel.value=rooms.some(r=>r.code===old)?old:rooms.length===1?rooms[0].code:"";
 $("room-list-count").textContent=rooms.length?"("+rooms.length+")":"";
 controls();
}
function clearRooms(){listRequest++;listBusy=false;listedProfile=null;rooms=[];renderRooms();$("room-list-status").textContent="Sign in to view your active matches.";}
async function refreshRooms(quiet=false){
 if(listBusy||!navigator.onLine)return;
 const ticket=++listRequest;listBusy=true;controls();
 if(!quiet)$("room-list-status").textContent="Loading active matches…";
 try{
  const data=await request(api+"my_rooms");
  if(ticket!==listRequest)return;
  if(!validProfile(data?.profile)||!Array.isArray(data.rooms)||(R.snapshot().linked&&R.owner()!==data.profile)||(owner&&data.profile!==owner))throw Error("ERP account changed.");
  listedProfile=data.profile;rooms=data.rooms.filter(r=>Object.hasOwn(names,r.game)&&validCode(r.code));
  renderRooms();$("room-list-status").textContent=rooms.length?"Select a match to resume. Only your own active rooms are listed.":"No active matches. Create a new room or join a friend.";
 }catch(e){if(ticket===listRequest){rooms=[];listedProfile=null;renderRooms();$("room-list-status").textContent=e.message||"Unable to load rooms.";}}
 finally{if(ticket===listRequest){listBusy=false;controls();}}
}
async function enter(mode){
 if(busy||live()||!navigator.onLine)return;
 const code=(mode==="resume"?$("room-list").value:$("room-code-input").value).trim().toUpperCase();
 if(mode!=="create"&&!validCode(code)){say("Enter or select a 12-character room code.");return;}
 const mark=++epoch;busy=true;cancelPoll();controls();say(mode==="create"?"Creating private room…":mode==="resume"?"Resuming match…":"Joining room…");
 try{
  if(!await authenticate(mark))return;
  const result=await request(api+(mode==="resume"?"state":mode),mode==="create"?{game:$("room-game").value}:{code},mode!=="resume");
  if(mark===epoch){accept(result);refreshRooms(true);}
 }catch(e){if(mark===epoch)say(e.message||"Unable to connect.");}
 finally{if(mark===epoch){busy=false;controls();schedule();}}
}
async function refresh(){
 if(busy||polling||!current||document.hidden||!navigator.onLine){schedule();return;}
 const mark=epoch,code=current.code;polling=true;
 try{const result=await request(api+"state",{code});if(mark===epoch)accept(result);}
 catch(e){if(mark===epoch)say(e.message||"Connection interrupted. Reconnect to resume.");}
 finally{polling=false;if(mark===epoch)schedule();}
}
async function play(action){
 if(!current||busy||!turn()||!navigator.onLine)return;
 const mark=epoch;busy=true;cancelPoll();controls();
 try{const result=await request(api+"action",{code:current.code,revision:String(current.revision),move:JSON.stringify(action)},true);if(mark===epoch)accept(result);}
 catch(e){if(mark===epoch)say(e.message||"Move not accepted. Board will refresh.");}
 finally{if(mark===epoch){busy=false;controls();schedule();}}
}
function reset(){
 epoch++;cancelPoll();current=null;selected=null;csrf="";owner=null;busy=false;
 if(document.fullscreenElement===$("room-match"))document.exitFullscreen?.().catch(()=>{});
 paint();
}
$("room-create").addEventListener("click",()=>enter("create"));
$("room-join").addEventListener("click",()=>enter("join"));
$("room-resume").addEventListener("click",()=>enter("resume"));
$("room-refresh").addEventListener("click",()=>refreshRooms());
$("room-list").addEventListener("change",controls);
$("room-code-input").addEventListener("keydown",e=>{if(e.key==="Enter")enter("join");});
$("room-copy").addEventListener("click",async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.code);say("Room code copied. Send it to another ERP user.");}catch(_){if(document.fullscreenElement===$("room-match"))document.exitFullscreen?.().catch(()=>{});$("room-code-input").focus();$("room-code-input").select();say("Copy the selected room code.");}});
$("room-full").addEventListener("click",()=>{try{if(document.fullscreenElement===$("room-match"))document.exitFullscreen?.().catch(()=>{});else $("room-match").requestFullscreen?.().catch(()=>{});}catch(_){}});
$("room-style").addEventListener("change",()=>{if(!current)return;try{localStorage.setItem(skinKey(),S.normal(current.game,$("room-style").value));}catch(_){}paintBoard();});
$("room-detach").addEventListener("click",()=>{if(!current||busy)return;reset();say("Back in the lobby. Resume your match from My active rooms.");refreshRooms();});
$("room-leave").addEventListener("click",async()=>{
 if(!current||busy)return;
 if(current.status==="Playing"&&!window.confirm("Leave and concede this match?"))return;
 if(!live()){reset();say("Create or join a private room.");refreshRooms();return;}
 const mark=epoch;busy=true;cancelPoll();controls();
 try{await request(api+"leave",{code:current.code},true);if(mark===epoch){reset();say("Room left.");R.sync();refreshRooms();}}
 catch(e){if(mark===epoch){busy=false;say(e.message||"Unable to leave.");controls();schedule();}}
});
canvas.addEventListener("pointerdown",e=>{
 if(!turn()||busy||!navigator.onLine)return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 const x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*480/r.height;
 if(current.game==="chess"){
  const a=N.onlineChessClick(current.board,current.seat,selected,x,y,$("room-promotion").value);selected=a.selected;paintBoard();e.preventDefault();if(a.action)play(a.action);return;
 }
 const a=N.hit(current.game,current.board,x,y);if(a){e.preventDefault();play(a);}
});
canvas.addEventListener("keydown",e=>{if(current?.game==="tic"&&/^[1-9]$/.test(e.key)){e.preventDefault();play({type:"move",index:Number(e.key)-1});}});
window.addEventListener("online",async()=>{controls();refreshRooms(true);if(current&&!busy){const mark=epoch;try{if(await authenticate(mark))refresh();}catch(e){if(mark===epoch){say(e.message);schedule();}}}else if(!current)say("Create or join a private room.");});
window.addEventListener("offline",()=>{cancelPoll();controls();say("Offline. Single-player games remain available.");});
window.addEventListener("abe-game-profile-changing",e=>{clearRooms();if(owner&&e.detail?.to===owner)return;reset();say("ERP account changed. Create or resume a room again.");});
window.addEventListener("abe-game-records",()=>{const s=R.snapshot();if(!s.linked)return;if(owner&&R.owner()!==owner){reset();clearRooms();say("ERP account changed. Create or resume a room again.");}if(listedProfile!==R.owner()&&!listBusy)refreshRooms(true);});
document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelPoll();else if(current)refresh();});
window.addEventListener("pagehide",cancelPoll);
controls();if(!navigator.onLine)say("Offline. Connect to ERP to play with another user.");else if(R.snapshot().linked)refreshRooms(true);
})();
