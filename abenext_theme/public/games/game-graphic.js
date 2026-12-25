/* Abenext original canvas arcade modes; self-contained for offline play. */
(function(root) {
"use strict";
const W=720,H=480,PI=Math.PI,TAU=2*PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palette=["#ff718e","#ffc062","#74dec0","#96b7ff","#d3a0ff","#ffe885"];
const pick=(n,r=Math.random)=>Math.floor(r()*n);
function disk(ctx,x,y,r,color){
 const g=ctx.createRadialGradient(x-r*.32,y-r*.38,2,x,y,r);
 g.addColorStop(0,"#ffffff");g.addColorStop(.17,color);g.addColorStop(.72,color);g.addColorStop(1,"#25365c");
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
function fruit(level=1){return {level:clamp(level,1,10),startLevel:clamp(level,1,10),score:0,lives:4,objects:[],sparks:[],trail:[],spawn:.2,elapsed:0,over:false,won:false};}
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
 const next=clamp(s.startLevel+Math.floor(s.score/100),1,10);
 if(next>s.level){s.lives=clamp(s.lives+1,1,5);s.level=next;}
 if(s.score>=(11-s.startLevel)*100&&!s.over){s.level=10;s.won=s.over=true;}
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
const COLS=14,ROWS=9,CELLX=46,CELLY=40,X0=61,Y0=54,SHOOTY=447;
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
 if(a.x<39||a.x>681){a.x=clamp(a.x,39,681);a.vx*=-1;}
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
// HIGH-CONTRAST ARCADE ART --------------------------------------------------
function shape(ctx,points,fill,stroke,width=1){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function panel(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function glow(ctx,x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"#00000000");ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function shine(ctx,x,y,w,h,c1,c2){const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);return g;}
function nebula(ctx,t=0,kind=0){
 background(ctx,kind?"#100d33":"#030e27",kind?"#27174e":"#101e4a");
 glow(ctx,150,110,240,kind?"#8c42f34a":"#1677b54a");glow(ctx,620,290,280,"#d648ca28");glow(ctx,380,480,180,"#52eaff18");
 for(let i=0;i<155;i++){
  const x=(i*173.9+17)%W,y=(i*89.7+t*(8+i%7*4))%H;
  ctx.globalAlpha=.35+(i%5)*.12;ctx.fillStyle=i%9===0?"#a4efff":"#edf5ff";
  ctx.fillRect(x,y,i%9===0?2.6:1.25,i%11===0?4:1.25);
 }ctx.globalAlpha=1;
}
function ship(ctx,x,y,enemy=false,type=0,t=0){
 ctx.save();ctx.translate(x,y);if(enemy)ctx.rotate(PI);
 const c=enemy?["#ff719e","#ffc467","#a5adff"][type%3]:"#61e5ff";
 glow(ctx,0,7,48,enemy?"#ff428344":"#35dfff45");
 shape(ctx,[[-8,15],[0,36+Math.sin(t*32)*6],[8,15]],enemy?"#ffbf7e":"#80ebff");
 shape(ctx,[[0,-30],[13,-6],[30,20],[10,14],[0,21],[-10,14],[-30,20],[-13,-6]],shine(ctx,-26,-25,50,50,"#effaff",c),"#e8f6ff",1.3);
 shape(ctx,[[0,-21],[8,1],[0,8],[-8,1]],"#193865","#95f6ff");
 panel(ctx,-20,10,8,4,2,"#fafcff");panel(ctx,12,10,8,4,2,"#fafcff");ctx.restore();
}
function arcadeSnake(ctx,s){
 background(ctx,"#092e2e","#0a182d");glow(ctx,370,250,420,"#17c28e18");
 for(let y=0;y<16;y++)for(let x=0;x<24;x++){ctx.fillStyle=(x+y)%2?"#1c735820":"#21a07d20";ctx.fillRect(x*30+1,y*30+1,28,28);}
 if(s.food){const x=s.food.x*30+15,y=s.food.y*30+15;glow(ctx,x,y,24,"#ff61656f");disk(ctx,x,y,11,"#ff476b");shape(ctx,[[x,y-11],[x+9,y-17],[x+6,y-7]],"#8df390");}
 for(let i=s.body.length-1;i>=0;i--){const p=s.body[i],x=p.x*30,y=p.y*30;
  panel(ctx,x+1.5,y+1.5,27,27,9,shine(ctx,x,y,27,27,i===0?"#c1ffd6":"#83efac","#168865"),"#b7ffcb44");
  panel(ctx,x+6,y+5,14,3,2,"#e6fff044");
  if(i===0){const pts=s.dir==="left"?[[8,8],[8,22]]:s.dir==="right"?[[22,8],[22,22]]:s.dir==="up"?[[8,8],[22,8]]:[[8,22],[22,22]];for(const a of pts){disk(ctx,x+a[0],y+a[1],3.5,"#10223b");}}
 }
}
function arcadeSpace(ctx,s){
 nebula(ctx,s.elapsed);
 for(const o of s.objects){if(o.bonus){glow(ctx,o.x,o.y,30,"#39ffd16a");shape(ctx,[[o.x,o.y-17],[o.x+12,o.y],[o.x,o.y+17],[o.x-12,o.y]],shine(ctx,o.x-10,o.y-16,20,32,"#d1fffa","#28a8ac"),"#d7fffa");}
 else {ctx.save();ctx.translate(o.x,o.y);ctx.rotate(s.elapsed*.35+o.x);const r=o.w*.55;const pts=Array.from({length:10},(_,i)=>{const a=i*TAU/10,k=r*(i%3===0?.76:1);return [Math.cos(a)*k,Math.sin(a)*k];});shape(ctx,pts,shine(ctx,-r,-r,r*2,r*2,"#c7afbd","#41416c"),"#dfc8cb55");panel(ctx,-r*.4,-r*.2,r*.55,r*.36,4,"#3b375a");ctx.restore();}}
 ship(ctx,s.x,s.y,false,0,s.elapsed);
}
function roadCar(ctx,x,y,color,player){
 ctx.save();ctx.translate(x,y);glow(ctx,0,5,49,player?"#42e8ff38":"#ff8a5c20");
 panel(ctx,-31,-31,10,21,4,"#050b18");panel(ctx,21,-31,10,21,4,"#050b18");panel(ctx,-31,13,10,21,4,"#050b18");panel(ctx,21,13,10,21,4,"#050b18");
 panel(ctx,-25,-43,50,86,12,shine(ctx,-25,-43,50,86,"#f1f8ff",color),"#c4dcff77");
 panel(ctx,-19,-26,38,18,6,shine(ctx,-19,-26,38,18,"#193b65","#07162f"));
 panel(ctx,-17,11,34,16,5,"#142b4d");panel(ctx,-4,-5,8,12,3,"#e9f8ff66");
 for(const sign of [-1,1]){glow(ctx,sign*15,-40,17,"#fff5ae55");panel(ctx,sign*15-7,-39,14,6,3,"#fffbd2");panel(ctx,sign*15-6,33,12,5,2,"#ff456c");}
 ctx.restore();
}
function arcadeCar(ctx,s){
 background(ctx,"#20173d","#0b3243");
 const shift=s.elapsed*(220+Math.min(390,s.elapsed*6))%80;
 for(let i=0;i<10;i++){let y=(i*73+shift)%H;panel(ctx,8,y,66,49,6,i%2?"#15355a":"#27284c","#2b7da244");panel(ctx,646,y-18,66,46,6,"#25284b","#dc7dbe33");}
 ctx.fillStyle=shine(ctx,90,0,540,480,"#293449","#0b182c");ctx.fillRect(90,0,540,H);
 for(const x of [97,623]){glow(ctx,x,240,70,"#25d5ee20");line(ctx,x,0,x,H,"#4cddf0",4);for(let y=-80+shift;y<H;y+=80){line(ctx,x+(x<360?-9:9),y,x+(x<360?-9:9),y+38,"#f7c778",4);}}
 for(let y=-80+shift;y<H;y+=80){line(ctx,270,y,270,y+39,"#ddedff66",3);line(ctx,450,y,450,y+39,"#ddedff66",3);}
 for(const o of s.objects)roadCar(ctx,o.x,o.y,["#fd678e","#f7ad52","#a784ff"][Math.round(o.x/180)%3],false);
 roadCar(ctx,s.x,s.y,"#15b8d8",true);
}
function arcadeBrick(ctx,s){
 background(ctx,"#080e26","#2d1640");glow(ctx,360,170,300,"#5040da44");
 for(let x=0;x<W;x+=36)line(ctx,x,0,x,H,"#bcc5ff09",1);
 for(let y=0;y<H;y+=30)line(ctx,0,y,W,y,"#bcc5ff09",1);
 const colors=["#c886ff","#5da7ff","#4edcb9","#ffcf69","#ff8d68","#ff6ba6"];
 for(const b of s.blocks)if(b.live){const c=colors[Math.floor((b.y-40)/25)]||colors[0];ctx.save();ctx.shadowBlur=9;ctx.shadowColor=c;panel(ctx,b.x,b.y,76,20,6,shine(ctx,b.x,b.y,76,20,c,"#404e88"),c);ctx.restore();panel(ctx,b.x+4,b.y+3,68,3,2,"#ffffff66");}
 ctx.save();ctx.shadowColor="#56e5ff";ctx.shadowBlur=18;panel(ctx,s.x-58,432,116,12,7,shine(ctx,s.x-58,432,116,12,"#e3ffff","#54a7ff"),"#a0f7ff");ctx.restore();
 glow(ctx,s.bx,s.by,32,"#a8ecff70");disk(ctx,s.bx,s.by,9,"#adf5ff");ui(ctx,"BRICK BREAKER","LIVES "+s.lives);
}
function vividFruit(ctx,s){
 background(ctx,"#092932","#471b47");glow(ctx,110,50,280,"#29c6ad30");glow(ctx,610,470,350,"#ff8b4540");
 for(let i=0;i<28;i++){const x=(i*197)%W,y=(i*131)%H;ctx.fillStyle="#fff1d209";ctx.beginPath();ctx.arc(x,y,7+i%5*8,0,TAU);ctx.fill();}
 const fruits=["#ff4c70","#ffa534","#7bd852","#649cff","#c96ef3","#ffd35d"];
 for(const f of s.objects){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.x*.004);
  if(f.bomb){glow(ctx,0,0,42,"#ff4f6650");disk(ctx,0,0,f.r,"#394060");line(ctx,3,-f.r,10,-f.r-13,"#ffa656",4);glow(ctx,10,-f.r-13,15,"#ffc760aa");ctx.font="bold 26px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff";ctx.fillText("!",0,9);}
  else {disk(ctx,0,0,f.r,fruits[f.color]);shape(ctx,[[0,-f.r+3],[7,-f.r-13],[21,-f.r-7],[10,-f.r+1]],"#88e88e","#c8ffb2");line(ctx,0,-f.r+2,3,-f.r-9,"#765638",3);if(f.color===2||f.color===5)for(let k=0;k<5;k++){ctx.fillStyle="#fff2b64d";ctx.beginPath();ctx.arc((k%3-1)*9,Math.floor(k/3)*10-6,1.8,0,TAU);ctx.fill();}}
  ctx.restore();
 }
 for(const p of s.sparks){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,2+3*p.life,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 if(s.trail.length){ctx.strokeStyle="#c5fbff";ctx.lineWidth=5;ctx.lineCap="round";ctx.shadowColor="#76efff";ctx.shadowBlur=18;ctx.beginPath();s.trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.shadowBlur=0;}
 ui(ctx,"FRUIT SLICE","LIVES "+s.lives);
}
function vividBubble(ctx,s){
 background(ctx,"#0b1436","#392356");glow(ctx,130,40,310,"#45b5ff44");glow(ctx,680,400,340,"#df59fc33");
 for(let i=0;i<48;i++){ctx.fillStyle="#b3d8ff18";ctx.fillRect((i*193)%W,(i*101)%H,2,2);}
 panel(ctx,24,31,672,440,14,"#0c153b44","#99c6ff55");
 for(let i=0;i<s.board.length;i++)if(s.board[i]){const p=bxy(i),color=palette[s.board[i]-1];glow(ctx,p.x,p.y,25,color+"33");disk(ctx,p.x,p.y,20,color);}
 // Dotted aiming guide, including one wall bounce.
 let x=360,y=SHOOTY,dx=Math.cos(s.angle)*13,dy=Math.sin(s.angle)*13;
 for(let i=0;i<18;i++){x+=dx;y+=dy;if(x<39||x>681){x=clamp(x,39,681);dx*=-1;}if(y<50||s.board.some((v,j)=>{if(!v)return false;const p=bxy(j);return Math.hypot(x-p.x,y-p.y)<38;}))break;ctx.globalAlpha=.72-i*.025;ctx.fillStyle="#ddfbff";ctx.beginPath();ctx.arc(x,y,2.5,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 if(s.shot){glow(ctx,s.shot.x,s.shot.y,30,palette[s.shot.color-1]+"70");disk(ctx,s.shot.x,s.shot.y,19,palette[s.shot.color-1]);}
 ctx.save();ctx.translate(360,SHOOTY);ctx.rotate(s.angle+PI/2);panel(ctx,-16,-35,32,44,9,shine(ctx,-16,-35,32,44,"#a6f1ff","#5961cb"),"#b5ecff");ctx.restore();
 glow(ctx,360,SHOOTY,36,"#92a5ff77");disk(ctx,360,SHOOTY,20,palette[s.next-1]);ui(ctx,"BUBBLE SHOOTER","SHOTS UNTIL DROP "+(6-s.misses));
}
// GALAXY BLASTER: original, mouse-steered, automatic fire and 10 levels.
function galaxy(level=1){return {level:clamp(level,1,10),startLevel:clamp(level,1,10),score:0,x:360,y:405,lives:3,elapsed:0,spawn:.25,fire:0,hit:0,enemies:[],shots:[],enemyShots:[],sparks:[],powerups:[],boost:0,over:false,won:false};}
function blast(s,x,y,color,r=Math.random){for(let i=0;i<15;i++){const a=r()*TAU,v=40+r()*210;s.sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.3+r()*.45,color});}}
function galaxyStep(s,dt,keys={},r=Math.random){
 if(s.over)return;dt=clamp(dt,0,.05);s.elapsed+=dt;s.hit=Math.max(0,s.hit-dt);s.boost=Math.max(0,s.boost-dt);
 if(keys.target){const p=keys.target;s.x+=(clamp(p.x,35,685)-s.x)*Math.min(1,dt*16);s.y+=(clamp(p.y,238,445)-s.y)*Math.min(1,dt*16);}
 else{s.x=clamp(s.x+((keys.right?1:0)-(keys.left?1:0))*dt*430,35,685);s.y=clamp(s.y+((keys.down?1:0)-(keys.up?1:0))*dt*340,238,445);}
 s.fire-=dt;if(s.fire<=0){s.shots.push({x:s.x,y:s.y-28,vx:0});if(s.boost>0)s.shots.push({x:s.x-12,y:s.y-12,vx:-110},{x:s.x+12,y:s.y-12,vx:110});s.fire=s.boost>0?.10:.19;}
 s.spawn-=dt;if(s.spawn<=0){const type=pick(3,r);s.enemies.push({x:45+r()*630,y:-40,vx:(r()-.5)*60,kind:type,hp:type===2?2+Math.floor(s.level/5):1,fire:1+r()*1.5});s.spawn=Math.max(.32,1.08-s.level*.065);}
 for(const e of s.enemies){e.y+=(72+s.level*13+e.kind*9)*dt;e.x=clamp(e.x+e.vx*dt,34,686);if(e.x===34||e.x===686)e.vx*=-1;
  e.fire-=dt;if(e.fire<0&&e.y>35&&e.y<s.y-70){const a=Math.atan2(s.y-e.y,s.x-e.x),v=125+s.level*8;s.enemyShots.push({x:e.x,y:e.y+22,vx:Math.cos(a)*v,vy:Math.sin(a)*v});e.fire=2.6+r()*1.5;}
 }
 for(const b of s.shots){b.x+=b.vx*dt;b.y-=570*dt;for(const e of s.enemies){if(e.dead||b.dead||Math.abs(b.x-e.x)>25||Math.abs(b.y-e.y)>24)continue;b.dead=true;e.hp--;if(e.hp<=0){e.dead=true;s.score+=25;blast(s,e.x,e.y,"#ffb16a",r);if(r()<.14)s.powerups.push({x:e.x,y:e.y});}break;}}
 function damage(){if(s.hit>0)return;s.lives--;s.hit=1.3;blast(s,s.x,s.y,"#6fe7ff",r);if(s.lives<=0){s.lives=0;s.over=true;}}
 for(const e of s.enemies){if(!e.dead&&Math.hypot(e.x-s.x,e.y-s.y)<36){e.dead=true;damage();}else if(!e.dead&&e.y>H+30){e.dead=true;damage();}}
 for(const b of s.enemyShots){b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.hypot(b.x-s.x,b.y-s.y)<21){b.dead=true;damage();}}
 for(const p of s.powerups){p.y+=88*dt;if(Math.hypot(p.x-s.x,p.y-s.y)<35){p.dead=true;s.boost=7;s.score+=15;}}
 for(const p of s.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
 s.shots=s.shots.filter(b=>!b.dead&&b.y>-25);s.enemies=s.enemies.filter(e=>!e.dead);
 s.enemyShots=s.enemyShots.filter(b=>!b.dead&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);
 s.powerups=s.powerups.filter(p=>!p.dead&&p.y<H+25);s.sparks=s.sparks.filter(p=>p.life>0);
 const next=clamp(s.startLevel+Math.floor(s.score/250),1,10);if(next>s.level){s.level=next;s.lives=Math.min(4,s.lives+1);}
 if(!s.over&&s.score>=(11-s.startLevel)*250){s.won=s.over=true;}
}
function drawGalaxy(ctx,s){
 nebula(ctx,s.elapsed,1);
 for(const e of s.enemies)ship(ctx,e.x,e.y,true,e.kind,s.elapsed);
 for(const p of s.shots){ctx.save();ctx.shadowBlur=12;ctx.shadowColor="#60f3ff";panel(ctx,p.x-2,p.y-12,4,18,2,"#d4ffff");ctx.restore();}
 for(const p of s.enemyShots){glow(ctx,p.x,p.y,17,"#ff557d60");disk(ctx,p.x,p.y,5,"#ff758e");}
 for(const p of s.powerups){glow(ctx,p.x,p.y,34,"#6bffd47a");shape(ctx,[[p.x,p.y-13],[p.x+11,p.y],[p.x,p.y+13],[p.x-11,p.y]],"#82ffdf","#faffee");}
 for(const p of s.sparks){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,2+p.life*3,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 if(s.hit===0||Math.floor(s.hit*12)%2===0)ship(ctx,s.x,s.y,false,0,s.elapsed);
 ui(ctx,"GALAXY BLASTER", "SHIELDS "+s.lives+(s.boost>0?"  •  POWER UP":""));
}
root.AbeGraphicGames=Object.freeze({fruit,fruitStep,fruitSwipe,drawFruit:vividFruit,bubble,bubbleAim,bubbleShoot,bubbleStep,drawBubble:vividBubble,galaxy,galaxyStep,drawGalaxy,drawSnake:arcadeSnake,drawSpace:arcadeSpace,drawCar:arcadeCar,drawBrick:arcadeBrick});
})(typeof window!=="undefined"?window:globalThis);
