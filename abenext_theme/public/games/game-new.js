/* Board games and perspective runner. All game logic runs locally, no CDN. */
(function(root){
"use strict";
const H=480, W=720, TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const catalog={tic:[["classic","Neon Arena"],["paper","Paper & Ink"],["metal","Midnight Steel"]],ludo:[["classic","Club Ludo"],["royal","Royal Board"],["neon","Neon Ludo"]],chess:[["classic","Walnut Chess"],["marble","Marble Club"],["neon","Cyber Chess"]],runner:[["classic","Neon City"],["sunset","Sunset Boulevard"],["desert","Desert Run"]]};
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
   Safe cells don't capture. Extra roll on six or capture; no blockades. */
const track=[[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]];
const safe=new Set([0,8,13,21,26,34,39,47]);
function ludoState(){return {tokens:[[-1,-1,-1,-1],[-1,-1,-1,-1]],turn:1,dice:0,phase:"roll",winner:null,message:"Roll the dice"};}
function ludoValid(b){return b.tokens[b.turn-1].flatMap((v,i)=>v===-1?(b.dice===6?[i]:[]):v<57&&v+b.dice<=57?[i]:[]);}
function ludoRoll(b,d){if(b.winner!==null||b.phase!=="roll"||!Number.isInteger(d)||d<1||d>6)return false;b.dice=d;b.phase="move";if(!ludoValid(b).length){b.message="No legal move · roll "+d;b.turn=3-b.turn;b.phase="roll";}else b.message="Choose a token";return true;}
function ludoMove(b,i){if(b.winner!==null||b.phase!=="move"||!ludoValid(b).includes(i))return false;const t=b.turn-1,other=1-t,p=b.tokens[t][i];const v=p===-1?0:p+b.dice;b.tokens[t][i]=v;let captured=false;if(v<52){const g=(v+t*26)%52;if(!safe.has(g))for(let j=0;j<4;j++){const q=b.tokens[other][j];if(q>=0&&q<52&&(q+other*26)%52===g){b.tokens[other][j]=-1;captured=true;}}}if(b.tokens[t].every(x=>x===57)){b.winner=b.turn;b.phase="over";b.message="All tokens home!";return true;}if(b.dice!==6&&!captured)b.turn=3-b.turn;b.phase="roll";b.message=captured?"Captured! Roll again":b.dice===6?"Six! Roll again":"Roll the dice";return true;}
function ludo(level=1){return {level,score:0,over:false,won:false,draw:false,game:ludoState(),wait:.55};}
function ludoClick(s,x,y){if(s.over||s.game.turn!==1)return;const a=hit("ludo",s.game,x,y);if(!a)return;if(a.type==="roll")ludoRoll(s.game,1+Math.floor(Math.random()*6));else if(ludoMove(s.game,a.index))s.score=s.game.tokens[0].reduce((n,p)=>n+Math.max(0,p+1),0);if(s.game.winner!==null){s.over=true;s.won=s.game.winner===1;if(s.won)s.score+=100;}s.wait=.55;}
function ludoStep(s,dt){if(s.over||s.game.turn!==2)return;s.wait-=dt;if(s.wait>0)return;const b=s.game;if(b.phase==="roll")ludoRoll(b,1+Math.floor(Math.random()*6));else{const moves=ludoValid(b);if(moves.length){let i=moves[0];if(Math.random()<.25+s.level*.07)i=moves.reduce((a,n)=>{const x=b.tokens[1][n],y=b.tokens[1][a];return x===-1||y!==-1&&x>y?n:a;},i);ludoMove(b,i);}}s.wait=.55;if(b.winner!==null){s.over=true;s.won=b.winner===1;}}
function chess(level=1){return {level,score:0,over:false,won:false,draw:false,game:new root.Chess(),selected:null,wait:.35};}
function checkChess(s){if(!s.game.game_over())return;s.over=true;s.draw=!s.game.in_checkmate();s.won=!s.draw&&s.game.turn()==="b";if(s.won)s.score+=500;else if(s.draw)s.score+=50;}
const pieceValue={p:100,n:320,b:330,r:500,q:900,k:0};
function chessEval(g){let v=0;for(const row of g.board())for(const p of row)if(p)v+=(p.color==="b"?1:-1)*pieceValue[p.type];return v;}
function chessClick(s,x,y){if(s.over||s.game.turn()!=="w")return;const file=Math.floor((x-150)/52.5),rank=Math.floor((y-30)/52.5);if(file<0||file>7||rank<0||rank>7)return;const sq="abcdefgh"[file]+(8-rank),p=s.game.get(sq);if(p?.color==="w"){s.selected=sq;return;}if(!s.selected)return;const m=s.game.move({from:s.selected,to:sq,promotion:"q"});if(m){if(m.captured)s.score+=Math.floor(pieceValue[m.captured]/10);s.selected=null;s.wait=.4;checkChess(s);}else s.selected=null;}
function chessStep(s,dt){if(s.over||s.game.turn()!=="b")return;s.wait-=dt;if(s.wait>0)return;const g=s.game,moves=g.moves({verbose:true});if(!moves.length){checkChess(s);return;}let best=-Infinity,choices=[];for(const m of moves){g.move(m);let v=chessEval(g)+(g.in_checkmate()?100000:0)+(g.in_check()?12:0)+Math.random()*Math.max(1,70-s.level*6);if(s.level>=6&&!g.game_over()){let worst=Infinity;const reply=g.moves({verbose:true});for(const a of reply){g.move(a);worst=Math.min(worst,chessEval(g)-(g.in_checkmate()?100000:0));g.undo();}if(worst!==Infinity)v=worst;}g.undo();if(v>best){best=v;choices=[m];}else if(v===best)choices.push(m);}g.move(choices[Math.floor(Math.random()*choices.length)]);checkChess(s);}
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
function tokenXY(t,v,i){if(v<0){const base=t===0?[1,10]:[10,1];return xy(base[0]+(i%2)*2,base[1]+Math.floor(i/2)*2);}if(v<52)return xy(...track[(v+t*26)%52]);if(v===57)return xy(7+(t===0?-.35:.35),7+(i-1.5)*.23);return xy(7,t===0?13-(v-52):1+(v-52));}
function drawLudo(c,b,k="classic",you=1){const neo=k==="neon",royal=k==="royal",a=neo?"#07172d":royal?"#3e2034":"#192f3e",z=neo?"#2d124b":royal?"#725136":"#48666d",wood=neo?"#16223f":royal?"#d8bc83":"#f1e5cf",ink=neo?"#d9e9ff":"#fff6dc",cols=neo?["#49d6ff","#ff61b8"]:["#327ccb","#d0444e"];background(c,W,a,z);rect(c,boardX-7,boardY-7,434,434,9,wood,neo?"#9b72ed":"#e4c395");for(let y=0;y<15;y++)for(let x=0;x<15;x++){const base=neo?"#101a36":"#f8f5e9";rect(c,boardX+x*cell,boardY+y*cell,cell,cell,0,base,neo?"#314262":"#c7baa3");}for(const [x,y,w,h,col] of [[0,9,6,6,cols[0]],[9,0,6,6,cols[1]],[0,0,6,6,neo?"#656531":"#d1b34b"],[9,9,6,6,neo?"#24634b":"#52a06b"]]){rect(c,boardX+x*cell+1,boardY+y*cell+1,w*cell-2,h*cell-2,3,col);rect(c,boardX+(x+.8)*cell,boardY+(y+.8)*cell,(w-1.6)*cell,(h-1.6)*cell,5,neo?"#131c34":"#f6efda");}
 for(let i=0;i<52;i++){const [x,y]=track[i];if(safe.has(i)){const [X,Y]=xy(x,y);ellipse(c,X,Y,5,5,neo?"#858caa":"#c0aa75");}}
 for(let t=0;t<2;t++){for(let i=0;i<5;i++){const [X,Y]=xy(7,t===0?13-i:1+i);rect(c,X-13,Y-13,26,26,0,cols[t]);}for(let i=0;i<4;i++){const [X,Y]=tokenXY(t,-1,i);ellipse(c,X,Y,12,12,neo?"#263650":"#d7d2c3",cols[t]);}}
 const [cx,cy]=xy(7,7);poly(c,[[cx-42,cy-42],[cx+42,cy-42],[cx,cy]],cols[1]);poly(c,[[cx-42,cy+42],[cx+42,cy+42],[cx,cy]],cols[0]);poly(c,[[cx-42,cy-42],[cx-42,cy+42],[cx,cy]],"#d1b34b");poly(c,[[cx+42,cy-42],[cx+42,cy+42],[cx,cy]],"#52a06b");
 const legal=b.turn===you&&b.phase==="move"?ludoValid(b):[];
 for(let t=0;t<2;t++)for(let i=0;i<4;i++){const v=b.tokens[t][i],p=tokenXY(t,v,i),X=p[0],Y=p[1];if(t===you-1&&legal.includes(i))glow(c,X,Y,23,"#f4de6599");ellipse(c,X+2,Y+3,12,12,"#0007");ellipse(c,X,Y,12,12,grad(c,X-9,Y-10,X+10,Y+12,[[0,"#ffffff"],[.28,cols[t]],[1,neo?"#253457":"#423944"]]),"#fff9");ellipse(c,X-2,Y-3,6,6,cols[t]);txt(c,X,Y+3,String(i+1),9,"#fff");}
 txt(c,77,84,you===1?"YOU":"PLAYER 1",12,ink);txt(c,646,84,you===2?"YOU":"PLAYER 2",12,ink);txt(c,77,103,b.tokens[0].filter(x=>x===57).length+" / 4 HOME",10,ink);txt(c,646,103,b.tokens[1].filter(x=>x===57).length+" / 4 HOME",10,ink);
 rect(c,600,180,92,104,9,neo?"#17294d":"#293c49","#adbdc8");rect(c,620,190,52,52,7,"#fcf3dd");const spots={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};for(const [x,y] of spots[b.dice||1])ellipse(c,646+x*13,216+y*13,3.6,3.6,"#293345");txt(c,646,262,b.turn===you&&b.phase==="roll"?"ROLL DICE":"WAIT",11,ink);txt(c,360,468,b.winner!==null?(b.winner===you?"YOU WIN":"OPPONENT WINS"):b.turn===you?b.message:"Opponent's turn",13,ink);
}
function hit(id,b,x,y){if(id==="tic"){const a=Math.floor((x-210)/100),z=Math.floor((y-87)/100);return a>=0&&a<3&&z>=0&&z<3?{type:"move",index:z*3+a}:null;}if(id==="ludo"){if(b.phase==="roll")return x>=590&&x<=705&&y>=168&&y<=290?{type:"roll"}:null;const t=b.turn-1;let best=Infinity,choice=-1;for(const i of ludoValid(b)){const [X,Y]=tokenXY(t,b.tokens[t][i],i),d=Math.hypot(X-x,Y-y);if(d<best){best=d;choice=i;}}return best<19?{type:"move",index:choice}:null;}return null;}
const glyph={w:{k:"♔",q:"♕",r:"♖",b:"♗",n:"♘",p:"♙"},b:{k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"}};
// Keep the player's own side nearest the bottom in online games.
function chessSquare(x,y,seat=1){
 const file=Math.floor((x-150)/52.5),rank=Math.floor((y-30)/52.5);
 if(file<0||file>7||rank<0||rank>7)return null;
 return "abcdefgh"[seat===1?file:7-file]+(seat===1?8-rank:rank+1);
}
function drawChess(c,s,k,seat=1,online=false){
 const neo=k==="neon",m=k==="marble",light=neo?"#3d7499":m?"#e6e4dc":"#e7c99a",dark=neo?"#17274d":m?"#717e86":"#93644b";
 background(c,W,neo?"#091027":"#26313a",neo?"#2c1754":"#493b30");
 rect(c,143,23,434,434,5,neo?"#3b6691":m?"#a6abb0":"#725139","#d2c8ae");
 const g=s.game,board=g.board(),my=seat===1?"w":"b";
 const targets=s.selected&&g.turn()===my&&!s.over?g.moves({square:s.selected,verbose:true}).map(a=>a.to):[];
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const X=150+x*52.5,Y=30+y*52.5,fx=seat===1?x:7-x,fy=seat===1?y:7-y,sq="abcdefgh"[fx]+(8-fy);
  rect(c,X,Y,52.5,52.5,0,(x+y)%2?dark:light);
  if(s.last?.includes(sq))rect(c,X+1,Y+1,50.5,50.5,1,"#e3ba5a44");
  if(s.selected===sq)rect(c,X+2,Y+2,48.5,48.5,2,"#e9bf5370","#ffe687");
  const p=board[fy][fx];
  if(p){
   c.save();c.font="43px 'DejaVu Sans','Segoe UI Symbol','Arial Unicode MS',serif";c.textAlign="center";c.textBaseline="middle";
   c.lineWidth=1.4;c.strokeStyle=p.color==="w"?"#26333b":"#e6e4da";c.fillStyle=p.color==="w"?"#fff5de":neo?"#121c32":"#252c31";
   c.strokeText(glyph[p.color][p.type],X+26,Y+27);c.fillText(glyph[p.color][p.type],X+26,Y+27);c.restore();
  }
  if(targets.includes(sq)){if(p){c.beginPath();c.arc(X+26,Y+26,21,0,TAU);c.strokeStyle="#5de0a5";c.lineWidth=3;c.stroke();}else ellipse(c,X+26,Y+26,7,7,"#4ad19499");}
 }
 for(let i=0;i<8;i++){txt(c,176+i*52.5,469,"abcdefgh"[seat===1?i:7-i],10,"#ddd");txt(c,137,60+i*52.5,String(seat===1?8-i:i+1),10,"#ddd");}
 txt(c,74,65,"CHESS",14);txt(c,74,86,online?(seat===1?"YOU: WHITE":"YOU: BLACK"):"LEVEL "+s.level,10,"#b4c6d6");
 txt(c,646,65,s.over?(s.won?"YOU WIN":s.draw?"DRAW":online?"YOU LOST":"CHECKMATE"):g.turn()===my?"YOUR TURN":online?"OPPONENT":"CPU TURN",12);
 if(g.in_check()&&!s.over)txt(c,646,88,"CHECK",11,"#ffd387");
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
function draw(id,k,c,s){if(id==="tic")drawTic(c,s.game,k);else if(id==="ludo")drawLudo(c,s.game,k);else if(id==="chess")drawChess(c,s,k);else if(id==="runner")drawRunner(c,s,k);}
function drawOnline(id,c,b,seat,selected=null,skin="classic"){
 if(id==="tic")drawTic(c,b,skin,seat);
 else if(id==="ludo")drawLudo(c,b,skin,seat);
 else if(id==="chess"){
  const last=typeof b.last_uci==="string"?[b.last_uci.slice(0,2),b.last_uci.slice(2,4)]:[];
  drawChess(c,{game:new root.Chess(b.fen),selected,last,over:b.winner!==null,won:b.winner===seat,draw:b.winner===0},skin,seat,true);
 }
}
root.AbeNewGames=Object.freeze({catalog,tic,ticClick,ticStep,ludo,ludoClick,ludoStep,chess,chessClick,chessStep,runner,runnerClick,runnerStep,draw,drawOnline,onlineChessClick,chessSquare,hit,ticState,ticMove,ludoState,ludoRoll,ludoMove,ludoValid});
})(typeof window!=="undefined"?window:globalThis);
