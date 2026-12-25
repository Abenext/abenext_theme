/* Standalone Game Zone. No ERP API, account data or credentials. */
(function(){
"use strict";
const E={...window.AbeGameEngine,...window.AbeExtraGames,...window.AbeGraphicGames},R=window.AbeGameRecords,$=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const canvas=$("board"),ctx=canvas.getContext("2d"),memory=$("memory"),cover=$("cover"),keys={};
const games={
 snake:{name:"Snake Game",help:"Collect fruit to level up. Use arrow keys, WASD, touch buttons or click the direction to turn."},
 space:{name:"Space Runner",help:"Move your mouse to steer the spaceship. Dodge asteroids and grab power-ups."},
 car:{name:"Car Racing",help:"Move your mouse or click a lane to steer. Arrow keys and touch controls also work."},
 cards:{name:"Card Match",help:"Match all cards to unlock the next level. Higher levels have more pairs."},
 brick:{name:"Brick Breaker",help:"Move the paddle with your mouse or arrow keys. Clear the bricks to unlock harder levels."},
 fruit:{name:"Fruit Slice",help:"Swipe the mouse or touch screen to slice fruit. Avoid the bombs!"},
 bubble:{name:"Bubble Shooter",help:"Aim with the mouse and click to shoot. Match three or more bubbles."},
 galaxy:{name:"Galaxy Blaster",help:"Move your mouse to steer and fire automatically. Destroy enemy ships, dodge blasts and collect power-ups."}
};
const marks=["♠","♥","♦","♣","★","●","▲","◆","☀","✿","✦","⬟"];
const themes=["water","abenext","amna","elastic","royal","emerald","titanium","channeltek","test"];
const keyPrefix="abe-game-zone:v1:";
function get(k){try{return localStorage.getItem(keyPrefix+k);}catch(_){return null;}}
function put(k,v){try{localStorage.setItem(keyPrefix+k,String(v));}catch(_){}}
const theme=new URLSearchParams(location.hash.slice(1)).get("theme")||get("theme");
if(themes.includes(theme)){document.documentElement.dataset.theme=theme;put("theme",theme);}
const accent=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#a99bff";
let current="snake",state,phase="ready",raf=0,last=0,acc=0,missTime=0,cardButtons=[],roundRecord=null,activeSeconds=0,flagMode=false,stageLevel=1,drag=null,pointerTarget=null;
const isGrid=()=>current==="cards";
const noDirs=()=>["cards","fruit","bubble"].includes(current);
const scoreNow=()=>current==="cards"?state.moves:state.score;
function closeRound(outcome="abandoned"){
 if(!roundRecord)return;
 const rr=roundRecord;roundRecord=null;
 R.save({id:rr.id,game:rr.game,score:Math.min(100000000,Math.max(0,Math.floor(scoreNow()))),seconds:Math.min(86400,Math.floor(activeSeconds)),outcome,level:Math.max(1,Math.min(10,Number(state?.level||1)),outcome==="won"&&["cards","brick"].includes(current)?stageLevel:1)},rr.owner);
}
function full(el){try{if(!document.fullscreenElement&&el.requestFullscreen)Promise.resolve(el.requestFullscreen()).catch(()=>{});}catch(_){}}
function openArena(kind){select(kind);$("arena").hidden=false;fitBoard();draw();full($("arena"));requestAnimationFrame(()=>{fitBoard();draw();});$("cover-start").focus({preventScroll:true});}
function closeArena(){closeRound(state?.won?"won":"abandoned");stopLoop();phase="ready";$("arena").hidden=true;if(document.fullscreenElement===$("arena"))document.exitFullscreen?.().catch(()=>{});renderProfile();}
function renderProfile(){
 const data=R.summary(),rows=Object.values(data),s=R.snapshot();
 $("total-played").textContent=String(rows.reduce((n,a)=>n+a.played,0));$("total-time").textContent=(rows.reduce((n,a)=>n+a.seconds,0)/60).toFixed(1);$("total-wins").textContent=String(rows.reduce((n,a)=>n+a.wins,0));$("total-losses").textContent=String(rows.reduce((n,a)=>n+a.losses,0));
 $("player").textContent=s.owner==="guest"?"Local guest":"Player "+s.owner.slice(0,8).toUpperCase();
 $("sync-status").textContent=!s.storageOK?"Browser storage unavailable; keep this tab open.":s.busy?"Syncing with ERP…":s.owner==="guest"?"Guest play stays on this browser. Open from ERP to save under your user.":s.linked?(s.pending?s.pending+" scores awaiting sync.":"Scores synced with ERP."):(s.pending?s.pending+" pending rounds. Reconnect with the same ERP account to sync.":"Offline or ERP session unavailable. Scores are saved locally.");
 $("sync-now").disabled=s.busy;
 const pane=$("personal-games");pane.replaceChildren();
 for(const [id,g] of Object.entries(games)){const a=data[id],box=document.createElement("div"),name=document.createElement("small"),best=document.createElement("strong"),detail=document.createElement("small");name.textContent=g.name;best.textContent=a?.best==null?"—":String(a.best)+(id==="cards"?" moves":"");detail.textContent=(a?.played||0)+" played · Level "+(a?.level||1)+"/10";box.append(name,best,detail);pane.append(box);}
}
let leaderRequest=0;
async function loadLeader(){const token=++leaderRequest,host=$("leaderboard"),game=$("leader-game").value||"snake";host.textContent="Loading rankings…";
 try{const rows=await R.leaderboard(game);if(token!==leaderRequest)return;if(!Array.isArray(rows)||!rows.length){host.textContent="No ranked scores yet.";return;}
 const table=document.createElement("table"),head=document.createElement("tr");for(const label of ["Rank","Player",game==="cards"?"Best moves":"Best score"]){const th=document.createElement("th");th.textContent=label;head.append(th);}table.append(head);
 for(const row of rows){const tr=document.createElement("tr");if(row.player==="You")tr.className="me";for(const v of [row.rank,row.player,row.best]){const td=document.createElement("td");td.textContent=String(v);tr.append(td);}table.append(tr);}host.replaceChildren(table);
 }catch(_){if(token===leaderRequest)host.textContent="Rankings are available when signed in and connected to ERP.";}
}
function best(){return R.summary()[current]?.best??null;}
let displayedBest=null;
function stats(refresh=false){if(refresh)displayedBest=best();$("score-label").textContent=current==="cards"?"Moves":"Score";$("score").textContent=String(scoreNow());$("best").textContent=displayedBest===null?"—":String(displayedBest);$("best-label").textContent=current==="cards"?"Best moves":"Best";$("level").textContent=String(state?.level||1)+"/10";}
function status(t){$("game-status").textContent=t;}
function overlay(title,desc,button){$("cover-title").textContent=title;$("cover-text").textContent=desc;$("cover-start").textContent=button;cover.hidden=false;}
function stopLoop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;drag=null;pointerTarget=null;for(const k of Object.keys(keys))delete keys[k];}
function startLoop(){if(!raf)raf=requestAnimationFrame(tick);}
function fresh(){
 if(current==="cards"){const x=E.cards(Math.random,stageLevel>=7?12:stageLevel>=4?10:8);x.level=stageLevel;return x;}
 if(current==="brick"){const x=E.brick();x.level=stageLevel;x.vx*=1+stageLevel*.08;x.vy*=1+stageLevel*.08;return x;}
 if(["fruit","bubble","galaxy"].includes(current))return E[current](stageLevel);
 const x=current==="snake"?E.snake():E.runner(current);x.level=1;return x;
}
function select(kind){if(!Object.hasOwn(games,kind))return;closeRound(state?.won?"won":"abandoned");stopLoop();current=kind;$("arena").dataset.game=kind;stageLevel=Math.min(10,Math.max(1,Number(R.summary()[kind]?.level||1)));pointerTarget=null;drag=null;state=fresh();phase="ready";acc=missTime=0;
 all("[data-game]").forEach(b=>{const active=b.dataset.game===kind;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active));});
 $("game-title").textContent=games[kind].name;$("instructions").textContent=games[kind].help;
 canvas.hidden=isGrid();memory.hidden=!isGrid();$("directions").hidden=noDirs();memory.className="memory "+kind;flagMode=false;$("flag-mode").hidden=kind!=="mines";$("flag-mode").textContent="Flag mode: Off";$("flag-mode").setAttribute("aria-pressed","false");
 all("[data-dir]").forEach(b=>{b.hidden=["car","brick"].includes(kind)&&["up","down"].includes(b.dataset.dir);});
 $("pause").disabled=true;$("pause").textContent="Pause";
 if(isGrid())buildGrid();draw();stats(true);overlay("Ready to play?","Press Start Game to begin.","Start Game");status("Ready: "+games[kind].name);
}
function start(){closeRound(state?.won?"won":"abandoned");stopLoop();state=fresh();phase="running";acc=missTime=activeSeconds=0;roundRecord={id:R.randomID(),game:current,owner:R.owner()};cover.hidden=true;$("pause").disabled=false;$("pause").textContent="Pause";if(isGrid()){buildGrid();cardButtons[0]?.focus();}else canvas.focus({preventScroll:true});fitBoard();draw();stats(true);status("Game started.");startLoop();}
function togglePause(){if(phase==="running"){phase="paused";stopLoop();$("pause").textContent="Resume";overlay("Paused","Take your time. Resume whenever you are ready.","Resume");status("Game paused.");}
 else if(phase==="paused"){phase="running";cover.hidden=true;$("pause").textContent="Pause";if(isGrid()){if(current!=="tiles")cardButtons.find(b=>!b.disabled)?.focus();}else canvas.focus({preventScroll:true});status("Game resumed.");startLoop();}}
