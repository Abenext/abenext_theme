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
 const s={level:clamp(level,1,10),score:0,board:[],shot:null,next:1,angle:-PI/2,misses:0,sparks:[],over:false,won:false};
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
  for(const i of group){const p=bxy(i);for(let k=0;k<6;k++){const a=r()*TAU,v=30+r()*90;s.sparks.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+r()*.3,color:shot.color});}s.board[i]=0;}s.score+=group.length*20;s.misses=0;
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
 if(s.over)return;dt=clamp(dt,0,.05);for(const p of s.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=80*dt;}s.sparks=s.sparks.filter(p=>p.life>0);if(!s.shot)return;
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
// CINEMATIC ARCADE ART: original procedural textures and layered sprites.
// All surfaces are drawn locally; no remote images, fonts or WebGL dependency.
function shape(ctx,points,fill,stroke,width=1){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function panel(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function ellipse(ctx,x,y,rx,ry,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();}
function glow(ctx,x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"#00000000");ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function shine(ctx,x,y,w,h,c1,c2){const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);return g;}
function metal(ctx,x,y,w,h,base="#65788d"){const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,"#e2e8ef");g.addColorStop(.18,base);g.addColorStop(.36,"#263746");g.addColorStop(.5,"#b7c3ce");g.addColorStop(.66,base);g.addColorStop(1,"#13212c");return g;}
function rng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const surfaces=new Map();
function baked(ctx,id,paint){
 if(!surfaces.has(id)){
  let c=null;try{if(typeof root.OffscreenCanvas==="function")c=new root.OffscreenCanvas(W,H);else if(root.document){c=root.document.createElement("canvas");c.width=W;c.height=H;}}catch(_){}
  if(c){const q=c.getContext("2d");if(q){paint(q);surfaces.set(id,c);}}
 }
 const c=surfaces.get(id);if(c&&typeof ctx.drawImage==="function")ctx.drawImage(c,0,0,W,H);else paint(ctx);
}
function grain(ctx,seed,count,x=0,y=0,w=W,h=H,opacity=.12){
 const r=rng(seed);ctx.save();for(let i=0;i<count;i++){ctx.globalAlpha=r()*opacity;ctx.fillStyle=r()<.5?"#f4ecda":"#000";ctx.fillRect(x+r()*w,y+r()*h,.4+r()*1.7,.4+r()*1.3);}ctx.restore();
}
function vignette(ctx,alpha="#000000b0"){
 const g=ctx.createRadialGradient(360,235,100,360,235,425);g.addColorStop(0,"#00000000");g.addColorStop(.65,"#00000010");g.addColorStop(1,alpha);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function planet(ctx,x,y,r,color="#607d98"){
 ctx.save();glow(ctx,x,y,r*1.28,"#7fcbff38");ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip();
 const p=ctx.createRadialGradient(x-r*.42,y-r*.5,r*.06,x,y,r);p.addColorStop(0,"#d4d9d7");p.addColorStop(.25,color);p.addColorStop(.7,"#3a4657");p.addColorStop(1,"#101722");ctx.fillStyle=p;ctx.fillRect(x-r,y-r,2*r,2*r);
 const random=rng(2129);for(let i=0;i<220;i++){const u=x+(random()*2-1)*r,v=y+(random()*2-1)*r;ctx.globalAlpha=.03+random()*.13;ellipse(ctx,u,v,2+random()*r*.18,1+random()*r*.055,random()<.5?"#8d9d9b":"#1e2a34");}
 ctx.globalAlpha=1;const shadow=ctx.createLinearGradient(x-r,y-r,x+r,y+r);shadow.addColorStop(.22,"#00000000");shadow.addColorStop(1,"#000000df");ctx.fillStyle=shadow;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
function nebula(ctx,t=0,kind=0){
 baked(ctx,kind?"deep-space":"asteroid-field",q=>{
  background(q,"#020509","#0c1826");const r=rng(kind?724:418);
  for(let i=0;i<85;i++){const x=r()*W,y=r()*H,rad=20+r()*130;glow(q,x,y,rad,["#31588713","#244e681c","#8b645619","#a6b4c20c"][i%4]);}
  for(let i=0;i<720;i++){q.fillStyle=i%13===0?"#e9dfcc":"#bacbdf";q.globalAlpha=.12+r()*.54;const z=i%11===0?1.5:.65;q.fillRect(r()*W,r()*H,z,z);}q.globalAlpha=1;
  if(kind)planet(q,610,95,112,"#576d79");else planet(q,102,125,90,"#8d7568");
  grain(q,31,1200,0,0,W,H,.13);vignette(q,"#00000077");
 });
 const r=rng(3091);for(let i=0;i<70;i++){const x=r()*W,y=(r()*H+t*(8+i%4*10))%H;ctx.globalAlpha=.24+(i%4)*.15;ctx.fillStyle=i%9===0?"#f5d8b0":"#d9e9fc";ctx.fillRect(x,y,i%9===0?1.8:1,1+i%4*.65);}ctx.globalAlpha=1;
}
function ship(ctx,x,y,enemy=false,type=0,t=0){
 ctx.save();ctx.translate(x,y);if(enemy)ctx.rotate(PI);
 const base=enemy?["#a95a45","#a28b55","#687980"][type%3]:"#778f9d",trim=enemy?["#f4a367","#e5c87c","#a2bbd2"][type%3]:"#b8d6e8";
 // layered exhaust, engine housings, broad wing roots, raised cockpit and rivets
 glow(ctx,0,23,42,enemy?"#ff7d2738":"#49bbff40");
 for(const dx of [-8,8]){const ex=ctx.createLinearGradient(dx,15,dx,43);ex.addColorStop(0,"#fff1d0");ex.addColorStop(.27,enemy?"#e98b40":"#75d9ff");ex.addColorStop(1,"#20476200");shape(ctx,[[dx-4,15],[dx+4,15],[dx+2,31+Math.sin(t*26+dx)*4],[dx,43+Math.cos(t*21)*4],[dx-3,30]],ex);}
 shape(ctx,[[0,-31],[10,-14],[16,-4],[28,7],[33,21],[20,18],[15,23],[8,16],[0,21],[-8,16],[-15,23],[-20,18],[-33,21],[-28,7],[-16,-4],[-10,-14]],"#101820");
 for(const k of [-1,1]){
  shape(ctx,[[k*6,-16],[k*16,-5],[k*26,5],[k*31,18],[k*20,15],[k*15,21],[k*10,13]],metal(ctx,k*5,-14,k*29,40,base),"#b2bbc0",.65);
  shape(ctx,[[k*11,-5],[k*26,8],[k*27,13],[k*17,9]],"#35434d");
  shape(ctx,[[k*12,11],[k*21,15],[k*16,19]],trim);
  panel(ctx,k*23-2,7,4,7,1,"#1a252e");line(ctx,k*21,10,k*30,16,"#f0e1bb99",.7);
  for(let a=0;a<3;a++)ellipse(ctx,k*(13+a*5),9+a*2,.8,.8,"#dbe2e0");
  panel(ctx,k*8-4,13,8,9,2,metal(ctx,k*8-4,13,8,9,"#53616b"),"#a9b2b4");
 }
 shape(ctx,[[0,-31],[6,-23],[10,-4],[9,13],[0,21],[-9,13],[-10,-4],[-6,-23]],metal(ctx,-9,-31,18,51,base),"#d1d7dc",.8);
 shape(ctx,[[0,-22],[5,-14],[7,-4],[0,3],[-7,-4],[-5,-14]],shine(ctx,-7,-21,14,25,"#b1d6e4","#122a3a"),"#9fbbc5",.8);
 shape(ctx,[[-2,-19],[2,-17],[3,-7],[-3,-11]],"#d9f7ff7a");line(ctx,0,4,0,14,"#31434a",1);
 panel(ctx,-2,6,4,5,1,trim);ctx.restore();
}
function stone(ctx,x,y,r,seed,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);const rand=rng(seed),pts=Array.from({length:12},(_,i)=>{const a=i*TAU/12,k=r*(.75+rand()*.25);return [Math.cos(a)*k,Math.sin(a)*k];});
 shape(ctx,pts,shine(ctx,-r,-r,r*2,r*2,"#a79e92","#35353c"),"#b5b0a25a");
 ctx.save();ctx.beginPath();pts.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));ctx.closePath();ctx.clip();
 for(let i=0;i<28;i++){const u=(rand()*2-1)*r,v=(rand()*2-1)*r,z=1+rand()*r*.18;ellipse(ctx,u,v,z,z*.48,rand()<.5?"#211f2266":"#e7d5b744");}
 for(let i=0;i<4;i++){const u=(rand()*2-1)*r*.7,v=(rand()*2-1)*r*.7;line(ctx,u,v,u+r*.43,v+r*.27,"#23242799",.8);}
 ctx.restore();ctx.restore();
}
function apple(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);const g=ctx.createRadialGradient(-r*.38,-r*.45,1,0,0,r*1.1);g.addColorStop(0,"#ffd5a1");g.addColorStop(.28,"#c8492c");g.addColorStop(.72,"#8a201c");g.addColorStop(1,"#471817");
 ctx.beginPath();ctx.moveTo(0,-r*.65);ctx.bezierCurveTo(-r*1.05,-r*1.18,-r*1.22,r*.25,-r*.36,r*.83);ctx.bezierCurveTo(0,r*1.08,r*.06,r*.94,r*.4,r*.78);ctx.bezierCurveTo(r*1.24,r*.18,r*.9,-r*1.22,0,-r*.65);ctx.fillStyle=g;ctx.fill();
 line(ctx,0,-r*.66,r*.12,-r*.99,"#715239",Math.max(1.5,r*.12));shape(ctx,[[r*.04,-r*.77],[r*.35,-r*1.2],[r*.75,-r],[r*.41,-r*.77]],"#56783c","#a3ad65",.6);ctx.restore();
}
function arcadeSnake(ctx,s){
 baked(ctx,"snake-earth",q=>{
  background(q,"#27392a","#101e1d");const r=rng(1233);
  for(let i=0;i<900;i++){const x=r()*W,y=r()*H,z=1+r()*5;ellipse(q,x,y,z,z*.5,i%4===0?"#b29a6630":i%3===0?"#52624575":"#111e1755");}
  for(let i=0;i<70;i++){const x=r()*W,y=r()*H;line(q,x,y,x+2+r()*9,y-5-r()*8,"#71814b55",.7);}
  grain(q,85,2000,0,0,W,H,.16);vignette(q);
  for(let x=0;x<W;x+=30)line(q,x,0,x,H,"#d1e2c30a",1);for(let y=0;y<H;y+=30)line(q,0,y,W,y,"#d1e2c30a",1);
 });
 if(s.food){const x=s.food.x*30+15,y=s.food.y*30+15;ellipse(ctx,x,y+7,12,5,"#00000077");apple(ctx,x,y,11);}
 const pts=s.body.map(p=>[p.x*30+15,p.y*30+15]);if(!pts.length)return;
 ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
 const path=(dy=0)=>{ctx.beginPath();pts.slice().reverse().forEach(([x,y],i)=>i?ctx.lineTo(x,y+dy):ctx.moveTo(x,y+dy));};
 path(4);ctx.strokeStyle="#0000009c";ctx.lineWidth=26;ctx.stroke();path();ctx.strokeStyle="#24382b";ctx.lineWidth=25;ctx.stroke();path();ctx.strokeStyle="#6c8052";ctx.lineWidth=21;ctx.stroke();path(-2);ctx.strokeStyle="#a7b27d66";ctx.lineWidth=10;ctx.stroke();
 for(let i=1;i<pts.length;i++){const [x,y]=pts[i];for(let k=-1;k<=1;k++){const z=k*6;shape(ctx,[[x+z,y-5],[x+z+4,y],[x+z,y+5],[x+z-4,y]],i%2?"#354d365b":"#d0c98b48","#24362944",.6);}}
 const [x,y]=pts[0];ctx.translate(x,y);const a={right:0,down:PI/2,left:PI,up:-PI/2}[s.dir]||0;ctx.rotate(a);
 ellipse(ctx,1,0,16,12,shine(ctx,-14,-12,28,24,"#a4b47a","#445d3f"));
 for(const sign of [-1,1]){ellipse(ctx,6,sign*7,3.3,3.4,"#d5bd75");ellipse(ctx,6.5,sign*7,1.3,2.6,"#101513");ellipse(ctx,5.6,sign*7-1,.65,.65,"#fff");}
 line(ctx,14,-2,19,-2,"#b45c57",1.2);line(ctx,19,-2,22,-4,"#b45c57",1);line(ctx,19,-2,22,0,"#b45c57",1);ctx.restore();
}
function arcadeSpace(ctx,s){
 nebula(ctx,s.elapsed);
 for(const o of s.objects){if(o.bonus){glow(ctx,o.x,o.y,28,"#76e5dc4b");shape(ctx,[[o.x,o.y-17],[o.x+11,o.y-3],[o.x+7,o.y+12],[o.x,o.y+17],[o.x-9,o.y+10],[o.x-11,o.y-3]],shine(ctx,o.x-11,o.y-17,22,34,"#d9f9ee","#327d82"),"#d8ffed");line(ctx,o.x,o.y-17,o.x,o.y+17,"#fcffff77");}
 else stone(ctx,o.x,o.y,o.w*.55,Math.floor(o.x*99),s.elapsed*.23+o.x);}
 ship(ctx,s.x,s.y,false,0,s.elapsed);
}
function roadCar(ctx,x,y,color,player){
 ctx.save();ctx.translate(x,y);
 const light=ctx.createLinearGradient(0,-47,0,-125);light.addColorStop(0,"#fff2bf69");light.addColorStop(1,"#fff0bd00");
 for(const k of [-1,1])shape(ctx,[[k*15-6,-38],[k*15+6,-38],[k*15+24,-120],[k*15-24,-120]],light);
 ellipse(ctx,3,5,34,47,"#00000080");for(const k of [-1,1])for(const yy of [-27,24]){panel(ctx,k*26-5,yy-10,10,21,3,"#080c0e");for(let i=0;i<5;i++)line(ctx,k*26-4,yy-8+i*4,k*26+4,yy-8+i*4,"#474748",.7);}
 const body=ctx.createLinearGradient(-24,0,24,0);body.addColorStop(0,"#20282d");body.addColorStop(.13,color);body.addColorStop(.43,"#c6c9c7");body.addColorStop(.63,color);body.addColorStop(1,"#192229");
 ctx.beginPath();ctx.moveTo(-16,-43);ctx.bezierCurveTo(-25,-39,-26,-18,-24,-8);ctx.lineTo(-25,25);ctx.quadraticCurveTo(-24,43,-13,44);ctx.lineTo(13,44);ctx.quadraticCurveTo(24,43,25,25);ctx.lineTo(24,-8);ctx.bezierCurveTo(26,-18,25,-39,16,-43);ctx.closePath();ctx.fillStyle=body;ctx.fill();ctx.strokeStyle="#d0d5cf88";ctx.lineWidth=.7;ctx.stroke();
 shape(ctx,[[-16,-25],[16,-25],[20,-11],[-20,-11]],shine(ctx,-20,-25,40,18,"#7d9da9","#12272f"),"#a5acaa");shape(ctx,[[-18,-7],[18,-7],[17,10],[-17,10]],shine(ctx,-18,-7,36,17,color,"#3c484e"),"#c8ccca33");
 shape(ctx,[[-17,13],[17,13],[14,24],[-14,24]],shine(ctx,-16,13,32,12,"#627f8c","#18282d"),"#98a6a5");
 panel(ctx,-16,-40,32,4,2,"#10181c");panel(ctx,-13,36,26,5,1,"#10171c");panel(ctx,-8,39,16,3,1,"#b6b7a7");
 for(const k of [-1,1]){line(ctx,k*22,-10,k*22,24,"#2d3537",1);panel(ctx,k*21-4,-11,8,4,1,"#66777b");panel(ctx,k*13-6,-37,12,5,2,"#fff4cc");panel(ctx,k*14-6,32,12,4,2,"#b92724");glow(ctx,k*14,35,11,"#ff4c3433");}
 if(player)line(ctx,0,-33,0,-27,"#efead3",2);
 ctx.restore();
}
function arcadeCar(ctx,s){
 baked(ctx,"highway",q=>{
  background(q,"#3b4038","#202b2b");q.fillStyle="#34383b";q.fillRect(80,0,560,H);
  grain(q,531,8200,80,0,560,H,.32);grain(q,134,3000,0,0,W,H,.26);
  for(const x of [83,637]){q.fillStyle="#262b2c";q.fillRect(x-10,0,20,H);line(q,x,0,x,H,"#a4a99b",2);line(q,x+(x<360?6:-6),0,x+(x<360?6:-6),H,"#c6b99d",2);}
  vignette(q,"#00000066");
 });
 const shift=s.elapsed*(220+Math.min(390,s.elapsed*6))%92;
 for(let y=-92+shift;y<H;y+=92){for(const x of [270,450])panel(ctx,x-1.8,y,3.6,47,0,"#ded9bd");for(const x of [58,662]){panel(ctx,x-4,y,8,40,1,"#333f40","#a4b3ae66");panel(ctx,x-2,y+4,4,8,1,"#d3c8a3");}}
 for(const o of s.objects)roadCar(ctx,o.x,o.y,["#a43e34","#a89053","#5e6b7c"][Math.round(o.x/180)%3],false);
 roadCar(ctx,s.x,s.y,"#527d91",true);
}
function arcadeBrick(ctx,s){
 baked(ctx,"industrial-table",q=>{
  background(q,"#242c35","#0a1119");grain(q,61,4200,0,0,W,H,.18);panel(q,15,16,690,448,12,"#131c2455","#87929b66");
  for(let x=24;x<W;x+=48)line(q,x,20,x,458,"#b0c3cf0d",1);for(let y=20;y<H;y+=24)line(q,20,y,700,y,"#c6d3d60d",1);
  for(const x of [24,696])for(let y=28;y<470;y+=80){ellipse(q,x,y,4,4,"#909a9f");line(q,x-2,y,x+2,y,"#273136",.8);}
  vignette(q,"#00000088");
 });
 const colors=["#556d8e","#507e92","#648a78","#a19261","#a37255","#965c66"];
 for(const b of s.blocks)if(b.live){const c=colors[Math.floor((b.y-40)/25)]||colors[0];panel(ctx,b.x+1,b.y+3,76,20,4,"#060c11a0");panel(ctx,b.x,b.y,76,20,4,metal(ctx,b.x,b.y,76,20,c),"#c4d0d3");panel(ctx,b.x+4,b.y+4,68,11,2,shine(ctx,b.x+4,b.y+4,68,11,c,"#34434b"));line(ctx,b.x+7,b.y+6,b.x+68,b.y+6,"#e7e9dc44");}
 panel(ctx,s.x-58,432,116,12,6,metal(ctx,s.x-58,432,116,12,"#7e9ba8"),"#e1e5de");for(const z of [-48,48])panel(ctx,s.x+z-3,435,6,5,2,"#8bcbce");
 glow(ctx,s.bx,s.by,20,"#d1edff44");disk(ctx,s.bx,s.by,8,"#bdc9c9");ui(ctx,"BRICK BREAKER","LIVES "+s.lives);
}
function produce(ctx,r,c){
 if(c===0){apple(ctx,0,0,r);return;}
 const colors=[["#f8bc59","#c76b1b","#6c361b"],["#b1c45c","#608245","#2b462b"],["#c2af71","#7e953d","#324b27"],["#ca9bae","#87506b","#3d233e"],["#fff0a3","#d4aa3d","#8b5d20"]];
 const [light,mid,dark]=colors[c-1],g=ctx.createRadialGradient(-r*.35,-r*.4,1,0,0,r*1.1);g.addColorStop(0,light);g.addColorStop(.45,mid);g.addColorStop(1,dark);
 if(c===3){ctx.beginPath();ctx.moveTo(0,-r);ctx.bezierCurveTo(-r*.35,-r,-r*.28,-r*.32,-r*.75,r*.05);ctx.bezierCurveTo(-r*1.12,r*.85,-r*.37,r,0,r);ctx.bezierCurveTo(r*.83,r*1.05,r*1.17,r*.23,r*.67,-r*.12);ctx.bezierCurveTo(r*.24,-r*.5,r*.37,-r,0,-r);ctx.fillStyle=g;ctx.fill();}
 else ellipse(ctx,0,0,c===5?r*1.05:r,c===5?r*.77:r*.95,g);
 ctx.save();ctx.globalAlpha=.25;const rand=rng(c*115+9);
 if(c===2){ctx.beginPath();ctx.ellipse(0,0,r,r*.95,0,0,TAU);ctx.clip();for(let k=-2;k<=2;k++){ctx.strokeStyle="#263e29";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(k*r*.38,-r);ctx.bezierCurveTo(k*r*.55,r*-.35,k*r*.3,r*.4,k*r*.38,r);ctx.stroke();}}
 else for(let i=0;i<45;i++){const x=(rand()*2-1)*r,y=(rand()*2-1)*r;if((x*x+y*y)<r*r*.65)ellipse(ctx,x,y,.65,.65,i%2?"#f5e3bb":"#4c3522");}
 ctx.restore();if(c!==5){line(ctx,0,-r*.85,2,-r*1.08,"#6d5132",2.2);shape(ctx,[[0,-r*.84],[r*.22,-r*1.14],[r*.56,-r*.92],[r*.22,-r*.8]],"#5d7b43","#a2a66c",.6);}
}
function vividFruit(ctx,s){
 baked(ctx,"slate",q=>{
  background(q,"#413a32","#1a2423");const rand=rng(241);
  for(let i=0;i<300;i++){const y=rand()*H,x=rand()*W;line(q,x,y,x+8+rand()*140,y+(rand()-.5)*5,i%3===0?"#a8977130":"#11181730",.7+rand()*1.1);}
  grain(q,43,6500,0,0,W,H,.22);vignette(q);
 });
 for(const f of s.objects){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.x*.004);ellipse(ctx,5,9,f.r,f.r*.73,"#00000050");
  if(f.bomb){disk(ctx,0,0,f.r,"#333b40");panel(ctx,-7,-f.r-3,14,7,2,metal(ctx,-7,-f.r-3,14,7,"#85877b"));line(ctx,2,-f.r-4,8,-f.r-12,"#a48a68",3);glow(ctx,8,-f.r-12,12,"#ffbc716d");}
  else produce(ctx,f.r,f.color);ctx.restore();
 }
 for(const p of s.sparks){ctx.globalAlpha=clamp(p.life*2,0,1);ellipse(ctx,p.x,p.y,1.8+3*p.life,1.3+2*p.life,p.color);}ctx.globalAlpha=1;
 if(s.trail.length){ctx.save();ctx.strokeStyle="#e7f4ffbd";ctx.lineWidth=3;ctx.lineCap="round";ctx.shadowColor="#e1eaff";ctx.shadowBlur=9;ctx.beginPath();s.trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.restore();}
 ui(ctx,"FRUIT SLICE","LIVES "+s.lives);
}
function glass(ctx,x,y,r,color){
 ctx.save();ellipse(ctx,x+2,y+3,r,r,"#00000069");
 const g=ctx.createRadialGradient(x-r*.42,y-r*.5,.3,x,y,r);g.addColorStop(0,"#f7f6e6");g.addColorStop(.17,color);g.addColorStop(.48,color);g.addColorStop(.8,"#283e58");g.addColorStop(.94,color);g.addColorStop(1,"#e6f1f0");
 ellipse(ctx,x,y,r,r,g);ctx.strokeStyle="#e3eff07f";ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x,y,r-.5,0,TAU);ctx.stroke();
 ctx.globalAlpha=.7;ellipse(ctx,x-r*.3,y-r*.43,r*.27,r*.095,"#ffffff");ctx.globalAlpha=.25;ellipse(ctx,x+r*.35,y+r*.46,r*.19,r*.07,"#fff");ctx.restore();
}
function vividBubble(ctx,s){
 baked(ctx,"glass-chamber",q=>{
  background(q,"#101b26","#203744");grain(q,61,3700,0,0,W,H,.17);panel(q,20,25,680,450,16,metal(q,20,25,680,450,"#56616b"),"#bec5c4");panel(q,26,32,668,436,12,"#13232d","#85969b");
  for(let y=40;y<H;y+=40)line(q,34,y,686,y,"#9eb5bd0e",.8);
  for(const x of [30,690])for(const y of [35,465]){ellipse(q,x,y,3,3,"#c2c6bd");line(q,x-1.5,y,x+1.5,y,"#475050",.8);}
  vignette(q,"#00000066");
 });
 const colors=["#d75653","#d2a64b","#67ad96","#668fb9","#ac83ae","#d6c87b"];
 for(let i=0;i<s.board.length;i++)if(s.board[i]){const p=bxy(i);glass(ctx,p.x,p.y,20,colors[s.board[i]-1]);}
 let x=360,y=SHOOTY,dx=Math.cos(s.angle)*13,dy=Math.sin(s.angle)*13;
 for(let i=0;i<24;i++){x+=dx;y+=dy;if(x<39||x>681){x=clamp(x,39,681);dx*=-1;}if(y<50||s.board.some((v,j)=>{if(!v)return false;const p=bxy(j);return Math.hypot(x-p.x,y-p.y)<38;}))break;ctx.globalAlpha=.75-i*.02;ellipse(ctx,x,y,2,2,"#e9e6d8");}ctx.globalAlpha=1;
 if(s.shot)glass(ctx,s.shot.x,s.shot.y,19,colors[s.shot.color-1]);
 ctx.save();ctx.translate(360,SHOOTY);ctx.rotate(s.angle+PI/2);panel(ctx,-18,-36,36,43,7,metal(ctx,-18,-36,36,43,"#8596a0"),"#e0e2d4");panel(ctx,-12,-35,24,8,2,"#172a34");line(ctx,-13,-17,-13,0,"#e4e9df",.8);ctx.restore();
 glass(ctx,360,SHOOTY,20,colors[s.next-1]);for(const p of s.sparks||[]){ctx.globalAlpha=clamp(p.life*2,0,1);ellipse(ctx,p.x,p.y,1.8+p.life*2,1.8+p.life*2,colors[p.color-1]||"#fff");}ctx.globalAlpha=1;
 ui(ctx,"BUBBLE SHOOTER","SHOTS UNTIL DROP "+(6-s.misses));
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
 for(const p of s.shots){ctx.save();ctx.shadowBlur=7;ctx.shadowColor="#a9dcff";panel(ctx,p.x-1.5,p.y-13,3,21,1.5,shine(ctx,p.x,p.y-13,0,21,"#fffce6","#7aadd9"));ctx.restore();}
 for(const p of s.enemyShots){glow(ctx,p.x,p.y,17,"#ff557d60");disk(ctx,p.x,p.y,5,"#ff758e");}
 for(const p of s.powerups){glow(ctx,p.x,p.y,34,"#6bffd47a");shape(ctx,[[p.x,p.y-13],[p.x+11,p.y],[p.x,p.y+13],[p.x-11,p.y]],"#82ffdf","#faffee");}
 for(const p of s.sparks){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,2+p.life*3,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 if(s.hit===0||Math.floor(s.hit*12)%2===0)ship(ctx,s.x,s.y,false,0,s.elapsed);
 ui(ctx,"GALAXY BLASTER", "SHIELDS "+s.lives+(s.boost>0?"  •  POWER UP":""));
}
root.AbeGraphicGames=Object.freeze({fruit,fruitStep,fruitSwipe,drawFruit:vividFruit,bubble,bubbleAim,bubbleShoot,bubbleStep,drawBubble:vividBubble,galaxy,galaxyStep,drawGalaxy,drawSnake:arcadeSnake,drawSpace:arcadeSpace,drawCar:arcadeCar,drawBrick:arcadeBrick});
})(typeof window!=="undefined"?window:globalThis);
