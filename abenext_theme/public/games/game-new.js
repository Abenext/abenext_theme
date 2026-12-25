/* Board games and perspective runner. All game logic runs locally, no CDN. */
(function(root){
"use strict";
const H=480, W=720, TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const catalog={tic:[["classic","Neon Arena"],["paper","Paper & Ink"],["metal","Midnight Steel"]],ludo:[["classic","Classic Ludo"],["royal","Royal Board"],["neon","Neon Ludo"]],chess:[["classic","Walnut Chess"],["marble","Marble Club"],["neon","Cyber Chess"]],runner:[["classic","Neon City"],["sunset","Sunset Boulevard"],["desert","Desert Run"]]};
const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function ticState(){return {board:Array(9).fill(0),turn:1,winner:null};}
function ticMove(b,i){if(!Number.isInteger(i)||i<0||i>8||b.board[i]||b.winner!==null)return false;b.board[i]=b.turn;const line=wins.find(q=>q.every(j=>b.board[j]===b.turn));if(line){b.winner=b.turn;b.line=line;}else if(b.board.every(Boolean))b.winner=0;else b.turn=3-b.turn;return true;}
function ticValue(b,turn){if(b.winner!==null)return b.winner===2?10:b.winner===1?-10:0;let v=turn===2?-Infinity:Infinity;for(let i=0;i<9;i++)if(!b.board[i]){const next={...b,board:b.board.slice(),turn};ticMove(next,i);const x=ticValue(next,3-turn);v=turn===2?Math.max(v,x):Math.min(v,x);}return v;}
function ticAI(b,level,r=Math.random){const free=b.board.flatMap((v,i)=>v?[]:[i]);if(!free.length)return;if(r()<Math.max(.045,.65-level*.06)){ticMove(b,free[Math.floor(r()*free.length)]);return;}let best=-Infinity,choice=[];for(const i of free){const next={...b,board:b.board.slice()};ticMove(next,i);const v=ticValue(next,1);if(v>best){best=v;choice=[i];}else if(v===best)choice.push(i);}ticMove(b,choice[Math.floor(r()*choice.length)]);}
function tic(level=1){return {level,score:0,over:false,won:false,draw:false,game:ticState(),wait:.35};}
function endBoard(s,w){if(w===null)return;s.over=true;s.won=w===1;s.draw=w===0;s.score=s.won?100:s.draw?30:0;}
function ticClick(s,x,y){if(s.over||s.game.turn!==1)return;const a=hit("tic",s.game,x,y);if(a){ticMove(s.game,a.index);endBoard(s,s.game.winner);s.wait=.32;}}
function ticStep(s,dt){if(s.over||s.game.turn!==2)return;s.wait-=dt;if(s.wait<=0){ticAI(s.game,s.level);endBoard(s,s.game.winner);}}
/* Two-player Ludo: four pieces each, 52 shared cells, five home-lane cells
   and final home at progress 57. Roll 6 to enter, exact roll to finish.
   Capture an opponent once to unlock your home lane. Safe cells do not
   capture. Extra roll on six or capture; no blockades. */
const track=[[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]];
const safe=new Set([0,8,13,21,26,34,39,47]);
function ludoState(){return {tokens:[[-1,-1,-1,-1],[-1,-1,-1,-1]],captures:[0,0],turn:1,dice:0,phase:"roll",winner:null,message:"Roll the dice"};}
// Existing online rooms without the captures field retain their original rules.
function ludoHomeOpen(b,seat=b.turn){return !Array.isArray(b.captures)||b.captures[seat-1]>0;}
function ludoHomeStatus(b,seat=b.turn){return !Array.isArray(b.captures)?"Home open (existing room rules)":ludoHomeOpen(b,seat)?"Home unlocked · "+b.captures[seat-1]+" captured":"Home locked — capture one opponent token first.";}
// Locked tokens take another circuit instead of entering home.
function ludoDestination(b,v,seat=b.turn){
 if(v===-1)return b.dice===6?0:null;
 if(v<0||v>=57)return null;
 const next=v+b.dice;
 if(v<52&&!ludoHomeOpen(b,seat))return next%52;
 return next<=57?next:null;
}
function ludoValid(b){return b.tokens[b.turn-1].flatMap((v,i)=>ludoDestination(b,v)!==null?[i]:[]);}
function ludoRoll(b,d){
 if(b.winner!==null||b.phase!=="roll"||!Number.isInteger(d)||d<1||d>6)return false;
 b.dice=d;b.phase="move";
 if(!ludoValid(b).length){b.message="No legal move · roll "+d;b.turn=3-b.turn;b.phase="roll";}
 else b.message="Choose a token";
 return true;
}
function ludoCapturedIndices(b,t,v){
 if(v<0||v>=52)return [];
 const cell=(v+t*26)%52;
 if(safe.has(cell))return [];
 return b.tokens[1-t].flatMap((q,j)=>q>=0&&q<52&&(q+(1-t)*26)%52===cell?[j]:[]);
}
function ludoMove(b,i){
 if(b.winner!==null||b.phase!=="move"||!ludoValid(b).includes(i))return false;
 const t=b.turn-1,other=1-t,p=b.tokens[t][i],v=ludoDestination(b,p),wasOpen=ludoHomeOpen(b),wrapped=p>=0&&v<p;
 const victims=ludoCapturedIndices(b,t,v),captured=victims.length>0;
 b.tokens[t][i]=v;
 for(const j of victims)b.tokens[other][j]=-1;
 if(captured&&Array.isArray(b.captures))b.captures[t]+=victims.length;
 if(b.tokens[t].every(x=>x===57)){b.winner=b.turn;b.phase="over";b.message="All tokens home!";return true;}
 if(b.dice!==6&&!captured)b.turn=3-b.turn;
 b.phase="roll";b.message=captured?(!wasOpen?"Captured! Home unlocked. Roll again":"Captured! Roll again"):wrapped?"Home locked · another lap":b.dice===6?"Six! Roll again":"Roll the dice";return true;
}
// Animation is presentation-only. The same rule functions decide every result.
const copyLudo=b=>({...b,tokens:b.tokens.map(row=>row.slice()),...(Array.isArray(b.captures)?{captures:b.captures.slice()}:{})});
function ludoTransition(before,after){
 if(!before||!after||before.winner!==null)return null;
 const seat=before.turn,t=seat-1;
 const index=before.tokens[t].findIndex((v,i)=>v!==after.tokens[t][i]);
 if(index>=0){
  const from=before.tokens[t][index],to=after.tokens[t][index];
  const wrapped=from>=0&&from<52&&to<from&&!ludoHomeOpen(before,seat);
  if(before.phase!=="move"||to<0||(!wrapped&&to<=from)||to>57)return null;
  const steps=from<0?[from,to]:wrapped?Array.from({length:before.dice+1},(_,i)=>(from+i)%52):Array.from({length:to-from+1},(_,i)=>from+i);
  const captured=before.tokens[1-t].flatMap((v,i)=>v>=0&&after.tokens[1-t][i]===-1?[i]:[]);
  const moveTime=(steps.length-1)*.145;
  return {kind:"move",seat,index,steps,captured,from:copyLudo(before),to:copyLudo(after),
          elapsed:0,moveTime,duration:moveTime+(captured.length?.32:0)+.14,
          label:(seat===1?"Blue":"Red")+" moved token "+(index+1)+(from<0?" out of base":" "+(steps.length-1)+" steps")+(wrapped?" · extra lap":"")+(captured.length?" · captured "+captured.length+" token"+(captured.length>1?"s":""):"")};
 }
 if(before.phase==="roll"&&after.winner===null&&after.dice>=1&&after.dice<=6)
  return {kind:"roll",seat,from:copyLudo(before),to:copyLudo(after),elapsed:0,duration:.95,label:(seat===1?"Blue":"Red")+" rolled "+after.dice};
 return null;
}
function ludoHint(b,you=1,anim=null,online=false){
 if(anim)return (anim.seat===you?"You":online?"Opponent":"Computer")+(anim.kind==="roll"?" rolling the dice…":" moving a token…");
 if(b.winner!==null)return b.winner===you?"You won! All four tokens are home.":(online?"Opponent":"Computer")+" won.";
 const who=b.turn===you?"Your turn":online?"Opponent's turn":"Computer's turn";
 if(b.phase==="move")return who+" · "+b.dice+" rolled. "+(b.turn===you?"Click a glowing token or marked landing.":"Choosing a token.");
 return who+" · "+(b.message?.startsWith("No legal")?"No legal move on previous roll. ":b.message?.startsWith("Home locked")?"Home locked: another lap. ":b.message?.startsWith("Captured")?(b.message.includes("Home unlocked")?"Home unlocked! Bonus roll. ":"Capture bonus! "):b.message?.startsWith("Six")?"Six! Bonus roll. ":"")+(b.turn===you?"Press Roll Dice.":"Waiting for dice.");
}
function ludo(level=1){return {level,score:0,over:false,won:false,draw:false,game:ludoState(),wait:.5,anim:null,lastLudo:""};}
function runLudoAction(s,a){
 if(s.over||s.anim||s.game.winner!==null||!a)return false;
 const before=copyLudo(s.game),ok=a.type==="roll"?ludoRoll(s.game,1+Math.floor(Math.random()*6)):a.type==="move"&&ludoMove(s.game,a.index);
 if(!ok)return false;
 s.anim=ludoTransition(before,s.game);s.lastLudo=s.anim?.label||"";
 s.score=s.game.tokens[0].reduce((n,p)=>n+Math.max(0,p+1),0);
 if(s.game.winner!==null){s.won=s.game.winner===1;if(s.won)s.score+=100;if(!s.anim)s.over=true;}
 s.wait=.38;
 return true;
}
function ludoAction(s,a){return s.game.turn===1&&runLudoAction(s,a);}
function ludoClick(s,x,y){if(s.over||s.anim||s.game.turn!==1)return false;return ludoAction(s,hit("ludo",s.game,x,y));}
function ludoStep(s,dt){
 if(s.over)return;
 if(s.anim){s.anim.elapsed=Math.min(s.anim.duration,s.anim.elapsed+Math.max(0,dt));if(s.anim.elapsed>=s.anim.duration){s.anim=null;if(s.game.winner!==null)s.over=true;}return;}
 if(s.game.turn!==2)return;
 s.wait-=dt;if(s.wait>0)return;
 const b=s.game;
 if(b.phase==="roll")runLudoAction(s,{type:"roll"});
 else{
  const moves=ludoValid(b);
  if(moves.length){
   const captures=moves.filter(i=>ludoCapturedIndices(b,1,ludoDestination(b,b.tokens[1][i],2)).length);
   let i=moves[0];
   if(captures.length&&(!ludoHomeOpen(b,2)||Math.random()<.6+s.level*.035))i=captures.reduce((a,n)=>ludoCapturedIndices(b,1,ludoDestination(b,b.tokens[1][n],2)).length>ludoCapturedIndices(b,1,ludoDestination(b,b.tokens[1][a],2)).length?n:a,captures[0]);
   else if(Math.random()<.25+s.level*.07)i=moves.reduce((a,n)=>{const x=b.tokens[1][n],y=b.tokens[1][a];return x===-1||y!==-1&&x>y?n:a;},i);
   runLudoAction(s,{type:"move",index:i});
  }
 }
}

function chess(level=1){return {level,score:0,over:false,won:false,draw:false,game:new root.Chess(),selected:null,last:[],lastMove:"",wait:.35};}
function checkChess(s){if(!s.game.game_over())return;s.over=true;s.draw=!s.game.in_checkmate();s.won=!s.draw&&s.game.turn()==="b";if(s.won)s.score+=500;else if(s.draw)s.score+=50;}
const pieceValue={p:100,n:320,b:330,r:500,q:900,k:0};
function chessEval(g){let v=0;for(const row of g.board())for(const p of row)if(p)v+=(p.color==="b"?1:-1)*pieceValue[p.type];return v;}
function chessClick(s,x,y){if(s.over||s.game.turn()!=="w")return;const file=Math.floor((x-150)/52.5),rank=Math.floor((y-30)/52.5);if(file<0||file>7||rank<0||rank>7)return;const sq="abcdefgh"[file]+(8-rank),p=s.game.get(sq);if(p?.color==="w"){s.selected=sq;return;}if(!s.selected)return;const m=s.game.move({from:s.selected,to:sq,promotion:"q"});if(m){if(m.captured)s.score+=Math.floor(pieceValue[m.captured]/10);s.selected=null;s.last=[m.from,m.to];s.lastMove=m.san;s.wait=.9;checkChess(s);}else s.selected=null;}
function chessStep(s,dt){if(s.over||s.game.turn()!=="b")return;s.wait-=dt;if(s.wait>0)return;const g=s.game,moves=g.moves({verbose:true});if(!moves.length){checkChess(s);return;}let best=-Infinity,choices=[];for(const m of moves){g.move(m);let v=chessEval(g)+(g.in_checkmate()?100000:0)+(g.in_check()?12:0)+Math.random()*Math.max(1,70-s.level*6);if(s.level>=6&&!g.game_over()){let worst=Infinity;const reply=g.moves({verbose:true});for(const a of reply){g.move(a);worst=Math.min(worst,chessEval(g)-(g.in_checkmate()?100000:0));g.undo();}if(worst!==Infinity)v=worst;}g.undo();if(v>best){best=v;choices=[m];}else if(v===best)choices.push(m);}const chosen=g.move(choices[Math.floor(Math.random()*choices.length)]);if(chosen){s.last=[chosen.from,chosen.to];s.lastMove=chosen.san;}checkChess(s);}
function runner(level=1,w=720){return {w:clamp(Math.round(w)||720,600,1600),level,score:0,over:false,won:false,lane:1,x:1,jump:0,vy:0,elapsed:0,distance:0,spawn:.3,objects:[],coins:0,startLevel:level};}
function runnerJump(s){if(s.jump<=0){s.jump=1;s.vy=300;}}
function runnerClick(s,x,y,down){if(s.over)return;s.lane=clamp(Math.round((x/s.w)*3-.5),0,2);if(down)runnerJump(s);}
function runnerStep(s,dt,keys={}){if(s.over)return;dt=clamp(dt,0,.05);if(keys.up)runnerJump(s);if(keys.left)s.lane=0;if(keys.right)s.lane=2;s.x+=(s.lane-s.x)*Math.min(1,dt*15);s.elapsed+=dt;if(s.jump>0){s.jump+=s.vy*dt;s.vy-=850*dt;if(s.jump<=0)s.jump=s.vy=0;}let speed=.45+s.level*.04;s.distance+=dt*speed*80;s.spawn-=dt;if(s.spawn<=0){let lane=Math.floor(Math.random()*3);s.objects.push({lane,z:1.13,type:Math.random()<.45?"coin":"barrier"});if(Math.random()<.35)s.objects.push({lane:(lane+1)%3,z:1.3,type:"coin"});s.spawn=Math.max(.54,1.12-s.level*.045);}for(const a of s.objects){a.z-=dt*speed;if(!a.done&&a.z<=.10){a.done=true;if(Math.abs(s.x-a.lane)<.43){if(a.type==="coin"){s.coins++;s.score+=25;}else if(s.jump<32){s.over=true;}}}}s.objects=s.objects.filter(a=>a.z>-.17);s.score=Math.max(s.score,Math.floor(s.distance)+25*s.coins);s.level=Math.min(10,s.startLevel+Math.floor(s.score/220));if(!s.over&&s.score>=(11-s.startLevel)*220)s.over=s.won=true;}
function rect(c,x,y,w,h,r,col,stroke){if(w<=0||h<=0)return;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function ellipse(c,x,y,rx,ry,col,stroke){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function poly(c,p,col,stroke){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function line(c,x,y,X,Y,col,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=width;c.stroke();}
function grad(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([a,b])=>g.addColorStop(a,b));return g;}
function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,"#00000000");c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
function txt(c,x,y,t,size=14,col="#fff",align="center",font="system-ui"){c.save();c.font="700 "+size+"px "+font;c.fillStyle=col;c.textAlign=align;c.fillText(t,x,y);c.restore();}
function background(c,w,a,b){c.fillStyle=grad(c,0,0,w,H,[[0,a],[1,b]]);c.fillRect(0,0,w,H);}
function drawTic(c,b,k="classic",you=1){const paper=k==="paper",metal=k==="metal";const a=paper?"#eee3ce":metal?"#18232e":"#080f29",z=paper?"#d2be9d":metal?"#364455":"#3b1256";background(c,W,a,z);const ink=paper?"#483c32":"#d6e4ff",cross=paper?"#b43e3e":metal?"#e9a86b":"#ff498d",ring=paper?"#3b6881":metal?"#7ac5d8":"#59e1ff";glow(c,360,245,230,paper?"#fff7e477":"#3b62f449");for(let y=0;y<3;y++)for(let x=0;x<3;x++){const i=y*3+x,xx=210+x*100,yy=87+y*100;rect(c,xx+4,yy+4,92,92,9,paper?"#f7ebd9":metal?"#1b2938":"#161a3b",paper?"#aa947a":"#7c91c16b");if(b.line?.includes(i))rect(c,xx+5,yy+5,90,90,8,paper?"#bed3ab":"#244d52");const v=b.board[i];if(v===1){if(!paper)glow(c,xx+50,yy+50,42,cross+"44");c.save();c.lineCap="round";line(c,xx+27,yy+27,xx+73,yy+73,cross,8);line(c,xx+73,yy+27,xx+27,yy+73,cross,8);c.restore();}else if(v===2){if(!paper)glow(c,xx+50,yy+50,45,ring+"44");c.beginPath();c.arc(xx+50,yy+50,29,0,TAU);c.strokeStyle=ring;c.lineWidth=8;c.stroke();}}txt(c,360,53,"TIC  /  TAC  /  TOE",20,ink);txt(c,360,431,b.winner===null?(b.turn===you?"YOUR TURN":"OPPONENT'S TURN"):b.winner===0?"DRAW":b.winner===you?"YOU WIN":"OPPONENT WINS",15,ink);}
const boardX=150,boardY=24,cell=28;
const xy=(x,y)=>[boardX+(x+.5)*cell,boardY+(y+.5)*cell];
function tokenXY(t,v,i){if(v<0){const base=t===0?[1.5,10.5]:[10.5,1.5];return xy(base[0]+(i%2)*2,base[1]+Math.floor(i/2)*2);}if(v<52)return xy(...track[(v+t*26)%52]);if(v===57)return xy(7+(t===0?-.35:.35),7+(i-1.5)*.23);return xy(7,t===0?13-(v-52):1+(v-52));}
function tokenLayout(b){
 const out=b.tokens.map((row,t)=>row.map((v,i)=>tokenXY(t,v,i))),groups=new Map();
 for(let t=0;t<2;t++)for(let i=0;i<4;i++){const p=out[t][i];const k=p.join(",");if(!groups.has(k))groups.set(k,[]);groups.get(k).push([t,i]);}
 for(const group of groups.values())if(group.length>1)group.forEach(([t,i],j)=>{const angle=j*TAU/group.length;out[t][i]=[out[t][i][0]+Math.cos(angle)*7,out[t][i][1]+Math.sin(angle)*7];});
 return out;
}
// Board interaction and landing markers share the exact rendered coordinates.
// A landing square never chooses between two different legal tokens.
function ludoTargets(b,seat=b.turn){
 if(b.winner!==null||b.phase!=="move"||b.turn!==seat||![1,2].includes(seat))return [];
 const t=seat-1,positions=tokenLayout(b);
 return ludoValid(b).map(index=>{
  const v=b.tokens[t][index],dest=ludoDestination(b,v,seat);
  const [x,y]=positions[t][index],point=tokenXY(t,dest,index);
  return {index,x,y,dest,tx:point[0],ty:point[1]};
 });
}
function ludoLandingGroups(targets){
 const groups=new Map();
 for(const p of targets){const key=p.dest; if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);}
 return [...groups.values()];
}
function ludoBoardHit(b,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||b.winner!==null)return null;
 if(b.phase==="roll")return x>=583&&x<=707&&y>=166&&y<=309?{type:"roll"}:null;
 const targets=ludoTargets(b);
 // Prefer the actual visible pawn; its full glow and touch target are clickable.
 let best=Infinity,choice=null;
 for(const p of targets){const d=Math.hypot(x-p.x,y-p.y);if(d<best){best=d;choice=p;}}
 if(choice&&best<=20)return {type:"move",index:choice.index};
 // Destination clicks are allowed only when they identify a single legal pawn.
 const landing=targets.filter(p=>Math.abs(x-p.tx)<=cell*.49&&Math.abs(y-p.ty)<=cell*.49);
 if(landing.length===1)return {type:"move",index:landing[0].index};
 return null;
}
function drawLudoLandings(c,targets,color){
 for(const group of ludoLandingGroups(targets)){
  const p=group[0],x=p.tx,y=p.ty;
  // Subtle route marker; unlike the gold pawn outline, this marks the exact landing.
  rect(c,x-12,y-12,24,24,5,color+"30",color);
  c.save();c.strokeStyle=color;c.lineWidth=1.7;c.beginPath();c.arc(x,y,9,0,TAU);c.stroke();c.restore();
  if(group.length===1){
   ellipse(c,x,y,4,4,color); // one pawn can land here
  }else{
   txt(c,x,y+3,"?",12,color); // more than one pawn can land here; choose pawn
  }
 }
}
function star(c,x,y,r,color){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,v=i%2?r*.43:r;p.push([x+Math.cos(a)*v,y+Math.sin(a)*v]);}poly(c,p,color);}
const diceSpots={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
function drawDice(c,x,y,n,roll=0,classic=false,accent="#1853c4"){
 c.save();
 const bounce=roll?Math.abs(Math.sin(roll*24))*9:0;
 glow(c,x,y+32,58,accent+"85");
 c.translate(x+(roll?Math.sin(roll*29)*6:0),y-bounce);
 if(roll)c.rotate(Math.sin(roll*27)*.35);
 ellipse(c,3,43+bounce,43,8,"#0007");
 // Three shaded surfaces and a rounded polished ivory face.
 rect(c,-42,-33,84,82,15,classic?"#ad9672":"#92a2b7","#292b30");
 poly(c,[[32,-43],[43,-33],[43,31],[34,43]],grad(c,32,-43,44,40,[[0,"#eee7da"],[1,classic?"#a18c69":"#8999af"]]));
 rect(c,-43,-43,86,84,16,grad(c,-43,-43,43,41,[[0,"#ffffff"],[.38,"#fffef7"],[.75,classic?"#f1e7cf":"#e5edf6"],[1,classic?"#d9c7a5":"#bfccdd"]]),"#fffdf8");
 rect(c,-39,-39,78,76,13,"#ffffff05","#ffffff8a");
 if(n)for(const [a,b] of diceSpots[n]||diceSpots[1]){
  const px=a*24,py=b*24;
  ellipse(c,px,py+1,7.2,7.2,"#fffaf0");
  ellipse(c,px,py,6.5,6.5,grad(c,px-5,py-5,px+5,py+5,[[0,"#0a0b0f"],[.62,"#181b22"],[1,"#555860"]]));
  ellipse(c,px+1,py+2,2.1,1.2,"#74798260");
 }else txt(c,0,9,"?",29,"#89939e");
 c.restore();
}
function classicPawn(c,x,y,r,color,index){
 const top=y-r*.70;
 ellipse(c,x+2,y+5,r+1,r*.55,"#0006");
 ellipse(c,x,y+3,r+1,r*.60,grad(c,x-r,y-6,x+r,y+8,[[0,"#fff5d9"],[.24,color],[.76,color],[1,"#182333"]]),"#fffff0");
 c.beginPath();c.moveTo(x-r*.75,y+2);c.bezierCurveTo(x-r*.5,y-r*.15,x-r*.36,top+3,x-r*.31,top);c.lineTo(x+r*.31,top);c.bezierCurveTo(x+r*.36,top+3,x+r*.5,y-r*.15,x+r*.75,y+2);c.closePath();
 c.fillStyle=grad(c,x-r,y,x+r,y,[[0,"#e9f2ff"],[.28,color],[.72,color],[1,"#1c2633"]]);c.fill();
 ellipse(c,x,top,r*.52,r*.52,grad(c,x-r*.5,top-r*.5,x+r*.5,top+r*.5,[[0,"#ffffff"],[.35,color],[1,"#17243b"]]),"#fff8");
 txt(c,x,y+5,String(index+1),8,"#fff");
}
function drawLudo(c,actual,k="classic",you=1,anim=null,online=false){
 const neo=k==="neon",royal=k==="royal",classic=!neo&&!royal,a=neo?"#0a1533":royal?"#2c142b":"#361d1a",z=neo?"#391450":royal?"#79502c":"#694833";
 const b=anim?anim.from:actual,cols=neo?["#299fe9","#f04e86","#ffce4e","#48c681"]:["#1853c4","#d92f24","#efbb08","#36912d"],ink="#f6f8ff";
 const actor=anim?.seat||b.turn,playing=b.winner===null||!!anim,activeColor=playing?cols[actor-1]||"#526070":"#526070";
 const reduced=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 background(c,W,a,z);
 if(classic){for(let i=0;i<34;i++)line(c,0,i*15+3,720,i*15+3,i%2?"#ffe6b008":"#0000000d");}
 rect(c,boardX-12,boardY-9,444,444,12,"#0006");rect(c,boardX-8,boardY-8,436,436,9,classic?grad(c,boardX,boardY,boardX+420,boardY+420,[[0,"#efce87"],[.5,"#9d622d"],[1,"#e8bb6a"]]):royal?"#e7c785":"#f5f5f0",classic?"#70441f":"#d8dce4");
 // Fifteen by fifteen cross; inactive corners retain the traditional colors.
 for(let y=0;y<15;y++)for(let x=0;x<15;x++)rect(c,boardX+x*cell,boardY+y*cell,cell,cell,0,neo?"#dfe9f5":classic?"#fffdf1":"#fffefa",classic?"#8d8574":"#a8b0bc");
 const corners=[[0,9,0],[9,0,1],[0,0,2],[9,9,3]];
 for(const [x,y,i] of corners){
  const X=boardX+x*cell,Y=boardY+y*cell,col=cols[i];
  rect(c,X+1,Y+1,166,166,classic?7:4,col);
  rect(c,X+19,Y+19,130,130,14,"#fffdf5",classic?"#f5e6bd":undefined);
  for(let j=0;j<4;j++){const px=X+(2+j%2*2)*cell,py=Y+(2+Math.floor(j/2)*2)*cell;ellipse(c,px,py,14,14,col+"24",col);}
  if(playing&&i===actor-1){rect(c,X+3,Y+3,162,162,6,"#00000000","#fff4b4");c.save();c.strokeStyle="#fff4b4";c.lineWidth=3;c.strokeRect(X+5,Y+5,158,158);c.restore();}
  if(i>=2){rect(c,X+32,Y+69,104,30,9,"#ffffffee");txt(c,X+84,Y+87,"INACTIVE",11,"#526070");}
 }
 // Colored starting squares and home lanes, marked safe cells.
 const laneColor=(x,y,col)=>rect(c,boardX+x*cell+1,boardY+y*cell+1,cell-2,cell-2,0,col);
 for(let i=0;i<5;i++){laneColor(7,13-i,cols[0]);laneColor(7,1+i,cols[1]);laneColor(1+i,7,cols[2]);laneColor(13-i,7,cols[3]);}
 for(const [i,col] of [[0,cols[0]],[26,cols[1]],[13,cols[2]],[39,cols[3]]])laneColor(...track[i],col);
 for(const i of safe){const [X,Y]=xy(...track[i]);star(c,X,Y,7,[0,13,26,39].includes(i)?"#ffffff":"#9aa8bd");}
 for(const t of [0,1])if(!ludoHomeOpen(b,t+1)){
  const [lx,ly]=xy(7,t===0?13:1);
  rect(c,lx-9,ly-3,18,13,3,"#172333d9","#fff2b0");
  c.beginPath();c.arc(lx,ly-4,5,Math.PI,TAU);c.strokeStyle="#fff2b0";c.lineWidth=2;c.stroke();
  ellipse(c,lx,ly+3,1.6,2,"#ffedb5");
 }
 const [cx,cy]=xy(7,7);
 poly(c,[[cx-42,cy-42],[cx+42,cy-42],[cx,cy]],cols[1],"#fff");
 poly(c,[[cx-42,cy+42],[cx+42,cy+42],[cx,cy]],cols[0],"#fff");
 poly(c,[[cx-42,cy-42],[cx-42,cy+42],[cx,cy]],cols[2],"#fff");
 poly(c,[[cx+42,cy-42],[cx+42,cy+42],[cx,cy]],cols[3],"#fff");
 const positions=tokenLayout(b),target=anim?tokenLayout(anim.to):positions,choices=anim?[]:ludoTargets(b,you),legal=choices.map(p=>p.index);
 if(choices.length)drawLudoLandings(c,choices,cols[you-1]);
 const e=anim?.elapsed||0;
 for(let t=0;t<2;t++)for(let i=0;i<4;i++){
  let [X,Y]=positions[t][i],lift=0;const v=b.tokens[t][i],col=cols[t];
  if(anim?.kind==="move"){
   if(t===anim.seat-1&&i===anim.index){
    const n=anim.steps.length-1,p=Math.min(n,e/.145),j=Math.min(n-1,Math.floor(p)),f=Math.min(1,p-j);
    const from=j===0?positions[t][i]:tokenXY(t,anim.steps[j],i),to=j+1===n?target[t][i]:tokenXY(t,anim.steps[j+1],i);
    X=from[0]+(to[0]-from[0])*f;Y=from[1]+(to[1]-from[1])*f;lift=reduced?0:Math.sin(f*Math.PI)*6;
   }else if(t!==anim.seat-1&&anim.captured.includes(i)&&e>=anim.moveTime){
    const f=clamp((e-anim.moveTime)/.32,0,1);
    X+=(target[t][i][0]-X)*f;Y+=(target[t][i][1]-Y)*f;lift=reduced?0:Math.sin(f*Math.PI)*11;
   }
  }
  const movable=t===you-1&&legal.includes(i),r=v===57?8:11;
  if(movable){glow(c,X,Y,25,"#fff075b0");ellipse(c,X,Y,16,16,"#fff2"," #fbd74b".trim());c.beginPath();c.arc(X,Y,15,0,TAU);c.strokeStyle="#a56b00";c.lineWidth=2;c.stroke();}
  if(classic)classicPawn(c,X,Y-lift,r,col,i);else{
   ellipse(c,X+2,Y+4,r,r*.75,"#0005");
   ellipse(c,X,Y-lift,r,r,grad(c,X-r,Y-lift-r,X+r,Y-lift+r,[[0,"#ffffff"],[.24,col],[.75,col],[1,"#17243b"]]),"#fff");
   ellipse(c,X,Y-lift-1,r*.53,r*.53,col);txt(c,X,Y-lift+3,String(i+1),9,"#fff");
  }
 }
 function player(t,x){
  const active=playing&&actor===t+1;
  if(active)glow(c,x+65,96,82,cols[t]+"65");
  rect(c,x,42,130,119,10,active?grad(c,x,42,x+130,161,[[0,cols[t]],[1,"#132039"]]):"#0f1929c9",active?"#fff3bb":"#ffffff35");
  ellipse(c,x+22,64,10,10,cols[t],"#fff");
  txt(c,x+39,68,t+1===you?"YOU":online?"FRIEND":"COMPUTER",12,ink,"left");
  txt(c,x+12,89,(t===0?"BLUE":"RED")+(active?" · TURN":" · WAIT"),11,active?"#fff":"#b6c4d7","left");
  const home=b.tokens[t].filter(v=>v===57).length,base=b.tokens[t].filter(v=>v<0).length;
  txt(c,x+12,111,home+" / 4 HOME",12,ink,"left");
  txt(c,x+12,132,active?(t+1===you?"YOUR TURN":online?"OPPONENT TURN":"COMPUTER TURN"):base+" IN BASE",10,active?"#fff4bc":"#bdc9d9","left");
  const open=ludoHomeOpen(b,t+1);txt(c,x+12,149,open?"HOME OPEN":"HOME LOCKED",10,open?"#a4f4be":"#ffde81","left");
 }
 player(0,10);player(1,580);
 const roll=anim?.kind==="roll",face=roll?(e>=anim.duration-.18?anim.to.dice:1+Math.floor(e*17)%6):b.dice;
 rect(c,583,166,124,143,12,playing?grad(c,583,166,707,309,[[0,activeColor+"d9"],[1,"#101a2c"]]):"#101a2cdd",playing?"#fff2a5":"#ffffff40");
 drawDice(c,645,216,face,roll&&!reduced?e:0,classic,activeColor);
 const label=anim?(roll?"ROLLING…":"MOVING…"):b.winner!==null?"FINISHED":b.turn!==you?"WAIT":b.phase==="roll"?"ROLL DICE":"MOVE TOKEN";
 rect(c,591,265,108,34,8,playing?activeColor:"#26354d");
 txt(c,645,286,label,12,ink);
 if(face&&!anim)txt(c,645,321,"ROLLED "+face,11,"#fff");
 txt(c,75,184,"HOW TO PLAY",11,"#d3dfed");
 ["Roll 6 to leave base","Click a glowing token","Or its marked landing","Stars are safe",...(Array.isArray(b.captures)?["Capture 1 for home"]:[]),"Exact roll to finish"].forEach((v,i)=>txt(c,75,205+i*19,v,10,"#e2e8f2"));
 txt(c,75,318,"2 PLAYERS",12,"#d5e2f2");txt(c,75,337,"4 TOKENS EACH",10,"#d5e2f2");
 if(!anim&&b.dice===6&&b.phase==="move")txt(c,645,335,"SIX! MOVE TOKEN",11,"#ffdd77");
 else if(!anim&&b.message?.startsWith("Six"))txt(c,645,335,"SIX! BONUS ROLL",11,"#ffdd77");
 txt(c,360,469,ludoHint(actual,you,anim,online),12,ink);
}
function hit(id,b,x,y){if(id==="tic"){const a=Math.floor((x-210)/100),z=Math.floor((y-87)/100);return a>=0&&a<3&&z>=0&&z<3?{type:"move",index:z*3+a}:null;}if(id==="ludo")return ludoBoardHit(b,x,y);return null;}
// Original, font-independent carved chess pieces in a 64x64 coordinate space.
const chessOutlines={
 p:"M19 49 Q18 46 23 42 Q28 36 29 28 L35 28 Q36 36 41 42 Q46 46 45 49 Z",
 r:"M18 49 L20 43 L23 39 L24 23 L17 19 L17 7 L24 7 L24 13 L28 13 L28 7 L36 7 L36 13 L40 13 L40 7 L47 7 L47 19 L40 23 L41 39 L44 43 L46 49 Z",
 n:"M17 49 Q20 41 24 35 L30 25 Q26 26 21 31 L13 28 Q10 26 12 21 L23 11 L23 4 L31 9 Q42 7 47 19 Q52 30 47 49 Z",
 b:"M19 49 Q19 44 24 40 Q29 34 29 27 L35 27 Q35 34 40 40 Q45 44 45 49 Z",
 q:"M17 49 Q18 44 24 39 L26 30 L17 13 L25 21 L27 10 L32 19 L37 10 L39 21 L47 13 L38 30 L40 39 Q46 44 47 49 Z",
 k:"M18 49 Q18 44 24 39 L27 31 Q16 28 16 19 Q16 12 24 12 Q28 12 32 18 Q36 12 40 12 Q48 12 48 19 Q48 28 37 31 L40 39 Q46 44 46 49 Z"
};
// Path commands deliberately limited to M/L/Q/C/Z, supported by every canvas.
function chessPath(c,path){
 const tokens=path.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g);let i=0;
 c.beginPath();
 while(i<tokens.length){
  const op=tokens[i++],n=()=>Number(tokens[i++]);
  if(op==="M")c.moveTo(n(),n());
  else if(op==="L")c.lineTo(n(),n());
  else if(op==="Q")c.quadraticCurveTo(n(),n(),n(),n());
  else if(op==="C")c.bezierCurveTo(n(),n(),n(),n(),n(),n());
  else if(op==="Z")c.closePath();else throw Error("Invalid chess artwork");
 }
}
function drawChessPiece(c,p,x,y,size,skin){
 const white=p.color==="w",neo=skin==="neon",s=size/64;
 const ink=white?"#554637":neo?"#101623":"#101116",shine=white?"#fffdf4":neo?"#829ebd":"#92928f",mid=white?"#e8dcc4":neo?"#435774":"#414348",shade=white?"#b5a082":neo?"#15243b":"#202126";
 c.save();c.translate(x-size/2,y-size/2);c.scale(s,s);
 ellipse(c,33,58,23,4.7,"#10101946");
 const paint=(path)=>{chessPath(c,path);c.fillStyle=grad(c,12,10,50,52,[[0,shine],[.29,mid],[.69,mid],[1,shade]]);c.fill();c.lineWidth=1.6;c.strokeStyle=ink;c.lineJoin="round";c.lineCap="round";c.stroke();};
 const mark=(path,col=ink,width=1.5)=>{chessPath(c,path);c.strokeStyle=col;c.lineWidth=width;c.lineCap="round";c.lineJoin="round";c.stroke();};
 const sphere=(cx,cy,r)=>ellipse(c,cx,cy,r,r,grad(c,cx-r,cy-r,cx+r,cy+r,[[0,shine],[.44,mid],[1,shade]]),ink);
 paint(chessOutlines[p.type]||chessOutlines.p);
 if(p.type==="p"){sphere(32,19,9);paint("M24 29 Q32 26 40 29 L39 33 L25 33 Z");}
 if(p.type==="r"){paint("M18 19 L46 19 L42 24 L22 24 Z");mark("M25 37 L39 37");mark("M28 26 L28 36",shine,1.2);}
 if(p.type==="n"){
  mark("M29 11 Q39 12 42 21 Q45 31 40 43",ink,2.6);
  mark("M32 14 Q39 17 40 26",shine,1.4);mark("M14 25 L23 26",ink,1.6);
  sphere(25,17,1.6);ellipse(c,24.8,17,1,1,ink);mark("M25 7 L28 13",ink,1.4);
 }
 if(p.type==="b"){
  paint("M32 6 Q21 14 22 23 Q23 29 32 29 Q41 29 42 23 Q43 14 32 6 Z");
  sphere(32,5,3.1);mark("M37 13 L30 23",ink,2.6);paint("M24 29 L40 29 L39 33 L25 33 Z");
 }
 if(p.type==="q"){
  for(const [cx,cy] of [[17,12],[27,9],[37,9],[47,12]])sphere(cx,cy,3);
  sphere(32,7,3.1);paint("M24 28 Q32 25 40 28 L39 34 Q32 31 25 34 Z");
  mark("M27 39 Q32 37 37 39",shine,1.3);
 }
 if(p.type==="k"){
  paint("M29 3 L35 3 L35 7 L40 7 L40 12 L35 12 L35 18 L29 18 L29 12 L24 12 L24 7 L29 7 Z");
  mark("M32 19 L32 29",ink,1.7);paint("M25 29 Q32 27 39 29 L38 34 L26 34 Z");
 }
 paint("M17 48 Q32 45 47 48 L50 52 L49 56 Q32 60 15 56 L14 52 Z");
 paint("M15 54 Q32 57 49 54 L52 58 Q52 61 32 61 Q12 61 12 58 Z");
 mark("M18 51 Q32 49 46 51",shine,1.3);
 c.restore();
}
function chessSquareArt(c,x,y,w,light,skin,row,col){
 const neo=skin==="neon",marble=skin==="marble",wood=!neo&&!marble;
 const base=neo?(light?"#486e8e":"#1d314a"):marble?(light?"#e6e5de":"#68747c"):(light?"#d9bd92":"#886042");
 rect(c,x,y,w,w,0,wood?grad(c,x,y,x+w,y+w,[[0,light?"#e7cfa8":"#9a704d"],[.55,base],[1,light?"#ceb187":"#704a30"]]):base);
 if(neo)return;
 // Deterministic subtle grain; clipped to each square and stable across frames.
 c.save();c.beginPath();c.rect(x,y,w,w);c.clip();
 let seed=(row+1)*1381+(col+3)*719;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<(wood?9:3);i++){
  const t=rand()*w,drift=(rand()-.5)*9;
  c.beginPath();c.moveTo(x+t,y);c.bezierCurveTo(x+t+drift,y+w*.3,x+t-drift,y+w*.7,x+t+drift*.3,y+w);
  c.strokeStyle=wood?(light?(i%2?"#fff7df24":"#86501d13"):(i%2?"#eac99b1a":"#42200e1c")):(light?"#858b8920":"#cbd5df22");
  c.lineWidth=.45+rand()*1.4;c.stroke();
 }
 c.restore();
}
// Keep the player's own side nearest the bottom in online games.
function chessSquare(x,y,seat=1){
 const file=Math.floor((x-150)/52.5),rank=Math.floor((y-30)/52.5);
 if(file<0||file>7||rank<0||rank>7)return null;
 return "abcdefgh"[seat===1?file:7-file]+(seat===1?8-rank:rank+1);
}
function drawChess(c,s,k,seat=1,online=false){
 const neo=k==="neon",m=k==="marble";
 background(c,W,neo?"#091027":"#26313a",neo?"#2c1754":"#493b30");
 rect(c,140,23,440,440,8,"#0005");rect(c,143,23,434,434,5,neo?"#3b6691":m?"#a6abb0":grad(c,143,23,577,457,[[0,"#bd9058"],[.45,"#614122"],[1,"#a97c4a"]]),"#e4d0a8");
 const g=s.game,board=g.board(),my=seat===1?"w":"b",active=s.over||s.viewPhase&&s.viewPhase!=="running"?null:g.turn();
 const targets=s.selected&&active===my&&!s.over?g.moves({square:s.selected,verbose:true}).map(a=>a.to):[];
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const X=150+x*52.5,Y=30+y*52.5,fx=seat===1?x:7-x,fy=seat===1?y:7-y,sq="abcdefgh"[fx]+(8-fy);
  chessSquareArt(c,X,Y,52.5,(x+y)%2===0,k,y,x);
  if(s.last?.includes(sq))rect(c,X+1,Y+1,50.5,50.5,1,"#e9bb4b50","#e7c35c");
  if(s.selected===sq)rect(c,X+2,Y+2,48.5,48.5,2,"#e9bf5370","#ffe687");
  const p=board[fy][fx];
  if(p?.type==="k"&&p.color===g.turn()&&g.in_check()&&!s.over)rect(c,X+1,Y+1,50.5,50.5,2,"#e3404160","#ff7772");
  if(p)drawChessPiece(c,p,X+26.25,Y+26.25,49,k);
  if(targets.includes(sq)){if(p){c.beginPath();c.arc(X+26,Y+26,21,0,TAU);c.strokeStyle="#5de0a5";c.lineWidth=3;c.stroke();}else ellipse(c,X+26,Y+26,7,7,"#4ad19499");}
 }
 for(let i=0;i<8;i++){txt(c,176+i*52.5,469,"abcdefgh"[seat===1?i:7-i],10,"#ddd");txt(c,137,60+i*52.5,String(seat===1?8-i:i+1),10,"#ddd");}

 // Player cards use stable side colors across solo and both online orientations.
 function player(color,x){
  const isMe=color===my,on=active===color,white=color==="w",hue=white?"#1853c4":"#bf3028",name=isMe?"YOU":online?"OPPONENT":"COMPUTER";
  if(on)glow(c,x+65,94,72,hue+"45");
  rect(c,x,42,130,104,10,on?grad(c,x,42,x+130,146,[[0,hue],[1,"#18283e"]]):"#152131e8",on?"#ffe3a3":"#ffffff30");
  ellipse(c,x+20,63,10,10,white?"#fff6df":"#303039","#e7e1d7");
  txt(c,x+36,67,name,11,"#fff","left");
  txt(c,x+11,88,white?"WHITE":"BLACK",13,"#e9edf5","left");
  txt(c,x+11,111,s.over?"FINISHED":!active?"READY / PAUSED":on?"TURN NOW":"WAITING",11,on?"#fff0ad":"#b4c2d4","left");
  if(on&&g.in_check())txt(c,x+11,131,"IN CHECK",11,"#ffcfab","left");
  else if(on)txt(c,x+11,131,isMe?"YOUR MOVE":online?"THEIR MOVE":"THINKING…",10,"#fff","left");
 }
 player(my,10);player(my==="w"?"b":"w",580);
 txt(c,75,183,"HOW TO PLAY",11,"#e2e7ef");
 ["Select your piece","Choose a marked square","Protect your king"].forEach((v,i)=>txt(c,75,204+i*19,v,10,"#d4dce7"));
 txt(c,75,282,online?"ONLINE MATCH":"LEVEL "+s.level,11,"#d4dce7");
 const label=s.over?(s.draw?"DRAW":s.won?"YOU WON":"YOU LOST"):active?active===my?"YOUR TURN":online?"OPPONENT TURN":"COMPUTER TURN":s.viewPhase==="paused"?"PAUSED":"READY";
 txt(c,645,180,label,11,active===my?"#bfd8ff":active?"#ffc7c0":"#d4dce7");
 if(s.lastMove){txt(c,645,210,"LAST MOVE",10,"#b5c4d6");txt(c,645,231,s.lastMove,16,"#fff");}

}
function onlineChessClick(b,seat,selected,x,y,promotion="q"){
 if(!b||b.winner!==null||b.turn!==seat)return {selected:null,action:null};
 const g=new root.Chess(b.fen),my=seat===1?"w":"b",sq=chessSquare(x,y,seat);
 if(!sq)return {selected:null,action:null};
 const p=g.get(sq);
 if(p?.color===my)return {selected:sq,action:null};
 if(!selected)return {selected:null,action:null};
 const options=g.moves({square:selected,verbose:true}).filter(m=>m.to===sq);
 const move=options.find(m=>!m.promotion||m.promotion===promotion)||options.find(m=>m.promotion==="q");
 if(!move)return {selected:null,action:null};
 return {selected:null,action:{type:"move",uci:move.from+move.to+(move.promotion||"")}};
}
function drawRunner(c,s,k){const w=s.w,desert=k==="desert",sun=k==="sunset",horizon=144,mid=w/2,road=360;const sky=desert?["#ffe0ac","#f5a45c"]:sun?["#472955","#ff985f"]:["#1c185c","#e751b2"];background(c,w,sky[0],sky[1]);glow(c,mid+120,115,100,desert?"#fff1ab88":"#ffba8f88");ellipse(c,mid+120,115,36,36,desert?"#fff4cf":"#ffb89e");
 const rng=n=>{let a=n;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};};const r=rng(2481);
 for(let side of [-1,1]){for(let i=0;i<20;i++){const z=i/20,x=mid+side*(48+z*w*.56),height=30+r()*110*(.35+z),width=14+z*48;if(desert){poly(c,[[x-width,horizon],[x,horizon-height*.57],[x+width*1.2,horizon]],i%2?"#b97b54":"#d39c61");}else{rect(c,x-width/2,horizon-height,width,height,0,i%3===0?"#38416c":sun?"#694356":"#303268");for(let j=0;j<5;j++)rect(c,x-width/2+4,horizon-height+7+j*13,Math.max(2,width-8),3,0,i%3?"#eaa9a04f":"#71d9f577");}}}
 poly(c,[[0,H],[mid-34,horizon],[mid+34,horizon],[w,H]],desert?"#bd8d5e":sun?"#895a68":"#45366e");poly(c,[[mid-road*.74,H],[mid-18,horizon],[mid+18,horizon],[mid+road*.74,H]],grad(c,0,horizon,0,H,[[0,desert?"#6c615a":sun?"#55415c":"#3b3774"],[1,desert?"#3e4445":"#191f48"]]));
 const project=(lane,z)=>{const t=clamp(1-z,0,1.16),p=t*t;return [mid+(lane-1)*(.17+.83*p)*177,horizon+p*320,.12+.94*p];};
 for(let j=0;j<18;j++){const z=((j/18+s.elapsed*.45)%1),t=1-z,p=t*t,y=horizon+p*336;for(const side of [-1,1]){const x=mid+side*(18+248*p);line(c,x,y,x+side*(6+12*p),y,desert?"#faf0cd":sun?"#ffbca1":"#ff70d3",Math.max(1,4*p));}for(const n of [.5,1.5]){const [x,Y,sc]=project(n,z);line(c,x,Y,x+(n-1)*sc*6,Y+sc*23,"#f4d26b",Math.max(1,sc*4));}}
 for(const a of s.objects.slice().sort((a,b)=>b.z-a.z)){const [x,y,p]=project(a.lane,a.z);if(a.type==="coin"){glow(c,x,y-22*p,22*p,"#ffdf6688");ellipse(c,x,y-24*p,14*p,18*p,"#f7ba3c","#fff0a1");ellipse(c,x,y-24*p,9*p,13*p,"#db8f29","#fce7a2");}else{ellipse(c,x,y+5*p,42*p,9*p,"#0005");rect(c,x-43*p,y-43*p,86*p,43*p,4*p,grad(c,x,y-43*p,x,y,[[0,"#fef3e5"],[1,"#9da6b0"]]),"#d9dce5");for(let q=-1;q<2;q++)poly(c,[[x+(q*26-11)*p,y-42*p],[x+(q*26+4)*p,y-42*p],[x+(q*26-7)*p,y-3*p],[x+(q*26-22)*p,y-3*p]],"#ed663b");}}
 const [x,y]=project(s.x,.04),yy=y-s.jump,walk=Math.sin(s.elapsed*13)*15;ellipse(c,x,y+8,26,8,"#0006");const limb=(a,b,X,Y,col,n)=>{c.save();c.lineCap="round";line(c,a,b,X,Y,col,n);c.restore();};limb(x-8,yy-39,x-15+walk*.5,yy-8,"#b16f45",12);limb(x+8,yy-39,x+14-walk*.5,yy-4,"#d98e56",12);limb(x-16+walk*.5,yy-7,x-8+walk*.5,yy,"#dce8f4",10);limb(x+14-walk*.5,yy-3,x+19-walk*.5,yy+2,"#dce8f4",10);rect(c,x-18,yy-78,36,45,11,grad(c,x-16,yy-70,x+16,yy-37,[[0,"#71e0ed"],[.4,"#258fb4"],[1,"#16446f"]]));limb(x-17,yy-69,x-27-walk*.2,yy-43,"#d58d5d",11);limb(x+17,yy-69,x+25+walk*.2,yy-47,"#b97850",11);ellipse(c,x,yy-91,14,16,grad(c,x-11,yy-105,x+10,yy-78,[[0,"#ffda9b"],[1,"#a66a44"]]));ellipse(c,x,yy-99,13,6,"#3d3037");txt(c,22,25,"DISTANCE  "+Math.floor(s.distance),12,"#fff","left");txt(c,w-22,25,"COINS  "+s.coins,12,"#ffe19e","right");}
