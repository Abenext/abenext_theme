/* Arcade v9. Original game mechanics and procedural artwork, with embedded Kenney CC0 PNG sprites. */
(function(root){
"use strict";
const G=root.AbeGraphicGames||{},H=480,PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(r,n)=>Math.min(n-1,Math.floor(r()*n));
const width=w=>clamp(Math.round(Number(w)||720),360,1600);
const COLORS=["#e82e50","#35a34d","#2e70df","#f1b626","#b44ed0","#26c5ce","#f4792d"];
function seeded(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function ellipse(c,x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);c.fill();}
function line(c,x,y,xx,yy,color,lw=1){c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();}
function poly(c,pts,fill,stroke){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function rect(c,x,y,w,h,r,fill,stroke){if(w<=0||h<=0)return;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function grad(c,x,y,xx,yy,stops){const g=c.createLinearGradient(x,y,xx,yy);for(const [p,col] of stops)g.addColorStop(p,col);return g;}
function radial(c,x,y,r,stops){const g=c.createRadialGradient(x,y,0,x,y,r);for(const [p,col] of stops)g.addColorStop(p,col);return g;}
function bg(c,w,a,b){c.fillStyle=grad(c,0,0,w,H,[[0,a],[1,b]]);c.fillRect(0,0,w,H);}
function glow(c,x,y,r,color){c.fillStyle=radial(c,x,y,r,[[0,color],[1,"#00000000"]]);c.fillRect(x-r,y-r,r*2,r*2);}
function text(c,x,y,s,size=13,color="#fff",align="left",weight=700){c.save();c.font=weight+" "+size+"px system-ui,sans-serif";c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);c.restore();}
function ball(c,x,y,r,color){ellipse(c,x+1,y+2,r,r,"#14213d44");const g=c.createRadialGradient(x-r*.32,y-r*.43,.1,x,y,r);g.addColorStop(0,"#fffef4");g.addColorStop(.18,color);g.addColorStop(.54,color);g.addColorStop(.86,"#26365e");g.addColorStop(1,color);ellipse(c,x,y,r,r,g);ellipse(c,x-r*.31,y-r*.42,r*.27,r*.13,"#ffffffbd");}
const baked=new Map();
function surface(c,id,w,paint){let a=baked.get(id+":"+w);if(!a){try{a=typeof root.OffscreenCanvas==="function"?new root.OffscreenCanvas(w,H):root.document?.createElement("canvas");if(a){a.width=w;a.height=H;paint(a.getContext("2d"));if(baked.size>11)baked.delete(baked.keys().next().value);baked.set(id+":"+w,a);}}catch(_){a=null;}}if(a)c.drawImage(a,0,0,w,H);else paint(c);}
const SPRITES={"player":"data:image/png;base64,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","enemy1":"data:image/png;base64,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","enemy2":"data:image/png;base64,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","car1":"data:image/png;base64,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","car2":"data:image/png;base64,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"};
const images={};
if(typeof root.Image==="function")for(const [id,uri] of Object.entries(SPRITES)){const im=new root.Image();images[id]=im;im.onload=()=>{try{root.dispatchEvent(new Event("abe-arcade-art-ready"));}catch(_){}};im.src=uri;}
function sprite(c,id,x,y,w,h,angle=0){const im=images[id];if(!im?.complete||!im.naturalWidth)return false;c.save();c.translate(x,y);c.rotate(angle);const k=Math.min(w/im.naturalWidth,h/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;c.drawImage(im,-dw/2,-dh/2,dw,dh);c.restore();return true;}
function burst(s,x,y,color,n=12,r=Math.random){for(let i=0;i<n;i++){const a=r()*TAU,v=25+r()*155;s.sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.3+r()*.55,color,size:1+r()*3});}if(s.sparks.length>650)s.sparks.splice(0,s.sparks.length-650);}
function particles(s,dt,gravity=0){for(const p of s.sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=gravity*dt;}s.sparks=s.sparks.filter(p=>p.life>0);}
function paintParticles(c,s){for(const p of s.sparks){c.globalAlpha=clamp(p.life*2.6,0,1);ellipse(c,p.x,p.y,p.size||2,(p.size||2)*.7,p.color);}c.globalAlpha=1;}

// AIR HOCKEY: horizontally oriented table, mouse/keyboard, first to five.
const HR=23,PR=11,HALFGOAL=62;
function hockey(level=1,w=720){
 w=width(w);return {w,level:clamp(level,1,10),score:0,player:{x:w*.24,y:240,vx:0,vy:0},cpu:{x:w*.76,y:240,vx:0,vy:0},puck:{x:w/2,y:240,vx:-220,vy:55},playerGoals:0,cpuGoals:0,serve:.9,elapsed:0,over:false,won:false,sparks:[],message:"GET READY",cpuMode:"Ready",plan:null,slow:0,lastHit:"",hitSerial:0,wallSerial:0,goalSerial:0,rally:0,trail:[],anchorX:w/2,anchorY:240,anchorTime:0,lastImpact:0};
}
const hockeyMargin=27;
function hockeyReflect(y){
 const lo=hockeyMargin+PR,span=H-2*lo,t=((y-lo)%(2*span)+2*span)%(2*span);
 return lo+(t>span?2*span-t:t);
}
// A committed approach and strike, rather than continuously oscillating around the puck.
function hockeyDecision(s,dt){
 const {w,level,puck:b,cpu:a,player:p}=s,lo=w/2+HR,hi=w-hockeyMargin-HR,low=hockeyMargin+HR,high=H-low;
 const speed=(205+level*29)*Math.min(1.45,Math.max(1,w/720));
 const puckSpeed=Math.hypot(b.vx,b.vy),near=b.x>=w/2-5;
 const guardX=clamp(w*.83,lo,hi);
 const limit=(x,y,v,mode)=>{s.cpuMode=mode;return {x:clamp(x,lo,hi),y:clamp(y,low,high),speed:v};};
 if(s.serve>0){s.plan=null;return limit(w*.76,240,speed*.8,"Ready");}
 if(s.plan?.stage==="strike"){
  s.plan.time-=dt;
  if(s.plan.time>0)return limit(s.plan.x,s.plan.y,speed*1.12,"Striking");
  s.plan=null;
 }
 // When the puck is leaving our half, return to a calm defensive position.
 // For a threatening shot, predict where it will reach the defending line.
 if(!near||(b.vx<-170&&b.x<w*.73)){
  s.plan=null;
  const t=b.vx>80?clamp((guardX-b.x)/b.vx,0,1.2):0;
  const accuracy=.60+level*.04;
  const y=b.vx>80?240+(hockeyReflect(b.y+b.vy*t)-240)*accuracy:240;
  return limit(guardX,clamp(y,106,374),speed*.82,b.vx>80?"Defending":"Recovering");
 }
 // Intercept a fast incoming puck when it is already close to the goal.
 if(b.vx>260&&b.x>w*.64&&a.x>=b.x-8&&b.x<hi-8){
  s.plan=null;
  const x=Math.min(hi,Math.max(b.x+HR+PR+5,guardX)),t=clamp((x-b.x)/b.vx,0,.55);
  return limit(x,240+(hockeyReflect(b.y+b.vy*t)-240)*(.60+level*.04),speed,"Defending");
 }
 // If the setup is obstructed (especially on a narrow screen), clear a slow puck
 // with a real mallet collision instead of getting stuck seeking the ideal angle.
 if(puckSpeed<65&&s.slow>.85){s.plan=null;return limit(b.x,b.y,speed,"Clearing puck");}
 // Choose an open side of the opposing goal. Keep the choice stable throughout the shot.
 if(!s.plan){
  const gap=HALFGOAL-PR-7,goalY=240+(p.y<240?1:-1)*gap*(.65+level*.025);
  s.plan={stage:"approach",goalY,side:b.y<240?1:-1,time:0};
 }
 const plan=s.plan,t=clamp(Math.hypot(a.x-b.x,a.y-b.y)/Math.max(speed+puckSpeed*.45,1)*.55,0,.30);
 const px=clamp(b.x+b.vx*t,hockeyMargin+PR,w-hockeyMargin-PR),py=hockeyReflect(b.y+b.vy*t);
 let nx=px-hockeyMargin,ny=py-plan.goalY,d=Math.hypot(nx,ny)||1;nx/=d;ny/=d;
 // The rear rail limits space behind the puck. Approach from above/below instead,
 // so the real wall bounce can send it back into play.
 if(px+nx*(HR+PR+10)>hi){
  nx=.28;ny=plan.side*Math.sqrt(1-nx*nx);
 }
 const space=HR+PR+10;
 let bx=clamp(px+nx*space,lo,hi),by=clamp(py+ny*space,low,high);
 const ax=a.x-px,ay=a.y-py,dist=Math.hypot(ax,ay),behind=ax*nx+ay*ny;
 if(dist<space+13&&behind>Math.min(19,Math.hypot(bx-px,by-py)*.55)&&Math.hypot(a.x-bx,a.y-by)<29){
  // Follow through beyond the puck, allowing the normal collision impulse to make the shot.
  plan.stage="strike";plan.time=.30;
  plan.x=px-nx*45;plan.y=py-ny*45;
  return limit(plan.x,plan.y,speed*1.12,"Striking");
 }
 // If the puck lies between the mallet and the setup point, go around it.
 const dx=bx-a.x,dy=by-a.y,len=dx*dx+dy*dy;
 const u=len?clamp(((px-a.x)*dx+(py-a.y)*dy)/len,0,1):0;
 if(behind<12&&Math.hypot(a.x+u*dx-px,a.y+u*dy-py)<HR+PR+6){
  const side=plan.side;
  bx=clamp(Math.max(bx,px+space+9),lo,hi);by=clamp(py+side*(space+12),low,high);
 }
 return limit(bx,by,speed*.92,"Lining up shot");
}
function hockeyServe(s,direction,r,message){
 const w=s.w;
 s.player.x=w*.24;s.player.y=240;s.player.vx=s.player.vy=0;
 s.cpu.x=w*.76;s.cpu.y=240;s.cpu.vx=s.cpu.vy=0;
 s.puck={x:w/2,y:240,vx:direction*(225+s.level*13)*Math.min(1.25,Math.max(1,w/720)),vy:(r()-.5)*100};
 s.serve=.95;s.slow=0;s.plan=null;s.trail=[];s.lastHit="";s.anchorX=w/2;s.anchorY=240;s.anchorTime=0;s.message=message;s.cpuMode="Ready";
}
function hockeyStep(s,dt,keys={},r=Math.random){
 if(s.over)return;
 dt=clamp(dt,0,.05);if(!dt)return;
 s.elapsed+=dt;particles(s,dt);
 const w=s.w,p=s.player,a=s.cpu,b=s.puck,margin=hockeyMargin;
 const dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.down?1:0)-(keys.up?1:0);
 const target=keys.target||{x:p.x+dx*510*dt,y:p.y+dy*510*dt};
 const ai=hockeyDecision(s,dt);
 const steps=Math.max(1,Math.ceil(dt*240)),h=dt/steps;
 function move(q,x,y,speed,l,hi){
  const ox=q.x,oy=q.y,dx=clamp(x,l,hi)-ox,dy=clamp(y,margin+HR,H-margin-HR)-oy,d=Math.hypot(dx,dy)||1,k=Math.min(1,speed*h/d);
  q.x+=dx*k;q.y+=dy*k;q.vx=(q.x-ox)/h;q.vy=(q.y-oy)/h;
 }
 function hit(q,who){
  let x=b.x-q.x,y=b.y-q.y,d=Math.hypot(x,y);
  if(d>=HR+PR)return;
  if(d<.001){x=who==="cpu"?-1:1;y=0;d=1;}
  const nx=x/d,ny=y/d;
  b.x=q.x+nx*(HR+PR+.3);b.y=q.y+ny*(HR+PR+.3);
  const rel=(b.vx-q.vx)*nx+(b.vy-q.vy)*ny;
  if(rel< -1){
   const impulse=-1.92*rel;b.vx+=nx*impulse;b.vy+=ny*impulse;
   const len=Math.hypot(b.vx,b.vy),cap=1050*Math.min(1.15,Math.max(1,w/720));if(len>cap){b.vx*=cap/len;b.vy*=cap/len;}
   if(impulse>45){
    if(s.elapsed-s.lastImpact>.08||s.lastHit!==who){s.hitSerial++;s.lastHit=who;s.lastImpact=s.elapsed;burst(s,b.x,b.y,who==="cpu"?"#ff91b8":"#81edff",7,r);}
    if(who==="cpu")s.plan=null;
   }
  }
 }
 const wall=()=>{if(s.elapsed-(s.lastWall||0)>.06){s.wallSerial++;s.lastWall=s.elapsed;}};
 for(let j=0;j<steps;j++){
  move(p,target.x,target.y,780*Math.min(1.25,Math.max(1,w/720)),margin+HR,w/2-HR);
  move(a,ai.x,ai.y,ai.speed,w/2+HR,w-margin-HR);
  if(s.serve>0)continue;
  b.x+=b.vx*h;b.y+=b.vy*h;
  const damp=Math.pow(.997,h*60);b.vx*=damp;b.vy*=damp;
  hit(p,"player");hit(a,"cpu");
  if(b.y<margin+PR){b.y=margin+PR;if(b.vy<0){b.vy=-b.vy*.98;wall();}}
  if(b.y>H-margin-PR){b.y=H-margin-PR;if(b.vy>0){b.vy=-b.vy*.98;wall();}}
  const inGoal=Math.abs(b.y-240)<HALFGOAL-PR*.35;
  if(!inGoal&&b.x<margin+PR){b.x=margin+PR;if(b.vx<0){b.vx=-b.vx*.98;wall();}}
  if(!inGoal&&b.x>w-margin-PR){b.x=w-margin-PR;if(b.vx>0){b.vx=-b.vx*.98;wall();}}
  if(inGoal&&(b.x<9||b.x>w-9)){
   const wonPoint=b.x>w/2;
   if(wonPoint){s.playerGoals++;s.score+=100;s.message="YOUR GOAL!";}else{s.cpuGoals++;s.message="COMPUTER GOAL";}
   s.goalSerial++;burst(s,wonPoint?w-24:24,b.y,wonPoint?"#46e5ff":"#ff9a72",32,r);
   if(s.playerGoals>=5||s.cpuGoals>=5){s.over=true;s.won=s.playerGoals>=5;s.cpuMode="Finished";if(s.won)s.score+=s.level*50;return;}
   hockeyServe(s,wonPoint?1:-1,r,s.message);return;
  }
 }
 if(s.serve>0){s.serve=Math.max(0,s.serve-dt);return;}
 // An abandoned or trapped puck gets a neutral re-serve instead of creeping forever.
 const velocity=Math.hypot(b.vx,b.vy);
 s.slow=velocity<40?s.slow+dt:0;
 // Detect rail pinning even when repeated impacts give the puck high instantaneous speed.
 if(Math.hypot(b.x-s.anchorX,b.y-s.anchorY)>50){s.anchorX=b.x;s.anchorY=b.y;s.anchorTime=0;}else s.anchorTime+=dt;
 if(s.slow>2.4||s.anchorTime>2.7){s.rally++;hockeyServe(s,s.rally%2?1:-1,r,"NEUTRAL RE-SERVE");return;}
 if(s.trail.length>10)s.trail.shift();s.trail.push({x:b.x,y:b.y});
}
function hockeyMallet(c,q,color){ellipse(c,q.x+3,q.y+5,HR+2,HR+2,"#16334c44");ball(c,q.x,q.y,HR,color);ellipse(c,q.x,q.y,13,13,radial(c,q.x-4,q.y-5,18,[[0,"#e5f5fa"],[.3,color],[1,"#152d45"]]));ellipse(c,q.x-4,q.y-5,6,3,"#ffffff68");}
function hockeyPuck(c,s,neo=false){
 const b=s.puck,velocity=Math.hypot(b.vx||0,b.vy||0),trail=s.trail||[];
 if(velocity>135&&!s.serve)for(let i=0;i<trail.length;i++){
  const f=(i+1)/trail.length,p=trail[i];
  c.globalAlpha=f*.28;ellipse(c,p.x,p.y,PR*(.32+.55*f),PR*(.32+.55*f),neo?"#8ceaff":"#367b9f");
 }
 c.globalAlpha=1;ellipse(c,b.x+2,b.y+4,PR+2,PR+1,"#07172766");
 if(neo)glow(c,b.x,b.y,21,"#8ceaff55");
 ellipse(c,b.x,b.y,PR,PR,grad(c,b.x,b.y-PR,b.x,b.y+PR,neo?[[0,"#f8feff"],[.45,"#d4f5ff"],[1,"#6798ba"]]:[[0,"#647b91"],[.28,"#263a4c"],[1,"#08131f"]]));
 ellipse(c,b.x,b.y-1,PR-3,PR-3,neo?"#dffaff":"#172b3d");ellipse(c,b.x-2,b.y-4,4,1.4,neo?"#fff":"#90a9be");
}
function drawHockey(c,s){const w=s.w;surface(c,"hockey",w,q=>{
 bg(q,w,"#152936","#0a1520");rect(q,11,11,w-22,458,16,grad(q,0,0,0,H,[[0,"#c4d7dd"],[.2,"#4b6475"],[.53,"#7d99aa"],[1,"#263e4f"]]),"#e7f2f2");
 rect(q,26,27,w-52,426,10,grad(q,0,27,w,H,[[0,"#f8fdff"],[.6,"#dcecf4"],[1,"#b9d4e5"]]),"#9ab4c8");
 const r=seeded(812);for(let i=0;i<1800;i++){const x=31+r()*(w-62),y=32+r()*416;ellipse(q,x,y,.8,.8,"#436a8f17");}
 for(let x=42;x<w-35;x+=16)for(let y=43;y<442;y+=16)ellipse(q,x,y,.65,.65,"#6b93ad4a");
 line(q,w/2,28,w/2,452,"#427da8",2.5);q.strokeStyle="#4a82af";q.lineWidth=2.5;q.beginPath();q.arc(w/2,240,63,0,TAU);q.stroke();ellipse(q,w/2,240,4,4,"#427da8");
 for(const [x,flip,col] of [[27,1,"#337faf"],[w-27,-1,"#d55260"]]){q.beginPath();q.arc(x,240,89,flip===1?-PI/2:PI/2,flip===1?PI/2:PI*1.5);q.strokeStyle=col;q.lineWidth=3;q.stroke();rect(q,x-7,240-HALFGOAL,14,HALFGOAL*2,5,"#122a3d",col);rect(q,x-4,240-HALFGOAL+5,8,HALFGOAL*2-10,3,"#041323");}
 text(q,w*.25,64,"PLAYER",13,"#36678b","center");text(q,w*.75,64,"COMPUTER",13,"#a64b59","center");
 text(q,w/2,432,"ABENEXT  •  AIR HOCKEY",11,"#68849a","center");
 });
 hockeyPuck(c,s);hockeyMallet(c,s.player,"#1e8ac6");hockeyMallet(c,s.cpu,"#d94b4b");paintParticles(c,s);
 rect(c,w/2-52,36,104,44,9,"#102a3be8");text(c,w/2,65,s.playerGoals+" : "+s.cpuGoals,23,"#fff","center");if(s.serve>0)text(c,w/2,117,s.message,15,"#2a5978","center");
}

// CLASSIC BUBBLE SHOOTER: dense staggered hex rows, two-ball queue.
function bubbleCount(s){return Math.min(7,4+Math.floor((s.level-1)/3));}
function bubble(level=1,w=720,r=Math.random){w=width(w);const cols=Math.max(8,Math.floor((w-52)/34));const s={w,cols,rows:12,level:clamp(level,1,10),score:0,board:Array(cols*12).fill(0),angle:-PI/2,shot:null,next:1,queued:1,misses:0,sparks:[],falls:[],over:false,won:false};seedBubble(s,r);return s;}
function bxy(s,i){const row=Math.floor(i/s.cols),offset=(row%2)*17;return {x:(s.w-(s.cols-1)*34-17)/2+(i%s.cols)*34+offset,y:44+row*29.45};}
function bNeighbors(s,i){const y=Math.floor(i/s.cols),x=i%s.cols,odd=y%2,out=[];for(const [xx,yy] of [[x-1,y],[x+1,y],[x+odd-1,y-1],[x+odd,y-1],[x+odd-1,y+1],[x+odd,y+1]])if(xx>=0&&xx<s.cols&&yy>=0&&yy<s.rows)out.push(yy*s.cols+xx);return out;}
function flood(s,i,test){const seen=new Set([i]),q=[i];while(q.length){for(const j of bNeighbors(s,q.pop()))if(!seen.has(j)&&test(j)){seen.add(j);q.push(j);}}return [...seen];}
function chooseBubble(s,r){const colors=[...new Set(s.board.filter(Boolean))];return colors.length?colors[rnd(r,colors.length)]:1;}
function seedBubble(s,r){s.board.fill(0);const rows=Math.min(8,5+Math.floor((s.level-1)/3));for(let y=0;y<rows;y++)for(let x=0;x<s.cols;x++){if(y<rows-1||r()>.09)s.board[y*s.cols+x]=1+rnd(r,bubbleCount(s));}s.shot=null;s.next=chooseBubble(s,r);s.queued=chooseBubble(s,r);s.misses=0;}
function bubbleAim(s,x,y){if(!s.over)s.angle=clamp(Math.atan2(y-448,x-s.w/2),-PI+.16,-.16);}
function bubbleShoot(s){if(s.over||s.shot)return false;s.shot={x:s.w/2,y:448,vx:Math.cos(s.angle)*650,vy:Math.sin(s.angle)*650,color:s.next};return true;}
function bubbleWalls(s){return [(s.w-(s.cols-1)*34-17)/2-1,(s.w+(s.cols-1)*34+17)/2+1];}
function bubbleAttach(s,r){const shot=s.shot;s.shot=null;let at=-1,d=Infinity;
 for(let i=0;i<s.board.length;i++){if(s.board[i]||(!bNeighbors(s,i).some(j=>s.board[j])&&i>=s.cols))continue;const p=bxy(s,i),z=(p.x-shot.x)**2+(p.y-shot.y)**2;if(z<d){d=z;at=i;}}
 if(at<0){s.over=true;return;}
 s.board[at]=shot.color;const cluster=flood(s,at,i=>s.board[i]===shot.color);
 if(cluster.length>=3){for(const i of cluster){const p=bxy(s,i);burst(s,p.x,p.y,COLORS[s.board[i]-1],5,r);s.board[i]=0;}s.score+=cluster.length*20;s.misses=0;
 const anchored=new Set();for(let i=0;i<s.cols;i++)if(s.board[i]&&!anchored.has(i))for(const j of flood(s,i,j=>!!s.board[j]))anchored.add(j);
 for(let i=0;i<s.board.length;i++)if(s.board[i]&&!anchored.has(i)){const p=bxy(s,i);s.falls.push({...p,color:s.board[i],vy:25,vx:(r()-.5)*65,life:1.2});s.board[i]=0;s.score+=10;}
 }else s.misses++;
 if(s.board.every(v=>!v)){if(s.level===10){s.won=s.over=true;return;}s.level++;seedBubble(s,r);return;}
 if(s.misses>=5){if(s.board.slice(-s.cols).some(Boolean)){s.over=true;return;}for(let i=s.board.length-1;i>=s.cols;i--)s.board[i]=s.board[i-s.cols];for(let i=0;i<s.cols;i++)s.board[i]=chooseBubble(s,r);s.misses=0;}
 if(s.board.slice(-s.cols).some(Boolean)){s.over=true;return;}
 s.next=s.board.includes(s.queued)?s.queued:chooseBubble(s,r);s.queued=chooseBubble(s,r);
}
function bubbleStep(s,dt,r=Math.random){if(s.over)return;dt=clamp(dt,0,.05);particles(s,dt,65);for(const p of s.falls){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt;}s.falls=s.falls.filter(p=>p.life>0&&p.y<510);if(!s.shot)return;
 const b=s.shot,[l,h]=bubbleWalls(s),steps=Math.max(1,Math.ceil(dt*120));for(let j=0;j<steps&&s.shot;j++){b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;if(b.x<l||b.x>h){b.x=clamp(b.x,l,h);b.vx*=-1;}if(b.y<=44||s.board.some((v,i)=>{if(!v)return false;const p=bxy(s,i);return Math.hypot(b.x-p.x,b.y-p.y)<31.8;}))bubbleAttach(s,r);}
}
function drawBubble(c,s){const w=s.w;surface(c,"bubble",w,q=>{bg(q,w,"#c6d9ff","#8f9fe1");rect(q,10,9,w-20,462,14,"#e9efff80","#f8fbff");rect(q,18,17,w-36,405,9,grad(q,0,17,0,420,[[0,"#b5c7f7"],[.6,"#c4d1fc"],[1,"#b5b9ef"]]),"#8e9fdb");for(let y=25;y<420;y+=29.45)line(q,25,y,w-25,y,"#fafcff23");line(q,25,393,w-25,393,"#cb506b9c",1.5);rect(q,18,429,w-36,37,10,"#e0e8ffb3","#b3bee7");});
 for(let i=0;i<s.board.length;i++)if(s.board[i]){const p=bxy(s,i);ball(c,p.x,p.y,16.2,COLORS[s.board[i]-1]);}
 const [l,h]=bubbleWalls(s);let x=w/2,y=448,dx=Math.cos(s.angle)*12,dy=Math.sin(s.angle)*12;
 for(let i=0;i<42;i++){x+=dx;y+=dy;if(x<l||x>h){x=clamp(x,l,h);dx*=-1;}if(y<44||s.board.some((v,j)=>{if(!v)return false;const p=bxy(s,j);return Math.hypot(p.x-x,p.y-y)<32;}))break;ellipse(c,x,y,2,2,"#4459a6a8");}
 c.save();c.translate(w/2,448);c.rotate(s.angle+PI/2);rect(c,-10,-33,20,38,7,grad(c,-10,0,10,0,[[0,"#384a96"],[.45,"#eaf6ff"],[1,"#394e91"]]),"#31478f");c.restore();ball(c,w/2,448,16.5,COLORS[s.next-1]);
 for(const f of s.falls)ball(c,f.x,f.y,16.2,COLORS[f.color-1]);if(s.shot)ball(c,s.shot.x,s.shot.y,16.2,COLORS[s.shot.color-1]);paintParticles(c,s);
 text(c,31,450,"NEXT",10,"#34487d");ball(c,85,448,12,COLORS[s.queued-1]);for(let i=0;i<5;i++)ellipse(c,w-32-i*15,448,5,5,i<5-s.misses?"#546ec2":"#a8b2d6");
}

// FRUIT SLICE: textured fruit-specific silhouettes, wood arena, split pieces and juice.
const FRUIT=["#bc3630","#ff9a2d","#419445","#d7a338","#e33b49","#87b447"],FLESH=["#ffe4ba","#ffbe50","#e84d58","#ffdb72","#f78d88","#e9efad"];
function fruit(level=1,w=720){return {w:width(w),level:clamp(level,1,10),startLevel:clamp(level,1,10),score:0,lives:4,objects:[],pieces:[],sparks:[],stains:[],trail:[],elapsed:0,spawn:.7,combo:0,comboTime:0,blade:null,bladeType:"sword",missed:0,reason:"",over:false,won:false};}
function fruitStep(s,dt,r=Math.random){
 if(s.over)return;
 dt=clamp(dt,0,.05);s.elapsed+=dt;s.spawn-=dt;s.comboTime=Math.max(0,s.comboTime-dt);
 if(s.spawn<=0){
  const warm=s.elapsed<5,count=warm?1:r()<.12+s.level*.017?3:r()<.35+s.level*.018?2:1;
  for(let i=0;i<count;i++){
   const x=62+r()*(s.w-124),radius=27+r()*9;
   s.objects.push({x,y:515,vx:(s.w/2-x)*.24+(r()-.5)*85,vy:-550-r()*65-s.level*5,r:radius,color:rnd(r,6),bomb:!warm&&i>0&&r()<.16+s.level*.013,rot:r()*TAU,spin:(r()-.5)*2.9});
  }
  s.spawn=(warm?1.18:Math.max(.56,1.20-s.level*.055))*(.85+r()*.3);
 }
 for(const f of s.objects){f.vy+=610*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.spin*dt;
  if(f.x<f.r){f.x=f.r;f.vx=Math.abs(f.vx);}
  else if(f.x>s.w-f.r){f.x=s.w-f.r;f.vx=-Math.abs(f.vx);}
  if(f.y>H+60&&f.vy>0&&!f.bomb){s.lives--;s.missed++;}
 }
 s.objects=s.objects.filter(f=>f.y<H+60||f.vy<0);
 for(const p of s.pieces){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=650*dt;p.rot+=p.spin*dt;p.life-=dt;}
 s.pieces=s.pieces.filter(p=>p.life>0&&p.y<560);
 particles(s,dt,150);s.trail=s.trail.filter(p=>(p.life-=dt)>0);
 if(s.lives<=0){s.lives=0;s.over=true;s.reason="No lives left — "+s.missed+" fruit missed.";}
}
function fruitSwipe(s,x,y,xx,yy,r=Math.random){
 if(s.over||![x,y,xx,yy].every(Number.isFinite))return 0;
 const dx=xx-x,dy=yy-y,n=dx*dx+dy*dy,angle=n>=1?Math.atan2(dy,dx):s.blade?.angle??-.8;
 s.blade={x:xx,y:yy,angle};
 if(n<4)return 0;
 s.trail.push({x,y,xx,yy,life:.27});if(s.trail.length>22)s.trail.shift();
 let hits=0;
 // Evaluate intersected fruit in actual swipe order, not object creation order.
 const crossed=s.objects.map(f=>{
  const t=clamp(((f.x-x)*dx+(f.y-y)*dy)/n,0,1);
  return {f,t,dist:Math.hypot(f.x-x-t*dx,f.y-y-t*dy)};
 }).filter(p=>p.dist<=p.f.r+4).sort((p,q)=>p.t-q.t);
 for(const {f} of crossed){
  f.cut=true;
  if(f.bomb){s.over=true;s.won=false;s.reason="Bomb hit — avoid the black bombs!";burst(s,f.x,f.y,"#ffd49b",40,r);break;}
  hits++;s.score+=10;
  const normal=angle+PI/2,nx=Math.cos(normal),ny=Math.sin(normal);
  for(const sign of [-1,1]){
   const speed=75+r()*65;
   s.pieces.push({...f,x:f.x+nx*sign*4,y:f.y+ny*sign*4,rot:normal,side:sign,vx:f.vx+sign*nx*speed,vy:f.vy*.5-20+sign*ny*speed,spin:sign*(1.4+r()*2.4),life:1.5});
  }
  burst(s,f.x,f.y,FLESH[f.color],28,r);
  s.stains.push({x:f.x,y:f.y,r:12+r()*20,color:FRUIT[f.color]});if(s.stains.length>25)s.stains.shift();
 }
 s.objects=s.objects.filter(f=>!f.cut);
 if(hits){s.combo=s.comboTime>0?s.combo+hits:hits;s.comboTime=.65;if(s.combo>=3)s.score+=hits*5;}
 const lvl=clamp(s.startLevel+Math.floor(s.score/100),1,10);
 if(lvl>s.level){s.level=lvl;s.lives=Math.min(5,s.lives+1);}
 if(!s.over&&s.score>=(11-s.startLevel)*100)s.won=s.over=true;
 return hits;
}
function fruitArt(c,x,y,r,k,rot,half=0,bomb=false){c.save();c.translate(x,y);c.rotate(rot);const R=r;const body=FRUIT[k]||FRUIT[0];if(bomb){ball(c,0,0,R,"#354552");rect(c,-6,-R-5,12,8,2,"#98a3aa");line(c,0,-R-5,8,-R-12,"#c39d55",3);glow(c,8,-R-12,13,"#ffb84a99");c.restore();return;}
 if(half){
  c.save();c.scale(half,1);
  const halfPath=(rx,ry)=>{c.beginPath();c.ellipse(0,0,rx,ry,0,-PI/2,PI/2);c.closePath();};
  halfPath(R,R*.92);c.fillStyle=grad(c,0,-R,R,R,[[0,"#fff7d9"],[.18,body],[.72,body],[1,"#26221d"]]);c.fill();
  halfPath(R*.86,R*.8);c.fillStyle=grad(c,0,-R,R*.85,R*.7,[[0,"#fff7cc"],[.27,FLESH[k]],[1,k===2?"#bb263d":FLESH[k]]]);c.fill();
  c.save();halfPath(R*.84,R*.78);c.clip();
  const seed=seeded(31+k);
  if(k===1){for(let i=-3;i<=3;i++)line(c,0,0,Math.cos(i*PI/6)*R*.85,Math.sin(i*PI/6)*R*.8,"#fff0b6",1.3);}
  else for(let i=0;i<(k===2?14:7);i++){
   const angle=(seed()-.5)*PI,v=(.15+seed()*.64)*R;
   ellipse(c,Math.cos(angle)*v,Math.sin(angle)*v,1.2,2.1,k===2?"#28201c":k===0||k===5?"#825334":"#fff5c7");
  }
  c.restore();ellipse(c,0,0,Math.max(2,R*.11),R*.81,"#fff0ce70");
  line(c,0,-R*.89,0,R*.89,"#fff8dfbb",1.2);
  c.restore();c.restore();return;
 }
 const g=c.createRadialGradient(-R*.34,-R*.42,1,0,0,R*1.15);g.addColorStop(0,k===2?"#a9d86c":k===3?"#fbe69a":"#ffe5ad");g.addColorStop(.27,body);g.addColorStop(.76,body);g.addColorStop(1,["#6f1520","#a74e14","#1a4f2e","#805620","#8a1430","#3b6a32"][k]);
 c.beginPath();
 if(k===0){c.moveTo(0,-R*.72);c.bezierCurveTo(-R,-R*1.22,-R*1.22,R*.17,-R*.52,R*.83);c.bezierCurveTo(-R*.16,R*1.04,-R*.12,R*.85,0,R*.9);c.bezierCurveTo(R*.35,R*1.12,R*1.22,R*.34,R*.87,-R*.36);c.bezierCurveTo(R*.55,-R*1.05,R*.19,-R,0,-R*.72);}
 else if(k===4){c.moveTo(0,R);c.bezierCurveTo(-R*.3,R*.72,-R*1.16,-R*.17,-R*.82,-R*.61);c.bezierCurveTo(-R*.5,-R,0,-R*.68,0,-R*.68);c.bezierCurveTo(R*.5,-R,R*.95,-R*.59,R*.9,-R*.18);c.bezierCurveTo(R*.8,R*.3,R*.3,R*.85,0,R);}
 else if(k===5){c.moveTo(0,-R*1.02);c.bezierCurveTo(-R*.42,-R,-R*.34,-R*.3,-R*.75,R*.02);c.bezierCurveTo(-R*1.12,R*.78,-R*.43,R,0,R);c.bezierCurveTo(R*.9,R,R*1.12,R*.26,R*.6,-R*.22);c.bezierCurveTo(R*.28,-R*.65,R*.33,-R,0,-R*1.02);}
 else c.ellipse(0,0,k===3?R*.7:R,k===3?R*1.04:R*.91,0,0,TAU);
 c.closePath();c.fillStyle=g;c.fill();c.save();c.clip();const rand=seeded(k+731);
 if(k===2){for(let n=-2;n<=2;n++){c.beginPath();c.moveTo(n*R*.41,-R);c.bezierCurveTo(n*R*.62+R*.12,-R*.4,n*R*.3-R*.1,R*.46,n*R*.4,R);c.strokeStyle="#184c2f99";c.lineWidth=R*.15;c.stroke();}}
 if(k===3){for(let j=-4;j<=4;j++)for(let i=-3;i<=3;i++){const xx=i*R*.32+(j%2)*R*.16,yy=j*R*.24;poly(c,[[xx,yy-R*.12],[xx+R*.16,yy],[xx,yy+R*.12],[xx-R*.16,yy]],"#b77a2870","#f9d26b9c");ellipse(c,xx,yy,1.1,1.2,"#805520");}}
 for(let i=0;i<(k===1?100:48);i++){const xx=(rand()-.5)*2*R,yy=(rand()-.5)*2*R;ellipse(c,xx,yy,k===4?1.25:.6,k===4?1.65:.6,k===4?"#f4d77d":"#ffe7c044");}
 c.restore();
 if(k===3){for(let j=-3;j<=3;j++)poly(c,[[0,-R*.77],[j*R*.24-R*.14,-R*1.55-Math.abs(j)*R*.03],[j*R*.16+R*.16,-R*.9]],j%2?"#568641":"#28613a","#719b4b");}
 else if(k===4){for(let j=-2;j<=2;j++)poly(c,[[0,-R*.73],[j*R*.27,-R*.95],[j*R*.22+R*.15,-R*.55]],"#588c37");}
 else{line(c,0,-R*.71,R*.11,-R*1.03,"#705131",2.5);poly(c,[[0,-R*.82],[R*.36,-R*1.18],[R*.72,-R*.98],[R*.36,-R*.75]],"#609743","#83b563");}
 c.restore();
}
function fruitEffects(c,s,skin="classic"){
 const w=s.w||720,accent=skin==="slate"?"#94e6ff":skin==="tropical"?"#e0ffc0":"#ffe2a4";
 for(const p of s.trail||[]){
  c.save();c.globalAlpha=clamp(p.life*4.2,0,1);c.lineCap="round";
  c.shadowBlur=13;c.shadowColor=accent;
  line(c,p.x,p.y,p.xx,p.yy,accent+"80",3+p.life*17);
  line(c,p.x,p.y,p.xx,p.yy,"#ffffff",1+p.life*6);
  c.restore();
 }
 if(s.blade&&!s.over){
  const {x,y,angle}=s.blade,knife=s.bladeType==="knife",len=knife?35:53;
  c.save();c.translate(x,y);c.rotate(angle);
  c.shadowColor="#0009";c.shadowBlur=5;
  // The tip is the actual swipe position. The handle trails behind it.
  poly(c,[[0,0],[-len,-(knife?8:4)],[-len-4,knife?6:4],[-11,knife?6:2]],grad(c,-len,-8,-len,8,[[0,"#8ba3b7"],[.33,"#ffffff"],[.6,"#d5e6ef"],[1,"#61798e"]]),"#273c4d");
  line(c,-len+1,knife?5:3,-2,0,"#faffff",1.15);
  c.shadowBlur=0;
  rect(c,-len-22,-3.5,19,7,2,knife?"#62391f":"#222b38","#d4b687");
  for(let i=0;i<4;i++)line(c,-len-19+i*4,-2.5,-len-17+i*4,2.5,knife?"#c58d4e":"#bd9856",1.3);
  rect(c,-len-6,-8,4,16,2,"#d9ac55","#f9df9c");
  ellipse(c,0,0,2,2,"#fff");
  c.restore();
 }
 const hudW=Math.min(w-18,Math.max(190,100+s.lives*22));
 rect(c,9,9,hudW,29,8,"#0b1723d9","#ffffff35");
 text(c,18,28,"LIVES "+s.lives,12,"#fff");
 for(let i=0;i<s.lives;i++)fruitArt(c,92+i*22,23,8.5,0,0);
 if(s.combo>=2&&s.comboTime>0){
  const label=s.combo+" FRUIT COMBO!";
  rect(c,w/2-104,60,208,36,9,"#152237e0",accent);
  text(c,w/2,84,label,18,accent,"center");
 }
}
function drawFruit(c,s){const w=s.w;surface(c,"fruit-wood",w,q=>{bg(q,w,"#87502f","#44231b");const r=seeded(416);for(let y=0;y<H;y+=72){q.fillStyle=grad(q,0,y,0,y+72,[[0,"#593422"],[.12,"#95603a"],[.5,"#7d482b"],[.92,"#67402b"],[1,"#3b2119"]]);q.fillRect(0,y,w,72);line(q,0,y,w,y,"#311a13",2);for(let k=0;k<90;k++){const x=r()*w,yy=y+r()*72,len=25+r()*220;q.beginPath();q.moveTo(x,yy);q.bezierCurveTo(x+len*.35,yy+r()*3,x+len*.7,yy-r()*4,x+len,yy);q.strokeStyle=k%3?"#27191329":"#ffd19c28";q.lineWidth=.6+r();q.stroke();}}for(let i=0;i<6;i++){const x=r()*w,y=r()*H;for(let a=0;a<5;a++){q.beginPath();q.ellipse(x,y,7+a*8,2+a*2,0,0,TAU);q.strokeStyle="#391e1649";q.stroke();}}q.fillStyle=radial(q,w/2,H*.45,Math.max(w,H)*.7,[[0,"#00000000"],[.55,"#00000011"],[1,"#180a08bb"]]);q.fillRect(0,0,w,H);});
 for(const a of s.stains){c.globalAlpha=.2;ellipse(c,a.x,a.y,a.r,a.r*.53,a.color);c.globalAlpha=1;}for(const p of s.pieces)fruitArt(c,p.x,p.y,p.r,p.color,p.rot,p.side);for(const f of s.objects)fruitArt(c,f.x,f.y,f.r,f.color,f.rot||0,0,f.bomb);paintParticles(c,s);
 fruitEffects(c,s,"classic");
}

// GALAXY BLASTER: enemy formations, diving ships, collectible double-fire and bosses.
function galaxy(level=1,w=720,r=Math.random){w=width(w);const s={w,level:clamp(level,1,10),score:0,x:w/2,y:423,lives:3,elapsed:0,fire:0,hit:0,enemies:[],shots:[],enemyShots:[],sparks:[],powerups:[],boost:0,over:false,won:false};const cols=clamp(Math.floor((w-110)/76),5,14),rows=level>=6?4:3;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=w/2+(i-(cols-1)/2)*60,y=60+j*48;s.enemies.push({x,y,baseX:x,baseY:y,kind:(i+j)%3,hp:level>=7&&j===0?2:1,fire:1+r()*5,dive:0,seed:r()*TAU,boss:false});}if(level===5||level===10)s.enemies.push({x:w/2,y:32,baseX:w/2,baseY:36,kind:2,hp:level===10?18:10,fire:1,dive:0,seed:0,boss:true});return s;}
function galaxyStep(s,dt,keys={},r=Math.random){if(s.over)return;dt=clamp(dt,0,.05);s.elapsed+=dt;s.hit=Math.max(0,s.hit-dt);s.boost=Math.max(0,s.boost-dt);const w=s.w;const target=keys.target;if(target){s.x+=(clamp(target.x,24,w-24)-s.x)*Math.min(1,dt*18);s.y+=(clamp(target.y,260,448)-s.y)*Math.min(1,dt*18);}else{s.x=clamp(s.x+((keys.right?1:0)-(keys.left?1:0))*dt*460,24,w-24);s.y=clamp(s.y+((keys.down?1:0)-(keys.up?1:0))*dt*350,260,448);}
 s.fire-=dt;if(s.fire<=0){s.shots.push({x:s.x-7,y:s.y-23,vx:0},{x:s.x+7,y:s.y-23,vx:0});if(s.boost>0)s.shots.push({x:s.x-16,y:s.y-12,vx:-95},{x:s.x+16,y:s.y-12,vx:95});s.fire=s.boost>0?.10:.20;}
 for(const e of s.enemies){if(!e.dive&&!e.boss&&s.elapsed>2&&r()<dt*(.019+s.level*.005)){e.dive=.01;e.dx=e.x;e.dy=e.y;}if(e.dive){e.dive+=dt;const t=e.dive/3.3;e.x=clamp(e.dx+(s.x-e.dx)*Math.min(t,1)+Math.sin(t*TAU)*72,24,w-24);e.y=e.dy+Math.sin(t*PI)*330;if(t>=1){e.dive=0;}}
 else{e.x=clamp(e.baseX+Math.sin(s.elapsed*.8+e.baseY*.018)*30,23,w-23);e.y=e.baseY+Math.sin(s.elapsed*.6+e.seed)*7;}
 e.fire-=dt;if(e.fire<=0&&e.y<s.y-35){const a=Math.atan2(s.y-e.y,s.x-e.x),v=115+s.level*9;s.enemyShots.push({x:e.x,y:e.y+12,vx:Math.cos(a)*v,vy:Math.sin(a)*v});e.fire=e.boss?.9:3.6+r()*5;}}
 for(const b of s.shots){b.x+=b.vx*dt;b.y-=615*dt;for(const e of s.enemies){const rad=e.boss?29:18;if(e.dead||b.dead||Math.hypot(b.x-e.x,b.y-e.y)>rad)continue;b.dead=true;e.hp--;if(e.hp<=0){e.dead=true;s.score+=e.boss?200:25;burst(s,e.x,e.y,e.boss?"#ffdf7b":"#ffa342",e.boss?55:19,r);if(r()<.16||e.boss)s.powerups.push({x:e.x,y:e.y});}break;}}
 const damage=()=>{if(s.hit>0)return;s.lives--;s.hit=1.5;burst(s,s.x,s.y,"#84dbff",25,r);if(s.lives<=0){s.lives=0;s.over=true;}};
 for(const e of s.enemies)if(!e.dead&&Math.hypot(e.x-s.x,e.y-s.y)<(e.boss?37:27)){e.dead=true;damage();}
 for(const b of s.enemyShots){b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.hypot(b.x-s.x,b.y-s.y)<15){b.dead=true;damage();}}
 for(const p of s.powerups){p.y+=85*dt;if(Math.hypot(p.x-s.x,p.y-s.y)<29){p.dead=true;s.boost=10;s.score+=15;}}
 s.shots=s.shots.filter(b=>!b.dead&&b.y>-30&&b.x>-20&&b.x<w+20);s.enemyShots=s.enemyShots.filter(b=>!b.dead&&b.y>-30&&b.y<510&&b.x>-30&&b.x<w+30);s.enemies=s.enemies.filter(e=>!e.dead);s.powerups=s.powerups.filter(p=>!p.dead&&p.y<510);particles(s,dt);
 if(!s.enemies.length&&!s.over){s.score+=s.level*50;s.over=s.won=true;}
}
function shipFallback(c,x,y,enemy,sz){poly(c,[[x,y-sz],[x+sz*.85,y+sz*.5],[x+sz*.28,y+sz*.3],[x,y+sz*.8],[x-sz*.28,y+sz*.3],[x-sz*.85,y+sz*.5]],grad(c,x-sz,y-sz,x+sz,y+sz,[[0,"#e4f7ff"],[.5,enemy?"#da6648":"#55b6ed"],[1,"#244366"]]),"#d9e9f8");}
function drawGalaxy(c,s){const w=s.w;surface(c,"galaxy",w,q=>{bg(q,w,"#010615","#071d3e");const r=seeded(5761);for(let i=0;i<68;i++)glow(q,r()*w,r()*H,45+r()*150,["#2c6ac022","#bd48951c","#39b6e31f","#e8b46f0f"][i%4]);for(let i=0;i<1100;i++){const x=r()*w,y=r()*H,z=r();q.globalAlpha=.2+z*.7;ellipse(q,x,y,.25+z*.9,.25+z*.9,i%9===0?"#ffd8a9":"#cde7ff");}q.globalAlpha=1;glow(q,w*.5,H+50,220,"#237cfa50");});
 const rand=seeded(824);for(let i=0;i<48;i++){const x=rand()*w,y=(rand()*H+s.elapsed*(18+i%4*16))%H;line(c,x,y,x,y+1+i%4,"#c1e8ff77");}
 for(const e of s.enemies){const size=e.boss?76:38;glow(c,e.x,e.y,size*.8,e.kind===1?"#ff8a3224":"#a0f0d21c");if(!sprite(c,e.kind===1?"enemy2":"enemy1",e.x,e.y,size,size))shipFallback(c,e.x,e.y,true,size*.45);if(e.boss){rect(c,e.x-28,e.y-size*.55,56,4,2,"#301b32");rect(c,e.x-28,e.y-size*.55,56*clamp(e.hp/(s.level===10?18:10),0,1),4,2,"#ff9e60");}}
 for(const b of s.shots){c.save();c.shadowBlur=12;c.shadowColor=s.boost>0?"#ffcb59":"#66caff";rect(c,b.x-1.7,b.y-12,3.4,s.boost>0?23:15,1.5,s.boost>0?"#fff3a4":"#c7f2ff");c.restore();}
 for(const b of s.enemyShots){glow(c,b.x,b.y,11,"#ff754d80");ellipse(c,b.x,b.y,3.2,4.5,"#ffb66c");}
 for(const p of s.powerups){glow(c,p.x,p.y,23,"#4af5cb70");poly(c,[[p.x,p.y-12],[p.x+11,p.y],[p.x,p.y+12],[p.x-11,p.y]],"#6becc7","#e7ffff");text(c,p.x,p.y+3,"+",13,"#184c61","center");}
 if(s.hit===0||Math.floor(s.hit*12)%2===0){glow(c,s.x,s.y+18,27,"#46baff60");for(const z of [-10,10])poly(c,[[s.x+z-4,s.y+13],[s.x+z+4,s.y+13],[s.x+z,s.y+29+Math.sin(s.elapsed*35)*5]],"#80d8ff");if(!sprite(c,"player",s.x,s.y,53,49))shipFallback(c,s.x,s.y,false,26);}
 paintParticles(c,s);for(let i=0;i<s.lives;i++)text(c,20+i*18,21,"◆",13,"#7ce5f9");if(s.boost>0)text(c,w-18,21,"DOUBLE FIRE  "+Math.ceil(s.boost)+"s",11,"#ffdf8e","right");
}

