/* Abenext Adventure: original offline artwork and three playable side-scrolling worlds.
 * All movement and collisions use logical coordinates. No remote assets or dependencies.
 */
(function(root){
"use strict";
const H=480,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const worlds={snow:{name:"Snow Adventure",hero:"Ember the fox"},ocean:{name:"Ocean Adventure",hero:"Finn the fish"},jungle:{name:"Jungle Adventure",hero:"Milo the explorer"}};
function world(key){return key==="sunset"||key==="ocean"?"ocean":key==="desert"||key==="jungle"?"jungle":"snow";}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function terrain(level,kind){
 const r=rng(54871+level*137+(kind==="jungle"?2491:kind==="ocean"?1582:0)),land=[],nodes=[],coins=[],hazards=[];
 let end=0;
 const coin=(x,y)=>coins.push({x,y,taken:false});
 if(kind==="ocean"){
  const count=7+level;
  for(let i=0;i<=count;i++){const x=i*320,center=clamp(240+Math.sin(i*1.12+level*.3)*(32+level*4)+(r()-.5)*18,174,306),half=clamp(136-level*3-r()*8,96,138);nodes.push({x,center:i===0?240:center,half});}
  for(let i=0;i<count;i++){
   const a=nodes[i],b=nodes[i+1];
   for(let j=1;j<=4;j++){const t=j/5;coin(a.x+t*320,a.center+(b.center-a.center)*t);}
   if(i>0&&i<count-1){const sign=i%2?1:-1;hazards.push({x:a.x+171,y:(a.center+b.center)/2+sign*(Math.min(a.half,b.half)-37),type:i%3===0?"urchin":"jelly",phase:r()*TAU});}
  }
  end=count*320-52;
 }else{
  let x=0,y=350;const count=6+level;
  for(let i=0;i<count;i++){
   const gap=i===0?0:Math.round(60+level*3+r()*19);
   x+=gap;
   if(i)y=clamp(y+Math.round((r()-.5)*34),326,382);
   const width=i===0?390:Math.round(510+r()*74);
   land.push({x,y,width,end:x+width,index:i});
   const safe=i===0||i===count-1;
   for(let j=0;j<4;j++)coin(x+72+j*64,y-(j===1?63:32));
   if(!safe)hazards.push({x:x+204,y,type:kind==="snow"?"ice":"thorn",phase:r()*TAU});
   if(i>0){const prev=land[i-1];for(let j=1;j<=3;j++){const t=j/4;coin(prev.end+gap*t,prev.y+(y-prev.y)*t-36-Math.sin(t*Math.PI)*46);}}
   x+=width;
  }
  end=land.at(-1).end-78;
 }
 return {land,nodes,coins,hazards,end};
}
function corridor(s,x){
 const a=s.nodes,idx=clamp(Math.floor(x/320),0,a.length-2),p=a[idx],q=a[idx+1],t=clamp((x-p.x)/(q.x-p.x),0,1);
 const center=p.center+(q.center-p.center)*t,half=p.half+(q.half-p.half)*t;
 return {center,top:center-half,bottom:center+half};
}
function create(level=1,w=960,skin="classic"){
 level=clamp(Math.floor(Number(level)||1),1,10);w=clamp(Math.round(w)||960,600,1280);
 const kind=world(skin),map=terrain(level,kind),swim=kind==="ocean";
 return {...map,w,world:kind,level,startLevel:level,score:0,lives:3,coinsCollected:0,pos:60,y:swim?corridor(map,60).center:map.land[0].y,vy:0,elapsed:0,distance:0,grounded:!swim,coyote:.11,buffer:0,targetY:null,upHeld:false,checkpoint:{x:60,y:swim?corridor(map,60).center:map.land[0].y,index:0},invulnerable:0,notice:2,message:swim?"Swim through the ruins":"Jump across the cliffs",over:false,won:false,reason:"",jumpSerial:0,hitSerial:0,coinSerial:0,checkpointSerial:0,particles:[]};
}
const speed=s=>205+s.level*7+(s.world==="jungle"?7:0);
function jump(s){if(!s.over&&s.world!=="ocean")s.buffer=.15;}
function pointer(s,x,y,down){
 if(s.over)return;
 if(s.world==="ocean"){if(Number.isFinite(y))s.targetY=clamp(y,34,446);}
 else if(down)jump(s);
}
function emit(s,x,y,color,count=7){
 const r=rng(Math.floor(s.elapsed*1000)+Math.floor(x)*23+s.coinSerial);
 for(let i=0;i<count;i++)s.particles.push({x,y,vx:(r()-.5)*110,vy:(r()-.8)*100,life:.35+r()*.35,color});
 if(s.particles.length>100)s.particles.splice(0,s.particles.length-100);
}
function hurt(s,reason){
 if(s.invulnerable>0)return false;
 s.lives--;s.hitSerial++;emit(s,s.pos,s.y-18,"#ff9d85",14);
 if(s.lives<=0){s.lives=0;s.over=true;s.reason=reason;return true;}
 s.pos=s.checkpoint.x;s.y=s.checkpoint.y;s.vy=0;s.buffer=0;s.targetY=null;s.grounded=s.world!=="ocean";s.coyote=.11;s.invulnerable=1.4;s.notice=2;s.message="Checkpoint · "+s.lives+" lives left";return true;
}
function collect(s){
 const py=s.world==="ocean"?s.y:s.y-23;
 for(const c of s.coins)if(!c.taken&&Math.abs(c.x-s.pos)<29&&Math.abs(c.y-py)<36){
  c.taken=true;s.coinsCollected++;s.coinSerial++;emit(s,c.x,c.y,"#ffdf79");
 }
 s.distance=Math.max(s.distance,s.pos-60);
 s.score=Math.floor(s.distance/8)+25*s.coinsCollected;
}
function hazardY(s,h){return h.y+(h.type==="jelly"?Math.sin(s.elapsed*2.3+h.phase)*13:0);}
function landStep(s,dt){
 const oldY=s.y;
 s.buffer=Math.max(0,s.buffer-dt);
 if(s.grounded)s.coyote=.11;else s.coyote=Math.max(0,s.coyote-dt);
 if(s.buffer>0&&s.coyote>0){s.vy=-488;s.grounded=false;s.coyote=0;s.buffer=0;s.jumpSerial++;}
 s.pos+=speed(s)*dt;
 const support=s.land.find(p=>s.pos>=p.x&&s.pos<=p.end);
 if(s.grounded&&(!support||Math.abs(s.y-support.y)>1))s.grounded=false;
 if(!s.grounded){s.vy+=1110*dt;s.y+=s.vy*dt;
  if(s.vy>=0&&support&&oldY<=support.y+3&&s.y>=support.y){s.y=support.y;s.vy=0;s.grounded=true;}
 }
 if(s.grounded&&support&&support.index>s.checkpoint.index){
  s.checkpoint={index:support.index,x:support.x+31,y:support.y};s.checkpointSerial++;s.notice=1.1;s.message="Checkpoint reached";
 }
 for(const h of s.hazards)if(Math.abs(s.pos-h.x)<24&&s.y>h.y-32&&s.y-42<h.y){
  if(hurt(s,"Hit an obstacle"))return;
 }
 if(s.y>H+55){
  // Never leave a falling player outside the world, even during spawn protection.
  s.invulnerable=0;hurt(s,"Fell into the gap");return;
 }
 collect(s);
 if(s.pos>=s.end&&s.grounded){s.over=s.won=true;s.message="Adventure complete!";}
}
function swimStep(s,dt,keys){
 const axis=(keys.down?1:0)-(keys.up?1:0);
 if(axis)s.targetY=null;
 const desired=axis?axis*245:s.targetY===null?0:clamp((s.targetY-s.y)*7,-280,280);
 s.vy+=(desired-s.vy)*Math.min(1,dt*12);
 s.pos+=speed(s)*dt;s.y+=s.vy*dt;
 const passage=corridor(s,s.pos);
 if(s.y<passage.top+17||s.y>passage.bottom-17){
  if(hurt(s,"Hit the reef"))return;
  s.y=clamp(s.y,passage.top+18,passage.bottom-18);s.vy=0;
 }
 for(const h of s.hazards)if(Math.hypot((s.pos-h.x)*.85,s.y-hazardY(s,h))<30){if(hurt(s,"Hit a sea creature"))return;}
 const index=Math.floor(s.pos/320);
 if(index>s.checkpoint.index&&index<s.nodes.length-1){
  const x=index*320+22;s.checkpoint={index,x,y:corridor(s,x).center};s.checkpointSerial++;s.notice=1.1;s.message="Checkpoint reached";
 }
 collect(s);
 if(s.pos>=s.end){s.over=s.won=true;s.message="Treasure gate reached!";}
}
function step(s,dt,keys={}){
 if(s.over)return;
 dt=clamp(Number(dt)||0,0,.05);if(!dt)return;
 if(s.world!=="ocean"&&keys.up&&!s.upHeld)jump(s);s.upHeld=!!keys.up;
 const n=Math.ceil(dt*120),h=dt/n;
 for(let i=0;i<n&&!s.over;i++){
  s.elapsed+=h;s.invulnerable=Math.max(0,s.invulnerable-h);s.notice=Math.max(0,s.notice-h);
  if(s.world==="ocean")swimStep(s,h,keys);else landStep(s,h);
 }
 for(const p of s.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=90*dt;p.life-=dt;}
 s.particles=s.particles.filter(p=>p.life>0);
}
function box(c,x,y,w,h,color,r=0,stroke){
 if(w<=0||h<=0)return;c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
 c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function poly(c,pts,color,stroke){if(!pts.length)return;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function oval(c,x,y,rx,ry,color,stroke){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function line(c,x,y,X,Y,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function gradient(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);for(const [a,b] of stops)g.addColorStop(a,b);return g;}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"#00000000");c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
function text(c,x,y,t,size=12,color="#fff",align="left"){c.save();c.font="700 "+size+"px system-ui,sans-serif";c.textAlign=align;c.fillStyle=color;c.fillText(t,x,y);c.restore();}
const mod=(x,n)=>((x%n)+n)%n;
function tree(c,x,y,h,col,snow=false){
 const w=h*.27;
 box(c,x-h*.022,y-h*.4,h*.044,h*.4,col);
 for(let j=0;j<3;j++){const a=y-h+j*h*.24,b=a+h*.46,ww=w*(.65+j*.28);poly(c,[[x,a],[x-ww,b],[x-ww*.25,b-5],[x,b+2],[x+ww,b]],col);if(snow)poly(c,[[x,a+4],[x-ww*.68,a+h*.29],[x-ww*.20,a+h*.26],[x+ww*.62,a+h*.30]],"#c8e5f0ac");}
}
function mountains(c,w,cam,layer){
 const step=layer===0?210:260,scroll=cam*(layer===0?.10:.23),off=mod(scroll,step),base=layer===0?318:354;
 for(let i=-1;i<=Math.ceil(w/step)+1;i++){
  const idx=Math.floor(scroll/step)+i,r=rng(1481+idx*211+layer*381),x=i*step-off+step*.45,h=105+r()*106;
  const peak=x-35+r()*70,top=base-h,a=x-step*.68,b=x+step*.72,col=layer===0?"#a5a7cd":"#6478a8";
  poly(c,[[a,base],[peak,top],[b,base]],col);
  poly(c,[[peak,top],[peak+step*.13,base],[b,base]],layer===0?"#787fae":"#3f5b8b");
  poly(c,[[peak,top],[peak-45,top+h*.42],[peak-14,top+h*.28],[peak+3,top+h*.44],[peak+14,top+h*.27],[peak+54,top+h*.47]],layer===0?"#fff1eb":"#e3eaf6");
  poly(c,[[peak,top],[peak+14,top+h*.27],[peak+54,top+h*.47],[peak+30,top+h*.28]],"#b7c6e0");
 }
}
function snowSky(c,s,cam){
 const w=s.w;box(c,0,0,w,H,gradient(c,0,0,0,H,[[0,"#142d5b"],[.30,"#6e8ebc"],[.61,"#e7a9b5"],[1,"#537ba5"]]));
 glow(c,w*.77,124,117,"#ffe7b89b");oval(c,w*.77,124,48,48,"#fff2c9");
 const r=rng(442);for(let i=0;i<52;i++){const x=r()*w,y=12+r()*165;oval(c,x,y,.7+r()*1.1,.7+r()*.7,"#f9f7e3ad");}
 for(let j=0;j<7;j++){const x=mod(j*157-cam*.045,w+220)-110,y=70+j*17;oval(c,x,y,94,3,"#fde0d82a");}
 mountains(c,w,cam,0);mountains(c,w,cam,1);
 for(let layer=0;layer<2;layer++){const rate=layer?.38:.28,step=layer?44:34,scroll=cam*rate,off=mod(scroll,step);
  for(let i=-1;i<Math.ceil(w/step)+1;i++){const r=rng(Math.floor(scroll/step)*127+i*127+layer*997),h=35+r()*64;tree(c,i*step-off+17,layer?378:329,h,layer?"#263f66":"#526c98",layer===1&&i%5===0);}
 }
 box(c,0,412,w,68,gradient(c,0,412,0,480,[[0,"#8ecde5"],[.2,"#4778a9"],[1,"#203963"]]));
 for(let i=0;i<17;i++){const x=mod(i*113-cam*.48,w+130)-65,y=425+(i%4)*13;oval(c,x,y,14+i%4*6,1.7,"#b6e8f077");}
}
function jungleSky(c,s,cam){
 const w=s.w;box(c,0,0,w,H,gradient(c,0,0,0,H,[[0,"#244d4c"],[.35,"#62996a"],[.7,"#b9d59a"],[1,"#285647"]]));
 glow(c,w*.7,75,180,"#ffeab281");
 for(let i=0;i<5;i++)poly(c,[[w*.7+i*9,0],[w*.7+i*9+25,0],[w*.2+i*91,H],[w*.12+i*91,H]],"#f8f3b514");
 for(let l=0;l<3;l++){const step=105+l*35,scroll=cam*(.12+l*.13),off=mod(scroll,step);
  for(let i=-1;i<=Math.ceil(w/step)+1;i++){const r=rng(3361+(Math.floor(scroll/step)+i)*211+l*397),x=i*step-off,y=32+r()*67,h=250+r()*130,shade=["#619574","#376b57","#1a5346"][l];
   poly(c,[[x-9,y],[x+13,y-4],[x+22,h],[x+43,h+36],[x-33,h+36],[x-14,h]],shade);
   for(let j=0;j<4;j++){const xx=x+(j-1.5)*21,yy=y+(j%2)*12;oval(c,xx,yy,48-r()*9,27+r()*8,shade);}
   if(l===2){line(c,x+5,y,x+17,y+110,"#86a765",2);for(let j=0;j<7;j++)oval(c,x+17+(j%2?6:-6),y+18+j*14,9,4,"#569360");}
  }
 }
 const wx=mod(w*.65-cam*.25,w+240)-65;
 poly(c,[[wx,130],[wx+30,130],[wx+53,378],[wx-16,378]],"#bde7da9c");
 for(let i=0;i<7;i++){const x=wx+i*5-5;line(c,x,143,x+(i-3)*4,376,"#e5f9e889",2);}
 box(c,0,410,w,70,gradient(c,0,410,0,480,[[0,"#65b2a4"],[1,"#163f49"]]));
 for(let i=0;i<14;i++)oval(c,mod(i*103-cam*.32,w+100)-50,428+(i%4)*13,27,1.5,"#8fdbbe60");
}
function oceanSky(c,s,cam){
 const w=s.w;box(c,0,0,w,H,gradient(c,0,0,0,H,[[0,"#c7ec85"],[.23,"#62c6a3"],[.58,"#25888e"],[1,"#0c415c"]]));
 for(let j=0;j<7;j++){const x=mod(j*170-cam*.08,w+320)-160;poly(c,[[x,0],[x+44,0],[x-125,480],[x-200,480]],"#e9ffad20");}
 for(let layer=0;layer<2;layer++){
  const step=layer?190:140,off=mod(cam*(layer?.24:.12),step),y=layer?172:100,col=layer?"#2a777b":"#60a99a";
  c.save();c.globalAlpha=layer?.58:.38;
  for(let i=-1;i<=Math.ceil(w/step)+1;i++){
   const x=i*step-off;box(c,x,y,step+2,10,col);box(c,x+8,y,12,330,col);box(c,x+3,y+17,22,8,col);
   c.beginPath();c.moveTo(x+18,y+132);c.quadraticCurveTo(x+step*.5,y+4,x+step+6,y+132);c.strokeStyle=col;c.lineWidth=9;c.stroke();
   for(let k=0;k<4;k++)box(c,x+25+k*35,y+11,23,3,"#afd4ad");
  }
  c.restore();
 }
 for(let i=0;i<18;i++){const x=mod(i*139-cam*.17-s.elapsed*14,w+150)-75,y=65+(i%6)*49,sz=4+(i%3)*2;
  poly(c,[[x-sz*2,y],[x+sz,y-sz*.5],[x+sz*2,y],[x+sz,y+sz*.5],[x-sz*2,y],[x-sz*3,y-sz],[x-sz*3,y+sz]],"#216c7878");
 }
}
function lantern(c,x,y){
 glow(c,x,y-30,39,"#ffca6870");box(c,x-3,y-22,6,22,"#273448");box(c,x-13,y-43,26,25,"#354258",2);box(c,x-10,y-40,20,19,gradient(c,x,y-40,x,y-21,[[0,"#fff4b7"],[1,"#e99c48"]]));
 box(c,x-1,y-40,2,19,"#a86c39");poly(c,[[x-19,y-43],[x,y-58],[x+19,y-43]],"#21334b");poly(c,[[x-17,y-45],[x,y-58],[x+18,y-45],[x,y-50]],"#f3f8ff");
}
function plant(c,x,y,h,col){
 line(c,x,y,x,y-h,col,2);for(let j=0;j<4;j++){const yy=y-h*.2-j*h*.19;
  poly(c,[[x,yy],[x-17+j*2,yy-15],[x-4,yy-13],[x,yy-5]],col);
  poly(c,[[x,yy-3],[x+17-j*2,yy-19],[x+5,yy-16],[x,yy-8]],col);
 }
}
function platform(c,p,cam,kind,viewWidth){
 const x=p.x-cam,y=p.y,w=p.width,ice=kind==="snow";
 if(x+w<0||x>viewWidth+100)return;
 const base=ice?"#2b3b63":"#234c3c",dark=ice?"#182a50":"#153a36",mid=ice?"#596d91":"#416956";
 poly(c,[[x,y],[x+w,y],[x+w-17,480],[x+14,480]],gradient(c,x,y,x+50,480,[[0,base],[1,dark]]));
 const r=rng(p.index*681+121);
 for(let j=0;j<Math.ceil(w/32);j++){
  const X=x+j*32,ww=Math.min(32,w-j*32),h=30+r()*100;
  poly(c,[[X,y+5],[X+ww,y+5],[X+ww*.68,y+h],[X+ww*.3,y+h+24]],j%3===0?mid:j%3===1?base:dark);
  if(!ice&&j%2===0)box(c,X+2,y+19+r()*48,ww-4,17,mid,3,"#244d40");
 }
 box(c,x,y-6,w,12,ice?"#e6f5ff":"#88b94f",4);
 box(c,x+2,y-6,w-4,4,ice?"#fffdf8":"#d4e884",2);
 for(let j=0;j<Math.floor(w/17);j++){const X=x+8+j*17;
  if(ice){const h=7+r()*21;poly(c,[[X,y+6],[X+11,y+6],[X+6,y+h+7]],"#a8e2f0");}
  else {poly(c,[[X,y+5],[X+13,y+5],[X+8,y+13+r()*12]],"#5a923d");if(j%5===1)plant(c,X,y-5,19+r()*8,"#62a750");}
 }
 if(p.index%2===0)ice?lantern(c,x+35,y-7):plant(c,x+35,y-7,39,"#93c860");
}
function reef(c,s,cam){
 const w=s.w,step=24;
 for(const side of ["top","bottom"]){
  const upper=side==="top",pts=[[0,upper?0:H]];
  for(let x=0;x<=w+step;x+=step){const r=corridor(s,x+cam);pts.push([x,upper?r.top:r.bottom]);}
  pts.push([w+step,upper?0:H]);poly(c,pts,upper?"#103b48":"#113e44");
  const offset=mod(cam,step),start=Math.floor(cam/step);
  for(let i=-1;i<=Math.ceil(w/step)+1;i++){
   const x=i*step-offset,wx=(start+i)*step,g=corridor(s,wx+step/2),edge=upper?g.top:g.bottom,r=rng(9137+(start+i)*71+(upper?19:0));
   for(let k=0;k<4;k++){const y=upper?edge-22-k*24:edge+k*24;
    if(y<-24||y>H)continue;box(c,x+1,y+1,22,22,k===0?"#23635d":"#1d4c50",0,"#0e343e");box(c,x+3,y+3,18,3,"#4b8880");box(c,x+4,y+7,4,9,"#143e48");if((i+k)%5===0)box(c,x+9,y+10,8,8,"#487b69",0,"#143f45");
   }
   for(let k=0;k<5;k++){const h=3+Math.floor(r()*8);box(c,x+k*5,upper?edge-5:edge-3-h,5,h, k%2?"#8dc950":"#5fa948");}
   if(!upper&&i%5===0){plant(c,x+10,edge,21+r()*23,i%10?"#8bc954":"#e99381");}
  }
 }
}
function coinArt(c,x,y,t,i){
 const spin=.32+.68*Math.abs(Math.cos(t*5+i*.63)),r=10;
 glow(c,x,y,24,"#ffd16851");oval(c,x,y,r*spin,r+2,"#8d4f2d","#513934");
 oval(c,x-1,y-1,(r-1)*spin,r,"#f5b93a","#ffe293");oval(c,x-1,y-1,Math.max(1,5*spin),7,"#ffdf70");
 line(c,x-1,y-5,x-1,y+5,"#fff5bc",Math.max(1,2*spin));
}
function gate(c,x,y,swim){
 const yy=swim?y:y-45;
 glow(c,x,yy,67,"#ffe49769");c.save();c.lineWidth=11;c.strokeStyle="#263d50";
 c.beginPath();c.moveTo(x-24,yy+30);c.lineTo(x-24,yy-9);c.quadraticCurveTo(x,yy-52,x+24,yy-9);c.lineTo(x+24,yy+30);c.stroke();
 c.lineWidth=3;c.strokeStyle="#ffe09b";c.stroke();c.restore();
 oval(c,x,yy+3,18,27,gradient(c,x,yy-24,x,yy+26,[[0,"#ffe4a4"],[1,"#7ecdd0"]]));
 text(c,x,yy-43,swim?"TREASURE":"FINISH",10,"#fff7cb","center");
}
function danger(c,h,x,y,t){
 if(h.type==="ice"||h.type==="thorn"){
  const ice=h.type==="ice",base=ice?"#569dbb":"#4b3829",top=ice?"#ddf6ff":"#dcb267";
  oval(c,x,y+3,26,5,"#14273166");
  for(let i=-1;i<=1;i++){const X=x+i*12,hh=i===0?32:22;poly(c,[[X-9,y],[X+2,y-hh],[X+10,y]],base,"#263849");poly(c,[[X+2,y-hh],[X+10,y],[X+3,y-5]],top);}
 }else if(h.type==="urchin"){
  for(let i=0;i<12;i++){const a=i*TAU/12;poly(c,[[x+Math.cos(a-.12)*10,y+Math.sin(a-.12)*10],[x+Math.cos(a)*23,y+Math.sin(a)*23],[x+Math.cos(a+.12)*10,y+Math.sin(a+.12)*10]],"#d8857b");}
  oval(c,x,y,13,13,"#644067","#ffb08e");oval(c,x-4,y-3,2,2,"#fff3c7");oval(c,x+4,y-3,2,2,"#fff3c7");
 }else{
  glow(c,x,y,29,"#ff9c9d45");oval(c,x,y-7,16,13,"#bc728d","#ffcfba");
  box(c,x-15,y-7,30,12,"#d998aa",4);
  for(let i=0;i<5;i++){const X=x-12+i*6;line(c,X,y+4,X+Math.sin(t*4+i)*5,y+22,"#f7b9b9",2);}
  oval(c,x-6,y-8,3,2,"#ffe8ce");oval(c,x+6,y-8,3,2,"#ffe8ce");
 }
}
function fox(c,x,y,t,air){
 const bob=air?0:Math.sin(t*14)*1.4,leg=air?4:Math.sin(t*14)*9;
 c.save();c.translate(x,y+bob);
 // Sweeping tail and scarf are animated independently of the body.
 poly(c,[[-13,-25],[-30,-28],[-48,-38+Math.sin(t*8)*5],[-42,-17],[-19,-12]],"#cf672d","#3e3849");
 poly(c,[[-48,-38+Math.sin(t*8)*5],[-42,-17],[-32,-19],[-35,-32]],"#ffebd6");
 for(const i of [-1,1]){const X=i*7;line(c,X,-17,X+leg*i,-5,"#33394b",8);oval(c,X+leg*i+3,-4,8,4,"#252c3d");}
 oval(c,0,-26,20,17,gradient(c,-20,-42,18,-10,[[0,"#dc8a48"],[1,"#8c422c"]]),"#333646");
 oval(c,8,-24,12,12,"#ffe1ba");
 const scarf=Math.sin(t*8)*5;poly(c,[[2,-39],[-16,-41],[-28,-34+scarf],[-43,-39+scarf],[-35,-29+scarf],[-15,-29],[9,-32]],"#c43e41","#73333b");
 poly(c,[[-15,-42],[-25,-68],[-5,-58],[7,-60],[20,-70],[19,-44]],"#25334b","#172638");
 poly(c,[[-21,-62],[-9,-54],[-16,-47]],"#e9a286");poly(c,[[17,-64],[17,-51],[10,-56]],"#e9a286");
 oval(c,0,-46,23,17,"#ed9952","#263449");poly(c,[[-17,-48],[-6,-58],[10,-55],[23,-47],[17,-41],[3,-41]],"#b76736");
 poly(c,[[-20,-44],[-9,-46],[-2,-39],[7,-44],[18,-43],[27,-37],[17,-32],[-5,-32]],"#fff0d7","#bd8960");
 oval(c,8,-49,5,7,"#fff8dc");oval(c,10,-48,3.2,5,"#243443");oval(c,10,-50,1,1.2,"#fff");oval(c,25,-39,4.5,3,"#253248");
 line(c,-2,-25,11,-20,"#d99e63",8);glow(c,15,-15,17,"#ffcc6670");box(c,10,-24,12,16,"#ffe2a0",3,"#9b5d2d");box(c,13,-21,6,9,"#fff3bf",2);
 c.restore();
}
function explorer(c,x,y,t,air){
 const leg=air?4:Math.sin(t*14)*9;c.save();c.translate(x,y);
 for(const i of [-1,1]){line(c,i*8,-22,i*8+leg*i,-5,"#69543b",9);oval(c,i*8+leg*i+3,-4,9,4,"#33382c");}
 box(c,-23,-43,18,30,"#9d6b41",6,"#473b30");oval(c,0,-29,17,19,gradient(c,-17,-46,15,-11,[[0,"#d4ac64"],[1,"#788c49"]]),"#354c3f");
 line(c,-9,-45,10,-17,"#654a32",4);line(c,5,-28,19,-21+leg*.2,"#dfad79",7);
 oval(c,2,-52,15,15,"#e3ad78","#523a2d");oval(c,9,-52,3,4,"#303b3b");oval(c,13,-45,5,3,"#c88b5e");
 box(c,-12,-70,31,15,"#e0b66c",5,"#755b37");oval(c,3,-57,24,5,"#c89550","#765534");box(c,-12,-62,30,3,"#69553b");
 poly(c,[[-15,-38],[2,-36],[-7,-28],[-27,-35+Math.sin(t*7)*5]],"#b84d37");
 c.restore();
}
function fish(c,x,y,t,vy){
 c.save();c.translate(x,y);c.rotate(clamp(vy/800,-.27,.27));
 const tail=Math.sin(t*12)*7;
 poly(c,[[-19,-4],[-38,-17+tail],[-40,13+tail],[-17,5]],"#e97637","#213e4d");
 poly(c,[[-32,-10+tail],[-35,8+tail],[-22,2]],"#f8b762");
 // Angular contours and stepped highlights echo retro pixel artwork.
 poly(c,[[-25,-11],[-13,-23],[8,-24],[22,-15],[29,-5],[29,8],[17,18],[-3,23],[-18,14],[-27,3]],"#ef873f","#173944");
 poly(c,[[-12,-22],[-4,-28],[11,-23],[5,-19]],"#f0b454","#36505a");
 poly(c,[[-11,-22],[-5,-17],[-7,-2],[-2,9],[1,22],[-8,21],[-14,5],[-14,-11]],"#fff0cf","#995e53");
 poly(c,[[14,-19],[19,-15],[17,-5],[21,13],[14,19],[9,6],[10,-8]],"#ffe9c5","#9d634e");
 poly(c,[[-8,3],[5,6],[-5,14],[-12,11]],"#cc6533","#744b45");
 box(c,7,-15,13,14,"#183845",3);box(c,8,-14,11,12,"#fff7dc",2);box(c,13,-12,5,8,"#243643",1);box(c,13,-12,2,2,"#fff");
 box(c,23,2,6,3,"#613b3a",1);box(c,-17,-15,4,3,"#ffd18b");
 c.restore();
}
function heart(c,x,y,on){
 const color=on?"#f56b71":"#435464";
 poly(c,[[x,y+2],[x+4,y-3],[x+10,y-3],[x+14,y+1],[x+18,y-3],[x+24,y-3],[x+28,y+2],[x+28,y+9],[x+14,y+22],[x,y+9]],color,"#26374b");
 if(on)box(c,x+3,y+1,5,4,"#ffc3bb");
}
function draw(c,s){
 const w=s.w,cam=Math.max(0,s.pos-w*.23),swim=s.world==="ocean";
 c.save();
 if(swim){oceanSky(c,s,cam);reef(c,s,cam);}else{
  if(s.world==="snow")snowSky(c,s,cam);else jungleSky(c,s,cam);
  for(const p of s.land)if(p.end>=cam-30&&p.x<=cam+w+30)platform(c,p,cam,s.world,w);
 }
 for(const h of s.hazards)if(h.x>=cam-40&&h.x<=cam+w+40)danger(c,h,h.x-cam,swim?hazardY(s,h):h.y,s.elapsed);
 for(let i=0;i<s.coins.length;i++){const q=s.coins[i];if(!q.taken&&q.x>=cam-20&&q.x<=cam+w+20)coinArt(c,q.x-cam,q.y,s.elapsed,i);}
 if(Math.abs(s.end-cam-w/2)<w/2+80)gate(c,s.end-cam,swim?corridor(s,s.end).center:s.land.at(-1).y,swim);
 for(const p of s.particles){c.globalAlpha=clamp(p.life*2,0,1);oval(c,p.x-cam,p.y,2.2,2.2,p.color);}c.globalAlpha=1;
 const x=s.pos-cam;
 if(s.invulnerable>0&&Math.floor(s.invulnerable*10)%2)c.globalAlpha=.55;
 if(swim){fish(c,x,s.y,s.elapsed,s.vy);for(let i=0;i<5;i++){const q=mod(s.elapsed*1.5+i*.21,1);oval(c,x-28-q*44,s.y-q*22+Math.sin(i)*5,2+q*5,2+q*5,"#b6f4e633","#d6fff6aa");}}
 else{if(s.grounded)oval(c,x,s.y+1,24,5,"#122b3b55");if(s.world==="snow")fox(c,x,s.y,s.elapsed,!s.grounded);else explorer(c,x,s.y,s.elapsed,!s.grounded);}
 c.globalAlpha=1;
 const r=rng(703);
 for(let i=0;i<44;i++){const bx=r()*w,by=r()*H,sz=.6+r()*1.6,x=mod(bx+s.elapsed*(i%3+4)-cam*.13,w),y=mod(by+s.elapsed*(swim?-12:8+i%6),H);
  if(swim)oval(c,x,y,sz+1,sz+1,"#d6ffff14","#d4f6d879");else oval(c,x,y,sz,sz,s.world==="snow"?"#f9fdffad":"#f4e9a67d");
 }
 // Compact in-game HUD; all screen-space text remains readable against scenery.
 box(c,10,10,120,38,"#142638df",9,"#a7c3cd70");for(let i=0;i<3;i++)heart(c,18+i*35,20,i<s.lives);
 box(c,w-150,10,140,38,"#142638df",9,"#a7c3cd70");coinArt(c,w-131,29,0,0);text(c,w-113,34,String(s.coinsCollected).padStart(2,"0")+" COINS",15,"#ffe6a0");
 if(w>640){box(c,w/2-128,11,256,37,"#142638db",9,"#a7c3cd70");text(c,w/2,25,worlds[s.world].name.toUpperCase(),10,"#e9f3ee","center");box(c,w/2-105,32,210,5,"#ffffff24",3);box(c,w/2-105,32,210*clamp(s.pos/s.end,0,1),5,"#f9d777",3);}
 if(s.notice>0&&!s.over){box(c,w/2-125,65,250,28,"#18293cdb",7);text(c,w/2,83,s.message,12,"#fff1cb","center");}
 c.restore();
}
root.AbeAdventure=Object.freeze({create,step,pointer,jump,draw,world,worlds,corridor,hazardY});
})(typeof window!=="undefined"?window:globalThis);
