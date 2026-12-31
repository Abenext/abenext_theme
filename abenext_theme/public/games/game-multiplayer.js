/* Authenticated same-site board-game rooms, recovery and live turn polling. */
(function(){
"use strict";
const $=id=>document.getElementById(id),N=window.AbeNewGames,S=window.AbeGameStyles,R=window.AbeGameRecords,L=window.AbeLiveGames;
const api="/api/method/abenext_theme.game_rooms.",profileApi="/api/method/abenext_theme.game_zone.profile";
const A=window.AbeArcadeAudio,P=window.AbePool,M=window.AbeMore,O=M.online;
const names={tic:"Tic-Tac-Toe",ludo:"Ludo",chess:"Chess",car:"Car Racing",hockey:"Air Hockey",pool:"8 Ball Pool",...M.names};
// Carrom, Cricket, Connect 4 and Pakki Paanch share one path: moreUi is what this player is doing, moreAnim the last move being shown.
let moreUi=null,moreAnim=null,moreAt=0;
let current=null,csrf="",owner=null,epoch=0,timer=0,busy=false,polling=false,finalized=null,selected=null,rooms=[],listedProfile=null,listBusy=false,listRequest=0;
let liveInput=null,previous=null,snapshotAt=0,serverAt=0,animation=0,lastFrame=0,pollDelay=0,ludoAnim=null,ludoAt=0,ludoLast="";
let poolAnim=null,poolAngle=0,poolPower=72,poolAt=0,poolDrag=null;
const canvas=$("room-board"),ctx=canvas.getContext("2d");
const live=()=>!!current&&["Waiting","Playing"].includes(current.status);
const turn=()=>!!current&&!ludoAnim&&!poolAnim&&!moreAnim&&current.status==="Playing"&&current.board.turn===current.seat;
const validCode=s=>/^[A-F0-9]{12}$/.test(s);
const validProfile=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const actionGame=()=>!!current&&L.isLive(current.game);
const actionActive=()=>actionGame()&&current.status==="Playing";
const lobbyVisible=()=>!$("online-lobby").hidden&&$("arena").hidden;
function say(s){for(const id of ["room-status","room-live-status"])if($(id).textContent!==s)$(id).textContent=s;}
function cancelPoll(){if(timer)clearTimeout(timer);timer=0;}
function schedule(){cancelPoll();if(live()&&!ludoAnim&&!poolAnim&&!moreAnim&&lobbyVisible()&&!document.hidden&&navigator.onLine)timer=setTimeout(refresh,pollDelay||(actionActive()?250:current?.game==="ludo"?850:2000));}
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
function chessRoomPhase(){return !navigator.onLine?"offline":current?.status==="Playing"?"running":current?.status==="Waiting"?"waiting":current?.status==="Finished"?"over":"ready";}
function syncChessRoom(){
 const panel=$("room-chess-panel"),shown=current?.game==="chess";panel.hidden=!shown;
 if(!shown)return;
 const b=current.board,phase=chessRoomPhase(),v=N.chessTurnView(b.turn===1?"w":"b",current.seat,phase,b.last_move||"",false,phase==="over"?(b.winner===0?"Draw":b.winner===current.seat?"You won!":"Opponent won"):"");
 panel.dataset.turn=v.turn;
 const label=(side)=>side===current.seat?"You":"Opponent";
 for(const [id,value] of [["room-chess-white","White · "+label(1)],["room-chess-black","Black · "+label(2)],["room-chess-white-state",v.white],["room-chess-black-state",v.black],["room-chess-turn",v.title],["room-chess-last",busy?"Waiting for server…":v.note]]){
  if($(id).textContent!==value)$(id).textContent=value;
 }
}
const moreGame=()=>!!current&&M.has(current.game);
const moreLive=()=>moreGame()&&turn()&&!busy&&navigator.onLine&&!!moreUi&&O.live(current.game,moreUi);
const moving=()=>actionActive()||!!ludoAnim||!!poolAnim||!!moreAnim||moreLive();
function syncMoreRoom(){
 const panel=$("room-more-panel"),shown=moreGame();panel.hidden=!shown;if(!shown)return;
 const v=M.panel(current.game,moreAnim?.board||current.board,current.seat,{online:true,anim:moreAnim,busy,phase:chessRoomPhase()});
 if(panel.dataset.turn!==v.turn)panel.dataset.turn=v.turn;
 for(const [id,t] of [["room-more-title",v.title],["room-more-note",v.note],["room-more-you",v.me],["room-more-cpu",v.other]])if($(id).textContent!==t)$(id).textContent=t;
}
function syncPoolRoom(){
 syncMoreRoom();
 const panel=$("room-pool-panel"),shown=current?.game==="pool";panel.hidden=!shown;if(!shown)return;
 const cue=P.cuePreference(R.owner());if($("room-pool-cue").value!==cue)$("room-pool-cue").value=cue;
 $("room-pool-cue").disabled=!!poolAnim||busy;
 const b=poolAnim?.board||current.board,ready=turn()&&!busy&&navigator.onLine&&lobbyVisible()&&!$("room-help-dialog").open;
 panel.dataset.turn=poolAnim||current.status==="Playing"?(b.turn===current.seat?"blue":"red"):"neutral";
 const title=poolAnim?"Balls rolling…":busy?"Waiting for server…":current.status==="Waiting"?"Waiting for opponent":current.status==="Finished"?(b.winner===0?"Draw":b.winner===current.seat?"You won!":"Opponent won"):!navigator.onLine?"Offline":ready?"Your turn — left-click to shoot":"Opponent's turn";
 for(const [id,v] of [["room-pool-title",title],["room-pool-note",b.message],["room-pool-you",(b.groups[current.seat-1]||"Open")+" · "+P.remaining(b,current.seat)+" left"],["room-pool-cpu",(b.groups[2-current.seat]||"Open")+" · "+P.remaining(b,3-current.seat)+" left"],["room-pool-power-label",poolPower+"%"]])if($(id).textContent!==v)$(id).textContent=v;
 $("room-pool-shoot").disabled=!ready;$("room-pool-power").disabled=!ready;
 $("room-pool-power").value=String(poolPower);
 $("room-help").textContent="Move mouse to aim, left-click to shoot. Touch: drag to aim, then press Shoot. Wait for the shot replay to finish.";
}
function controls(){
 const active=live(),yourTurn=turn();
 $("room-create").disabled=busy||active||!navigator.onLine;
 $("room-join").disabled=busy||active||!navigator.onLine;
 $("room-resume").disabled=busy||active||!navigator.onLine||!$("room-list").value;
 $("room-refresh").disabled=listBusy||!navigator.onLine;
 $("room-copy").disabled=!current;
 $("room-invite").disabled=!current;
 $("room-lanes").hidden=!(actionActive()&&current.game==="car");
 $("room-help").textContent=actionGame()?(current.game==="car"?"Move the mouse, tap a lane, or use left/right arrows. Avoid obstacles and reach the finish first.":"Move the mouse or drag on your half of the table. Arrow keys also move your mallet. First to five goals wins."):"Choose a legal move on the board.";
 $("room-foot").textContent=actionGame()?"Casual live mode: snapshots about four times per second on a fast connection. Both players must stay in this section and connected; switching sections or disconnecting pauses the match. Rooms expire after 12 hours.":"Your friend’s moves refresh about every two seconds. Resume active rooms without resigning. Rooms expire after 12 hours.";
 for(const el of document.querySelectorAll("[data-room-lane]")){el.disabled=!actionActive()||busy||!navigator.onLine;el.setAttribute("aria-pressed",String(liveInput?.lane===Number(el.dataset.roomLane)));}
 $("room-leave").disabled=busy||!current||!navigator.onLine;
 $("room-detach").disabled=busy||!current;
 $("room-promotion-label").hidden=current?.game!=="chess";
 $("room-promotion").disabled=busy||!yourTurn||!navigator.onLine;
 const isLudo=current?.game==="ludo",panel=$("room-ludo-panel");panel.hidden=!isLudo;
 if($("room-match").dataset.game!==(current?.game||""))canvas.style.cursor="";
 $("room-match").dataset.game=current?.game||"";
 syncChessRoom();syncPoolRoom();
 if(isLudo){
  const b=current.board,enabled=yourTurn&&!busy&&navigator.onLine&&lobbyVisible();
  const actor=ludoAnim?.seat||b.turn,turn=(current.status==="Playing"&&b.winner===null||!!ludoAnim)?(actor===1?"blue":"red"):"neutral";
  if(panel.dataset.turn!==turn)panel.dataset.turn=turn;
  const text=current.status==="Waiting"?"Waiting for your friend.":current.status==="Playing"?(busy?"Waiting for the server…":N.ludoHint(b,current.seat,ludoAnim,true)):ludoAnim?N.ludoHint(b,current.seat,ludoAnim,true):current.status==="Finished"?N.ludoHint(b,current.seat,null,true):"Room "+current.status.toLowerCase()+".";
  const note=(ludoAnim?"Please wait for the animation.":enabled&&b.phase==="move"?"Click a glowing token or marked destination.":ludoLast||"Roll six to leave base.")+" · "+N.ludoHomeStatus(ludoAnim?.from||b,current.seat);
  for(const [id,value] of [["room-ludo-turn",text],["room-ludo-last",note]])if($(id).textContent!==value)$(id).textContent=value;
  $("room-ludo-roll").textContent=ludoAnim?.kind==="roll"?"Rolling…":"Roll Dice";
  $("room-ludo-roll").disabled=!(enabled&&b.phase==="roll");
  const legal=enabled&&b.phase==="move"?N.ludoValid(b):[];
  for(const button of document.querySelectorAll("[data-room-ludo-token]"))button.disabled=!legal.includes(Number(button.dataset.roomLudoToken));
  $("room-help").textContent="Click the dice to roll, then click a glowing token or its marked landing on the board. Numbered buttons are optional.";
 }
}

const boardWindow=()=>N.boardView(current?.game,window.innerWidth,window.innerHeight);
const boardX=(e,r)=>{const v=boardWindow();return v.x+(e.clientX-r.left)*v.w/r.width;};
window.addEventListener("resize",()=>paintBoard(),{passive:true});
function paintBoard(){
 if(!current||!lobbyVisible())return;
 ctx.save();try{
  const view=boardWindow(),wide=Math.round(view.w*2);
  if(canvas.width!==wide){canvas.width=wide;canvas.style.aspectRatio=view.w+"/480";}
  ctx.setTransform(canvas.width/view.w,0,0,canvas.height/480,-view.x*canvas.width/view.w,0);
  const skin=S.normal(current.game,$("room-style").value);
  if(actionGame()){
   const age=performance.now()-snapshotAt;
   let b=L.interpolate(current.game,previous,current.board,Math.min(1,Math.max(0,age/180)));
   if(actionActive()&&(!navigator.onLine||age>2200))b={...b,phase:"paused"};
   L.draw(current.game,ctx,b,current.seat,skin,serverAt+Math.max(0,age)/1000);
  }else if(moreGame())M.draw(ctx,current.game,current.board,{seat:current.seat,ui:moreUi,anim:moreAnim,view,skin,rival:"OPPONENT",active:current.status==="Playing"&&!busy});
  else if(current.game==="pool")P.draw(ctx,poolAnim?.board||current.board,skin,{seat:current.seat,online:true,active:current.status==="Playing"||!!poolAnim,aim:turn()&&!busy?poolAngle:null,power:poolPower,cueStyle:P.cuePreference(R.owner()),moving:!!poolAnim});
  else N.drawOnline(current.game,ctx,current.board,current.seat,selected,skin,ludoAnim,current.game==="chess"?chessRoomPhase():"running");
 }finally{ctx.restore();}
}
function stopAnimation(){if(animation)window.cancelAnimationFrame(animation);animation=0;}
function animate(t){
 animation=0;if(!moving()||!lobbyVisible()||document.hidden)return;
 if(moreAnim||moreLive()){
  const dt=Math.min(.05,Math.max(0,(t-moreAt)/1000));moreAt=t;
  if(moreAnim){
   const a=moreAnim,q=M.moveAnim(current.game,a,dt);for(const c of q.cues)A.cue(c);
   if(q.done){moreAnim=null;O.done(current.game,moreUi);if(a.end)A.cue(a.end);if(current.status==="Finished")A.cue(current.board.winner===current.seat?"win":current.board.winner===0?"draw":"lose");paint();schedule();return;}
  }else{const q=O.tick(current.game,current.board,current.seat,moreUi,dt);for(const c of q.cues||[])A.cue(c);if(q.action)play(q.action);}
  paintBoard();
 }else if(poolAnim){
  const q=poolAnim;q.acc+=Math.min(.05,Math.max(0,(t-poolAt)/1000));poolAt=t;
  let done=false;while(q.acc>=1/120&&!done){q.acc-=1/120;const hits=q.shot.hits,pots=q.shot.pots.length;done=P.physics(q.board,q.shot);if(q.shot.hits!==hits)A.cue("pool-hit");if(q.shot.pots.length!==pots)A.cue("pool-pocket");}
  if(done){poolAnim=null;if(current?.status==="Finished")A.cue(current.board.winner===current.seat?"win":current.board.winner===0?"draw":"lose");paint();schedule();return;}
  paintBoard();syncPoolRoom();
 }else if(ludoAnim){
  ludoAnim.elapsed=Math.min(ludoAnim.duration,Math.max(0,(t-ludoAt)/1000));A.ludoFrame(ludoAnim);
  if(ludoAnim.elapsed>=ludoAnim.duration){const done=ludoAnim;ludoAnim=null;if(done.captured?.length)A.cue("capture");if(current?.status==="Finished")A.cue(current.board.winner===current.seat?"win":"lose");paint();schedule();return;}
  paintBoard();
 }else if(t-lastFrame>=33){lastFrame=t;paintBoard();}
 animation=window.requestAnimationFrame(animate);
}
function startAnimation(){if(moving()&&lobbyVisible()&&!animation&&!document.hidden){moreAt=performance.now();animation=window.requestAnimationFrame(animate);}else if(!moving()||!lobbyVisible()||document.hidden)stopAnimation();}
function paint(){
 if(!current){$("room-match").hidden=true;controls();return;}
 const b=current.board;
 $("room-match").hidden=false;$("room-code").textContent=current.code;
 $("room-code-input").value=current.code;$("room-title").textContent=names[current.game]+" • "+(current.opponent||"Waiting for friend");
 const seat=moreGame()?({carrom:["White","Black"],cricket:["Bats first","Bats second"],four:["Yellow","Red"],paanch:["Blue","Orange"]})[current.game][current.seat-1]:current.game==="pool"?(b.groups[current.seat-1]||"Open table"):current.game==="tic"?(current.seat===1?"X":"O"):current.game==="chess"?(current.seat===1?"White":"Black"):(current.seat===1?"Blue":"Red");
 $("room-seat").textContent=(current.you||"You")+" • "+seat;
 setupStyle();paintBoard();startAnimation();
 if(!navigator.onLine)say("Offline. Reconnect to resume your match.");
 else if(current.status==="Waiting")say("Waiting for another ERP user. Share this room code.");
 else if(ludoAnim)say(N.ludoHint(b,current.seat,ludoAnim,true));
 else if(poolAnim)say("Shot replay — wait for the balls to stop.");
 else if(moreAnim)say("Showing the last move.");
 else if(current.status==="Playing"&&moreGame()){const v=M.panel(current.game,b,current.seat,{online:true,phase:"running",busy});say(v.title+". "+v.note+".");}
 else if(current.status==="Playing"&&current.game==="pool")say(turn()?"Your turn — aim and shoot.":"Opponent’s turn.");
 else if(actionActive())say(L.status(b));
 else if(current.status==="Playing"&&current.game==="ludo")say(N.ludoHint(b,current.seat,null,true));
 else if(current.status==="Playing")say((turn()?"Your turn. ":"Opponent's turn. ")+(turn()?(current.game==="ludo"?b.message:current.game==="chess"?"Select a piece and highlighted square.":"Choose an empty square."):"The board refreshes automatically.")+(b.last_move?" Last move: "+b.last_move+".":""));
 else if(current.status==="Finished"){
  say((b.winner===0?"Draw!":b.winner===current.seat?"You won!":"Opponent won.")+(b.reason?" ("+b.reason+")":""));
  if(finalized!==current.code){finalized=current.code;R.sync();rooms=rooms.filter(r=>r.code!==current.code);renderRooms();window.dispatchEvent(new CustomEvent("abe-match-finished"));}
 }else say("Room "+current.status.toLowerCase()+". Create or join another room.");
 controls();
}
function accept(result){
 if(!result||!Object.hasOwn(names,result.game)||!result.board||!Number.isInteger(result.revision)||!validCode(result.code)||result.profile!==owner)throw Error("Room response does not match your ERP account.");
 if(current&&result.code===current.code&&result.revision<current.revision)return;
 if(!current||current.code!==result.code||current.revision!==result.revision||result.status!=="Playing")selected=null;
 if(L.isLive(result.game)){
  if(!current||current.code!==result.code){
   const p=result.board.players[result.seat-1];
   liveInput=result.game==="car"?{lane:p.target}:{x:p.tx,y:p.ty};
   previous=null;snapshotAt=performance.now();serverAt=result.server_time||Date.now()/1000;
  }else if(current.revision!==result.revision||current.status!==result.status){
   previous=current.board;snapshotAt=performance.now();serverAt=result.server_time||Date.now()/1000;
  }
 }else{previous=null;liveInput=null;}
 const same=current?.code===result.code,old=same?current:null;
 moreAnim=null;if(!M.has(result.game))moreUi=null;else if(!same||!moreUi)moreUi=O.ui(result.game);
 if(old&&M.has(result.game)&&old.status==="Playing"&&result.revision===old.revision+1&&lobbyVisible()&&!document.hidden){moreAnim=M.transition(result.game,old.board,result.board);if(moreAnim?.start)A.cue(moreAnim.start);}
 if(!moreAnim&&moreUi&&(!old||result.revision!==old.revision))O.done(result.game,moreUi);
 poolAnim=null;poolDrag=null;if(!same){poolAngle=0;poolPower=72;}
 if(old&&result.game==="pool"&&old.status==="Playing"&&result.revision===old.revision+1&&result.board.shots===old.board.shots+1&&lobbyVisible()&&!document.hidden){const board=P.copy(old.board),shot=P.begin(board,result.board.last_shot);if(shot){poolAnim={board,shot,acc:0};poolAt=performance.now();A.cue("pool-shot");}}
 if(!same||result.game!=="ludo"){ludoAnim=null;ludoLast="";}
 else if(result.revision>old.revision){ludoAnim=null;if(old.status==="Playing"&&result.revision===old.revision+1&&lobbyVisible()&&!document.hidden){ludoAnim=N.ludoTransition(old.board,result.board);if(ludoAnim){ludoAt=performance.now();ludoLast=ludoAnim.label;A.ludoFrame(ludoAnim);}}else ludoLast="Board synchronized."; }
 if(lobbyVisible()&&result.status==="Playing"&&(!old||old.status!=="Playing"))A.cue("start");
 if(lobbyVisible()&&!ludoAnim&&!poolAnim&&!moreAnim&&result.status==="Finished"&&(!old||old.status!=="Finished"))A.cue(result.board.winner===0?"draw":result.board.winner===result.seat?"win":"lose");
 else if(lobbyVisible()&&old&&result.status==="Playing"&&result.revision>old.revision){
  if(result.game==="hockey"&&result.board.points.join(",")!==old.board.points.join(","))A.cue("score");
  else if(result.game==="car"&&result.board.players[result.seat-1].hits>old.board.players[result.seat-1].hits)A.cue("miss");
  else if(!L.isLive(result.game)&&result.game!=="ludo"&&!M.has(result.game))A.cue("action");
 }
 current=result;A.activity("online",lobbyVisible()&&current.status==="Playing"&&(!L.isLive(current.game)||current.board.phase==="playing")&&navigator.onLine,current.game);paint();schedule();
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
async function enter(mode,roomCode=null){
 if(busy||live()||!navigator.onLine)return;
 const code=(roomCode??(mode==="resume"?$("room-list").value:$("room-code-input").value)).trim().toUpperCase();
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
 if(busy||polling||ludoAnim||poolAnim||moreAnim||!current||!lobbyVisible()||document.hidden||!navigator.onLine){schedule();return;}
 const mark=epoch,code=current.code;polling=true;
 try{
  const result=actionActive()?await request(api+"live_tick",{code,profile_id:owner,controls:JSON.stringify(liveInput||L.neutral(current.game,current.seat))},true):await request(api+"state",{code});
  if(mark===epoch){pollDelay=0;accept(result);}
 }catch(e){if(mark===epoch){A.activity("online",false);pollDelay=2000;say(e.message||"Connection interrupted. Reconnect to resume.");}}
 finally{polling=false;if(mark===epoch)schedule();}
}
async function play(action){
 if(!current||busy||!turn()||!lobbyVisible()||!navigator.onLine)return;
 const mark=epoch;busy=true;cancelPoll();controls();
 try{const result=await request(api+"action",{code:current.code,revision:String(current.revision),move:JSON.stringify(action)},true);if(mark===epoch)accept(result);}
 catch(e){if(mark===epoch){if(moreUi&&current)O.rest(current.game,moreUi);say(e.message||"Move not accepted. Board will refresh.");}}
 finally{if(mark===epoch){busy=false;controls();if(moreGame()){paintBoard();startAnimation();}schedule();}}
}
function reset(){
 A.activity("online",false);epoch++;cancelPoll();stopAnimation();current=null;selected=null;csrf="";owner=null;busy=false;liveInput=null;previous=null;pollDelay=0;ludoAnim=null;ludoLast="";poolAnim=null;poolDrag=null;moreAnim=null;moreUi=null;
 if(document.fullscreenElement===$("room-match"))document.exitFullscreen?.().catch(()=>{});
 paint();
}
$("room-ludo-roll").addEventListener("click",()=>{if(current?.game==="ludo")play({type:"roll"});});
for(const b of document.querySelectorAll("[data-room-ludo-token]"))b.addEventListener("click",()=>{if(current?.game==="ludo")play({type:"move",index:Number(b.dataset.roomLudoToken)});});
$("room-how").addEventListener("click",()=>{if(current)window.AbeGameHelp.show(current.game,"online");});
$("room-create").addEventListener("click",()=>enter("create"));
$("room-join").addEventListener("click",()=>enter("join"));
$("room-resume").addEventListener("click",()=>enter("resume"));
$("room-refresh").addEventListener("click",()=>refreshRooms());
$("room-list").addEventListener("change",controls);
$("room-code-input").addEventListener("keydown",e=>{if(e.key==="Enter")enter("join");});
$("room-copy").addEventListener("click",async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.code);say("Room code copied. Send it to another ERP user.");}catch(_){if(document.fullscreenElement===$("room-match"))document.exitFullscreen?.().catch(()=>{});$("room-code-input").focus();$("room-code-input").select();say("Copy the selected room code.");}});
$("room-invite").addEventListener("click",async()=>{if(!current)return;try{const u=new URL(location.href);u.search="";u.hash=new URLSearchParams({room:current.code}).toString();await navigator.clipboard.writeText(u.toString());say("Invite link copied. Share it with a friend on this ERP site.");}catch(_){say("Could not copy link. Use Copy code instead.");}});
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
function inputAt(e){
 if(e.isPrimary===false||!actionActive()||!lobbyVisible()||busy||!navigator.onLine)return false;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;
 liveInput=L.command(current.game,current.seat,boardX(e,r),(e.clientY-r.top)*480/r.height);
 for(const el of document.querySelectorAll("[data-room-lane]"))el.setAttribute("aria-pressed",String(liveInput?.lane===Number(el.dataset.roomLane)));
 return true;
}
function aimPoolRoom(e){if(current?.game!=="pool"||!turn()||busy||!navigator.onLine||!lobbyVisible()||$("room-help-dialog").open)return false;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;const a=P.aimAngle(current.board,boardX(e,r),(e.clientY-r.top)*480/r.height);if(a===null)return false;poolAngle=a;paintBoard();return true;}
$("room-pool-power").addEventListener("input",()=>{if(current?.game==="pool"&&turn()){poolPower=Number($("room-pool-power").value);syncPoolRoom();paintBoard();}});
$("room-pool-shoot").addEventListener("click",()=>{if(current?.game==="pool"&&!$("room-help-dialog").open)play({type:"shot",angle:poolAngle,power:poolPower});});
$("room-pool-cue").addEventListener("change",()=>{if(current?.game==="pool"&&!poolAnim&&!busy){P.saveCue(R.owner(),$("room-pool-cue").value);syncPoolRoom();paintBoard();}});
let moreHeld=null;
function morePointer(e,kind){
 if(!moreGame())return false;
 if(kind==="move"&&(e.isPrimary===false||(e.pointerType!=="mouse"&&moreHeld!==e.pointerId)))return true;
 if(!turn()||busy||!navigator.onLine||!lobbyVisible()||!moreUi||$("room-help-dialog").open)return true;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return true;
 const y=Math.max(0,Math.min(480,(e.clientY-r.top)*480/r.height)),q=O.input(current.game,current.board,current.seat,moreUi,kind,boardX(e,r),y,boardWindow());
 if(q.action)play(q.action);else if(q.changed){paintBoard();startAnimation();}
 return true;
}
canvas.addEventListener("pointerup",e=>{if(moreGame()&&moreHeld===e.pointerId){moreHeld=null;morePointer(e,"up");}});
for(const ev of ["pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{if(moreGame()&&moreHeld===e.pointerId){moreHeld=null;morePointer(e,"cancel");}});
canvas.addEventListener("pointermove",e=>{
 if(morePointer(e,"move"))return;
 if(current?.game==="pool"){if(e.pointerType==="mouse"||poolDrag===e.pointerId)aimPoolRoom(e);return;}
 if(current?.game==="ludo"){
  const r=canvas.getBoundingClientRect();const a=turn()&&!busy&&navigator.onLine&&lobbyVisible()&&r.width&&r.height&&!$("room-help-dialog").open?N.hit("ludo",current.board,boardX(e,r),(e.clientY-r.top)*480/r.height):null;
  canvas.style.cursor=a?"pointer":"default";return;
 }
 if(inputAt(e))e.preventDefault();
});
canvas.addEventListener("click",e=>{
 if(current?.game!=="ludo"||e.button!==0||!turn()||busy||!navigator.onLine||!lobbyVisible()||$("room-help-dialog").open)return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 const a=N.hit("ludo",current.board,boardX(e,r),(e.clientY-r.top)*480/r.height);
 if(a){e.preventDefault();play(a);}
});
for(const button of document.querySelectorAll("[data-room-lane]"))button.addEventListener("click",()=>{if(actionActive()&&current.game==="car"){liveInput={lane:Number(button.dataset.roomLane)};controls();canvas.focus({preventScroll:true});}});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{if(poolDrag===e.pointerId)poolDrag=null;});
canvas.addEventListener("pointerdown",e=>{
 if(moreGame()){if(e.button>0||e.isPrimary===false)return;e.preventDefault();canvas.focus({preventScroll:true});moreHeld=e.pointerId;try{canvas.setPointerCapture(e.pointerId);}catch(_){}morePointer(e,"down");return;}
 if(current?.game==="ludo"||e.isPrimary===false||$("room-help-dialog").open)return;
 if(current?.game==="pool"){
  if(e.button===0&&aimPoolRoom(e)){
   if(e.pointerType==="mouse")play({type:"shot",angle:poolAngle,power:poolPower});
   else{poolDrag=e.pointerId;try{canvas.setPointerCapture(e.pointerId);}catch(_){}}
   e.preventDefault();
  }return;
 }
 if(inputAt(e)){canvas.focus({preventScroll:true});try{canvas.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();return;}
 if(!turn()||busy||!navigator.onLine)return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 const x=boardX(e,r),y=(e.clientY-r.top)*480/r.height;
 if(current.game==="chess"){
  const a=N.onlineChessClick(current.board,current.seat,selected,x,y,$("room-promotion").value);selected=a.selected;paintBoard();e.preventDefault();if(a.action)play(a.action);return;
 }
 const a=N.hit(current.game,current.board,x,y);if(a){e.preventDefault();play(a);}
});
canvas.addEventListener("keydown",e=>{if($("room-help-dialog").open)return;
 if(moreGame()){if(turn()&&!busy&&moreUi){const q=O.key(current.game,current.board,moreUi,e.key);if(q.changed){e.preventDefault();paintBoard();startAnimation();}}return;}

 if(actionActive()&&navigator.onLine&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){
  e.preventDefault();const dx=e.key==="ArrowLeft"?-1:e.key==="ArrowRight"?1:0,dy=e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0;
  if(current.game==="car"){liveInput={lane:Math.max(0,Math.min(2,(liveInput?.lane??1)+dx))};controls();}
  else {const p=liveInput||L.neutral("hockey",current.seat);liveInput={x:Math.max(0,Math.min(720,p.x+dx*35*(current.seat===1?1:-1))),y:Math.max(0,Math.min(480,p.y+dy*35))};}
 }else if(current?.game==="tic"&&/^[1-9]$/.test(e.key)){e.preventDefault();play({type:"move",index:Number(e.key)-1});}
});
window.addEventListener("online",async()=>{controls();refreshRooms(true);if(current&&!busy){const mark=epoch;try{if(await authenticate(mark))refresh();}catch(e){if(mark===epoch){say(e.message);schedule();}}}else if(!current)say("Create or join a private room.");});
window.addEventListener("offline",()=>{A.activity("online",false);cancelPoll();controls();say("Offline. Single-player games remain available.");});
window.addEventListener("abe-game-profile-changing",e=>{clearRooms();if(owner&&e.detail?.to===owner)return;reset();say("ERP account changed. Create or resume a room again.");});
window.addEventListener("abe-game-records",()=>{const s=R.snapshot();if(!s.linked)return;if(owner&&R.owner()!==owner){reset();clearRooms();say("ERP account changed. Create or resume a room again.");}if(listedProfile!==R.owner()&&!listBusy)refreshRooms(true);});
document.addEventListener("visibilitychange",()=>{if(document.hidden){A.activity("online",false);cancelPoll();stopAnimation();ludoAnim=null;poolAnim=null;poolDrag=null;moreAnim=null;if(moreUi&&current)O.rest(current.game,moreUi);}else if(current&&lobbyVisible()){startAnimation();refresh();}});
window.addEventListener("abe-zone-section",e=>{if(e.detail?.section!=="online-lobby"){A.activity("online",false);cancelPoll();stopAnimation();ludoAnim=null;poolAnim=null;poolDrag=null;moreAnim=null;if(moreUi&&current)O.rest(current.game,moreUi);return;}refreshRooms(true);if(current){paint();if(live())refresh();}});
window.addEventListener("pagehide",()=>{A.activity("online",false);cancelPoll();stopAnimation();});
window.addEventListener("pageshow",()=>{if(current&&!document.hidden){startAnimation();refresh();}});
controls();if(!navigator.onLine)say("Offline. Connect to ERP to play with another user.");else if(R.snapshot().linked)refreshRooms(true);
// Accepted challenges open only after the user presses Open match.
window.AbeRoomLobby=Object.freeze({open:async code=>{
 if(!validCode(code)||!navigator.onLine||!$("arena").hidden||busy)return false;
 if(live()&&current.code!==code)return false;
 if(!window.AbeZoneNavigation.open("online-lobby",false))return false;
 if(!current||current.code!==code)await enter("resume",code);
 if(current?.code!==code)return false;
 $("room-match").scrollIntoView({block:"start",behavior:"smooth"});
 return true;
}});
const invitation=new URLSearchParams(location.hash.slice(1)).get("room");
if(invitation&&validCode(invitation)){$("room-code-input").value=invitation;say("Friend invitation received. Click Join room.");window.AbeZoneNavigation.open("online-lobby");}
})();
