/* Abenext 8 Ball Pool. Original vector art; fixed-step physics, no remote assets.
 * Casual rules: automatic cue-ball placement after fouls; no tournament break rules.
 * Server mirrors the physics and determines online outcomes independently.
 */
(function(root){
"use strict";
const W=720,H=480,R=10,X0=48,X1=672,Y0=84,Y1=396,DT=1/120,MAX=1600,PI=Math.PI,TAU=PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pockets=[[X0,Y0],[360,Y0],[X1,Y0],[X0,Y1],[360,Y1],[X1,Y1]];
const group=n=>n===8?"eight":n===0?"cue":n<8?"solid":"stripe";
const rack=[1,9,2,10,8,3,4,11,5,12,13,6,14,7,15];
const copy=b=>JSON.parse(JSON.stringify(b));
function initial(){
 const balls=[{n:0,x:178,y:240,vx:0,vy:0,out:false}];let k=0;
 for(let row=0;row<5;row++)for(let i=0;i<=row;i++)balls.push({n:rack[k++],x:465+row*18.5,y:240+(i-row/2)*21.2,vx:0,vy:0,out:false});
 return {balls,turn:1,groups:[null,null],winner:null,shots:0,fouls:[0,0],message:"Break — aim at the rack",last_shot:null,potted:[],reason:""};
}
function remaining(b,seat){const g=b.groups[seat-1];return g?b.balls.filter(p=>!p.out&&group(p.n)===g).length:7;}
function points(b,seat){return (b.groups[seat-1]?7-remaining(b,seat):0)*100+(b.winner===seat?500:0);}
function targetOK(b,n,seat=b.turn){const g=b.groups[seat-1];return n>0&&(g?(remaining(b,seat)===0?n===8:group(n)===g):n!==8);}
function ball(b,n){return b.balls.find(p=>p.n===n);}
function place(b,n,preferX,preferY){
 const p=ball(b,n),free=(x,y)=>pockets.every(([a,z])=>Math.hypot(x-a,y-z)>R*2.5)&&b.balls.every(q=>q===p||q.out||Math.hypot(x-q.x,y-q.y)>2*R+1);
 let x=preferX,y=preferY;
 if(!free(x,y)){
  let found=false;
  for(let a=X0+30;a<X1-20&&!found;a+=23)for(let z=Y0+30;z<Y1-20;z+=23)if(free(a,z)){x=a;y=z;found=true;break;}
 }
 Object.assign(p,{x,y,vx:0,vy:0,out:false});
}
function validShot(action){
 return action?.type==="shot"&&Number.isInteger(action.angle)&&action.angle>=0&&action.angle<3600&&Number.isInteger(action.power)&&action.power>=10&&action.power<=100;
}
function begin(b,action){
 if(b.winner!==null||!validShot(action))return null;
 const cue=ball(b,0);if(cue.out)return null;
 const a=action.angle*PI/1800,v=action.power*10.5;
 cue.vx=Math.cos(a)*v;cue.vy=Math.sin(a)*v;
 return {seat:b.turn,before:remaining(b,b.turn),open:!b.groups[b.turn-1],first:null,pots:[],rail:false,ticks:0,quiet:0,angle:action.angle,power:action.power,hits:0,rails:0};
}
function pocketed(p){return pockets.some(([x,y])=>Math.hypot(p.x-x,p.y-y)<19);}
function sink(p,s){p.out=true;p.vx=p.vy=0;s.pots.push(p.n);}
function physics(b,s){
 s.ticks++;
 for(const p of b.balls)if(!p.out){
  p.x+=p.vx*DT;p.y+=p.vy*DT;
  if(pocketed(p)){sink(p,s);continue;}
  let wall=false;
  if(p.x<X0+R){p.x=X0+R;if(p.vx<0){p.vx=-p.vx*.87;wall=true;}}
  if(p.x>X1-R){p.x=X1-R;if(p.vx>0){p.vx=-p.vx*.87;wall=true;}}
  if(p.y<Y0+R){p.y=Y0+R;if(p.vy<0){p.vy=-p.vy*.87;wall=true;}}
  if(p.y>Y1-R){p.y=Y1-R;if(p.vy>0){p.vy=-p.vy*.87;wall=true;}}
  if(wall){s.rails++;if(s.first!==null)s.rail=true;}
 }
 for(let i=0;i<b.balls.length;i++){const a=b.balls[i];if(a.out)continue;
  for(let j=i+1;j<b.balls.length;j++){const q=b.balls[j];if(q.out)continue;
   let dx=q.x-a.x,dy=q.y-a.y,d=Math.hypot(dx,dy);
   if(d>=2*R)continue;
   if(d<1e-8){dx=1;dy=0;d=1;}
   const nx=dx/d,ny=dy/d,sep=(2*R-d+.001)/2;
   a.x-=nx*sep;a.y-=ny*sep;q.x+=nx*sep;q.y+=ny*sep;
   const rel=(a.vx-q.vx)*nx+(a.vy-q.vy)*ny;
   if(rel>0){const impulse=rel*.97;a.vx-=nx*impulse;a.vy-=ny*impulse;q.vx+=nx*impulse;q.vy+=ny*impulse;
    if(s.first===null&&(a.n===0||q.n===0))s.first=a.n===0?q.n:a.n;
    if(rel>20)s.hits++;
   }
  }
 }
 let moving=false;
 for(const p of b.balls)if(!p.out){
  if(pocketed(p)){sink(p,s);continue;}
  p.x=clamp(p.x,X0+R,X1-R);p.y=clamp(p.y,Y0+R,Y1-R);
  const speed=Math.hypot(p.vx,p.vy),v=Math.max(0,speed-1.25),factor=speed>0?v/speed:0;
  p.vx*=factor;p.vy*=factor;
  if(v<4){p.vx=p.vy=0;}else moving=true;
 }
 s.quiet=moving?0:s.quiet+1;
 return s.quiet>=10||s.ticks>=MAX;
}
function settle(b,s){
 const seat=s.seat,other=3-seat,first=s.first,own=b.groups[seat-1],scratch=s.pots.includes(0),eight=s.pots.includes(8),breaking=b.shots===0;
 const wrong=first===null||(s.open?first===8:s.before===0?first!==8:group(first)!==own);
 const foul=scratch||wrong||(!s.rail&&!s.pots.some(n=>n!==0));
 for(const p of b.balls){p.vx=p.vy=0;}
 b.shots++;b.potted=s.pots.slice();b.last_shot={type:"shot",angle:s.angle,power:s.power};b.reason="";
 if(eight&&breaking){place(b,8,465,240);}
 else if(eight){b.winner=!foul&&!s.open&&s.before===0?seat:other;b.reason=b.winner===seat?"Legal eight ball":"Early or fouled eight ball";b.message=b.reason;return;}
 if(!foul&&s.open&&!breaking){
  const firstPot=s.pots.find(n=>n>0&&n!==8);
  if(firstPot!==undefined){const g=group(firstPot);b.groups[seat-1]=g;b.groups[other-1]=g==="solid"?"stripe":"solid";}
 }
 const assigned=b.groups[seat-1],keep=!foul&&s.pots.some(n=>n>0&&n!==8&&(!assigned||group(n)===assigned));
 if(foul){b.fouls[seat-1]++;place(b,0,178,240);b.turn=other;b.message=scratch?"Scratch — cue ball replaced":wrong?"Foul — wrong or no first contact":"Foul — no cushion or pocket";}
 else {b.turn=keep?seat:other;b.message=keep?"Ball pocketed — shoot again":eight&&breaking?"Eight respotted after break":"Turn changed";}
 if(b.shots>=180){b.winner=0;b.reason="Casual shot limit";b.message=b.reason;}
}
function simulate(b,action){
 const s=begin(b,action);if(!s)return false;
 while(!physics(b,s)){}settle(b,s);return true;
}
function create(level=1){return {w:W,level:clamp(Math.floor(Number(level)||1),1,10),game:initial(),angle:0,power:72,shot:null,wait:.8,score:0,over:false,won:false,draw:false,hitSerial:0,potSerial:0,shotSerial:0};}
function aimAngle(b,x,y){const p=ball(b,0);if(!p||!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x-p.x,y-p.y)<5)return null;return (Math.round(Math.atan2(y-p.y,x-p.x)*1800/PI)+3600)%3600;}
function aim(s,x,y){if(s.shot||s.game.turn!==1||s.over)return;const a=aimAngle(s.game,x,y);if(a!==null)s.angle=a;}
function shoot(s,angle=s.angle,power=s.power){
 if(s.shot||s.over||s.game.turn!==1)return false;
 const a={type:"shot",angle,power},shot=begin(s.game,a);if(!shot)return false;
 s.shot=shot;s.shotSerial++;return true;
}
function clearPath(b,x,y,xx,yy,skip){
 const dx=xx-x,dy=yy-y,n=dx*dx+dy*dy;if(n<1)return false;
 return b.balls.every(p=>{if(p.out||skip.includes(p.n))return true;const t=clamp(((p.x-x)*dx+(p.y-y)*dy)/n,0,1);return Math.hypot(p.x-x-t*dx,p.y-y-t*dy)>2*R+.6;});
}
function chooseShot(b,level=1,random=Math.random){
 const cue=ball(b,0),targets=b.balls.filter(p=>!p.out&&targetOK(b,p.n)),plans=[];
 for(const p of targets)for(const [x,y] of pockets){
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<1)continue;
  const gx=p.x-dx/d*2*R,gy=p.y-dy/d*2*R,dist=Math.hypot(gx-cue.x,gy-cue.y);
  if(gx<X0+R||gx>X1-R||gy<Y0+R||gy>Y1-R||dist<2)continue;
  const align=((gx-cue.x)*dx+(gy-cue.y)*dy)/(dist*d);
  if(align<.22||!clearPath(b,cue.x,cue.y,gx,gy,[0,p.n])||!clearPath(b,p.x,p.y,x,y,[0,p.n]))continue;
  plans.push({x:gx,y:gy,rank:dist+d+(1-align)*220,power:clamp(Math.round(Math.sqrt(300*(dist+d/Math.max(.35,align)))/10.5+16),38,100)});
 }
 plans.sort((a,b)=>a.rank-b.rank);
 let plan=plans[0];
 if(!plan){
  const sorted=targets.slice().sort((a,b)=>Math.hypot(a.x-cue.x,a.y-cue.y)-Math.hypot(b.x-cue.x,b.y-cue.y));
  const p=sorted.find(p=>clearPath(b,cue.x,cue.y,p.x,p.y,[0,p.n]))||sorted[0]||b.balls.find(p=>!p.out&&p.n>0);
  plan=p?{x:p.x,y:p.y,power:70}:{x:cue.x+1,y:cue.y,power:50};
 }
 const angle=aimAngle(b,plan.x,plan.y)??0,error=Math.round((random()-.5)*(11-level)*4);
 return {type:"shot",angle:(angle+error+3600)%3600,power:plan.power};
}
function step(s,dt,random=Math.random){
 if(s.over)return;
 if(s.shot){
  s.acc=(s.acc||0)+clamp(dt,0,.05);
  while(s.acc>=DT&&s.shot){s.acc-=DT;const a=s.shot,h=a.hits,p=a.pots.length;
   const done=physics(s.game,a);s.hitSerial+=a.hits-h;s.potSerial+=a.pots.length-p;
   if(done){settle(s.game,a);s.shot=null;s.wait=.85;s.acc=0;s.score=points(s.game,1);if(s.game.winner!==null){s.over=true;s.won=s.game.winner===1;s.draw=s.game.winner===0;}}
  }
 }else if(s.game.turn===2){
  s.wait-=dt;if(s.wait<=0){const a=chooseShot(s.game,s.level,random);s.angle=a.angle;s.shot=begin(s.game,a);s.shotSerial++;}
 }
}
const colors=["#f9f6eb","#e6ad28","#275aca","#cd343a","#7543a0","#ec782c","#218450","#843832","#22242c"];
function rect(c,x,y,w,h,r,col,stroke){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function ellipse(c,x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill();}
function line(c,x,y,xx,yy,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function grad(c,x,y,xx,yy,stops){const g=c.createLinearGradient(x,y,xx,yy);for(const [p,v] of stops)g.addColorStop(p,v);return g;}
function txt(c,t,x,y,size=12,col="#fff",align="left"){c.save();c.fillStyle=col;c.font="700 "+size+"px system-ui,sans-serif";c.textAlign=align;c.textBaseline="middle";c.fillText(t,x,y);c.restore();}
function ballArt(c,p){
 const {x,y,n}=p,base=colors[n>8?n-8:n];
 ellipse(c,x+2,y+4,R+2,R,"#0005");
 const g=c.createRadialGradient(x-3,y-4,1,x,y,R);g.addColorStop(0,"#ffffff");g.addColorStop(.19,n>8?"#fff4df":base);g.addColorStop(.70,n>8?"#e9e6dc":base);g.addColorStop(1,"#111b26");
 ellipse(c,x,y,R,R,g);
 if(n>8){c.save();c.beginPath();c.arc(x,y,R-.6,0,TAU);c.clip();rect(c,x-R,y-5.9,R*2,11.8,1,grad(c,x,y-6,x,y+6,[[0,base],[.5,base],[1,"#34404a"]]));c.restore();}
 if(n){ellipse(c,x,y,4.8,4.8,"#fff9eb");txt(c,String(n),x,y+.25,n>9?6.7:8,"#192029","center");}
 ellipse(c,x-3.5,y-5,2.8,1.6,"#ffffffc0");
}
// Cosmetic cue selection is independent of table style and shot physics.
const cueStyles=Object.freeze({
 classic:{name:"Classic Maple",wood:["#fff1cb","#d6aa6d","#78502b"],grip:["#795030","#352017","#1a1110"],ring:"#e9c78c",inlay:"#5d3424"},
 ebony:{name:"Ebony Gold",wood:["#f6dab1","#bd945c","#745034"],grip:["#55535b","#222126","#080a10"],ring:"#f5ca64",inlay:"#d9b265"},
 carbon:{name:"Carbon Blue",wood:["#8396ad","#43546a","#192632"],grip:["#3c5367","#182b3c","#0a141d"],ring:"#84e3fb",inlay:"#3badd5"},
 royal:{name:"Royal Rosewood",wood:["#ffe5c3","#d69a69","#854837"],grip:["#aa6558","#682c38","#371723"],ring:"#f4d7b8",inlay:"#e9a47e"}
});
function normalCue(id){return typeof id==="string"&&Object.hasOwn(cueStyles,id)?id:"classic";}
function cueKey(owner){return "abe-game-zone:pool-cue:v1:"+(/^[a-f0-9]{64}$/.test(owner||"")?owner:"guest");}
const cueMemory=new Map();
function cuePreference(owner){const key=cueKey(owner);try{const stored=root.localStorage.getItem(key);if(stored!==null)return normalCue(stored);}catch(_){}return cueMemory.get(key)||"classic";}
function saveCue(owner,id){id=normalCue(id);const key=cueKey(owner);cueMemory.set(key,id);try{root.localStorage.setItem(key,id);}catch(_){}return id;}
function cueShape(c,x0,y0,x1,y1,fill,stroke){
 c.beginPath();c.moveTo(x0,-y0);c.lineTo(x1,-y1);c.lineTo(x1,y1);c.lineTo(x0,y0);c.closePath();
 c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.6;c.stroke();}
}
function cueArt(c,cue,angle,power,style){
 const t=cueStyles[normalCue(style)],dx=Math.cos(angle),dy=Math.sin(angle),back=R+7+(power||60)*.14;
 // Fit the butt within the canvas whenever possible. At tight cushions a clipped
 // cue is preferable to changing its direction or the actual shot.
 const edge=Math.min(dx>0?(cue.x-5)/dx:dx<0?(W-5-cue.x)/-dx:Infinity,dy>0?(cue.y-5)/dy:dy<0?(H-5-cue.y)/-dy:Infinity);
 const len=clamp(edge-back,82,194),left=-back-len,right=-back,join=left+len*.43;
 c.save();c.translate(cue.x,cue.y);c.rotate(angle);
 c.save();c.translate(1,3);c.globalAlpha=.26;cueShape(c,left,6,right,3,"#050910");c.restore();
 cueShape(c,left,5.5,join,4.5,grad(c,0,-6,0,6,[[0,t.grip[0]],[.40,t.grip[1]],[1,t.grip[2]]]),"#151921");
 cueShape(c,join,4.5,right-9,2.8,grad(c,0,-5,0,5,[[0,t.wood[0]],[.38,t.wood[1]],[1,t.wood[2]]]),"#45342c");
 // Engraved grip, decorative inlays and polished metal joint.
 for(let i=0;i<7;i++){const x=left+9+i*(join-left-17)/7;line(c,x,-3.4,x+3,3.4,"#ffffff19",.7);}
 c.beginPath();c.moveTo(join-24,0);c.lineTo(join-9,-3);c.lineTo(join-3,0);c.lineTo(join-9,3);c.closePath();c.fillStyle=t.inlay;c.fill();
 for(const x of [left+3,left+7,join-3,join+1,join+4])rect(c,x,-4.4,1.4,8.8,.5,t.ring);
 rect(c,left-2,-5.3,5,10.6,2,"#111820");
 line(c,join+7,-2.8,right-13,-1.8,"#fff5dca0",.8);
 rect(c,right-9,-3,7,6,1,grad(c,0,-3,0,3,[[0,"#ffffff"],[1,"#b0b8be"]]));
 rect(c,right-2,-2.9,3.5,5.8,1,grad(c,0,-3,0,3,[[0,"#9ee4f4"],[1,"#245d8b"]]));
 c.restore();
}
function draw(c,b,skin="classic",view={}){
 const felt=skin==="blue"?"#245a86":skin==="burgundy"?"#853d50":"#197151",light=skin==="blue"?"#397eab":skin==="burgundy"?"#a35966":"#348b63";
 rect(c,0,0,W,H,0,grad(c,0,0,0,H,[[0,"#202c3a"],[1,"#0e1723"]]));
 rect(c,15,50,690,380,25,"#080e16");
 rect(c,20,55,680,370,22,grad(c,20,55,680,425,[[0,"#6a422b"],[.18,"#b58b59"],[.5,"#4c3023"],[.75,"#9b7048"],[1,"#3b261b"]]),"#dac29b");
 for(let i=0;i<9;i++){const y=62+i*2;line(c,48,y,672,y,"#e4c39122");line(c,48,480-y,672,480-y,"#11111125");}
 rect(c,35,70,650,340,13,"#173a37","#b6a27e");
 rect(c,X0,Y0,X1-X0,Y1-Y0,7,grad(c,X0,Y0,X1,Y1,[[0,light],[.45,felt],[1,felt]]));
 for(let y=Y0+4;y<Y1;y+=5)line(c,X0+5,y,X1-5,y,"#ffffff05");
 for(let i=1;i<8;i++){const x=X0+i*(X1-X0)/8;if(i!==4){ellipse(c,x,68,3.2,2.2,"#f2dfb2");ellipse(c,x,412,3.2,2.2,"#f2dfb2");}}
 for(let i=1;i<4;i++){const y=Y0+i*(Y1-Y0)/4;ellipse(c,34,y,2.1,3.2,"#f2dfb2");ellipse(c,686,y,2.1,3.2,"#f2dfb2");}
 line(c,178,Y0+13,178,Y1-13,"#e9f5ee31");
 ellipse(c,178,240,2,2,"#f4f4df90");ellipse(c,465,240,2,2,"#f4f4df90");
 for(const [x,y] of pockets){ellipse(c,x,y,22,22,"#171a1b");ellipse(c,x,y,18,18,"#04080b");ellipse(c,x,y+5,11,8,"#17252b");}
 const cue=ball(b,0);
 if(view.aim!==null&&view.aim!==undefined&&cue&&!cue.out&&b.winner===null&&!view.moving){
  const a=view.aim*PI/1800,dx=Math.cos(a),dy=Math.sin(a);let len=650,hit=null;
  for(const p of b.balls)if(!p.out&&p.n!==0){
   const x=p.x-cue.x,y=p.y-cue.y,t=x*dx+y*dy,d2=x*x+y*y-t*t;
   if(t>0&&d2<4*R*R){const d=t-Math.sqrt(Math.max(0,4*R*R-d2));if(d>=0&&d<len){len=d;hit=p;}}
  }
  const rail=Math.min(dx>0?(X1-R-cue.x)/dx:dx<0?(X0+R-cue.x)/dx:Infinity,dy>0?(Y1-R-cue.y)/dy:dy<0?(Y0+R-cue.y)/dy:Infinity);
  len=Math.min(len,rail);if(rail<len+.001)hit=null;
  c.save();c.setLineDash?.([4,6]);line(c,cue.x+dx*R,cue.y+dy*R,cue.x+dx*len,cue.y+dy*len,"#ffffffdf",1.8);c.restore();
  if(hit){const x=cue.x+dx*len,y=cue.y+dy*len,d=Math.hypot(hit.x-x,hit.y-y)||1;c.save();c.strokeStyle="#ffffffb0";c.lineWidth=1;c.beginPath();c.arc(x,y,R,0,TAU);c.stroke();c.setLineDash?.([3,5]);line(c,hit.x,hit.y,hit.x+(hit.x-x)/d*50,hit.y+(hit.y-y)/d*50,"#fff9",1.2);c.restore();}
  cueArt(c,cue,a,view.power,view.cueStyle);
 }
 for(const p of b.balls)if(!p.out)ballArt(c,p);
 const seat=view.seat||1,n1=seat===1?"YOU":"OPPONENT",n2=seat===2?"YOU":view.online?"OPPONENT":"COMPUTER",active=view.active!==false&&b.winner===null;
 for(const [i,x,name] of [[1,20,n1],[2,460,n2]]){
  const on=active&&b.turn===i;
  rect(c,x,8,240,34,9,on?(i===1?"#205c99":"#a44955"):"#263342",on?"#d4e5f7":"#566474");
  txt(c,name,x+10,19,11);txt(c,(b.groups[i-1]||"Open table").toUpperCase()+" · "+remaining(b,i)+" LEFT",x+10,32,10,"#e0e6eb");
  if(on)txt(c,"TURN",x+230,25,11,"#ffe4a6","right");
 }
 txt(c,"8 BALL POOL",360,25,15,"#e6c895","center");
 txt(c,view.moving?"Balls rolling…":b.message||"Aim your cue",360,451,13,"#e8e0cd","center");
}
root.AbePool=Object.freeze({initial,create,begin,physics,settle,simulate,step,aim,aimAngle,shoot,chooseShot,draw,remaining,points,validShot,copy,cueStyles,normalCue,cuePreference,saveCue});
})(typeof window!=="undefined"?window:globalThis);
