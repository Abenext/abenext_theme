/* Abenext original canvas arcade modes; self-contained for offline play. */
(function(root) {
"use strict";
const W=720,H=480,PI=Math.PI,TAU=2*PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palette=["#ff718e","#ffc062","#74dec0","#96b7ff","#d3a0ff","#ffe885"];
const pick=(n,r=Math.random)=>Math.floor(r()*n);
function disk(ctx,x,y,r,color){
 const g=ctx.createRadialGradient(x-r*.32,y-r*.38,2,x,y,r);
 g.addColorStop(0,"#ffffff");g.addColorStop(.20,color);g.addColorStop(1,"#23314f");
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 ctx.strokeStyle="#ffffff55";ctx.lineWidth=1.4;ctx.stroke();
}
function background(ctx,a,b){
 const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,a);g.addColorStop(1,b);
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function line(ctx,x,y,xx,yy,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
function ui(ctx,txt,txt2){ctx.font="bold 16px system-ui";ctx.fillStyle="#e4f3ff";ctx.fillText(txt,20,29);ctx.textAlign="right";ctx.fillText(txt2,700,29);ctx.textAlign="left";}
// FRUIT SLICE --------------------------------------------------------------
function fruit(level=1){return {level:clamp(level,1,10),score:0,lives:4,objects:[],sparks:[],trail:[],spawn:.2,elapsed:0,over:false,won:false};}
function fruitStep(s,dt,r=Math.random){
 if(s.over)return;dt=clamp(dt,0,.05);s.elapsed+=dt;s.spawn-=dt;
 if(s.spawn<=0){
  const count=r()<.26?2:1;
  for(let i=0;i<count;i++){const x=100+r()*520;s.objects.push({x,y:515,vx:(360-x)*.26+(r()-.5)*160,vy:-460-r()*125-s.level*14,r:23+r()*8,color:pick(6,r),bomb:r()<(.065+s.level*.006)});}
  s.spawn=Math.max(.27,.9-s.level*.055)*(0.7+r()*.4);
 }
 for(const f of s.objects){f.vy+=610*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;}
 for(const f of s.objects)if(f.y>H+62&&f.vy>0&&!f.bomb)s.lives--;
 s.objects=s.objects.filter(f=>f.y<=H+62||f.vy<0);
 s.sparks=s.sparks.filter(p=>(p.life-=dt)>0);
 for(const p of s.sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=150*dt;}
 s.trail=s.trail.filter(p=>(p.life-=dt)>0);
 if(s.lives<=0){s.lives=0;s.over=true;}
}
function fruitSwipe(s,x,y,xx,yy,r=Math.random){
 if(s.over)return 0;
 s.trail.push({x:xx,y:yy,life:.22});if(s.trail.length>22)s.trail.shift();
 const dx=xx-x,dy=yy-y,n=dx*dx+dy*dy;let hits=0;
 for(const f of s.objects){
  const t=clamp(((f.x-x)*dx+(f.y-y)*dy)/(n||1),0,1),px=x+t*dx,py=y+t*dy;
  if((f.x-px)**2+(f.y-py)**2>(f.r+8)**2)continue;
  f.cut=true;hits++;if(f.bomb){s.over=true;s.won=false;break;}
  s.score+=10*(hits>1?2:1);
  for(let i=0;i<12;i++){const a=r()*TAU,v=40+r()*170;s.sparks.push({x:f.x,y:f.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.3+r()*.5,color:palette[f.color]});}
 }
 s.objects=s.objects.filter(f=>!f.cut);
 const next=clamp(1+Math.floor(s.score/100),1,10);
 if(next>s.level){s.lives=clamp(s.lives+1,1,5);s.level=next;}
 if(s.score>=1000){s.level=10;s.won=s.over=true;}
 return hits;
}
function drawFruit(ctx,s){
 background(ctx,"#111f34","#382040");
 for(let j=0;j<12;j++){ctx.fillStyle="#ffffff08";ctx.beginPath();ctx.arc((j*197)%W,(j*131)%H,34+j%3*18,0,TAU);ctx.fill();}
 for(const f of s.objects){disk(ctx,f.x,f.y,f.r,f.bomb?"#34333f":palette[f.color]);if(f.bomb){ctx.font="bold 26px system-ui";ctx.textAlign="center";ctx.fillStyle="#ffe6ec";ctx.fillText("!",f.x,f.y+9);ctx.textAlign="left";}else{line(ctx,f.x,f.y-f.r,f.x+6,f.y-f.r-10,"#8fe7a0",4);}}
 for(const p of s.sparks){ctx.globalAlpha=clamp(p.life*2,0,1);disk(ctx,p.x,p.y,2.5,p.color);}ctx.globalAlpha=1;
 if(s.trail.length){ctx.strokeStyle="#c5fbff";ctx.lineWidth=5;ctx.lineCap="round";ctx.shadowColor="#76efff";ctx.shadowBlur=18;ctx.beginPath();s.trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.shadowBlur=0;}
 ui(ctx,"FRUIT SLICE  •  LEVEL "+s.level,"LIVES "+s.lives);
}
// BUBBLE SHOOTER -----------------------------------------------------------
const COLS=12,ROWS=9,CELLX=44,CELLY=39,X0=118,Y0=59,SHOOTY=449;
const bxy=i=>({x:X0+(i%COLS)*CELLX,y:Y0+Math.floor(i/COLS)*CELLY});
function bubbleColors(s){return Math.min(6,3+Math.floor((s.level-1)/3));}
function seedBubbles(s,r=Math.random){
 s.board=Array(COLS*ROWS).fill(0);
 const rows=Math.min(6,3+Math.floor(s.level/3));
 for(let y=0;y<rows;y++)for(let x=0;x<COLS;x++)if(y<2||r()>.13)s.board[y*COLS+x]=1+pick(bubbleColors(s),r);
 s.shot=null;s.next=1+pick(bubbleColors(s),r);s.misses=0;
}
function bubble(level=1,r=Math.random){
 const s={level:clamp(level,1,10),score:0,board:[],shot:null,next:1,angle:-PI/2,misses:0,over:false,won:false};
 seedBubbles(s,r);return s;
}
function neighbors(i){
 const x=i%COLS,y=Math.floor(i/COLS),out=[];
 for(let yy=Math.max(0,y-1);yy<=Math.min(ROWS-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(COLS-1,x+1);xx++)if(xx!==x||yy!==y)out.push(yy*COLS+xx);
 return out;
}
function flood(board,i,allow){
 const seen=new Set([i]),stack=[i];
 while(stack.length)for(const j of neighbors(stack.pop()))if(!seen.has(j)&&allow(j)){seen.add(j);stack.push(j);}
 return [...seen];
}
function bubbleAim(s,x,y){if(s.over)return;s.angle=clamp(Math.atan2(y-SHOOTY,x-360),-PI+.2,-.2);}
function bubbleShoot(s){if(s.over||s.shot)return false;s.shot={x:360,y:SHOOTY,vx:Math.cos(s.angle)*510,vy:Math.sin(s.angle)*510,color:s.next};return true;}
function bubbleAttach(s,r=Math.random){
 const shot=s.shot;s.shot=null;
 let nearest=-1,best=Infinity;
 for(let i=0;i<s.board.length;i++){
  if(s.board[i])continue;
  if(Math.floor(i/COLS)!==0&&!neighbors(i).some(j=>s.board[j]))continue;
  const p=bxy(i),d=(p.x-shot.x)**2+(p.y-shot.y)**2;
  if(d<best){best=d;nearest=i;}
 }
 if(nearest<0){s.over=true;return;}
 s.board[nearest]=shot.color;
 const group=flood(s.board,nearest,j=>s.board[j]===shot.color);
 if(group.length>=3){
  for(const i of group)s.board[i]=0;s.score+=group.length*20;s.misses=0;
  const connected=new Set();
  for(let i=0;i<COLS;i++)if(s.board[i])for(const j of flood(s.board,i,j=>!!s.board[j]))connected.add(j);
  for(let i=0;i<s.board.length;i++)if(s.board[i]&&!connected.has(i)){s.board[i]=0;s.score+=10;}
 }else s.misses++;
 if(s.board.every(v=>!v)){
  if(s.level>=10){s.won=s.over=true;return;}
  s.level++;seedBubbles(s,r);
  return;
 }
 if(s.misses>=6){
  if(s.board.slice(-COLS).some(Boolean)){s.over=true;return;}
  for(let i=s.board.length-1;i>=COLS;i--)s.board[i]=s.board[i-COLS];
  for(let i=0;i<COLS;i++)s.board[i]=1+pick(bubbleColors(s),r);
  s.misses=0;
 }
 if(s.board.slice(-COLS).some(Boolean)){s.over=true;return;}
 const choices=[...new Set(s.board.filter(Boolean))];s.next=choices[pick(choices.length,r)]||1;
}
function bubbleStep(s,dt,r=Math.random){
 if(s.over||!s.shot)return;dt=clamp(dt,0,.05);
 const a=s.shot;a.x+=a.vx*dt;a.y+=a.vy*dt;
 if(a.x<104||a.x>616){a.x=clamp(a.x,104,616);a.vx*=-1;}
 if(a.y<=Y0||s.board.some((v,i)=>{if(!v)return false;const p=bxy(i);return (a.x-p.x)**2+(a.y-p.y)**2<40*40;}))bubbleAttach(s,r);
}
function drawBubble(ctx,s){
 background(ctx,"#091b3d","#2b1743");
 for(let y=0;y<s.board.length;y++)if(s.board[y]){const p=bxy(y);disk(ctx,p.x,p.y,19,palette[s.board[y]-1]);}
 const x=360,y=SHOOTY;line(ctx,x,y,x+Math.cos(s.angle)*160,y+Math.sin(s.angle)*160,"#d9f7ff99",2);
 if(s.shot)disk(ctx,s.shot.x,s.shot.y,19,palette[s.shot.color-1]);
 disk(ctx,x,y,19,palette[s.next-1]);ctx.fillStyle="#d2e8ff";ctx.beginPath();ctx.moveTo(360,427);ctx.lineTo(348,474);ctx.lineTo(372,474);ctx.fill();
 ui(ctx,"BUBBLE SHOOTER  •  LEVEL "+s.level,"SHOTS UNTIL DROP "+(6-s.misses));
}
// NEON PINBALL -------------------------------------------------------------
const bumpers=[[220,165,27],[360,120,30],[500,165,27],[280,265,24],[440,265,24]];
function pinball(level=1){
 return {level:clamp(level,1,10),score:0,lives:3,ball:{x:360,y:250,vx:130,vy:-250},flippers:{left:false,right:false},cool:Array(5).fill(0),sparks:[],over:false,won:false};
}
function pinballStep(s,dt){
 if(s.over)return;dt=clamp(dt,0,.04);
 const b=s.ball;b.vy+=620*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.x<36||b.x>684){b.x=clamp(b.x,36,684);b.vx*=-.93;}
 if(b.y<43){b.y=43;b.vy=Math.abs(b.vy);}
 for(let i=0;i<bumpers.length;i++){
  s.cool[i]=Math.max(0,s.cool[i]-dt);const [x,y,r]=bumpers[i],dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);
  if(d<r+11&&d>0&&s.cool[i]===0){
   const nx=dx/d,ny=dy/d,proj=b.vx*nx+b.vy*ny,speed=Math.max(260,Math.hypot(b.vx,b.vy)*.75);
   b.x=x+nx*(r+12);b.y=y+ny*(r+12);b.vx=(b.vx-2*proj*nx)*.7+nx*speed*.75;b.vy=(b.vy-2*proj*ny)*.7+ny*speed*.75;
   s.score+=20;s.cool[i]=.18;
   for(let k=0;k<9;k++){const a=k*TAU/9;s.sparks.push({x,y,vx:Math.cos(a)*100,vy:Math.sin(a)*100,life:.35});}
  }
 }
 for(const p of s.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}s.sparks=s.sparks.filter(p=>p.life>0);
 if(b.y>385&&b.y<430&&b.vy>0){
  if(s.flippers.left&&b.x>=190&&b.x<=365){b.vy=-490-s.level*23;b.vx=-100+(b.x-265)*2.1;b.y=385;s.score+=5;}
  else if(s.flippers.right&&b.x>=355&&b.x<=530){b.vy=-490-s.level*23;b.vx=100+(b.x-455)*2.1;b.y=385;s.score+=5;}
 }
 if(b.y>H+18){s.lives--;if(s.lives<=0){s.lives=0;s.over=true;}else s.ball={x:360,y:240,vx:(Math.random()-.5)*270,vy:-320};}
 const next=clamp(1+Math.floor(s.score/200),1,10);if(next>s.level)s.level=next;
 if(s.score>=2000){s.level=10;s.won=s.over=true;}
}
function drawPinball(ctx,s){
 background(ctx,"#070b1d","#28104c");
 ctx.save();ctx.strokeStyle="#8c82ff";ctx.lineWidth=8;ctx.shadowColor="#7674ff";ctx.shadowBlur=15;
 ctx.beginPath();ctx.moveTo(55,455);ctx.lineTo(55,65);ctx.quadraticCurveTo(55,35,85,35);ctx.lineTo(635,35);ctx.quadraticCurveTo(665,35,665,65);ctx.lineTo(665,455);ctx.stroke();ctx.restore();
 bumpers.forEach(([x,y,r],i)=>{ctx.save();ctx.shadowColor=palette[i];ctx.shadowBlur=s.cool[i]?24:10;disk(ctx,x,y,r,palette[i]);ctx.restore();});
 for(const p of s.sparks){ctx.globalAlpha=clamp(p.life*3,0,1);disk(ctx,p.x,p.y,3,"#f6dcff");}ctx.globalAlpha=1;
 function flipper(x,flip,left){ctx.save();ctx.translate(x,408);ctx.rotate((left?-1:1)*(flip?.38:-.28));ctx.fillStyle=flip?"#7df0ff":"#db8bfa";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=16;ctx.beginPath();ctx.roundRect(left?-88:0,-11,88,22,9);ctx.fill();ctx.restore();}
 flipper(350,s.flippers.left,true);flipper(370,s.flippers.right,false);
 disk(ctx,s.ball.x,s.ball.y,11,"#e6f4ff");
 ui(ctx,"NEON PINBALL  •  LEVEL "+s.level,"BALLS "+s.lives);
 ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillStyle="#b2bce9";ctx.fillText("CLICK LEFT / RIGHT SIDE TO FLIP",360,462);ctx.textAlign="left";
}
root.AbeGraphicGames=Object.freeze({fruit,fruitStep,fruitSwipe,drawFruit,bubble,bubbleAim,bubbleShoot,bubbleStep,drawBubble,pinball,pinballStep,drawPinball});
})(typeof window!=="undefined"?window:globalThis);