function finish(win=false){
 stopLoop();phase="over";const level=state.level||1,staged=["cards","brick"].includes(current);
 if(win&&staged)stageLevel=Math.min(10,level+1);
 const outcome=win?"won":state.draw?"draw":"lost";
 closeRound(outcome);stats(true);$("pause").disabled=true;$("pause").textContent="Pause";
 if(["fruit","bubble","galaxy"].includes(current))stageLevel=Math.max(stageLevel,level);
 const next=win&&staged&&level<10;
 const title=next?"Level "+level+" complete!":win?"You cleared Level "+level+"!":state.draw?"Draw":"Game over";
 overlay(title,(current==="cards"?"Moves: "+state.moves+". ":"Score: "+state.score+". ")+(next?"Level "+stageLevel+" unlocked.":""),next?"Next Level":"Play Again");
 status(title);
}
function tick(now){raf=0;if(phase!=="running")return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;activeSeconds+=dt;
 if(current==="snake"){acc+=dt;const interval=Math.max(.055,.145-state.score*.00018);while(acc>=interval&&!state.over){acc-=interval;E.snakeStep(state);}}
 else if(current==="cards"){if(missTime>0){missTime-=dt;if(missTime<=0){E.close(state);paintCards();status("Try another pair.");}}}
 else if(current==="brick"){E.brickStep(state,dt/2,keys);E.brickStep(state,dt/2,keys);}
 else if(current==="fruit")E.fruitStep(state,dt);
 else if(current==="bubble")E.bubbleStep(state,dt);
 else if(current==="galaxy")E.galaxyStep(state,dt,pointerTarget?{...keys,target:pointerTarget}:keys);
 else if(!isGrid())E.runnerStep(state,dt,current==="space"&&pointerTarget?{...keys,target:pointerTarget}:keys);
 if(["snake","space","car"].includes(current))state.level=Math.min(10,1+Math.floor(state.score/(current==="snake"?50:100)));
 draw();stats();if(state.over){finish(current==="cards"||!!state.won);return;}startLoop();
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
 const x=state.x,y=state.y;polygon([[x-9,y+17],[x,y+34+Math.sin(state.elapsed*22)*5],[x+9,y+17]],"#ffb56b");polygon([[x,y-27],[x+26,y+20],[x,y+12],[x-26,y+20]],accent);polygon([[x,y-14],[x+8,y+4],[x-8,y+4]],"#25355a");
}
function vehicle(x,y,c,player){round(x-31,y-29,7,18,3,"#141a24");round(x+24,y-29,7,18,3,"#141a24");round(x-31,y+12,7,18,3,"#141a24");round(x+24,y+12,7,18,3,"#141a24");round(x-25,y-43,50,86,11,c);round(x-18,y-25,36,17,5,"#263346");round(x-18,y+12,36,16,5,"#334357");round(x-18,y-38,10,5,2,"#fff0c0");round(x+8,y-38,10,5,2,"#fff0c0");round(x-18,y+34,10,5,2,"#ff677d");round(x+8,y+34,10,5,2,"#ff677d");if(player)round(x-3,y-5,6,11,2,"#ffffffb0");}
function drawCar(){ctx.fillStyle="#172a26";ctx.fillRect(0,0,720,480);ctx.fillStyle="#293343";ctx.fillRect(90,0,540,480);
 line(96,0,96,480,"#e2d4b5",5);line(624,0,624,480,"#e2d4b5",5);
 const shift=state.elapsed*(220+Math.min(390,state.elapsed*6))%78;
 for(let y=-78+shift;y<480;y+=78){line(270,y,270,y+37,"#ffffff60",3);line(450,y,450,y+37,"#ffffff60",3);}
 for(const o of state.objects)vehicle(o.x,o.y,["#df795d","#8da8c5","#e4b35e"][Math.round(o.x/180)%3],false);
 vehicle(state.x,state.y,accent,true);}
