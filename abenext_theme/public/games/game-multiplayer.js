/* Private multiplayer lobby. Same-origin ERP session; no guest or cross-site rooms. */
(function(){
"use strict";
const $=id=>document.getElementById(id),N=window.AbeNewGames,R=window.AbeGameRecords;
const api="/api/method/abenext_theme.game_rooms.",profileApi="/api/method/abenext_theme.game_zone.profile";
let current=null,csrf="",owner=null,epoch=0,timer=0,busy=false,polling=false,finalized=null;
const canvas=$("room-board"),ctx=canvas.getContext("2d");
function say(s){$("room-status").textContent=s;}
function cancelPoll(){if(timer)clearTimeout(timer);timer=0;}
function schedule(){cancelPoll();if(current&&["Waiting","Playing"].includes(current.status)&&!document.hidden&&navigator.onLine)timer=setTimeout(refresh,2000);}
async function request(url,params={},post=false){
 if(!navigator.onLine)throw Error("You are offline. Reconnect to play with a friend.");
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),10000);
 try{
  const data=new URLSearchParams(params),opts={credentials:"same-origin",cache:"no-store",signal:ctl.signal};
  if(post){opts.method="POST";opts.headers={"X-Frappe-CSRF-Token":csrf,"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"};opts.body=data;}else if(data.size)url+="?"+data.toString();
  const res=await fetch(url,opts),body=await res.json();
  if(!res.ok||body.exc||!Object.hasOwn(body,"message")){
   let message="Request failed. Check your ERP session or room code.";
   if(res.status===401||res.status===403)message="Sign in to ERP with the correct user.";
   else if(body._server_messages){try{const raw=JSON.parse(body._server_messages),msg=JSON.parse(raw[0]).message;if(typeof msg==="string")message=msg.replace(/<[^>]*>/g,"").slice(0,180);}catch(_){}}
   throw Error(message);
  }return body.message;
 }finally{clearTimeout(timeout);}
}
async function authenticate(){
 const p=await request(profileApi);
 if(!/^[a-f0-9]{64}$/.test(p.profile||"")||typeof p.csrf!=="string")throw Error("ERP login required.");
 csrf=p.csrf;owner=p.profile;
}
function controls(){
 const live=!!current&&["Waiting","Playing"].includes(current.status),yourTurn=!!current&&current.status==="Playing"&&current.board.turn===current.seat;
 $("room-create").disabled=busy||live||!navigator.onLine;
 $("room-join").disabled=busy||live||!navigator.onLine;
 $("room-copy").disabled=!current;
 $("room-leave").disabled=busy||!current||!navigator.onLine;
 $("room-actions").replaceChildren();
 if(!yourTurn||busy||!navigator.onLine||current.game!=="ludo")return;
 const b=current.board,actions=b.phase==="roll"?[{type:"roll",label:"Roll dice"}]:N.ludoValid(b).map(i=>({type:"move",index:i,label:"Token "+(i+1)}));
 for(const a of actions){const button=document.createElement("button");button.type="button";button.className="quiet";button.textContent=a.label;button.addEventListener("click",()=>play(a));$("room-actions").append(button);}
}
function paint(){
 if(!current){$("room-match").hidden=true;controls();return;}
 const b=current.board;
 $("room-match").hidden=false;$("room-code").textContent=current.code;
 $("room-code-input").value=current.code;
 $("room-title").textContent=(current.game==="tic"?"Tic-Tac-Toe":"Ludo")+" • "+(current.opponent||"Waiting for friend");
 $("room-seat").textContent=current.game==="tic"?(current.seat===1?"You are X":"You are O"):(current.seat===1?"You are Blue":"You are Red");
 ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/480,0,0);N.drawOnline(current.game,ctx,b,current.seat);ctx.restore();
 if(current.status==="Waiting")say("Waiting for another ERP user. Share this room code.");
 else if(current.status==="Playing")say(b.turn===current.seat?"Your turn. "+(current.game==="ludo"?b.message:"Choose an empty square."):"Opponent's turn. The board refreshes automatically.");
 else if(current.status==="Finished"){
  say(b.winner===0?"Draw!":b.winner===current.seat?"You won!":"Opponent won.");
  if(finalized!==current.code){finalized=current.code;R.sync();}
 }else say("Room "+current.status.toLowerCase()+". Create or join another room.");
 controls();
}
function accept(result){
 if(!result||!["tic","ludo"].includes(result.game)||!result.board||!Number.isInteger(result.revision))throw Error("Invalid room response.");
 if(current&&result.code===current.code&&result.revision<current.revision)return;
 current=result;paint();schedule();
}
async function enter(join){
 if(busy||!navigator.onLine)return;
 const code=$("room-code-input").value.trim().toUpperCase();
 if(join&&!/^[A-F0-9]{12}$/.test(code)){say("Enter the 12-character room code.");return;}
 const mark=++epoch;busy=true;cancelPoll();controls();say(join?"Joining room…":"Creating private room…");
 try{
  await authenticate();
  if(mark!==epoch)return;
  const result=await request(api+(join?"join":"create"),join?{code}:{game:$("room-game").value},true);
  if(mark===epoch)accept(result);
 }catch(e){if(mark===epoch)say(e.message||"Unable to connect.");}
 finally{if(mark===epoch){busy=false;controls();schedule();}}
}
async function refresh(){
 if(busy||polling||!current||document.hidden||!navigator.onLine){schedule();return;}
 const mark=epoch,code=current.code;polling=true;
 try{const result=await request(api+"state",{code});if(mark===epoch)accept(result);}
 catch(e){if(mark===epoch)say("Connection interrupted. Reconnect to resume the room.");}
 finally{polling=false;if(mark===epoch)schedule();}
}
async function play(action){
 if(!current||busy||current.status!=="Playing"||current.board.turn!==current.seat||!navigator.onLine)return;
 const mark=epoch;busy=true;cancelPoll();controls();
 try{const result=await request(api+"action",{code:current.code,revision:String(current.revision),move:JSON.stringify({type:action.type,index:action.index})},true);if(mark===epoch)accept(result);}
 catch(e){if(mark===epoch)say(e.message||"Move not accepted. Board will refresh.");}
 finally{if(mark===epoch){busy=false;controls();schedule();}}
}
function reset(){
 epoch++;cancelPoll();current=null;csrf="";owner=null;busy=false;paint();
}
$("room-create").addEventListener("click",()=>enter(false));$("room-join").addEventListener("click",()=>enter(true));
$("room-code-input").addEventListener("keydown",e=>{if(e.key==="Enter")enter(true);});
$("room-copy").addEventListener("click",async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.code);say("Room code copied. Send it to another ERP user.");}catch(_){$("room-code-input").focus();$("room-code-input").select();say("Copy the selected room code.");}});
$("room-leave").addEventListener("click",async()=>{
 if(!current||busy)return;
 if(current.status==="Playing"&&!window.confirm("Leave and concede this match?"))return;
 if(!["Waiting","Playing"].includes(current.status)){reset();say("Create or join a private room.");return;}
 const mark=epoch;busy=true;cancelPoll();controls();
 try{await request(api+"leave",{code:current.code},true);if(mark===epoch){reset();say("Room left.");R.sync();}}
 catch(e){if(mark===epoch){busy=false;say(e.message||"Unable to leave.");controls();schedule();}}
});
canvas.addEventListener("pointerdown",e=>{
 if(!current||current.board.turn!==current.seat||busy||current.status!=="Playing")return;
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*480/r.height;
 const a=N.hit(current.game,current.board,x,y);if(a){e.preventDefault();play(a);}
});
canvas.addEventListener("keydown",e=>{if(current?.game==="tic"&&/^[1-9]$/.test(e.key)){e.preventDefault();play({type:"move",index:Number(e.key)-1});}});
window.addEventListener("online",()=>{controls();if(current)refresh();else say("Create or join a private room.");});
window.addEventListener("offline",()=>{cancelPoll();controls();say("Offline. Single-player games remain available.");});
window.addEventListener("abe-game-profile-changing",e=>{if(owner&&e.detail?.to===owner)return;reset();say("ERP account changed. Create or join a room again.");});
window.addEventListener("abe-game-records",()=>{if(owner&&R.snapshot().linked&&R.owner()!==owner){reset();say("ERP account changed. Create or join a room again.");}});
document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelPoll();else if(current)refresh();});
window.addEventListener("pagehide",cancelPoll);
controls();if(!navigator.onLine)say("Offline. Connect to ERP to play with another user.");
})();