// Existing games retain their tested rules; replace the car sprite art and keep natural snake artwork.
function drawCar(c,s){G.drawCar?.(c,{...s,objects:[],x:-1000,y:-1000});const draw=(x,y,id,col)=>{ellipse(c,x+3,y+5,30,44,"#00000050");if(!sprite(c,id,x,y,53,83)){rect(c,x-24,y-42,48,84,10,grad(c,x-24,y,x+24,y,[[0,"#1a242e"],[.3,col],[.6,"#cfecf4"],[1,col]]));rect(c,x-18,y-24,36,20,5,"#172d3b");rect(c,x-18,y+12,36,14,4,"#253e4d");}};for(const o of s.objects)draw(o.x,o.y,"car2","#c34f48");draw(s.x,s.y,"car1","#2e83b7");}
function drawBrick(c,s){G.drawBrick?.(c,{...s,blocks:[],x:-1000,bx:-1000,by:-1000});const colors=["#df4b5a","#ed9b39","#f1cd50","#55b67f","#4595d6","#9f69da"];for(const b of s.blocks)if(b.live){const col=colors[Math.floor((b.y-40)/25)]||colors[0];rect(c,b.x+2,b.y+3,76,20,4,"#0006");rect(c,b.x,b.y,76,20,4,grad(c,b.x,b.y,b.x,b.y+20,[[0,"#f5f7ff"],[.18,col],[.7,col],[1,"#29364f"]]),col);rect(c,b.x+5,b.y+3,66,3,1,"#ffffff6b");}rect(c,s.x-58,432,116,12,6,grad(c,0,432,0,444,[[0,"#e6f7ff"],[.3,"#6baee0"],[1,"#224c78"]]),"#b3d7f4");glow(c,s.bx,s.by,18,"#c5eaff55");ball(c,s.bx,s.by,8,"#b7d3e3");}
root.AbeArcadeV9=Object.freeze({hockey,hockeyStep,drawHockey,hockeyPuck,bubble,bubbleAim,bubbleShoot,bubbleStep,drawBubble,fruit,fruitSwipe,fruitStep,drawFruit,galaxy,galaxyStep,drawGalaxy,drawCar,drawBrick,drawSnake:G.drawSnake,fruitArt,fruitEffects,sprite});
})(typeof window!=="undefined"?window:globalThis);
