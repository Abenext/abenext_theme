/* Standalone Game Zone. No ERP API, account data or credentials. */
(function(){
"use strict";
const E={...window.AbeGameEngine,...window.AbeExtraGames,...window.AbeGraphicGames,...window.AbeArcadeV9},S=window.AbeGameStyles,N=window.AbeNewGames,R=window.AbeGameRecords,$=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const A=window.AbeArcadeAudio,V=window.AbeAdventure,P=window.AbePool,M=window.AbeMore;
const canvas=$("board"),ctx=canvas.getContext("2d"),cover=$("cover"),keys={};
const games={
 ludo:{name:"Ludo",help:"Roll Dice, then click a glowing token or its marked landing on the board. Bring all four tokens home."},
 snow:{name:"Snow Adventure",help:"Click, tap, ↑ or Space to jump. Collect coins, avoid obstacles and reach the gate."},
 chess:{name:"Chess",help:"Watch the turn bar. Select a white piece and a highlighted square. Use Online Multiplayer to play a friend."},
 pool:{name:"8 Ball Pool",help:"Move mouse to aim, left-click to shoot. Set power and choose your cue. Touch: aim then press Shoot."},
 hockey:{name:"Air Hockey",help:"Move the blue mallet to defend and strike. Watch the computer aim and counterattack. First to five goals wins."},
 car:{name:"Car Racing",help:"Move your mouse or click a lane to steer. Arrow keys and touch controls also work."},
 brick:{name:"Brick Breaker",help:"Move the paddle with your mouse or arrow keys. Clear the bricks to unlock harder levels."},
 fruit:{name:"Fruit Slice",help:"Move your sword across fruit or swipe on touch. Avoid bombs and watch your lives."},
 bubble:{name:"Bubble Shooter",help:"Aim with the mouse and click to shoot. Match three or more bubbles."},
 galaxy:{name:"Galaxy Blaster",help:"Move your mouse to steer and fire automatically. Destroy enemy ships, dodge blasts and collect power-ups."},
 carrom:{name:"Carrom",help:"Touch the line to place the striker. Pull back from it and let go to shoot. Pocket your nine white coins and cover the queen."},
 cricket:{name:"Cricket",help:"Tap as the ring closes on the ball. Tap left, middle or right of the batsman to find the gap. Reach the target in two overs."},
 four:{name:"Connect 4",help:"Choose a column to drop your disc. Four in a row wins: across, down or diagonal."},
 paanch:{name:"Pakki Paanch",help:"Pick a card, then a green space with the same card. Five chips in a row lock a line."},
 tic:{name:"Tic-Tac-Toe",help:"Click an empty square. Get three in a row against the computer, or play a friend in Online Multiplayer."},
 snake:{name:"Snake Game",help:"Collect fruit to level up. Use arrow keys, WASD, touch buttons or click the direction to turn."}
};
// ERP palette follows the authenticated user; Dark/Light remains independent.
const palettes=Object.freeze({
 water:["#007ca8","#064766"],abenext:["#5546c4","#243c79"],
 amna:["#a30d26","#4a0b19"],elastic:["#a30d26","#4a0b19"],test:["#a30d26","#4a0b19"],
 royal:["#7944bc","#49267c"],emerald:["#087657","#064b3b"],
 titanium:["#45566d","#303b4b"],channeltek:["#b84a08","#8d3109"],
 light:["#475569","#334155"],dark:["#475569","#1f2937"],automatic:["#475569","#334155"]
});
const keyPrefix="abe-game-zone:v1:",colorKey="abe-game-zone:desk-colors:v1:";
function get(k){try{return localStorage.getItem(keyPrefix+k);}catch(_){return null;}}
function put(k,v){try{localStorage.setItem(keyPrefix+k,String(v));}catch(_){}}
const fragment=new URLSearchParams(location.hash.slice(1)),launchOwner=fragment.get("profile")||"guest",launchTheme=normalTheme(fragment.get("theme"));
function normalTheme(v){const t=typeof v==="string"?v.trim().toLowerCase():"";return Object.hasOwn(palettes,t)?t:null;}
function hex(v){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;}
function savedPalette(owner){
 if(!/^[a-f0-9]{64}$/.test(owner||""))return null;
 try{const p=JSON.parse(localStorage.getItem(colorKey+owner)||"null"),theme=normalTheme(p?.theme);
  return theme?{theme,primary:hex(p.primary),secondary:hex(p.secondary)}:null;
 }catch(_){return null;}
}
function rgb(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));}
function mix(a,b,t){const x=rgb(a),y=rgb(b);return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("");}
function lum(h){return rgb(h).map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function darken(h){for(let i=0;i<32&&contrast(h,"#ffffff")<4.7;i++)h=mix(h,"#000000",.10);return h;}
let appliedTheme="",appearanceOwner=null;
function syncDeskTheme(){
 const owner=R.owner()||"guest",s=R.snapshot(),p=savedPalette(owner);
 const hint=owner===launchOwner?launchTheme:null,verified=normalTheme(s.deskTheme);
 const theme=(s.linked?verified||p?.theme||hint:p?.theme||hint||verified)||"abenext";
 const colors=palettes[theme],local=p?.theme===theme?p:null;
 const primary=local?.primary||colors[0],secondary=local?.secondary||colors[1];
 const fingerprint=[owner,theme,primary,secondary].join(":");
 if(fingerprint===appliedTheme)return;
 appliedTheme=fingerprint;
 const root=document.documentElement;root.dataset.theme=theme;
 const tokens={"--desk-primary":primary,"--desk-secondary":secondary,
 "--desk-header-primary":darken(primary),"--desk-header-secondary":darken(secondary),
 "--on-strong":contrast(primary,"#ffffff")>=4.5?"#ffffff":"#000000"};
 for(const [name,value] of Object.entries(tokens))root.style.setProperty(name,value);
}
window.addEventListener("abe-game-records",syncDeskTheme);
window.addEventListener("storage",e=>{
 if(e.key!==colorKey+R.owner())return;
 syncDeskTheme();
 if(navigator.onLine)R.sync();
});
syncDeskTheme();
function appearanceKey(owner){return "appearance:"+(/^[a-f0-9]{64}$/.test(owner||"")?owner:"guest");}
function applyAppearance(mode,persist=false){
 mode=mode==="light"?"light":"dark";
 document.documentElement.dataset.appearance=mode;
 for(const button of all("button[data-appearance]"))button.setAttribute("aria-pressed",String(button.dataset.appearance===mode));
 if(persist)put(appearanceKey(R.owner()),mode);
}
function syncAppearance(){
 const owner=R.owner()||"guest";
 if(owner!==appearanceOwner){appearanceOwner=owner;applyAppearance(get(appearanceKey(owner)));}
}
for(const button of all("button[data-appearance]"))button.addEventListener("click",()=>applyAppearance(button.dataset.appearance,true));
window.addEventListener("abe-game-records",syncAppearance);
window.addEventListener("storage",event=>{if(event.key===keyPrefix+appearanceKey(R.owner()))applyAppearance(event.newValue);});
syncAppearance();

const accentColor=()=>getComputedStyle(document.documentElement).getPropertyValue("--desk-primary").trim()||"#5546c4";
let current="snake",state,phase="ready",raf=0,last=0,acc=0,roundRecord=null,activeSeconds=0,stageLevel=1,drag=null,pointerTarget=null,activePointer=null,touchOrigin=null;
const isAdventure=id=>id==="snow";
const noDirs=()=>M.has(current)||["fruit","bubble","tic","ludo","chess","pool"].includes(current);
const scoreNow=()=>state.score;
// Style preferences belong to individual games and local ERP profiles.
// Changing one skin never creates a round or changes its score, level or position.
const skinMemory=new Map();
let skinOwner=R.owner()||"guest";
function skinKey(id,owner=R.owner()){return "game-style:"+(/^[a-f0-9]{64}$/.test(owner||"")?owner:"guest")+":"+id;}
function selectedSkin(id){const key=skinKey(id);return S.normal(id,skinMemory.has(key)?skinMemory.get(key):get(key));}
function syncSkinControl(){
 const control=$("game-style");if(!control)return;
 const skin=selectedSkin(current);
 if(control.dataset.game!==current){
  control.replaceChildren();
  for(const [id,label] of S.options(current)){const option=document.createElement("option");option.value=id;option.textContent=label;control.append(option);}
  control.dataset.game=current;
 }
 control.value=skin;$("arena").dataset.gameStyle=skin;
}
function changeSkin(value){
 const id=current,key=skinKey(id),skin=S.normal(id,value);
 if(isAdventure(id))return; // Snow Adventure has one graphics style.
 skinMemory.set(key,skin);put(key,skin);syncSkinControl();
 draw();renderPreviews(id);
}
$("game-style").addEventListener("change",()=>changeSkin($("game-style").value));
window.addEventListener("abe-game-records",()=>{
 const owner=R.owner()||"guest";if(owner===skinOwner)return;skinOwner=owner;
 syncSkinControl();if(state)draw();renderPreviews();
});
window.addEventListener("storage",event=>{
 for(const id of Object.keys(games)){
  const key=skinKey(id);if(event.key===keyPrefix+key){skinMemory.delete(key);if(id===current){syncSkinControl();if(state)draw();}renderPreviews(id);break;}
 }
});

function closeRound(outcome="abandoned"){
 if(!roundRecord)return;
 const rr=roundRecord;roundRecord=null;
 R.save({id:rr.id,game:rr.game,score:Math.min(100000000,Math.max(0,Math.floor(scoreNow()))),seconds:Math.min(86400,Math.floor(activeSeconds)),outcome,level:Math.max(1,Math.min(10,Number(state?.level||1)),outcome==="won"&&["brick","hockey","galaxy","tic","ludo","chess","snow","pool",...M.IDS].includes(current)?stageLevel:1)},rr.owner);
}
function full(el){try{if(!document.fullscreenElement&&el.requestFullscreen)Promise.resolve(el.requestFullscreen()).catch(()=>{});}catch(_){}}
function openArena(kind){closeZoneMenu();$("arena").hidden=false;select(kind);fitBoard();draw();full($("arena"));requestAnimationFrame(()=>{fitBoard();draw();});$("cover-start").focus({preventScroll:true});}
function closeArena(){ $("game-menu").open=false;A.activity("solo",false);closeRound(state?.won?"won":"abandoned");stopLoop();phase="ready";$("arena").hidden=true;if(document.fullscreenElement===$("arena"))document.exitFullscreen?.().catch(()=>{});renderProfile();}
function renderProfile(){
 const data=R.summary(),rows=Object.values(data),s=R.snapshot();
 $("total-played").textContent=String(rows.reduce((n,a)=>n+a.played,0));$("total-time").textContent=(rows.reduce((n,a)=>n+a.seconds,0)/60).toFixed(1);$("total-wins").textContent=String(rows.reduce((n,a)=>n+a.wins,0));$("total-losses").textContent=String(rows.reduce((n,a)=>n+a.losses,0));
 $("player").textContent=s.displayName||(s.owner==="guest"?"Local guest":s.busy?"Checking player…":"ERP player");
 $("player").title=s.displayName||"Player name is available after ERP sign-in";
 $("sync-status").textContent=!s.storageOK?"Browser storage unavailable; keep this tab open.":s.busy?"Syncing with ERP…":s.owner==="guest"?"Guest play stays on this browser. Open from ERP to save under your user.":s.linked?(s.pending?s.pending+" scores awaiting sync.":"Scores synced with ERP."):(s.pending?s.pending+" pending rounds. Reconnect with the same ERP account to sync.":"Offline or ERP session unavailable. Scores are saved locally.");
 $("sync-now").disabled=s.busy;
 const pane=$("personal-games");pane.replaceChildren();
 for(const [id,g] of Object.entries(games).concat(data.runner?[["runner",{name:"Adventure Game (Legacy)"}]]:[])){const a=data[id],box=document.createElement("div"),name=document.createElement("small"),best=document.createElement("strong"),detail=document.createElement("small");name.textContent=g.name;best.textContent=a?.best==null?"—":String(a.best);detail.textContent=(a?.played||0)+" played · Level "+(a?.level||1)+"/10";box.append(name,best,detail);pane.append(box);}
}
let leaderRequest=0;
window.addEventListener("abe-game-profile-changing",()=>{leaderRequest++;$("leaderboard").textContent="Connect to ERP to view rankings.";});
async function loadLeader(){const token=++leaderRequest,owner=R.owner(),host=$("leaderboard"),game=$("leader-game").value||"snake";host.textContent="Loading rankings…";
 try{const rows=await R.leaderboard(game);if(token!==leaderRequest||owner!==R.owner())return;if(!Array.isArray(rows)||!rows.length){host.textContent="No ranked scores yet.";return;}
 const table=document.createElement("table"),head=document.createElement("tr");for(const label of ["Rank","Player","Best score"]){const th=document.createElement("th");th.textContent=label;head.append(th);}table.append(head);
 for(const row of rows){const tr=document.createElement("tr");if(row.player==="You")tr.className="me";for(const v of [row.rank,row.player,row.best]){const td=document.createElement("td");td.textContent=String(v);tr.append(td);}table.append(tr);}host.replaceChildren(table);
 }catch(_){if(token===leaderRequest)host.textContent="Rankings are available when signed in and connected to ERP.";}
}
function best(){return R.summary()[current]?.best??null;}
let displayedBest=null;
function stats(refresh=false){if(refresh)displayedBest=best();const values={"score-label":"Score","score":String(scoreNow()),"best":displayedBest===null?"—":String(displayedBest),"best-label":"Best","level":String(state?.level||1)+"/10"};for(const [id,value] of Object.entries(values))if($(id).textContent!==value)$(id).textContent=value;}
function status(t){$("game-status").textContent=t;}
function overlay(title,desc,button){$("cover-title").textContent=title;$("cover-text").textContent=desc;$("cover-start").textContent=button;$("cover-online").hidden=!(current==="ludo"&&phase==="ready");cover.hidden=false;}
function stopLoop(){clearFruitBlade();A.activity("solo",false);if(raf)cancelAnimationFrame(raf);raf=0;last=0;if(isAdventure(current)&&state){state.buffer=0;state.upHeld=false;}drag=null;pointerTarget=null;activePointer=null;touchOrigin=null;for(const k of Object.keys(keys))delete keys[k];}
function startLoop(){if(!raf){A.activity("solo",true,isAdventure(current)?"adventure-"+state.world:current);raf=requestAnimationFrame(tick);}}
function worldWidth(){const a=$("play-area"),w=a?.clientWidth||0,h=a?.clientHeight||0;return w>0&&h>0?Math.max(360,Math.min(1600,Math.round(480*w/h))):720;}
let fruitUnlocked=1;
function fruitBladeKey(){return "fruit-blade:"+ (R.owner()||"guest");}
function fruitBladeType(){return get(fruitBladeKey())==="knife"?"knife":"sword";}
function fruitLevelChoices(){
 const saved=Math.min(10,Math.max(1,Math.floor(Number(R.summary().fruit?.level)||1)));
 fruitUnlocked=Math.max(saved,current==="fruit"?Math.min(10,Number(state?.level)||1):1);
 const select=$("fruit-start-level");
 if(select.options.length!==fruitUnlocked){
  select.replaceChildren();
  for(let i=1;i<=fruitUnlocked;i++){const option=document.createElement("option");option.value=String(i);option.textContent="Level "+i;select.append(option);}
 }
 select.value=String(Math.min(fruitUnlocked,stageLevel));
}
function syncMorePanel(){
 const show=M.has(current)&&!!state,panel=$("more-panel"),arena=$("arena");panel.hidden=!show;
 if(!show){delete arena.dataset.more;return;}
 arena.dataset.more="1";state.viewPhase=phase;state.view=boardWindow();
 const v=M.panel(current,state.game,1,{phase,anim:state.anim});
 if(panel.dataset.turn!==v.turn)panel.dataset.turn=v.turn;
 for(const [id,t] of [["more-title",v.title],["more-note",v.note],["more-you",v.me],["more-cpu",v.other]])if($(id).textContent!==t)$(id).textContent=t;
}
function syncPoolPanel(){
 syncMorePanel();
 const panel=$("solo-pool-panel"),show=current==="pool"&&!!state;panel.hidden=!show;if(!show)return;
 state.viewPhase=phase;state.cueStyle=P.cuePreference(R.owner());
 if($("pool-cue").value!==state.cueStyle)$("pool-cue").value=state.cueStyle;
 $("pool-cue").disabled=!!state.shot;
 const b=state.game,ready=phase==="running"&&!state.shot&&b.turn===1&&!state.over&&!$("game-menu").open&&!$("game-help-dialog").open;
 const title=phase==="ready"?"Ready to break":phase==="paused"?"Paused — press Resume":phase==="over"?(state.draw?"Draw":state.won?"You won!":"Computer won"):state.shot?"Balls rolling…":b.turn===1?"Your turn — left-click to shoot":"Computer is aiming…";
 panel.dataset.turn=phase==="running"?(b.turn===1?"blue":"red"):"neutral";
 for(const [id,v] of [["pool-title",title],["pool-note",b.message],["pool-you",(b.groups[0]||"Open")+" · "+P.remaining(b,1)+" left"],["pool-cpu",(b.groups[1]||"Open")+" · "+P.remaining(b,2)+" left"],["pool-power-label",state.power+"%"]])if($(id).textContent!==v)$(id).textContent=v;
 $("pool-shoot").disabled=!ready;$("pool-power").disabled=!ready;
 if(Number($("pool-power").value)!==state.power)$("pool-power").value=String(state.power);
}
function soloPoolShoot(){if(current!=="pool"||phase!=="running"||$("game-menu").open||$("game-help-dialog").open)return;if(P.shoot(state)){A.cue("pool-shot");draw();}}
$("pool-power").addEventListener("input",()=>{if(current==="pool"&&!state.shot&&state.game.turn===1){state.power=Number($("pool-power").value);draw();}});
$("pool-shoot").addEventListener("click",soloPoolShoot);
$("pool-cue").addEventListener("change",()=>{if(current==="pool"&&state&&!state.shot){P.saveCue(R.owner(),$("pool-cue").value);draw();}});
function syncHockeyPanel(){
 const panel=$("solo-hockey-panel"),show=current==="hockey"&&!!state;
 panel.hidden=!show;if(!show)return;
 const title=phase==="ready"?"Ready to play":phase==="paused"?"Paused — press Resume":phase==="over"?(state.won?"You won!":"Computer won"):state.serve>0?state.message:"Computer: "+state.cpuMode;
 const note=phase==="over"?"Final score · First to five goals":phase==="paused"?"Resume to continue the rally":state.serve>0?"Get ready for the next puck":"Defend your goal and aim for the opposite side.";
 const tone=phase==="running"&&state.serve<=0?(state.cpuMode==="Striking"||state.cpuMode==="Clearing puck"?"attack":state.cpuMode==="Defending"?"defend":"neutral"):"neutral";
 if(panel.dataset.mode!==tone)panel.dataset.mode=tone;
 for(const [id,value] of [["hockey-state-title",title],["hockey-state-note",note],["hockey-your-goals",String(state.playerGoals)],["hockey-cpu-goals",String(state.cpuGoals)]]){
  if($(id).textContent!==value)$(id).textContent=value;
 }
}
function syncFruitPanel(){
 const panel=$("solo-fruit-panel"),show=current==="fruit"&&!!state;
 panel.hidden=!show;
 if(!show){delete $("arena").dataset.fruitBlade;return;}
 const lives=String(state.lives),title=phase==="ready"?"Ready to slice":phase==="paused"?"Paused — press Resume":phase==="over"?state.won?"Level complete!":"Game over":state.comboTime>0&&state.combo>=2?state.combo+" fruit combo!":"Slice the fruit";
 const note=phase==="over"?state.reason||("Score "+state.score):phase==="ready"?"Choose a level and blade, then Start Game.":phase==="paused"?"Your fruit and score are saved in this round.":"Move your mouse through fruit, or swipe on touch. Avoid bombs.";
 for(const [id,value] of [["fruit-status-title",title],["fruit-status-note",note],["fruit-lives",lives]])if($(id).textContent!==value)$(id).textContent=value;
 $("fruit-start-level").disabled=phase==="running"||phase==="paused";
 $("fruit-blade-type").value=state.bladeType;
 if($("arena").dataset.fruitBlade!==(phase==="running"&&state.blade?"active":"idle"))$("arena").dataset.fruitBlade=phase==="running"&&state.blade?"active":"idle";
}
$("fruit-start-level").addEventListener("change",()=>{
 if(current!=="fruit"||!["ready","over"].includes(phase))return;
 const level=Number($("fruit-start-level").value);
 if(!Number.isInteger(level)||level<1||level>fruitUnlocked)return;
 stageLevel=level;state=fresh();phase="ready";
 overlay("Fruit Slice","Move your blade across fruit. Avoid bombs.","Start Game");
 draw();stats(true);
});
$("fruit-blade-type").addEventListener("change",()=>{
 if(current!=="fruit"||!state)return;
 state.bladeType=$("fruit-blade-type").value==="knife"?"knife":"sword";put(fruitBladeKey(),state.bladeType);draw();
});
function clearFruitBlade(){if(current==="fruit"&&state){state.blade=null;drag=null;delete $("arena").dataset.fruitBlade;}}
let adventureUnlocked=1;
function adventureLevelChoices(){
 const saved=Math.min(10,Math.max(1,Math.floor(Number(R.summary()[current]?.level)||1)));
 adventureUnlocked=Math.min(10,Math.max(saved,stageLevel));
 const select=$("adventure-level");
 if(select.options.length!==adventureUnlocked){
  select.replaceChildren();
  for(let i=1;i<=adventureUnlocked;i++){const option=document.createElement("option");option.value=String(i);option.textContent="Level "+i;select.append(option);}
 }
 select.value=String(Math.min(adventureUnlocked,stageLevel));
}
function adventureCover(){
 const name=V.worlds[state.world].name;
 overlay(name,"Jump over gaps and obstacles, collect coins and reach the gate.","Start Adventure");
}
function syncAdventurePanel(){
 const panel=$("solo-adventure-panel"),show=isAdventure(current)&&!!state?.world;
 panel.hidden=!show;if(!show){delete $("arena").dataset.adventureWorld;return;}
 const info=V.worlds[state.world],active=phase==="running"||phase==="paused";
 const title=phase==="ready"?info.name:phase==="paused"?"Paused — press Resume":phase==="over"?state.won?"Adventure complete!":"Game over":state.notice>0?state.message:info.name;
 const note=phase==="over"?state.won?"You reached the gate!":state.reason:phase==="paused"?"Your checkpoint and score remain in this round.":"Click / tap · Arrow Up / Space to jump";
 const progress=state.won?100:Math.min(99,Math.round(state.pos/state.end*100));
 for(const [id,value] of [["adventure-title",title],["adventure-note",note],["adventure-lives",String(state.lives)],["adventure-coins",String(state.coinsCollected)],["adventure-percent",progress+"%"]]){
  if($(id).textContent!==value)$(id).textContent=value;
 }
 if(Number($("adventure-progress").value)!==progress)$("adventure-progress").value=progress;
 $("adventure-level").disabled=active;
 if($("arena").dataset.adventureWorld!==state.world){
  $("arena").dataset.adventureWorld=state.world;
  for(const b of all("[data-dir]")){
   const d=b.dataset.dir;b.hidden=d!=="up";
   if(d==="up"){b.textContent="Jump ↑";b.setAttribute("aria-label","Jump");}
  }
 }
}
$("adventure-level").addEventListener("change",()=>{
 if(!isAdventure(current)||!["ready","over"].includes(phase))return;
 const level=Number($("adventure-level").value);
 if(!Number.isInteger(level)||level<1||level>adventureUnlocked)return;
 stageLevel=level;state=fresh();phase="ready";$("pause").disabled=true;adventureCover();draw();stats(true);
});
function fresh(){
 if(M.has(current))return M.create(current,stageLevel);
 if(current==="pool")return P.create(stageLevel);
 if(current==="brick"){const x=E.brick();x.level=stageLevel;x.vx*=1+stageLevel*.08;x.vy*=1+stageLevel*.08;return x;}
 if(current==="fruit"){const f=E.fruit(stageLevel,worldWidth());f.bladeType=fruitBladeType();return f;}
 if(["bubble","galaxy","hockey"].includes(current))return E[current](stageLevel,worldWidth());
 if(isAdventure(current))return N.runner(stageLevel,worldWidth());
 if(["tic","ludo","chess"].includes(current))return N[current](stageLevel);
 const x=current==="snake"?E.snake():E.runner(current);x.level=1;return x;
}
function select(kind){if(!Object.hasOwn(games,kind))return;closeRound(state?.won?"won":"abandoned");stopLoop();current=kind;canvas.style.cursor="";$("game-menu").open=false;$("arena").dataset.game=kind;syncSkinControl();stageLevel=["fruit","snow"].includes(kind)?1:Math.min(10,Math.max(1,Number(R.summary()[kind]?.level||1)));pointerTarget=null;drag=null;state=fresh();phase="ready";if(kind==="fruit")fruitLevelChoices();if(isAdventure(kind))adventureLevelChoices();acc=0;
 all("[data-game]").forEach(b=>{const active=b.dataset.game===kind;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active));});
 $("game-title").textContent=games[kind].name;$("instructions").textContent=games[kind].help;$("instructions").title=games[kind].help;
 canvas.hidden=false;$("directions").hidden=noDirs();
 delete $("arena").dataset.adventureWorld;
 all("[data-dir]").forEach(b=>{const d=b.dataset.dir;b.hidden=["car","brick"].includes(kind)&&["up","down"].includes(d);b.textContent=({left:"←",right:"→",up:"↑",down:"↓"})[d];b.setAttribute("aria-label","Move "+d);});
 $("pause").disabled=true;$("pause").textContent="Pause";
 
 draw();stats(true);if(isAdventure(kind))adventureCover();else if(kind==="fruit")overlay("Fruit Slice","Choose your blade and level. Move the mouse or swipe through fruit.","Start Game");else if(kind==="ludo")overlay("Ludo","Choose computer or online play. Roll a six to bring a token out of base.","Play with Computer");else overlay("Ready to play?","Press Start Game to begin.","Start Game");status("Ready: "+games[kind].name);syncLudoPanel();
}
function start(){$("game-menu").open=false;closeRound(state?.won?"won":"abandoned");stopLoop();state=fresh();phase="running";acc=activeSeconds=0;roundRecord={id:R.randomID(),game:current,owner:R.owner()};cover.hidden=true;$("pause").disabled=false;$("pause").textContent="Pause";canvas.focus({preventScroll:true});fitBoard();draw();stats(true);status("Game started.");A.cue("start");startLoop();}
function togglePause(){if(phase==="running"){phase="paused";stopLoop();$("pause").textContent="Resume";if(["ludo","chess","snow","pool"].includes(current))cover.hidden=true;else overlay("Paused","Take your time. Resume whenever you are ready.","Resume");status("Game paused.");syncLudoPanel();syncChessPanel();syncFruitPanel();syncHockeyPanel();syncAdventurePanel();syncPoolPanel();if(["chess","fruit","hockey","snow","pool"].includes(current))draw();A.cue("pause");}
 else if(phase==="paused"){phase="running";cover.hidden=true;$("pause").textContent="Pause";canvas.focus({preventScroll:true});status("Game resumed.");syncLudoPanel();syncChessPanel();syncFruitPanel();syncHockeyPanel();syncAdventurePanel();syncPoolPanel();startLoop();}}