function drawBrick(){ctx.fillStyle="#111b30";ctx.fillRect(0,0,720,480);for(const b of state.blocks)if(b.live)round(b.x,b.y,76,20,5,["#8f7aef","#599dcc","#4fba98","#e9b85f","#dd8c79","#c470b3"][Math.floor((b.y-40)/25)]);round(state.x-58,432,116,12,6,accent);ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(state.bx,state.by,8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#c4cee1";ctx.font="16px system-ui";ctx.fillText("Lives: "+state.lives,18,467);}
// Keep logical coordinates at 720 x 480 while rendering at the available
// CSS size times device pixel ratio. No stretching or clipped controls.
function fitBoard(){
 const area=$("play-area");if($("arena").hidden||!area.clientWidth||!area.clientHeight)return;
 const w=Math.max(1,area.clientWidth-4),h=Math.max(1,area.clientHeight-4);
 if(isGrid()){
  const pairs=(state?.deck?.length||16)/2,cols=pairs>=12?6:pairs>=10?5:4,rows=Math.ceil(pairs*2/cols),size=Math.min(w/cols,h/rows);
  memory.style.gridTemplateColumns="repeat("+cols+",minmax(0,1fr))";
  memory.style.gridTemplateRows="repeat("+rows+",minmax(0,1fr))";
  memory.style.width=Math.floor(size*cols)+"px";memory.style.height=Math.floor(size*rows)+"px";
  return;
 }
 const width=Math.max(1,Math.floor(Math.min(w,h*1.5))),height=Math.max(1,Math.floor(width/1.5)),dpr=Math.min(2.5,Math.max(1,window.devicePixelRatio||1));
 canvas.style.width=width+"px";canvas.style.height=height+"px";
 const pw=Math.max(1,Math.round(width*dpr)),ph=Math.max(1,Math.round(height*dpr));
 if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
}
function draw(){if(isGrid()||!ctx||!state)return;
 ctx.setTransform(canvas.width/720,0,0,canvas.height/480,0,0);
 const painter={snake:E.drawSnake,space:E.drawSpace,car:E.drawCar,brick:E.drawBrick,fruit:E.drawFruit,bubble:E.drawBubble,galaxy:E.drawGalaxy}[current];
 if(painter){ctx.save();try{painter(ctx,state);}finally{ctx.restore();}}
}
function resizeBoard(){if(!$("arena").hidden){fitBoard();if(phase!=="running")draw();}}
if(typeof ResizeObserver!=="undefined")new ResizeObserver(resizeBoard).observe($("play-area"));
window.addEventListener("resize",resizeBoard,{passive:true});
document.addEventListener("fullscreenchange",resizeBoard);
function buildGrid(){if(current==="cards"){buildCards();return;}memory.replaceChildren();const n=state.board.length;cardButtons=Array.from({length:n},(_,i)=>{const b=document.createElement(current==="tiles"?"div":"button");if(current!=="tiles"){b.type="button";b.addEventListener("click",()=>gridClick(i,flagMode));if(current==="mines")b.addEventListener("contextmenu",e=>{e.preventDefault();gridClick(i,true);});}memory.append(b);return b;});paintGrid();}
function paintGrid(){cardButtons.forEach((b,i)=>{const v=state.board[i];if(current==="tiles"){b.textContent=v?String(v):"";b.dataset.value=String(v);b.dataset.high=String(v>=128);}
 else if(current==="tic"){b.textContent=v||"";b.dataset.mark=v;b.disabled=!!v||state.over;b.setAttribute("aria-label","Square "+(i+1)+(v?", "+v:""));}
 else{const shown=state.shown.has(i),mine=state.over&&v===-1,flag=state.flags.has(i);b.classList.toggle("revealed",shown);b.classList.toggle("flagged",flag);b.classList.toggle("mine",mine);b.textContent=mine?"✹":flag?"⚑":shown&&v?String(v):"";b.disabled=shown||state.over;b.setAttribute("aria-label","Square "+(i+1)+(mine?", mine":flag?", flagged":shown?", "+v:", covered"));}});}
function gridClick(i,flag){if(phase!=="running")return;if(current==="tic")E.ticMove(state,i);else if(current==="mines")E.mineMove(state,i,flag);else return;paintGrid();stats();if(state.over)finish(state.won);}

function buildCards(){memory.replaceChildren();cardButtons=state.deck.map((_,i)=>{const b=document.createElement("button");b.type="button";b.addEventListener("click",()=>flipCard(i));memory.append(b);return b;});paintCards();}
function paintCards(){cardButtons.forEach((b,i)=>{const matched=state.matched.has(i),revealed=matched||state.open.includes(i);b.classList.toggle("matched",matched);b.classList.toggle("revealed",revealed);b.textContent=revealed?marks[state.deck[i]]:"✦";b.dataset.symbol=revealed?String(state.deck[i]%6):"";b.setAttribute("aria-label","Card "+(i+1)+(matched?", matched ":revealed?", revealed ":", face down")+(revealed?["spade","heart","diamond","club","star","circle","triangle","gem","sun","flower","spark","hexagon"][state.deck[i]]:""));b.disabled=matched;});}
function flipCard(i){if(current!=="cards"||phase!=="running")return;const result=E.flip(state,i);if(result==="ignored")return;paintCards();stats();if(result==="miss"){missTime=Math.max(.3,.8-stageLevel*.05);status("Not a match.");}else if(result==="match")status("Pair matched.");else if(result==="won")finish(true);}
function move(d,repeat=false){if(phase!=="running"||noDirs())return;if(current==="tiles"){if(E.tileMove(state,d)){paintGrid();stats();if(state.over)finish(state.won);else if(state.won)status("2048 reached! Keep playing.");}return;}if(current==="space"||current==="galaxy")pointerTarget=null;if(current==="snake")E.turn(state,d);else if(current==="car"){if(!repeat&&d==="left")E.lane(state,-1);if(!repeat&&d==="right")E.lane(state,1);}else keys[d]=true;}
const keymap={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",a:"left",d:"right",w:"up",s:"down"};
window.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const key=e.key.length===1?e.key.toLowerCase():e.key,d=keymap[key];if(d&&phase==="running"&&!noDirs()){e.preventDefault();move(d,e.repeat);}else if((key===" "||key==="p")&&["running","paused"].includes(phase)&&e.target?.tagName!=="BUTTON"){e.preventDefault();if(!e.repeat)togglePause();}});
window.addEventListener("keyup",e=>{const d=keymap[e.key.length===1?e.key.toLowerCase():e.key];if(d){delete keys[d];}});
all("[data-dir]").forEach(b=>{const d=b.dataset.dir;b.addEventListener("pointerdown",e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}move(d);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>{delete keys[d];});b.addEventListener("click",e=>{if(e.detail===0&&phase==="running"){move(d);if(["space","brick","galaxy"].includes(current))window.setTimeout(()=>{delete keys[d];},150);}});});
// Mouse, touch and pen controls for all canvas games.
function boardPoint(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(720,(e.clientX-r.left)*720/Math.max(1,r.width))),y:Math.max(0,Math.min(480,(e.clientY-r.top)*480/Math.max(1,r.height)))};}
function pointerAction(e,down){
 if(phase!=="running")return;
 const p=boardPoint(e);
 if(current==="snake"&&down){
  const h=state.body[0],x=p.x-(h.x*30+15),y=p.y-(h.y*30+15);
  const ds=Math.abs(x)>Math.abs(y)?[x>0?"right":"left",y>0?"down":"up"]:[y>0?"down":"up",x>0?"right":"left"];
  for(const d of ds){E.turn(state,d);if(state.turn)break;}
 }else if(current==="space"||current==="galaxy")pointerTarget=p;
 else if(current==="car")E.lane(state,Math.max(0,Math.min(2,Math.round((p.x-180)/180)))-state.lane);
 else if(current==="brick")state.x=Math.max(58,Math.min(662,p.x));
 else if(current==="bubble"){E.bubbleAim(state,p.x,p.y);if(down)E.bubbleShoot(state);}
 else if(current==="fruit"&&down){drag=p;E.fruitSwipe(state,p.x,p.y,p.x,p.y);}
}
canvas.addEventListener("pointerdown",e=>{if(phase!=="running")return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId);}catch(_){}pointerAction(e,true);});
canvas.addEventListener("pointermove",e=>{
 if(phase!=="running")return;const p=boardPoint(e);
 if(current==="fruit"&&drag){E.fruitSwipe(state,drag.x,drag.y,p.x,p.y);drag=p;}
 else if(["space","car","brick","bubble","galaxy"].includes(current))pointerAction(e,false);
});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,()=>{drag=null;});
canvas.addEventListener("pointerleave",()=>{if(current==="space"||current==="galaxy")pointerTarget=null;});

