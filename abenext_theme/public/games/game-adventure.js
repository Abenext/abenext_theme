/* Abenext Adventure: original offline Snow Adventure artwork and side-scrolling physics.
 * All movement and collisions use logical coordinates. No remote assets or dependencies.
 */
(function(root){
"use strict";
const H=480,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const worlds={snow:{name:"Snow Adventure",hero:"Ember the fox"}};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function terrain(level){
 const r=rng(54871+level*137),land=[],coins=[],hazards=[];
 let end=0;
 const coin=(x,y)=>coins.push({x,y,taken:false});
  let x=0,y=350;const count=6+level;
  for(let i=0;i<count;i++){
   const gap=i===0?0:Math.round(60+level*3+r()*19);
   x+=gap;
   if(i)y=clamp(y+Math.round((r()-.5)*34),326,382);
   const width=i===0?390:Math.round(510+r()*74);
   land.push({x,y,width,end:x+width,index:i});
   const safe=i===0||i===count-1;
   for(let j=0;j<4;j++)coin(x+72+j*64,y-(j===1?63:32));
   if(!safe)hazards.push({x:x+204,y,type:"ice",phase:r()*TAU});
   if(i>0){const prev=land[i-1];for(let j=1;j<=3;j++){const t=j/4;coin(prev.end+gap*t,prev.y+(y-prev.y)*t-36-Math.sin(t*Math.PI)*46);}}
   x+=width;
  }
  end=land.at(-1).end-78;
 return {land,coins,hazards,end};
}
function create(level=1,w=960){
 level=clamp(Math.floor(Number(level)||1),1,10);w=clamp(Math.round(w)||960,600,1280);
 const map=terrain(level);
 return {...map,w,world:"snow",level,startLevel:level,score:0,lives:3,coinsCollected:0,pos:60,y:map.land[0].y,vy:0,elapsed:0,distance:0,grounded:true,coyote:.11,buffer:0,upHeld:false,checkpoint:{x:60,y:map.land[0].y,index:0},invulnerable:0,notice:2,message:"Jump across the cliffs",over:false,won:false,reason:"",jumpSerial:0,hitSerial:0,coinSerial:0,checkpointSerial:0,particles:[]};
}
const speed=s=>205+s.level*7;
function jump(s){if(!s.over)s.buffer=.15;}
function pointer(s,x,y,down){
 if(s.over)return;
 if(down)jump(s);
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
 s.pos=s.checkpoint.x;s.y=s.checkpoint.y;s.vy=0;s.buffer=0;s.grounded=true;s.coyote=.11;s.invulnerable=1.4;s.notice=2;s.message="Checkpoint · "+s.lives+" lives left";return true;
}
function collect(s){
 const py=s.y-23;
 for(const c of s.coins)if(!c.taken&&Math.abs(c.x-s.pos)<29&&Math.abs(c.y-py)<36){
  c.taken=true;s.coinsCollected++;s.coinSerial++;emit(s,c.x,c.y,"#ffdf79");
 }
 s.distance=Math.max(s.distance,s.pos-60);
 s.score=Math.floor(s.distance/8)+25*s.coinsCollected;
}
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
function step(s,dt,keys={}){
 if(s.over)return;
 dt=clamp(Number(dt)||0,0,.05);if(!dt)return;
 if(keys.up&&!s.upHeld)jump(s);s.upHeld=!!keys.up;
 const n=Math.ceil(dt*120),h=dt/n;
 for(let i=0;i<n&&!s.over;i++){
  s.elapsed+=h;s.invulnerable=Math.max(0,s.invulnerable-h);s.notice=Math.max(0,s.notice-h);
  landStep(s,h);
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
function lantern(c,x,y){
 glow(c,x,y-30,39,"#ffca6870");box(c,x-3,y-22,6,22,"#273448");box(c,x-13,y-43,26,25,"#354258",2);box(c,x-10,y-40,20,19,gradient(c,x,y-40,x,y-21,[[0,"#fff4b7"],[1,"#e99c48"]]));
 box(c,x-1,y-40,2,19,"#a86c39");poly(c,[[x-19,y-43],[x,y-58],[x+19,y-43]],"#21334b");poly(c,[[x-17,y-45],[x,y-58],[x+18,y-45],[x,y-50]],"#f3f8ff");
}
function platform(c,p,cam,viewWidth){
 const x=p.x-cam,y=p.y,w=p.width;
 if(x+w<0||x>viewWidth+100)return;
 const base="#2b3b63",dark="#182a50",mid="#596d91";
 poly(c,[[x,y],[x+w,y],[x+w-17,480],[x+14,480]],gradient(c,x,y,x+50,480,[[0,base],[1,dark]]));
 const r=rng(p.index*681+121);
 for(let j=0;j<Math.ceil(w/32);j++){
  const X=x+j*32,ww=Math.min(32,w-j*32),h=30+r()*100;
  poly(c,[[X,y+5],[X+ww,y+5],[X+ww*.68,y+h],[X+ww*.3,y+h+24]],j%3===0?mid:j%3===1?base:dark);
 }
 box(c,x,y-6,w,12,"#e6f5ff",4);
 box(c,x+2,y-6,w-4,4,"#fffdf8",2);
 for(let j=0;j<Math.floor(w/17);j++){const X=x+8+j*17;
  const h=7+r()*21;poly(c,[[X,y+6],[X+11,y+6],[X+6,y+h+7]],"#a8e2f0");
 }
 if(p.index%2===0)lantern(c,x+35,y-7);
}
function coinArt(c,x,y,t,i){
 const spin=.32+.68*Math.abs(Math.cos(t*5+i*.63)),r=10;
 glow(c,x,y,24,"#ffd16851");oval(c,x,y,r*spin,r+2,"#8d4f2d","#513934");
 oval(c,x-1,y-1,(r-1)*spin,r,"#f5b93a","#ffe293");oval(c,x-1,y-1,Math.max(1,5*spin),7,"#ffdf70");
 line(c,x-1,y-5,x-1,y+5,"#fff5bc",Math.max(1,2*spin));
}
function gate(c,x,y){
 const yy=y-45;
 glow(c,x,yy,67,"#ffe49769");c.save();c.lineWidth=11;c.strokeStyle="#263d50";
 c.beginPath();c.moveTo(x-24,yy+30);c.lineTo(x-24,yy-9);c.quadraticCurveTo(x,yy-52,x+24,yy-9);c.lineTo(x+24,yy+30);c.stroke();
 c.lineWidth=3;c.strokeStyle="#ffe09b";c.stroke();c.restore();
 oval(c,x,yy+3,18,27,gradient(c,x,yy-24,x,yy+26,[[0,"#ffe4a4"],[1,"#7ecdd0"]]));
 text(c,x,yy-43,"FINISH",10,"#fff7cb","center");
}
function danger(c,x,y){
 const base="#569dbb",top="#ddf6ff";
 oval(c,x,y+3,26,5,"#14273166");
 for(let i=-1;i<=1;i++){const X=x+i*12,hh=i===0?32:22;poly(c,[[X-9,y],[X+2,y-hh],[X+10,y]],base,"#263849");poly(c,[[X+2,y-hh],[X+10,y],[X+3,y-5]],top);}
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
function heart(c,x,y,on){
 const color=on?"#f56b71":"#435464";
 poly(c,[[x,y+2],[x+4,y-3],[x+10,y-3],[x+14,y+1],[x+18,y-3],[x+24,y-3],[x+28,y+2],[x+28,y+9],[x+14,y+22],[x,y+9]],color,"#26374b");
 if(on)box(c,x+3,y+1,5,4,"#ffc3bb");
}
function draw(c,s){
 const w=s.w,cam=Math.max(0,s.pos-w*.23);
 c.save();
 snowSky(c,s,cam);
 for(const p of s.land)if(p.end>=cam-30&&p.x<=cam+w+30)platform(c,p,cam,w);
 for(const h of s.hazards)if(h.x>=cam-40&&h.x<=cam+w+40)danger(c,h.x-cam,h.y);
 for(let i=0;i<s.coins.length;i++){const q=s.coins[i];if(!q.taken&&q.x>=cam-20&&q.x<=cam+w+20)coinArt(c,q.x-cam,q.y,s.elapsed,i);}
 if(Math.abs(s.end-cam-w/2)<w/2+80)gate(c,s.end-cam,s.land.at(-1).y);
 for(const p of s.particles){c.globalAlpha=clamp(p.life*2,0,1);oval(c,p.x-cam,p.y,2.2,2.2,p.color);}c.globalAlpha=1;
 const x=s.pos-cam;
 if(s.invulnerable>0&&Math.floor(s.invulnerable*10)%2)c.globalAlpha=.55;
 if(s.grounded)oval(c,x,s.y+1,24,5,"#122b3b55");fox(c,x,s.y,s.elapsed,!s.grounded);
 c.globalAlpha=1;
 const r=rng(703);
 for(let i=0;i<44;i++){const bx=r()*w,by=r()*H,sz=.6+r()*1.6,x=mod(bx+s.elapsed*(i%3+4)-cam*.13,w),y=mod(by+s.elapsed*(8+i%6),H);
  oval(c,x,y,sz,sz,"#f9fdffad");
 }
 // Compact in-game HUD; all screen-space text remains readable against scenery.
 box(c,10,10,120,38,"#142638df",9,"#a7c3cd70");for(let i=0;i<3;i++)heart(c,18+i*35,20,i<s.lives);
 box(c,w-150,10,140,38,"#142638df",9,"#a7c3cd70");coinArt(c,w-131,29,0,0);text(c,w-113,34,String(s.coinsCollected).padStart(2,"0")+" COINS",15,"#ffe6a0");
 if(w>640){box(c,w/2-128,11,256,37,"#142638db",9,"#a7c3cd70");text(c,w/2,25,worlds[s.world].name.toUpperCase(),10,"#e9f3ee","center");box(c,w/2-105,32,210,5,"#ffffff24",3);box(c,w/2-105,32,210*clamp(s.pos/s.end,0,1),5,"#f9d777",3);}
 if(s.notice>0&&!s.over){box(c,w/2-125,65,250,28,"#18293cdb",7);text(c,w/2,83,s.message,12,"#fff1cb","center");}
 c.restore();
}
root.AbeAdventure=Object.freeze({create,step,pointer,jump,draw,worlds});
})(typeof window!=="undefined"?window:globalThis);
