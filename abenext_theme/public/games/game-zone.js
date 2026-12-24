/* Standalone Game Zone. No ERP API, account data or credentials. */
(function(){
"use strict";
const E=window.AbeGameEngine,$=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const canvas=$("board"),ctx=canvas.getContext("2d"),memory=$("memory"),cover=$("cover"),keys={};
const games={snake:{name:"Snake Game",help:"Arrow keys / WASD or touch arrows. Collect food and avoid walls and your tail."},space:{name:"Space Runner",help:"Arrow keys / WASD or touch arrows. Dodge asteroids and collect crystals."},car:{name:"Car Racing",help:"Left and right arrows / A and D or touch controls. Avoid traffic."},cards:{name:"Card Match",help:"Flip two cards to find matching pairs. Finish in the fewest moves."}};
const marks=["♠","♥","♦","♣","★","●","▲","◆"];
const themes=["water","abenext","amna","elastic","royal","emerald","titanium","channeltek","test"];
const keyPrefix="abe-game-zone:v1:";
function get(k){try{return localStorage.getItem(keyPrefix+k);}catch(_){return null;}}
function put(k,v){try{localStorage.setItem(keyPrefix+k,String(v));}catch(_){}}
const theme=new URLSearchParams(location.hash.slice(1)).get("theme")||get("theme");
if(themes.includes(theme)){document.documentElement.dataset.theme=theme;put("theme",theme);}
const accent=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#a99bff";
let current="snake",state,phase="ready",raf=0,last=0,acc=0,missTime=0,cardButtons=[];
function best(){const raw=get("best:"+current);if(raw===null)return null;const n=Number(raw);return Number.isSafeInteger(n)&&n>=0?n:null;}
function saveBest(win=false){if(current==="cards"){if(!win)return;const n=best();if(n===null||state.moves<n)put("best:"+current,state.moves);}else if(state.score>(best()??0))put("best:"+current,state.score);}
function stats(){if(current!=="cards"&&phase==="running")saveBest();$("score-label").textContent=current==="cards"?"Moves":"Score";$("score").textContent=String(current==="cards"?state.moves:state.score);$("best").textContent=best()===null?"—":String(best());$("best-label").textContent=current==="cards"?"Best moves":"Best";}
function status(t){$("game-status").textContent=t;}
function overlay(title,desc,button){$("cover-title").textContent=title;$("cover-text").textContent=desc;$("cover-start").textContent=button;cover.hidden=false;}
function stopLoop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;for(const k of Object.keys(keys))delete keys[k];}
function startLoop(){if(!raf)raf=requestAnimationFrame(tick);}
function fresh(){return current==="snake"?E.snake():current==="cards"?E.cards():E.runner(current);}
function select(kind){if(!Object.hasOwn(games,kind))return;stopLoop();current=kind;state=fresh();phase="ready";acc=missTime=0;
 all("[data-game]").forEach(b=>{const active=b.dataset.game===kind;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active));});
 $("game-title").textContent=games[kind].name;$("instructions").textContent=games[kind].help;
 canvas.hidden=kind==="cards";memory.hidden=kind!=="cards";$("directions").hidden=kind==="cards";
 all("[data-dir]").forEach(b=>{b.hidden=kind==="car"&&["up","down"].includes(b.dataset.dir);});
 $("pause").disabled=true;$("pause").textContent="Pause";
 if(kind==="cards")buildCards();draw();stats();overlay("Ready to play?","Press Start Game to begin.","Start Game");status("Ready: "+games[kind].name);
}
function start(){stopLoop();state=fresh();phase="running";acc=missTime=0;cover.hidden=true;$("pause").disabled=false;$("pause").textContent="Pause";if(current==="cards"){buildCards();cardButtons[0]?.focus();}else canvas.focus({preventScroll:true});draw();stats();status("Game started.");startLoop();}
function togglePause(){if(phase==="running"){phase="paused";stopLoop();$("pause").textContent="Resume";overlay("Paused","Take your time. Resume whenever you are ready.","Resume");status("Game paused.");}
 else if(phase==="paused"){phase="running";cover.hidden=true;$("pause").textContent="Pause";if(current==="cards")cardButtons.find(b=>!b.disabled)?.focus();else canvas.focus({preventScroll:true});status("Game resumed.");startLoop();}}