function finish(win=false){
 stopLoop();phase="over";const level=state.level||1,staged=["brick","hockey","galaxy","tic","ludo","chess","snow","pool",...M.IDS].includes(current);
 if(win&&staged)stageLevel=Math.min(10,level+1);
 const outcome=win?"won":state.draw?"draw":"lost";
 closeRound(outcome);stats(true);$("pause").disabled=true;$("pause").textContent="Pause";
 if(current==="bubble")stageLevel=Math.max(stageLevel,level);
 if(current==="fruit")fruitLevelChoices();
 if(isAdventure(current))adventureLevelChoices();
 const next=win&&staged&&level<10;
 const title=next?"Level "+level+" complete!":win?"You cleared Level "+level+"!":state.draw?"Draw":"Game over";
 overlay(title,("Score: "+state.score+". ")+(current==="fruit"&&state.reason?state.reason+" ":current==="hockey"?"Final goals: "+state.playerGoals+" : "+state.cpuGoals+". ":isAdventure(current)?"Coins: "+state.coinsCollected+". "+(state.reason||"")+" ":"")+(next?"Level "+stageLevel+" unlocked.":""),next?"Next Level":"Play Again");
 status(title);syncLudoPanel();syncChessPanel();syncFruitPanel();syncHockeyPanel();syncAdventurePanel();syncPoolPanel();A.cue(win?"win":state.draw?"draw":"lose");
}
// Chess, Ludo, Tic-Tac-Toe and Pool stand still between moves: draw them again only
// when something visible changed. Whatever is moving still gets every frame.
const stillGames=new Set(["chess","ludo","tic","pool",...M.IDS]);let boardKey="";
function needsFrame(){
 if(!stillGames.has(current)||state.anim||state.shot||state.over){boardKey="";return true;}
 const root=document.documentElement,key=JSON.stringify([current,current==="chess"?state.game.fen():0,state,selectedSkin(current),canvas.width,canvas.height,$("game-menu").open,$("game-help-dialog").open,root.dataset.theme,root.dataset.appearance],(k,v)=>k==="wait"||k==="acc"||k==="deck"||k==="cues"?undefined:v);
 if(key===boardKey)return false;
 boardKey=key;return true;
}
function tick(now){raf=0;if(phase!=="running")return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;activeSeconds+=dt;const before=scoreNow();
 if(current==="snake"){acc+=dt;const interval=Math.max(.055,.145-state.score*.00018);while(acc>=interval&&!state.over){acc-=interval;E.snakeStep(state);}}
 else if(current==="brick"){E.brickStep(state,dt/2,keys);E.brickStep(state,dt/2,keys);}
 else if(current==="fruit"){const lives=state.lives;E.fruitStep(state,dt);if(state.lives<lives)A.cue("miss");}
 else if(current==="bubble")E.bubbleStep(state,dt);
 else if(current==="galaxy")E.galaxyStep(state,dt,pointerTarget?{...keys,target:pointerTarget}:keys);
 else if(current==="pool"){
  const hits=state.hitSerial,pots=state.potSerial,shots=state.shotSerial;
  P.step(state,dt);if(state.shotSerial!==shots)A.cue("pool-shot");if(state.hitSerial!==hits)A.cue("pool-hit");if(state.potSerial!==pots)A.cue("pool-pocket");
 }
 else if(M.has(current)){M.step(state,dt);for(const c of state.cues.splice(0))A.cue(c);}
 else if(current==="hockey"){
  const hits=state.hitSerial,walls=state.wallSerial,goals=state.goalSerial,playerGoals=state.playerGoals;
  const target=pointerTarget&&!$("game-menu").open?{...keys,target:pointerTarget}:keys;
  E.hockeyStep(state,dt,target);
  if(state.hitSerial!==hits)A.cue("hockey-hit");
  if(state.wallSerial!==walls)A.cue("hockey-wall");
  if(state.goalSerial!==goals)A.cue(state.playerGoals>playerGoals?"hockey-goal":"hockey-concede");
 }
 else if(current==="car")E.runnerStep(state,dt,keys);
 else if(isAdventure(current)){
  const jumps=state.jumpSerial,coins=state.coinSerial,hits=state.hitSerial,check=state.checkpointSerial;
  N.runnerStep(state,dt,keys);
  if(state.jumpSerial!==jumps)A.cue("adventure-jump");
  if(state.coinSerial!==coins)A.cue("adventure-coin");
  if(state.hitSerial!==hits)A.cue("adventure-hit");
  else if(state.checkpointSerial!==check)A.cue("adventure-checkpoint");
 }
 else if(current==="ludo"){
  const prev=state.anim;N.ludoStep(state,dt);
  if(state.anim)A.ludoFrame(state.anim);
  else if(prev){A.ludoFrame(prev,prev.duration);if(prev.captured?.length)A.cue("capture");}
 }
 else if(["tic","chess"].includes(current))N[current+"Step"](state,dt);
 if(["snake","car"].includes(current))state.level=Math.min(10,1+Math.floor(state.score/(current==="snake"?50:100)));
 if(!M.has(current)&&!["car","snow","fruit","hockey","pool"].includes(current)&&scoreNow()>before)A.cue("score");if(needsFrame()){const key=boardKey;draw();boardKey=key;}stats();if(state.over){finish(!!state.won);return;}startLoop();
}
function round(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
function line(x1,y1,x2,y2,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function polygon(points,fill){ctx.fillStyle=fill;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function drawSnake(){ctx.fillStyle="#101f23";ctx.fillRect(0,0,720,480);
 for(let y=0;y<16;y++)for(let x=0;x<24;x++)if((x+y)%2===0){ctx.fillStyle="#14272a";ctx.fillRect(x*30,y*30,30,30);}
 if(state.food){const x=state.food.x*30+15,y=state.food.y*30+15;ctx.fillStyle="#ff7585";ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();round(x-2,y-12,4,6,2,"#8ee7b4");}
 state.body.slice().reverse().forEach((p,i)=>{const head=i===state.body.length-1;round(p.x*30+2,p.y*30+2,26,26,7,head?"#9af5c4":"#49ae84");
 if(head){const x=p.x*30,y=p.y*30;const eyes=state.dir==="left"?[[8,8],[8,20]]:state.dir==="right"?[[22,8],[22,20]]:state.dir==="up"?[[8,8],[22,8]]:[[8,22],[22,22]];for(const a of eyes)round(x+a[0]-2,y+a[1]-2,4,4,2,"#102b24");}});
}
function drawSpace(){const grad=ctx.createLinearGradient(0,0,720,480);grad.addColorStop(0,"#080e20");grad.addColorStop(1,"#20274d");ctx.fillStyle=grad;ctx.fillRect(0,0,720,480);
 for(let i=0;i<85;i++){const x=(i*173+19)%720,y=(i*97+state.elapsed*(22+i%5*15))%480;ctx.fillStyle=i%5===0?"#b6d7ff":"#ffffff55";ctx.fillRect(x,y,i%5===0?2:1,i%5===0?3:1);}
 for(const o of state.objects){if(o.bonus){polygon([[o.x,o.y-14],[o.x+10,o.y],[o.x,o.y+14],[o.x-10,o.y]],"#70f5d0");}
 else{const w=o.w/2;polygon([[o.x-w,o.y-5],[o.x-w*.5,o.y-16],[o.x+w*.65,o.y-15],[o.x+w,o.y+5],[o.x+w*.4,o.y+17],[o.x-w*.7,o.y+12]],"#8b879b");round(o.x-w*.35,o.y-7,w*.7,8,4,"#646275");}}
 const x=state.x,y=state.y;polygon([[x-9,y+17],[x,y+34+Math.sin(state.elapsed*22)*5],[x+9,y+17]],"#ffb56b");polygon([[x,y-27],[x+26,y+20],[x,y+12],[x-26,y+20]],accentColor());polygon([[x,y-14],[x+8,y+4],[x-8,y+4]],"#25355a");
}
function vehicle(x,y,c,player){round(x-31,y-29,7,18,3,"#141a24");round(x+24,y-29,7,18,3,"#141a24");round(x-31,y+12,7,18,3,"#141a24");round(x+24,y+12,7,18,3,"#141a24");round(x-25,y-43,50,86,11,c);round(x-18,y-25,36,17,5,"#263346");round(x-18,y+12,36,16,5,"#334357");round(x-18,y-38,10,5,2,"#fff0c0");round(x+8,y-38,10,5,2,"#fff0c0");round(x-18,y+34,10,5,2,"#ff677d");round(x+8,y+34,10,5,2,"#ff677d");if(player)round(x-3,y-5,6,11,2,"#ffffffb0");}
function drawCar(){ctx.fillStyle="#172a26";ctx.fillRect(0,0,720,480);ctx.fillStyle="#293343";ctx.fillRect(90,0,540,480);
 line(96,0,96,480,"#e2d4b5",5);line(624,0,624,480,"#e2d4b5",5);
 const shift=state.elapsed*(220+Math.min(390,state.elapsed*6))%78;
 for(let y=-78+shift;y<480;y+=78){line(270,y,270,y+37,"#ffffff60",3);line(450,y,450,y+37,"#ffffff60",3);}
 for(const o of state.objects)vehicle(o.x,o.y,["#df795d","#8da8c5","#e4b35e"][Math.round(o.x/180)%3],false);
 vehicle(state.x,state.y,accentColor(),true);}
function drawBrick(){ctx.fillStyle="#111b30";ctx.fillRect(0,0,720,480);for(const b of state.blocks)if(b.live)round(b.x,b.y,76,20,5,["#8f7aef","#599dcc","#4fba98","#e9b85f","#dd8c79","#c470b3"][Math.floor((b.y-40)/25)]);round(state.x-58,432,116,12,6,accentColor());ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(state.bx,state.by,8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#c4cee1";ctx.font="16px system-ui";ctx.fillText("Lives: "+state.lives,18,467);}
// Full-width playfield: keep logical simulation coordinates and pointer mapping
// consistent while the displayed canvas fills both viewport axes.
function boardWindow(){const area=$("play-area");return state?.w?{x:0,w:state.w}:N.boardView(current,area.clientWidth,area.clientHeight);}
function fitBoard(){
 const area=$("play-area");if($("arena").hidden||!area.clientWidth||!area.clientHeight)return;
 const w=Math.max(1,area.clientWidth-4),h=Math.max(1,area.clientHeight-4);
 const ratio=boardWindow().w/480,width=Math.max(1,Math.min(w,h*ratio)),height=Math.max(1,width/ratio),dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1),Math.sqrt(5000000/(width*height)));
 canvas.style.width=width+"px";canvas.style.height=height+"px";
 const pw=Math.max(1,Math.round(width*dpr)),ph=Math.max(1,Math.round(height*dpr));
 if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
}
// Any draw outside the loop (pause, style, resize) makes the loop draw once more.
function draw(){boardKey="";syncLudoPanel();syncChessPanel();syncFruitPanel();syncHockeyPanel();syncAdventurePanel();syncPoolPanel();if(!ctx||!state)return;
 const view=boardWindow(),scale=canvas.width/view.w;ctx.setTransform(scale,0,0,canvas.height/480,-view.x*scale,0);
 ctx.save();try{S.draw(current,selectedSkin(current),ctx,state);}finally{ctx.restore();}
}
function resizeBoard(){if(!$("arena").hidden){clearFruitBlade();fitBoard();if(phase!=="running")draw();}}
if(typeof ResizeObserver!=="undefined")new ResizeObserver(resizeBoard).observe($("play-area"));
window.addEventListener("resize",resizeBoard,{passive:true});
document.addEventListener("fullscreenchange",resizeBoard);
function move(d,repeat=false){if(phase!=="running"||noDirs())return;if(current==="galaxy"||current==="hockey")pointerTarget=null;if(current==="snake")E.turn(state,d);else if(current==="car"){if(!repeat&&d==="left")E.lane(state,-1);if(!repeat&&d==="right")E.lane(state,1);}else if(isAdventure(current)){if(d==="up"&&!repeat)N.runnerClick(state,0,0,true);}else keys[d]=true;}
const keymap={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",a:"left",d:"right",w:"up",s:"down"};
window.addEventListener("keydown",e=>{if($("install-dialog").open||$("zone-menu").open||$("game-menu").open||$("game-help-dialog").open||$("room-help-dialog").open||e.ctrlKey||e.metaKey||e.altKey||["SELECT","OPTION","INPUT","TEXTAREA"].includes(e.target?.tagName))return;const key=e.key.length===1?e.key.toLowerCase():e.key,d=keymap[key];if(phase==="running"&&M.has(current)&&e.target?.tagName!=="BUTTON"&&M.key(state,e.key.length===1?key:e.key)){e.preventDefault();}else if(d&&phase==="running"&&!noDirs()){e.preventDefault();move(d,e.repeat);}else if(key===" "&&current==="pool"&&phase==="running"&&e.target?.tagName!=="BUTTON"){e.preventDefault();if(!e.repeat)soloPoolShoot();}else if(key===" "&&isAdventure(current)&&phase==="running"&&e.target?.tagName!=="BUTTON"){e.preventDefault();if(!e.repeat)move("up");}else if((key===" "||key==="p")&&["running","paused"].includes(phase)&&e.target?.tagName!=="BUTTON"){e.preventDefault();if(!e.repeat)togglePause();}});
window.addEventListener("keyup",e=>{const key=e.key.length===1?e.key.toLowerCase():e.key,d=keymap[key];if(d)delete keys[d];});
all("[data-dir]").forEach(b=>{const d=b.dataset.dir;b.addEventListener("pointerdown",e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}move(d);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>{delete keys[d];});b.addEventListener("click",e=>{if(e.detail===0&&phase==="running"){move(d);if(["hockey","brick","galaxy","snow"].includes(current))window.setTimeout(()=>{delete keys[d];},150);}});});
// Mouse, touch and pen controls for all canvas games.
function boardPoint(e){const r=canvas.getBoundingClientRect();const v=boardWindow();return {x:Math.max(v.x,Math.min(v.x+v.w,v.x+(e.clientX-r.left)*v.w/Math.max(1,r.width))),y:Math.max(0,Math.min(480,(e.clientY-r.top)*480/Math.max(1,r.height)))};}
function fruitPointer(p,cut=false){
 if(current!=="fruit"||phase!=="running"||state.over||$("game-menu").open||$("game-help-dialog").open)return;
 const from=cut?{x:p.x-3,y:p.y}:drag;
 const hits=from?E.fruitSwipe(state,from.x,from.y,p.x,p.y):E.fruitSwipe(state,p.x,p.y,p.x,p.y);
 if(hits)A.cue("slice");
 if(state.over&&!state.won&&state.reason.startsWith("Bomb"))A.cue("bomb");
 drag=p;
}
function morePointer(kind,p){
 if($("game-menu").open||$("game-help-dialog").open)return;
 const ok=M.pointer(state,kind,p.x,p.y,boardWindow());for(const c of state.cues.splice(0))A.cue(c);
 if(ok&&kind==="up")A.cue("action");
}
function pointerAction(e,down){
 if(phase!=="running")return;
 const p=boardPoint(e);
 if(M.has(current)){morePointer(down?"down":"move",p);return;}
 if(current==="snake"&&down){
  const h=state.body[0],x=p.x-(h.x*30+15),y=p.y-(h.y*30+15);
  const ds=Math.abs(x)>Math.abs(y)?[x>0?"right":"left",y>0?"down":"up"]:[y>0?"down":"up",x>0?"right":"left"];
  for(const d of ds){E.turn(state,d);if(state.turn)break;}
 }else if(current==="pool"){
  if(state.shot||state.over||state.game.turn!==1||$("game-menu").open||$("game-help-dialog").open)return;
  const angle=P.aimAngle(state.game,p.x,p.y);if(angle===null)return;
  P.aim(state,p.x,p.y);
  if(down&&e.button===0&&e.pointerType==="mouse")soloPoolShoot();else draw();
 }
 else if(current==="galaxy"||current==="hockey")pointerTarget=p;
 else if(current==="car")E.lane(state,Math.max(0,Math.min(2,Math.round((p.x-180)/180)))-state.lane);
 else if(current==="brick")state.x=Math.max(58,Math.min(662,p.x));
 else if(current==="bubble"){E.bubbleAim(state,p.x,p.y);if(down){E.bubbleShoot(state);A.cue("action");}}
 else if(current==="fruit"&&down)fruitPointer(p,true);
 else if(isAdventure(current)){if(!$("game-menu").open&&!$("game-help-dialog").open)N.runnerClick(state,p.x,p.y,down);}
 else if(down&&current==="ludo"){if(N.ludoClick(state,p.x,p.y)){A.ludoFrame(state.anim);draw();}}
 else if(down&&["tic","chess"].includes(current)){N[current+"Click"](state,p.x,p.y);A.cue("action");}
}
// A single captured pointer controls the game. Mouse hover remains supported.
canvas.addEventListener("pointerdown",e=>{
 if(current==="ludo")return; // board games use a completed click, not a held pointer
 if(phase!=="running"||e.isPrimary===false||activePointer!==null||e.button>0)return;
 e.preventDefault();activePointer=e.pointerId;
 try{canvas.setPointerCapture(e.pointerId);}catch(_){}
 if(e.pointerType==="touch"&&(current==="snake"||current==="bubble")){
  touchOrigin={x:e.clientX,y:e.clientY};if(current==="bubble")pointerAction(e,false);
 }else pointerAction(e,true);
});
canvas.addEventListener("click",e=>{
 if(current!=="ludo"||phase!=="running"||e.button!==0||$("game-menu").open||$("game-help-dialog").open)return;
 pointerAction(e,true);
});
canvas.addEventListener("pointermove",e=>{
 if(current==="ludo"){
  const p=boardPoint(e),ok=phase==="running"&&!state?.anim&&state?.game?.turn===1&&!$("game-menu").open&&!$("game-help-dialog").open&&N.hit("ludo",state.game,p.x,p.y);
  canvas.style.cursor=ok?"pointer":"default";return;
 }
 if(phase!=="running"||e.isPrimary===false||(activePointer!==null&&activePointer!==e.pointerId))return;
 if(e.pointerType==="touch"&&activePointer===null)return;
 const p=boardPoint(e);
 if(current==="snake"&&touchOrigin){
  const dx=e.clientX-touchOrigin.x,dy=e.clientY-touchOrigin.y;
  if(Math.hypot(dx,dy)>16){E.turn(state,Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up");touchOrigin={x:e.clientX,y:e.clientY,moved:true};}
 }else if(current==="fruit"){
  const r=canvas.getBoundingClientRect();if($("game-menu").open||$("game-help-dialog").open||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){clearFruitBlade();return;}
  if(e.pointerType==="mouse"||activePointer===e.pointerId)fruitPointer(p);
 }
 else if(["car","brick","bubble","galaxy","hockey","snow","pool",...M.IDS].includes(current))pointerAction(e,false);
});
function releasePointer(e,complete){
 if(activePointer!==e.pointerId)return;
 if(M.has(current)&&phase==="running"){const p=boardPoint(e);morePointer(complete?"up":"cancel",p);}
 if(complete&&phase==="running"&&touchOrigin){
  if(current==="bubble"||(current==="snake"&&!touchOrigin.moved))pointerAction(e,true);
 }
 if(current==="fruit"){if(e.pointerType==="mouse"&&complete)drag=null;else clearFruitBlade();}
 activePointer=null;touchOrigin=null;drag=null;
}
canvas.addEventListener("pointerup",e=>releasePointer(e,true));
for(const ev of ["pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>releasePointer(e,false));
canvas.addEventListener("pointerleave",()=>{if(current==="fruit")clearFruitBlade();if(activePointer===null&&(current==="galaxy"||current==="hockey"))pointerTarget=null;});

// Accessible Ludo buttons mirror the same board actions, not a second rule engine.
function syncChessPanel(){
 const panel=$("solo-chess-panel"),shown=current==="chess"&&!!state?.game;
 panel.hidden=!shown;
 if(!shown){delete $("arena").dataset.chessTurn;return;}
 state.viewPhase=phase;
 const g=state.game,v=N.chessTurnView(g.turn(),1,phase,state.lastMove||"",phase==="running"&&g.in_check(),phase==="over"?(state.draw?"Draw":state.won?"You won!":"Computer won"):"computer");
 if(panel.dataset.turn!==v.turn)panel.dataset.turn=v.turn;
 if($("arena").dataset.chessTurn!==v.turn)$("arena").dataset.chessTurn=v.turn;
 for(const [id,value] of [["solo-chess-white","White · You"],["solo-chess-black","Black · Computer"],["solo-chess-white-state",v.white],["solo-chess-black-state",v.black],["solo-chess-turn",v.title],["solo-chess-last",v.note]]){
  if($(id).textContent!==value)$(id).textContent=value;
 }
}
function syncLudoPanel(){
 const panel=$("solo-ludo-panel"),shown=current==="ludo"&&!!state?.game;panel.hidden=!shown;if(!shown){delete $("arena").dataset.ludoTurn;return;}
 const b=state.game,enabled=phase==="running"&&!state.anim&&!state.over&&b.winner===null&&b.turn===1;
 const actor=state.anim?.seat||b.turn,turn=phase==="running"&&b.winner===null||phase==="running"&&!!state.anim?(actor===1?"blue":"red"):"neutral";
 if(panel.dataset.turn!==turn)panel.dataset.turn=turn;
 if($("arena").dataset.ludoTurn!==turn)$("arena").dataset.ludoTurn=turn;
 const text=phase==="ready"?"Choose Play with Computer or Play Online.":phase==="paused"?"Paused — press Resume to continue.":N.ludoHint(b,1,state.anim,false);
 const note=(state.anim?"Please wait for the animation to finish.":enabled&&b.phase==="move"?"Click a glowing token or marked destination.":state.lastLudo||"Roll a six to leave base.")+" · "+N.ludoHomeStatus(state.anim?.from||b,1);
 for(const [id,value] of [["solo-ludo-turn",text],["solo-ludo-last",note]])if($(id).textContent!==value)$(id).textContent=value;
 const roll=$("solo-ludo-roll"),label=state.anim?.kind==="roll"?"Rolling…":"Roll Dice";
 if(roll.textContent!==label)roll.textContent=label;roll.disabled=!(enabled&&b.phase==="roll");
 const legal=enabled&&b.phase==="move"?N.ludoValid(b):[];
 for(const button of all("[data-solo-ludo-token]"))button.disabled=!legal.includes(Number(button.dataset.soloLudoToken));
}
function soloLudo(a){if(current!=="ludo"||phase!=="running")return;if(N.ludoAction(state,a)){A.ludoFrame(state.anim);draw();}}
$("solo-ludo-roll").addEventListener("click",()=>soloLudo({type:"roll"}));
all("[data-solo-ludo-token]").forEach(b=>b.addEventListener("click",()=>soloLudo({type:"move",index:Number(b.dataset.soloLudoToken)})));
let ludoHelpResume=false;
$("game-how").addEventListener("click",()=>{$("game-menu").open=false;ludoHelpResume=["ludo","chess","pool",...M.IDS].includes(current)&&phase==="running";if(phase==="running")togglePause();window.AbeGameHelp.show(current,"solo");});
$("game-help-dialog").addEventListener("close",()=>{const resume=ludoHelpResume;ludoHelpResume=false;if(resume&&["ludo","chess","pool",...M.IDS].includes(current)&&phase==="paused"&&!document.hidden&&!$("arena").hidden)togglePause();});
$("cover-online").addEventListener("click",()=>{if(current!=="ludo"||phase!=="ready")return;closeArena();openZone("online-lobby");$("room-game").value="ludo";$("room-game").focus({preventScroll:true});});

// Exclusive dashboard sections: keep the same DOM, profile, filters and rooms.
const sectionIds=["games-page","online-lobby","my-stats","history-panel","competition-panel","high-scores-panel","help-panel"];
let zonePage="games-page";
function openZone(id,scroll=true){
 if(!sectionIds.includes(id)||!$("arena").hidden)return false;
 const previous=zonePage;zonePage=id;
 for(const name of sectionIds)$(name).hidden=name!==id;
 for(const b of all("[data-zone-nav]")){
  if(b.dataset.zoneNav===id)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 }
 if(scroll)$("dashboard-nav").scrollIntoView({block:"start",behavior:"auto"});
 if(previous!==id)window.dispatchEvent(new CustomEvent("abe-zone-section",{detail:{section:id,previous}}));
 return true;
}
window.AbeZoneNavigation=Object.freeze({open:openZone,current:()=>zonePage});
all("[data-zone-nav]").forEach(b=>b.addEventListener("click",()=>openZone(b.dataset.zoneNav)));
all("[data-scroll-to]").forEach(b=>b.addEventListener("click",()=>{
 const target=b.dataset.scrollTo,id=target==="game-library"?"games-page":target;
 if(openZone(id,target!=="game-library")&&target==="game-library")$(target).scrollIntoView({behavior:"smooth",block:"start"});
}));
window.addEventListener("abe-zone-section",e=>{if(e.detail?.section==="high-scores-panel")loadLeader();});
openZone("games-page",false);
all("[data-game]").forEach(b=>b.addEventListener("click",()=>openArena(b.dataset.game)));
$("game-menu").addEventListener("toggle",()=>{if($("game-menu").open){clearFruitBlade();if(current==="hockey")pointerTarget=null;if(isAdventure(current)&&phase==="running")togglePause();}});
// Dashboard and in-game settings use the same audio/appearance controls.
 function closeZoneMenu(restoreFocus=false){
  const menu=$("zone-menu");if(!menu.open)return;
  menu.open=false;if(restoreFocus)$("zone-menu-button").focus({preventScroll:true});
 }
 document.addEventListener("pointerdown",e=>{
  for(const id of ["zone-menu","game-menu"]){const menu=$(id);if(menu.open&&!menu.contains(e.target))menu.open=false;}
 });
 document.addEventListener("focusin",e=>{const menu=$("zone-menu");if(menu.open&&!menu.contains(e.target))closeZoneMenu();});
 document.addEventListener("keydown",e=>{
  if(e.key!=="Escape")return;
  for(const id of ["game-menu","zone-menu"]){if($(id).open){e.preventDefault();e.stopPropagation();$(id).open=false;$(id+"-button").focus({preventScroll:true});break;}}
 });
 for(const id of ["install-app","full-zone","back"])$(id).addEventListener("click",()=>closeZoneMenu());
 window.addEventListener("abe-zone-section",()=>closeZoneMenu());
 window.addEventListener("abe-game-profile-changing",()=>closeZoneMenu());
 window.addEventListener("pagehide",()=>closeZoneMenu());
 $("close-game").addEventListener("click",closeArena);$("full-game").addEventListener("click",()=>full($("arena")));$("full-zone").addEventListener("click",()=>full(document.documentElement));
$("sync-now").addEventListener("click",()=>R.sync());$("leader-game").addEventListener("change",loadLeader);$("leader-refresh").addEventListener("click",loadLeader);
window.addEventListener("abe-game-records",()=>{renderProfile();if(state)stats(true);if(current==="fruit"&&state&&["ready","over"].includes(phase))fruitLevelChoices();if(isAdventure(current)&&state&&["ready","over"].includes(phase))adventureLevelChoices();});window.addEventListener("abe-game-profile-changing",()=>{if(roundRecord||["fruit","snow"].includes(current)&&!$("arena").hidden){closeRound(state?.won?"won":"abandoned");stopLoop();phase="ready";$("arena").hidden=true;if(document.fullscreenElement===$("arena"))document.exitFullscreen?.().catch(()=>{});}});
window.addEventListener("pagehide",()=>{closeRound(state?.won?"won":"abandoned");stopLoop();phase="ready";$("arena").hidden=true;});
document.addEventListener("fullscreenchange",()=>{if(!["ludo","chess"].includes(current)&&!document.fullscreenElement&&!$("arena").hidden&&phase==="running")togglePause();});
$("restart").addEventListener("click",start);$("pause").addEventListener("click",togglePause);$("cover-start").addEventListener("click",()=>phase==="paused"?togglePause():start());
window.addEventListener("blur",()=>{if(!["ludo","chess","pool","carrom","four","paanch"].includes(current)&&phase==="running")togglePause();});document.addEventListener("visibilitychange",()=>{if(document.hidden&&phase==="running")togglePause();});
function network(){const online=navigator.onLine;$("network").textContent=online?"Online":"Offline mode";$("network").classList.toggle("offline",!online);$("back").title=online?"Return to ERP":"ERP needs a network connection"; }
$("back").addEventListener("click",e=>{e.preventDefault();closeRound(state?.won?"won":"abandoned");try{window.close();}catch(_){}if(navigator.onLine)location.assign("/app");else $("sync-status").textContent="Still offline. Switch back to your original ERP tab.";} );
window.addEventListener("online",()=>{network();prepare();});window.addEventListener("offline",network);
const files=["index.html","play.html","game-zone-v2.css","game-engine.js","game-extra.js","game-graphic.js","game-arcade-v9.js","chess-lib.js","game-adventure.js","game-new.js","game-more.js","game-pool.js","game-styles.js","game-records.js","game-audio.js","game-help.js","game-zone-v2.js","game-live.js","game-multiplayer.js","game-social.js","game-experience.js","game-install.js","manifest.json","icon-192.png","icon-512.png","icon-180.png"],scope=new URL("./",location.href);
let preparing=false;
async function prepare(){if(preparing)return;preparing=true;$("prepare").disabled=true;
 try{if(!("serviceWorker" in navigator)||!("caches" in window))throw Error("Unsupported browser");
 let reg=await navigator.serviceWorker.getRegistration(scope.href);
 if(navigator.onLine||!reg)reg=await navigator.serviceWorker.register(new URL("sw.js",scope),{scope:scope.href,updateViaCache:"none"});
 if(navigator.onLine&&reg.update)await reg.update().catch(()=>{});
 let ready=false;
 for(let i=0;i<80;i++){if(reg.active?.state==="activated"&&await caches.has("abe-game-zone-v40")){const cache=await caches.open("abe-game-zone-v40");const hits=await Promise.all(files.map(f=>cache.match(new URL(f,scope).href)));if(hits.every(Boolean)){ready=true;break;}}await new Promise(r=>setTimeout(r,250));}
 if(!ready)throw Error("Game cache incomplete; the service worker may be blocked or out of date.");
 $("offline-ready").textContent="Ready for offline play";window.dispatchEvent(new CustomEvent("abe-game-offline-ready",{detail:{ready:true}}));
 }catch(err){$("offline-ready").textContent="Offline access not confirmed. Check connection and retry.";$("offline-ready").title=String(err?.message||err);console.warn("Game Zone offline setup:",err);window.dispatchEvent(new CustomEvent("abe-game-offline-ready",{detail:{ready:false}}));}finally{preparing=false;$("prepare").disabled=false;}
}
// Genuine scene previews, generated by the same offline renderers as the games.
function renderPreviews(only=null){
 for(const b of all("[data-game]")){
  const host=b.querySelector?.(".art");if(!host)continue;
  const id=b.dataset.game;if(only&&id!==only)continue;const skin=selectedSkin(id);b.title="Graphics: "+S.name(id,skin);const thumb=document.createElement("canvas");thumb.width=960;thumb.height=640;const q=thumb.getContext("2d");if(!q)continue;
  try{
   q.setTransform(960/720,0,0,640/480,0,0);
   let x;
   if(id==="snake"){x=E.snake(()=>.4);x.body=[{x:14,y:7},{x:13,y:7},{x:12,y:7},{x:11,y:7},{x:11,y:8},{x:11,y:9},{x:10,y:9},{x:9,y:9},{x:8,y:9},{x:8,y:10},{x:8,y:11}];x.food={x:17,y:7};S.draw(id,skin,q,x);}
   else if(M.has(id)){x=M.preview(id);S.draw(id,skin,q,x);}
   else if(id==="pool"){x=P.create(1);x.angle=0;x.power=95;S.draw(id,skin,q,x);}
   else if(id==="hockey"){x=E.hockey(4,720);x.player.x=245;x.player.y=270;x.cpu.x=490;x.cpu.y=205;x.puck.x=350;x.puck.y=234;x.playerGoals=2;x.cpuGoals=1;x.serve=0;S.draw(id,skin,q,x);}
   else if(id==="car"){x=E.runner("car");x.elapsed=3;x.objects=[{x:180,y:132},{x:540,y:210},{x:360,y:20}];S.draw(id,skin,q,x);}
   else if(id==="brick"){x=E.brick();x.bx=340;x.by=250;S.draw(id,skin,q,x);}
   else if(id==="fruit"){x=E.fruit(1,720);x.objects=Array.from({length:5},(_,i)=>({x:95+i%3*245,y:112+Math.floor(i/3)*170,r:42,color:i,bomb:false,rot:i*.25}));x.pieces=[{x:530,y:275,r:42,color:2,rot:.2,side:-1},{x:598,y:270,r:42,color:2,rot:-.3,side:1}];x.trail=[{x:485,y:290,xx:635,yy:245,life:.2}];x.combo=3;x.comboTime=.5;S.draw(id,skin,q,x);}
   else if(id==="bubble"){x=E.bubble(4);E.bubbleAim(x,240,190);S.draw(id,skin,q,x);}
   else if(id==="galaxy"){x=E.galaxy(6,720);x.elapsed=4;x.shots=[{x:353,y:310},{x:367,y:310},{x:353,y:355},{x:367,y:355}];x.powerups=[{x:420,y:260}];x.boost=7;S.draw(id,skin,q,x);}
   else if(id==="tic"){x=N.tic(1);x.game.board=[1,2,0,0,1,2,2,0,1];x.game.winner=1;x.game.line=[0,4,8];S.draw(id,skin,q,x);}
   else if(id==="ludo"){x=N.ludo(2);x.game.tokens=[[4,16,-1,-1],[2,11,30,-1]];x.game.dice=6;S.draw(id,skin,q,x);}
   else if(id==="chess"){x=N.chess(1);x.game.move("e4");x.game.move("e5");x.game.move("Nf3");x.game.move("Nc6");S.draw(id,skin,q,x);}
   else if(isAdventure(id)){x=N.runner(1,720);x.elapsed=2.2;x.pos=335;x.coinsCollected=3;x.notice=0;x.y=x.land[0].y-43;x.grounded=false;S.draw(id,skin,q,x);}
   else continue;
   q.setTransform(1,0,0,1,0,0);const shade=q.createLinearGradient(0,0,0,640);shade.addColorStop(0,"#080f2615");shade.addColorStop(.55,"#00000000");shade.addColorStop(1,"#050b2455");q.fillStyle=shade;q.fillRect(0,0,960,640);thumb.setAttribute("aria-hidden","true");thumb.className="game-thumb";host.replaceChildren(thumb);host.classList.add("has-preview");
  }catch(err){console.warn("Game preview:",id,err);}
 }
 window.dispatchEvent(new CustomEvent("abe-arcade-previews",{detail:{game:only}}));
}

// Do not make game startup or offline readiness depend on a remote logo.
function initBrandLogo(){
 const brands=["abenext-brand","arena-brand","room-brand"];
 for(const id of brands){
  const img=$(id+"-logo"),fallback=$(id+"-fallback");
  if(!img||!fallback)continue;
  function show(loaded){img.hidden=!loaded;fallback.hidden=loaded;}
  img.addEventListener("load",()=>show(img.naturalWidth>0));
  img.addEventListener("error",()=>show(false));
  if(img.complete)show(img.naturalWidth>0);
  window.addEventListener("online",()=>{if(img.complete&&!img.naturalWidth)img.src=img.getAttribute("src");});
 }
}
// Redraw menu thumbnails after bundled PNG assets finish decoding.
let artRefresh=0;window.addEventListener("abe-arcade-art-ready",()=>{boardKey="";clearTimeout(artRefresh);artRefresh=setTimeout(()=>{renderPreviews();if(state&&phase!=="running")draw();},80);});
initBrandLogo();
$("prepare").addEventListener("click",prepare);network();select("ludo");renderProfile();renderPreviews();prepare();R.sync().then(()=>{if(zonePage==="high-scores-panel")loadLeader();});
})();