function draw(id,k,c,s){if(id==="tic")drawTic(c,s.game,k);else if(id==="ludo")drawLudo(c,s.game,k,1,s.anim);else if(id==="chess")drawChess(c,s,k);else if(id==="runner")drawRunner(c,s,k);}
function drawOnline(id,c,b,seat,selected=null,skin="classic",anim=null,roomPhase="running"){
 if(id==="tic")drawTic(c,b,skin,seat);
 else if(id==="ludo")drawLudo(c,b,skin,seat,anim,true);
 else if(id==="chess"){
  const last=typeof b.last_uci==="string"?[b.last_uci.slice(0,2),b.last_uci.slice(2,4)]:[];
  drawChess(c,{game:new root.Chess(b.fen),selected,last,lastMove:b.last_move||"",viewPhase:roomPhase,over:b.winner!==null,won:b.winner===seat,draw:b.winner===0},skin,seat,true);
 }
}
function chessTurnView(side,seat,phase,last="",check=false,result=""){
 const turn=phase==="running"?(side==="w"?"white":"black"):"neutral",mine=(side==="w"?1:2)===seat;
 const active=turn!=="neutral";
 const title=active?(mine?"Your turn":result==="computer"?"Computer's turn":"Opponent's turn")+" — "+(turn==="white"?"White":"Black")+(check?" · Check!":""):phase==="paused"?"Paused — press Resume":phase==="waiting"?"Waiting for opponent":phase==="offline"?"Offline — reconnect to resume":phase==="over"?(result||"Match finished"):"Ready to play";
 const note=active?(mine?"Select a piece and a highlighted square.":result==="computer"?"Computer is thinking…":"Waiting for opponent's move.")+(last?" Last move: "+last+".":""):phase==="over"?(last?"Last move: "+last+".":"Match complete."):phase==="ready"?"White moves first.":phase==="paused"?"Board stays visible.":"";
 return {turn,title,note,white:active?turn==="white"?"TURN NOW":"WAITING":phase==="over"?"FINISHED":"READY",black:active?turn==="black"?"TURN NOW":"WAITING":phase==="over"?"FINISHED":"READY"};
}
root.AbeNewGames=Object.freeze({chessTurnView,catalog,tic,ticClick,ticStep,ludo,ludoClick,ludoStep,ludoAction,ludoTransition,ludoHint,chess,chessClick,chessStep,runner,runnerClick,runnerStep,draw,drawOnline,onlineChessClick,chessSquare,hit,ticState,ticMove,ludoState,ludoRoll,ludoMove,ludoValid,ludoTargets,ludoHomeOpen,ludoHomeStatus,ludoDestination});
})(typeof window!=="undefined"?window:globalThis);