function finish(win=false){stopLoop();phase="over";saveBest(win);stats();$("pause").disabled=true;$("pause").textContent="Pause";overlay(win?"All pairs matched!":"Game over",current==="cards"?"Completed in "+state.moves+" moves.":"Final score: "+state.score,"Play Again");status(win?"All cards matched.":"Game over.");}
function tick(now){raf=0;if(phase!=="running")return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
 if(current==="snake"){acc+=dt;const interval=Math.max(.055,.145-state.score*.00018);while(acc>=interval&&!state.over){acc-=interval;E.snakeStep(state);}}
 else if(current==="cards"){if(missTime>0){missTime-=dt;if(missTime<=0){E.close(state);paintCards();status("Try another pair.");}}}
 else E.runnerStep(state,dt,keys);
 draw();stats();if(state.over){finish(current==="cards");return;}startLoop();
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
function draw(){if(current==="cards")return;if(!ctx)return;if(current==="snake")drawSnake();else if(current==="space")drawSpace();else drawCar();}
function buildCards(){memory.replaceChildren();cardButtons=state.deck.map((_,i)=>{const b=document.createElement("button");b.type="button";b.addEventListener("click",()=>flipCard(i));memory.append(b);return b;});paintCards();}
function paintCards(){cardButtons.forEach((b,i)=>{const matched=state.matched.has(i),revealed=matched||state.open.includes(i);b.classList.toggle("matched",matched);b.classList.toggle("revealed",revealed);b.textContent=revealed?marks[state.deck[i]]:"?";b.setAttribute("aria-label","Card "+(i+1)+(matched?", matched ":revealed?", revealed ":", face down")+(revealed?["spade","heart","diamond","club","star","circle","triangle","gem"][state.deck[i]]:""));b.disabled=matched;});}
function flipCard(i){if(current!=="cards"||phase!=="running")return;const result=E.flip(state,i);if(result==="ignored")return;paintCards();stats();if(result==="miss"){missTime=.75;status("Not a match.");}else if(result==="match")status("Pair matched.");else if(result==="won")finish(true);}
function move(d,repeat=false){if(phase!=="running"||current==="cards")return;if(current==="snake")E.turn(state,d);else if(current==="car"){if(!repeat&&d==="left")E.lane(state,-1);if(!repeat&&d==="right")E.lane(state,1);}else keys[d]=true;}
const keymap={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",a:"left",d:"right",w:"up",s:"down"};
window.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const key=e.key.length===1?e.key.toLowerCase():e.key,d=keymap[key];if(d&&phase==="running"&&current!=="cards"){e.preventDefault();move(d,e.repeat);}else if((key===" "||key==="p")&&["running","paused"].includes(phase)&&e.target?.tagName!=="BUTTON"){e.preventDefault();if(!e.repeat)togglePause();}});
window.addEventListener("keyup",e=>{const d=keymap[e.key.length===1?e.key.toLowerCase():e.key];if(d)delete keys[d];});
all("[data-dir]").forEach(b=>{const d=b.dataset.dir;b.addEventListener("pointerdown",e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}move(d);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>delete keys[d]);b.addEventListener("click",e=>{if(e.detail===0&&phase==="running"){move(d);if(current==="space")window.setTimeout(()=>delete keys[d],150);}});});
all("[data-game]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.game)));
$("restart").addEventListener("click",start);$("pause").addEventListener("click",togglePause);$("cover-start").addEventListener("click",()=>phase==="paused"?togglePause():start());
window.addEventListener("blur",()=>{if(phase==="running")togglePause();});document.addEventListener("visibilitychange",()=>{if(document.hidden&&phase==="running")togglePause();});
function network(){const online=navigator.onLine;$("network").textContent=online?"Online":"Offline mode";$("network").classList.toggle("offline",!online);$("back").title=online?"Return to ERP":"ERP needs a network connection"; }
$("back").addEventListener("click",e=>{if(!navigator.onLine){e.preventDefault();status("Still offline. Your game remains available. Return to ERP after reconnecting.");}});
window.addEventListener("online",()=>{network();prepare();});window.addEventListener("offline",network);
const files=["index.html","game-zone.css","game-engine.js","game-zone.js"],scope=new URL("./",location.href);
let preparing=false;
async function prepare(){if(preparing)return;preparing=true;$("prepare").disabled=true;
 try{if(!("serviceWorker" in navigator)||!("caches" in window))throw Error("Unsupported browser");
 let reg=await navigator.serviceWorker.getRegistration(scope.href);
 if(navigator.onLine||!reg)reg=await navigator.serviceWorker.register(new URL("sw.js",scope),{scope:scope.href});
 for(let i=0;i<60&&reg.active?.state!=="activated";i++)await new Promise(r=>setTimeout(r,250));
 if(reg.active?.state!=="activated")throw Error("Worker not active");
 const cache=await caches.open("abe-game-zone-v1"),hits=await Promise.all(files.map(f=>cache.match(new URL(f,scope).href)));
 if(!hits.every(Boolean))throw Error("Cache incomplete");
 $("offline-ready").textContent="Ready for offline play";
 }catch(_){$("offline-ready").textContent="Offline access not confirmed. Connect once and try again.";}finally{preparing=false;$("prepare").disabled=false;}
}
$("prepare").addEventListener("click",prepare);network();select("snake");prepare();
})();