all("[data-game]").forEach(b=>b.addEventListener("click",()=>openArena(b.dataset.game)));
$("close-game").addEventListener("click",closeArena);$("full-game").addEventListener("click",()=>full($("arena")));$("full-zone").addEventListener("click",()=>full(document.documentElement));
$("flag-mode").addEventListener("click",()=>{flagMode=!flagMode;$("flag-mode").textContent="Flag mode: "+(flagMode?"On":"Off");$("flag-mode").setAttribute("aria-pressed",String(flagMode));});
$("sync-now").addEventListener("click",()=>R.sync());$("leader-game").addEventListener("change",loadLeader);$("leader-refresh").addEventListener("click",loadLeader);
window.addEventListener("abe-game-records",()=>{renderProfile();if(state)stats(true);});window.addEventListener("abe-game-profile-changing",()=>{if(roundRecord){closeRound(state?.won?"won":"abandoned");stopLoop();phase="ready";$("arena").hidden=true;if(document.fullscreenElement===$("arena"))document.exitFullscreen?.().catch(()=>{});}});
window.addEventListener("pagehide",()=>{closeRound(state?.won?"won":"abandoned");stopLoop();phase="ready";$("arena").hidden=true;});
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&!$("arena").hidden&&phase==="running")togglePause();});
$("restart").addEventListener("click",start);$("pause").addEventListener("click",togglePause);$("cover-start").addEventListener("click",()=>phase==="paused"?togglePause():start());
window.addEventListener("blur",()=>{if(phase==="running")togglePause();});document.addEventListener("visibilitychange",()=>{if(document.hidden&&phase==="running")togglePause();});
function network(){const online=navigator.onLine;$("network").textContent=online?"Online":"Offline mode";$("network").classList.toggle("offline",!online);$("back").title=online?"Return to ERP":"ERP needs a network connection"; }
$("back").addEventListener("click",e=>{e.preventDefault();closeRound(state?.won?"won":"abandoned");try{window.close();}catch(_){}if(navigator.onLine)location.assign("/app");else $("sync-status").textContent="Still offline. Switch back to your original ERP tab.";} );
window.addEventListener("online",()=>{network();prepare();});window.addEventListener("offline",network);
const files=["index.html","play.html","game-zone-v2.css","game-engine.js","game-extra.js","game-graphic.js","game-records.js","game-zone-v2.js"],scope=new URL("./",location.href);
let preparing=false;
async function prepare(){if(preparing)return;preparing=true;$("prepare").disabled=true;
 try{if(!("serviceWorker" in navigator)||!("caches" in window))throw Error("Unsupported browser");
 let reg=await navigator.serviceWorker.getRegistration(scope.href);
 if(navigator.onLine||!reg)reg=await navigator.serviceWorker.register(new URL("sw.js",scope),{scope:scope.href,updateViaCache:"none"});
 let ready=false;
 for(let i=0;i<60;i++){if(reg.active?.state==="activated"&&await caches.has("abe-game-zone-v4")){const cache=await caches.open("abe-game-zone-v4");const hits=await Promise.all(files.map(f=>cache.match(new URL(f,scope).href)));if(hits.every(Boolean)){ready=true;break;}}await new Promise(r=>setTimeout(r,250));}
 if(!ready)throw Error("Cache incomplete");
 $("offline-ready").textContent="Ready for offline play";
 }catch(_){$("offline-ready").textContent="Offline access not confirmed. Connect once and try again.";}finally{preparing=false;$("prepare").disabled=false;}
}
$("prepare").addEventListener("click",prepare);network();select("snake");renderProfile();prepare();R.sync().then(loadLeader);
})();