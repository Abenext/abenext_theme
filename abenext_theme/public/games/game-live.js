/* Casual live-game rendering. Server snapshots own gameplay; interpolation is visual only. */
(function(root){
"use strict";
const W=720,H=480,PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const isLive=id=>id==="car"||id==="hockey";
function command(id,seat,x,y){return id==="car"?{lane:clamp(Math.floor(x/240),0,2)}:{x:clamp(seat===1?x:720-x,0,720),y:clamp(y,0,480)};}
function neutral(id,seat){return id==="car"?{lane:1}:{x:seat===1?170:550,y:240};}
function rect(c,x,y,w,h,r,col,stroke){if(w<=0||h<=0)return;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function ellipse(c,x,y,rx,ry,col,stroke){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function poly(c,p,col,stroke){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function line(c,x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function grad(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([a,b])=>g.addColorStop(a,b));return g;}
function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,"#00000000");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
function txt(c,x,y,t,size=13,col="#fff",align="center"){c.save();c.font="700 "+size+"px system-ui,sans-serif";c.textAlign=align;c.fillStyle=col;c.fillText(t,x,y);c.restore();}
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function bg(c,a,b){c.fillStyle=grad(c,0,0,W,H,[[0,a],[1,b]]);c.fillRect(0,0,W,H);}
function bar(c,x,y,p,color,label){rect(c,x,y,266,24,7,"#0b1626df","#f8faff45");rect(c,x+4,y+4,258*clamp(p,0,1),16,5,color);txt(c,x+133,y+16,label,11,"#fff");}
function carArt(c,x,y,s,color,ghost=false){
 c.save();if(ghost)c.globalAlpha=.55;
 ellipse(c,x,y+8*s,47*s,11*s,"#0008");
 poly(c,[[x-43*s,y],[x-33*s,y-39*s],[x-23*s,y-54*s],[x+23*s,y-54*s],[x+33*s,y-39*s],[x+43*s,y]],grad(c,x-40*s,y,x+40*s,y,[[0,"#182738"],[.28,color],[.58,"#c1e9f2"],[1,"#22364d"]]),"#c6e7ed");
 poly(c,[[x-22*s,y-39*s],[x-17*s,y-51*s],[x+17*s,y-51*s],[x+22*s,y-39*s]],"#192e48","#91b5c5");
 rect(c,x-42*s,y-18*s,84*s,23*s,4*s,"#152435","#536d83");
 for(const side of [-1,1]){glow(c,x+side*27*s,y-10*s,15*s,"#ff4e6988");rect(c,x+side*27*s-10*s,y-14*s,20*s,6*s,2*s,"#ff5d76");rect(c,x+side*32*s-8*s,y+1*s,16*s,9*s,2*s,"#070c13");}
 rect(c,x-12*s,y-8*s,24*s,6*s,1*s,"#c9d7dd");c.restore();
}
function drawRace(c,b,seat,k){
 const me=b.players[seat-1],op=b.players[2-seat],night=k==="night",dusk=k==="perspective",desert=k==="desert",h=130,mid=360;
 bg(c,desert?"#f0bd86":night?"#101b3b":dusk?"#563b79":"#345c80",desert?"#d58755":night?"#24345f":dusk?"#e09c88":"#b2d3e2");
 glow(c,470,105,110,desert?"#fff6b677":night?"#ef7fa76b":"#ffebae88");ellipse(c,470,105,32,32,desert?"#fff0b6":"#ffc8a4");
 const r=seed(931);
 for(let i=0;i<30;i++){const side=i%2?1:-1,x=mid+side*(31+r()*350),w=12+r()*46,z=20+r()*110;
  if(desert)poly(c,[[x-w*1.4,h],[x,h-z*.65],[x+w*1.5,h]],i%3?"#bc825a":"#8d6761");
  else{rect(c,x-w/2,h-z,w,z,0,night?(i%2?"#172746":"#253652"):"#607d8d");for(let j=0;j<5;j++)rect(c,x-w/2+4,h-z+7+j*12,Math.max(1,w-8),2,0,night?"#8cd9ee77":"#d8edf077");}
 }
 poly(c,[[0,H],[mid-32,h],[mid+32,h],[W,H]],desert?"#b98558":night?"#312846":"#627966");
 poly(c,[[32,H],[mid-20,h],[mid+20,h],[688,H]],grad(c,0,h,0,H,[[0,night?"#34446a":"#69717c"],[1,"#172337"]]));
 for(let s of [-1,1])line(c,mid+s*20,h,mid+s*328,H,night?"#54dce9":"#d7e0dc",3);
 const project=(lane,d)=>{const t=clamp(1-d/235,.0,1.12),p=t*t;return [mid+(lane-1)*(18+188*p),h+328*p,.13+.87*p];};
 for(let j=0;j<18;j++){let d=(j*15-(me.d%15)+15)%270;const [x,y,p]=project(.5,d);for(const s of [-1,1])line(c,mid+s*(mid-x),y,mid+s*(mid-x+p*4),y+p*17,"#f5e4b6c9",Math.max(1,p*3));}
 for(const a of b.road.filter(a=>a.d>=me.d-8&&a.d<me.d+235).slice().reverse()){const [x,y,p]=project(a.lane,a.d-me.d);ellipse(c,x,y+4*p,37*p,7*p,"#0007");rect(c,x-35*p,y-31*p,70*p,31*p,4*p,"#e3e6eb","#fff");for(let i=-1;i<=1;i++)poly(c,[[x+(i*22-9)*p,y-30*p],[x+(i*22+4)*p,y-30*p],[x+(i*22-5)*p,y-1*p],[x+(i*22-18)*p,y-1*p]],"#e16b39");}
 const gap=op.d-me.d;
 if(gap>=-14&&gap<225){const [x,y,p]=project(op.lane,Math.max(12,gap));carArt(c,x,y,p,"#e36a64",true);txt(c,x,y-59*p,"RIVAL",Math.max(8,11*p),"#ffdce3");}
 const [x,y,p]=project(me.lane,0);if(me.slow>0)glow(c,x,y-15,58,"#ffad5355");carArt(c,x,y-3,p,"#42bee8");
 bar(c,18,14,me.d/b.length,"#218caf","YOU · "+Math.floor(me.d/b.length*100)+"%");bar(c,436,14,op.d/b.length,"#b54e63","RIVAL · "+Math.floor(op.d/b.length*100)+"%");
 txt(c,22,54,"HITS "+me.hits,12,"#f8f4e4","left");txt(c,698,54,"GAP "+(gap>=0?"+":"")+Math.round(gap)+" m",12,"#f8f4e4","right");
 if(me.slow>0)txt(c,360,77,"COLLISION · SLOW DOWN",13,"#ffe0a2");
 txt(c,360,465,"STEER LEFT / CENTER / RIGHT",10,"#d0e7f0");
}
function drawHockey(c,b,seat,k){
 const neo=k==="neon",royal=k==="champion",edge=neo?"#6eddf5":royal?"#d6b56a":"#93b6ca",ice=neo?"#122741":royal?"#e7dfc7":"#e7f4fb",ink=neo?"#c0edff":"#365b77",me="#2e91cc",op="#d04c5f",fx=x=>seat===1?x:720-x;
 bg(c,neo?"#07172b":"#193b51",neo?"#2d1451":"#293e52");rect(c,10,10,700,460,18,grad(c,0,0,720,480,[[0,"#a6b9c5"],[.4,"#415a72"],[1,"#132437"]]),edge);rect(c,27,27,666,426,11,grad(c,0,0,720,480,[[0,ice],[1,neo?"#281c4c":royal?"#c8bdac":"#c3d8e5"]]),edge);
 for(let x=43;x<680;x+=18)for(let y=42;y<444;y+=18)ellipse(c,x,y,.6,.6,neo?"#648ca146":"#5c7d9b29");
 line(c,360,29,360,451,edge,3);c.beginPath();c.arc(360,240,68,0,TAU);c.strokeStyle=edge;c.lineWidth=3;c.stroke();
 for(const [x,side,col] of [[28,1,me],[692,-1,op]]){c.beginPath();c.arc(x,240,88,side===1?-PI/2:PI/2,side===1?PI/2:PI*1.5);c.strokeStyle=col;c.lineWidth=3;c.stroke();rect(c,x-10,178,20,124,6,"#071727",col);}
 txt(c,180,66,"YOU",13,ink);txt(c,540,66,"RIVAL",13,ink);txt(c,360,429,"FIRST TO FIVE",11,ink);
 for(let i=0;i<2;i++){const p=b.players[i],x=fx(p.x),y=p.y,col=i===seat-1?me:op;if(neo)glow(c,x,y,39,col+"55");ellipse(c,x+2,y+4,24,24,"#0005");ellipse(c,x,y,23,23,grad(c,x-18,y-18,x+18,y+18,[[0,"#f7fcff"],[.27,col],[1,"#26374a"]]),"#f4f9fc");ellipse(c,x,y,12,12,col,"#ffffff88");}
 const q=b.puck,x=fx(q.x);ellipse(c,x+2,q.y+3,12,12,"#0005");ellipse(c,x,q.y,11,11,"#152434","#9ab3c9");
 rect(c,305,38,110,44,9,"#13283e",edge);txt(c,360,66,b.points[seat-1]+" : "+b.points[2-seat],24);if(b.serve>0&&b.phase==="playing")txt(c,360,115,"SERVE",13,ink);
}
function interpolate(id,a,b,t){
 if(!a||!b||a.phase!==b.phase||b.phase!=="playing"||a.points.join(",")!==b.points.join(",")&&id==="hockey")return b;
 const lerp=(x,y)=>x+(y-x)*t;
 const result={...b,players:b.players.map((p,i)=>{const q=a.players[i];return id==="car"?{...p,d:lerp(q.d,p.d),lane:lerp(q.lane,p.lane)}:{...p,x:lerp(q.x,p.x),y:lerp(q.y,p.y)};})};
 if(id==="hockey")result.puck={...b.puck,x:lerp(a.puck.x,b.puck.x),y:lerp(a.puck.y,b.puck.y)};
 return result;
}
function status(b){if(b.phase==="ready")return "Waiting for both players";if(b.phase==="paused")return "Paused · reconnecting";if(b.phase==="countdown")return "Get ready";if(b.phase==="over")return b.reason||"Match finished";return "Live · "+Math.max(0,Math.ceil(b.limit-b.clock))+"s remaining";}
function draw(id,c,b,seat,k,serverTime){if(id==="car")drawRace(c,b,seat,k);else drawHockey(c,b,seat,k);
 if(b.phase==="playing")return;
 rect(c,0,0,W,H,0,"#0811219c");
 const title=b.phase==="countdown"?String(Math.max(1,Math.ceil(b.start-serverTime))):b.phase==="over"?(b.winner===0?"DRAW":b.winner===seat?"YOU WIN":"RIVAL WINS"):b.phase==="paused"?"MATCH PAUSED":"READY?";
 txt(c,360,232,title,34,"#fff");txt(c,360,263,status(b),14,"#d0dced");
}
root.AbeLiveGames=Object.freeze({isLive,command,neutral,draw,interpolate,status});
})(typeof window!=="undefined"?window:globalThis);
