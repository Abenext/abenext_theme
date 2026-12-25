/* Independent game skins. All drawing uses the current game state; never modifies rules, score or physics. */
(function(root){
"use strict";
const A=root.AbeArcadeV9,PI=Math.PI,TAU=2*PI,H=480,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const catalog={
 ...root.AbeNewGames.catalog,
 snake:[["classic","Forest"],["retro","Retro Grid"],["neon","Cyber Snake"]],
 hockey:[["classic","Ice Arena"],["champion","Championship"],["neon","Neon Table"]],
 car:[["classic","Street Racing"],["desert","Desert Highway"],["night","Night City"],["perspective","Perspective Highway"]],
 cards:[["classic","Classic Cards"],["royal","Royal Casino"],["neon","Neon Cards"]],
 brick:[["classic","Glossy Bricks"],["retro","Retro Arcade"],["neon","Neon Breaker"]],
 fruit:[["classic","Wooden Dojo"],["tropical","Tropical Garden"],["slate","Black Slate"]],
 bubble:[["classic","Classic Glass"],["candy","Candy Pop"],["cosmic","Cosmic Bubbles"]],
 galaxy:[["classic","Deep Space"],["alien","Alien Invasion"],["neon","Neon Fleet"]]
};
const defaults={snake:A.drawSnake,hockey:A.drawHockey,car:A.drawCar,brick:A.drawBrick,fruit:A.drawFruit,bubble:A.drawBubble,galaxy:A.drawGalaxy};
const color=["#ff4267","#44d263","#4798ff","#ffcd41","#c46cff","#26dce7","#ff963b"];
const candy=["#fb5a91","#5adca4","#50b7ff","#ffdb65","#ad83f5","#4ae0d5","#ff9e68"];
function options(id){return catalog[id]||[];}
function normal(id,style){return options(id).some(([k])=>k===style)?style:"classic";}
function name(id,style){return options(id).find(([k])=>k===normal(id,style))?.[1]||"Classic";}
function rect(c,x,y,w,h,r,fill,stroke){if(w<=0||h<=0)return;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}}
function ellipse(c,x,y,rx,ry,fill,stroke){c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}}
function line(c,x,y,xx,yy,col,lw=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=col;c.lineWidth=lw;c.stroke();}
function poly(c,pts,fill,stroke){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}}
function gradient(c,x,y,xx,yy,stops){const g=c.createLinearGradient(x,y,xx,yy);stops.forEach(([p,k])=>g.addColorStop(p,k));return g;}
function radial(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,"#00000000");return g;}
function glow(c,x,y,r,col){c.fillStyle=radial(c,x,y,r,col);c.fillRect(x-r,y-r,2*r,2*r);}
function text(c,x,y,t,size=12,col="#fff",align="left"){c.save();c.font="700 "+size+"px system-ui,sans-serif";c.fillStyle=col;c.textAlign=align;c.fillText(t,x,y);c.restore();}
function bg(c,w,a,b){c.fillStyle=gradient(c,0,0,w,H,[[0,a],[1,b]]);c.fillRect(0,0,w,H);}
function grid(c,w,step,col){for(let x=0;x<w;x+=step)line(c,x,0,x,H,col);for(let y=0;y<H;y+=step)line(c,0,y,w,y,col);}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const cached=new Map();
function surface(c,key,w,fn){const id=key+":"+w;let image=cached.get(id);if(!image){try{image=typeof root.OffscreenCanvas==="function"?new root.OffscreenCanvas(w,H):root.document?.createElement("canvas");if(image){image.width=w;image.height=H;const q=image.getContext("2d");if(!q)image=null;else{fn(q);if(cached.size>=12)cached.delete(cached.keys().next().value);cached.set(id,image);}}}catch(_){image=null;}}if(image)c.drawImage(image,0,0,w,H);else fn(c);}
function shine(c,x,y,r,col,neon=false){if(neon)glow(c,x,y,r*1.8,col+"44");const g=c.createRadialGradient(x-r*.35,y-r*.4,.1,x,y,r);g.addColorStop(0,"#fffdf8");g.addColorStop(.21,col);g.addColorStop(.65,col);g.addColorStop(1,neon?"#111533":"#705b90");ellipse(c,x,y,r,r,g,neon?col:"#ffffff88");ellipse(c,x-r*.3,y-r*.4,r*.26,r*.09,"#ffffffaa");}
function particles(c,s){for(const p of s.sparks||[]){c.globalAlpha=clamp(p.life*2.5,0,1);ellipse(c,p.x,p.y,p.size||2,(p.size||2)*.7,p.color||"#fff");}c.globalAlpha=1;}
function snake(c,s,k){const neo=k==="neon";surface(c,"snake-"+k,720,q=>{bg(q,720,neo?"#061426":"#d4dfad",neo?"#11122e":"#b6c88f");for(let y=0;y<16;y++)for(let x=0;x<24;x++){q.fillStyle=neo?((x+y)%2?"#071b30":"#0a2134"):((x+y)%2?"#b9cf91":"#d1dda7");q.fillRect(x*30,y*30,29,29);}if(neo)grid(q,720,30,"#45dfe729");});
 const body=s.body||[];for(let i=body.length-1;i>=0;i--){const p=body[i],x=p.x*30,y=p.y*30;if(neo)glow(c,x+15,y+15,26,"#44f9ba32");rect(c,x+2,y+2,26,26,neo?7:2,i===0?(neo?"#83ffde":"#294c27"):(neo?"#12bfa2":"#52723e"),neo?"#a4ffe9":null);if(i===0){const d={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[s.dir]||[1,0];for(const z of [-1,1])ellipse(c,x+15+d[0]*5-d[1]*z*6,y+15+d[1]*5+d[0]*z*6,2.3,2.3,neo?"#08353a":"#e3f4c9");}}
 if(s.food){const x=s.food.x*30+15,y=s.food.y*30+15;if(neo){glow(c,x,y,25,"#ff6dbf80");poly(c,[[x,y-12],[x+11,y],[x,y+12],[x-11,y]],"#ff71b7","#ffd0ee");}else{rect(c,x-8,y-8,16,16,2,"#a64239");rect(c,x-2,y-12,5,5,1,"#3a6538");}}
}
function car(c,s,k){const night=k==="night";surface(c,"car-"+k,720,q=>{bg(q,720,night?"#10182c":"#d7ac6a",night?"#27122e":"#b88b52");q.fillStyle=night?"#1a233b":"#555454";q.fillRect(85,0,550,H);for(const x of [85,635])line(q,x,0,x,H,night?"#40e5ed":"#e8dbbb",3);const r=rng(5621);if(!night){for(let i=0;i<900;i++){const x=r()*720,y=r()*H;q.fillStyle=i%2?"#3b2b1619":"#fff3bc28";q.fillRect(x,y,1+r()*3,1+r()*2);}for(let i=0;i<22;i++){const x=i%2?18+r()*43:657+r()*43,y=r()*H;ellipse(q,x,y,4+r()*7,3+r()*4,"#9b754c");}}});
 const shift=(s.elapsed||0)*(230+Math.min(390,(s.elapsed||0)*6))%80;
 for(let y=shift-80;y<H;y+=80){for(const x of [270,450])line(c,x,y,x,y+38,night?"#74ccf18a":"#f1e5c5",3);if(night)for(const [x,col] of [[34,"#d76aff"],[686,"#37e1f8"]]){rect(c,x-18,y,36,42,3,"#16283a",col);line(c,x-12,y+9,x+12,y+9,col,2);glow(c,x,y+15,36,col+"26");}}
 const draw=(x,y,id,col)=>{ellipse(c,x+3,y+4,30,44,"#00000060");if(night)glow(c,x,y,52,col+"45");if(!A.sprite(c,id,x,y,53,83)){rect(c,x-24,y-40,48,80,9,gradient(c,x-24,y,x+24,y,[[0,"#162436"],[.38,col],[1,"#182a43"]]),"#a8b8c4");rect(c,x-17,y-23,34,19,4,"#152436");rect(c,x-16,y+14,32,15,4,"#243d56");}for(const z of [-15,15])rect(c,x+z-5,y-39,10,4,2,night?"#c7f6ff":"#fff3c4");};
 for(const o of s.objects)draw(o.x,o.y,"car2",night?"#fa66b2":"#d77b38");draw(s.x,s.y,"car1",night?"#50e7ff":"#5ab5c6");
}
function brick(c,s,k){const neo=k==="neon";surface(c,"brick-"+k,720,q=>{bg(q,720,neo?"#080c24":"#111522",neo?"#281044":"#252938");if(neo)grid(q,720,28,"#875afa1c");else for(let y=0;y<H;y+=5)line(q,0,y,720,y,"#00000015");});
 for(const b of s.blocks)if(b.live){const col=color[Math.floor((b.y-40)/25)%color.length]||color[0];if(neo)glow(c,b.x+38,b.y+10,40,col+"24");rect(c,b.x,b.y,76,20,neo?4:0,neo?col+"33":col,neo?col:"#141826");if(neo)line(c,b.x+5,b.y+3,b.x+71,b.y+3,col,2);else rect(c,b.x+3,b.y+3,70,3,0,"#ffffff60");}
 rect(c,s.x-58,432,116,12,neo?6:0,neo?"#70e5ff":"#efefed",neo?"#dcfbff":"#242d44");if(neo){glow(c,s.bx,s.by,22,"#83ddff77");shine(c,s.bx,s.by,8,"#bcefff",true);}else rect(c,s.bx-7,s.by-7,14,14,1,"#fff4c5");text(c,14,20,"LIVES "+s.lives,11,neo?"#b9f5ff":"#ddd");
}
function hockey(c,s,k){const w=s.w,neo=k==="neon",edge=neo?"#42eaff":"#e1c075",team=neo?"#ff53c9":"#ce454c",blue=neo?"#48e6fd":"#2456ad";surface(c,"hockey-"+k,w,q=>{
 bg(q,w,neo?"#0b132b":"#233549",neo?"#241137":"#1c293a");
 rect(q,11,11,w-22,458,16,neo?"#11152b":"#bba46f",edge);rect(q,26,27,w-52,426,10,gradient(q,0,0,w,H,neo?[[0,"#0f2039"],[1,"#261641"]]:[[0,"#fbf9e9"],[1,"#d6dbe5"]]),edge);
 for(let x=42;x<w-35;x+=16)for(let y=43;y<442;y+=16)ellipse(q,x,y,.65,.65,neo?"#8c7bd540":"#667c8d25");
 line(q,w/2,28,w/2,452,edge,2);q.strokeStyle=edge;q.lineWidth=2;q.beginPath();q.arc(w/2,240,63,0,TAU);q.stroke();
 for(const [x,flip,col] of [[27,1,blue],[w-27,-1,team]]){q.beginPath();q.arc(x,240,89,flip===1?-PI/2:PI/2,flip===1?PI/2:PI*1.5);q.strokeStyle=col;q.lineWidth=3;q.stroke();rect(q,x-7,178,14,124,4,"#051324",col);}
 text(q,w*.25,64,"PLAYER",13,blue,"center");text(q,w*.75,64,"COMPUTER",13,team,"center");text(q,w/2,433,neo?"NEON TABLE":"CHAMPIONSHIP TABLE",11,neo?"#ad98e9":"#6f7e94","center");});
 for(const [p,col] of [[s.player,blue],[s.cpu,team]]){shine(c,p.x,p.y,23,col,neo);shine(c,p.x,p.y,12,col,neo);}ellipse(c,s.puck.x,s.puck.y,11,11,neo?"#f7f8ff":"#1a2637",neo?"#52eaff":null);if(neo)glow(c,s.puck.x,s.puck.y,19,"#7de6ff44");particles(c,s);rect(c,w/2-50,36,100,43,8,neo?"#172039":"#283d55",edge);text(c,w/2,65,s.playerGoals+" : "+s.cpuGoals,22,"#fff","center");if(s.serve>0)text(c,w/2,115,s.message,14,neo?"#bef7ff":"#40536f","center");
}
function bubble(c,s,k){const w=s.w,neo=k==="cosmic",pal=neo?color:candy;surface(c,"bubble-"+k,w,q=>{bg(q,w,neo?"#090c24":"#ffe0ee",neo?"#251248":"#d9ebff");const r=rng(627);for(let i=0;i<95;i++){const x=r()*w,y=r()*H,z=3+r()*12;ellipse(q,x,y,neo?z*.12:z,neo?z*.12:z,neo?"#b8d7ff55":"#fff7ff65");}rect(q,12,12,w-24,405,12,neo?"#0a153277":"#fffafd55",neo?"#9b78ef":"#fff");line(q,25,393,w-25,393,neo?"#f66ba8":"#c5789b",1.5);rect(q,18,429,w-36,37,10,neo?"#171b3f":"#fff6fc",neo?"#6967af":"#dfbad9");});
 const p=i=>{const row=Math.floor(i/s.cols);return {x:(w-(s.cols-1)*34-17)/2+(i%s.cols)*34+(row%2)*17,y:44+row*29.45};};
 const dot=(x,y,col,r=16.2)=>shine(c,x,y,r,pal[(col||1)-1]||pal[0],neo);
 for(let i=0;i<s.board.length;i++)if(s.board[i]){const a=p(i);dot(a.x,a.y,s.board[i]);}
 const l=(w-(s.cols-1)*34-17)/2-1,h=(w+(s.cols-1)*34+17)/2+1;let x=w/2,y=448,dx=Math.cos(s.angle)*12,dy=Math.sin(s.angle)*12;
 for(let i=0;i<42;i++){x+=dx;y+=dy;if(x<l||x>h){x=clamp(x,l,h);dx*=-1;}if(y<44||s.board.some((v,j)=>v&&Math.hypot(p(j).x-x,p(j).y-y)<32))break;ellipse(c,x,y,2,2,neo?"#e5aaff":"#9b619c");}
 c.save();c.translate(w/2,448);c.rotate(s.angle+PI/2);rect(c,-9,-33,18,38,6,neo?"#6553ae":"#d999bd",neo?"#d7bfff":"#fff");c.restore();dot(w/2,448,s.next);
 for(const a of s.falls||[])dot(a.x,a.y,a.color);if(s.shot)dot(s.shot.x,s.shot.y,s.shot.color);particles(c,s);text(c,31,450,"NEXT",10,neo?"#c7c5ff":"#78537b");dot(85,448,s.queued,12);for(let i=0;i<5;i++)ellipse(c,w-32-i*15,448,5,5,i<5-s.misses?(neo?"#a1c9ff":"#c179b5"):(neo?"#403963":"#ead0e3"));
}
function fruit(c,s,k){const w=s.w,t=k==="tropical";surface(c,"fruit-"+k,w,q=>{bg(q,w,t?"#274c32":"#384047",t?"#102f28":"#111b23");const r=rng(1120);if(t){for(let x=-35;x<w+45;x+=65){q.fillStyle=gradient(q,x,0,x+62,0,[[0,"#172e20"],[.4,"#60864b"],[.7,"#3a653b"],[1,"#223c27"]]);q.fillRect(x,0,62,H);for(let y=0;y<H;y+=96)line(q,x,y,x+62,y,"#152c2688",3);}for(let i=0;i<26;i++){const x=r()*w,y=r()<.5?20:H-15;poly(q,[[x,y],[x+35,y+(r()-.5)*50],[x+73,y+(r()-.5)*90],[x+31,y+13]],"#8db65b48");}}else{for(let i=0;i<4200;i++){q.fillStyle=i%2?"#ecf3f518":"#00000022";q.fillRect(r()*w,r()*H,1+r()*3,1);}for(let i=0;i<26;i++){const x=r()*w,y=r()*H;line(q,x,y,x+40+r()*110,y+r()*5,"#a8b2b319",.7);}}q.fillStyle=radial(q,w/2,H*.45,Math.max(w,H)*.7,"#00000000");q.fillRect(0,0,w,H);});
 for(const a of s.stains||[]){c.globalAlpha=.23;ellipse(c,a.x,a.y,a.r,a.r*.53,a.color);c.globalAlpha=1;}
 for(const p of s.pieces||[])A.fruitArt(c,p.x,p.y,p.r,p.color,p.rot,p.side);for(const f of s.objects)A.fruitArt(c,f.x,f.y,f.r,f.color,f.rot||0,0,f.bomb);particles(c,s);
 for(const p of s.trail){c.save();c.globalAlpha=clamp(p.life*5,0,1);c.shadowColor=t?"#f5f2b8":"#71dbff";c.shadowBlur=12;c.lineCap="round";line(c,p.x,p.y,p.xx,p.yy,t?"#fff7d9":"#e5fbff",3+p.life*12);c.restore();}
 for(let i=0;i<s.lives;i++)A.fruitArt(c,21+i*26,22,9,0,0);if(s.combo>=2&&s.comboTime>0)text(c,w/2,112,s.combo+" FRUIT COMBO!",22,t?"#fff0ac":"#d3f5ff","center");
}
function craft(c,x,y,size,col,enemy,neo){c.save();c.translate(x,y);if(enemy)c.rotate(PI);if(neo)glow(c,0,0,size*.9,col+"55");const z=size*.46;poly(c,[[0,-z],[z*.32,-z*.25],[z,0],[z*.9,z*.68],[z*.35,z*.38],[0,z*.82],[-z*.35,z*.38],[-z*.9,z*.68],[-z,0],[-z*.32,-z*.25]],gradient(c,-z,-z,z,z,[[0,"#f7faff"],[.3,col],[1,neo?"#191d50":"#293f47"]]),col);poly(c,[[0,-z*.58],[z*.21,0],[0,z*.22],[-z*.21,0]],"#19243b","#e2f8fd");c.restore();}
function galaxy(c,s,k){const w=s.w,neo=k==="neon";surface(c,"galaxy-"+k,w,q=>{bg(q,w,neo?"#080923":"#061a20",neo?"#2d0a42":"#1c3634");const r=rng(248);for(let i=0;i<500;i++)ellipse(q,r()*w,r()*H,.4+r()*.85,.4+r()*.85,neo?"#d9bbff77":"#b5ebd877");if(neo){for(let i=0;i<20;i++)glow(q,r()*w,r()*H,60+r()*130,["#9b3aed20","#1d9bfc25","#e650b71f"][i%3]);for(let y=H-90;y<H;y+=17)line(q,0,y,w,y,"#ab55f323");}else{glow(q,w*.84,115,120,"#a9e9ba44");ellipse(q,w*.84,115,73,73,gradient(q,w*.8,60,w*.9,180,[[0,"#9bbf9b"],[.38,"#426a5f"],[1,"#122e36"]]),"#87b3a6");for(let i=0;i<18;i++)ellipse(q,w*.84+(r()-.5)*95,115+(r()-.5)*85,4+r()*11,3+r()*6,"#203d3a44");}});
 for(const e of s.enemies){const size=e.boss?76:38;const col=neo?["#f477ff","#78e4ff","#ffcf65"][e.kind%3]:["#b2ee6a","#ed9d55","#7cdac1"][e.kind%3];craft(c,e.x,e.y,size,col,true,neo);if(e.boss){rect(c,e.x-28,e.y-size*.55,56,4,2,"#301b32");rect(c,e.x-28,e.y-size*.55,56*clamp(e.hp/(s.level===10?18:10),0,1),4,2,col);}}
 for(const b of s.shots){c.save();c.shadowBlur=neo?12:5;c.shadowColor=s.boost>0?"#ffda62":"#76f2ff";rect(c,b.x-1.7,b.y-12,3.4,s.boost>0?23:15,1.5,s.boost>0?"#fff3a4":"#c7f2ff");c.restore();}
 for(const b of s.enemyShots){glow(c,b.x,b.y,11,"#ff754d80");ellipse(c,b.x,b.y,3.2,4.5,"#ffb66c");}
 for(const p of s.powerups){glow(c,p.x,p.y,23,"#4af5cb70");poly(c,[[p.x,p.y-12],[p.x+11,p.y],[p.x,p.y+12],[p.x-11,p.y]],"#6becc7","#e7ffff");text(c,p.x,p.y+3,"+",13,"#184c61","center");}
 if(s.hit===0||Math.floor(s.hit*12)%2===0){glow(c,s.x,s.y+19,25,"#6bf4ff55");craft(c,s.x,s.y,53,neo?"#55e9ff":"#a4e8bd",false,neo);}particles(c,s);for(let i=0;i<s.lives;i++)text(c,20+i*18,21,"◆",13,"#7ce5f9");if(s.boost>0)text(c,w-18,21,"DOUBLE FIRE  "+Math.ceil(s.boost)+"s",11,"#ffdf8e","right");
}
function perspectiveCar(c,s){
 const mid=360,horizon=135;bg(c,720,"#0c1639","#6b3869");glow(c,470,118,123,"#f7a56566");ellipse(c,470,118,40,40,"#f3b67b");
 const rnd=rng(591);for(let i=0;i<38;i++){const side=i%2?1:-1,x=mid+side*(30+rnd()*340),w=12+rnd()*43,h=25+rnd()*108;rect(c,x-w/2,horizon-h,w,h,0,i%3?"#182645":"#293455");for(let k=0;k<6;k++)rect(c,x-w/2+4,horizon-h+8+k*13,Math.max(1,w-8),2,0,i%2?"#f7cd8866":"#58cbf566");}
 poly(c,[[0,480],[mid-35,horizon],[mid+35,horizon],[720,480]],"#27364b");poly(c,[[34,480],[mid-20,horizon],[mid+20,horizon],[686,480]],gradient(c,0,horizon,0,480,[[0,"#39475b"],[1,"#0d1727"]]));
 for(const n of [-1,1]){line(c,mid+n*22,horizon,mid+n*326,480,"#85e6fa",3);for(let j=0;j<18;j++){const t=(j/18+(s.elapsed||0)*.45)%1,p=t*t,y=horizon+p*345,x=mid+n*(23+p*303);line(c,x,y,x+n*(2+17*p),y,"#ffbf87",Math.max(1,p*5));}}
 for(let j=0;j<20;j++){const t=(j/20+(s.elapsed||0)*.52)%1,p=t*t,y=horizon+p*345;for(const n of [-1,1])line(c,mid+n*(7+110*p),y,mid+n*(8+116*p),y+5+20*p,"#dce9ef88",1+4*p);}
 function carRear(x,y,k,player){const col=player?"#45a6cb":"#c85554";ellipse(c,x,y+9*k,59*k,15*k,"#0009");poly(c,[[x-46*k,y-6*k],[x-35*k,y-48*k],[x+35*k,y-48*k],[x+46*k,y-6*k]],gradient(c,x-48*k,y,x+48*k,y,[[0,"#20324a"],[.3,col],[.72,"#a8dae8"],[1,"#142235"]]),"#b2d6e888");poly(c,[[x-25*k,y-46*k],[x-17*k,y-65*k],[x+17*k,y-65*k],[x+25*k,y-46*k]],"#2d4a66","#b8dceb");rect(c,x-48*k,y-20*k,96*k,26*k,5*k,"#172637","#62819a");for(const n of [-1,1]){glow(c,x+n*31*k,y-13*k,20*k,"#ff4b5988");rect(c,x+n*31*k-13*k,y-17*k,26*k,7*k,2*k,"#ff6170");rect(c,x+n*38*k-8*k,y+1*k,16*k,10*k,2*k,"#080e18");}rect(c,x-13*k,y-9*k,26*k,6*k,1*k,"#d8dce4");if(player){for(const n of [-1,1])glow(c,x+n*24*k,y+12*k,23*k,"#6ec5ff55");}}
 for(const o of [...s.objects].sort((a,b)=>a.y-b.y)){const p=clamp((o.y+60)/446,0,1.22),k=.15+.85*p;carRear(mid+(o.x-mid)*k,horizon+p*280,k,false);}
 carRear(s.x,420,1,true);text(c,20,24,"PERSPECTIVE HIGHWAY",12,"#d4e8ff");text(c,700,24,"LANE "+(s.lane+1),12,"#c4ecff","right");
}

const alternate={snake,car,brick,hockey,bubble,fruit,galaxy};
function draw(id,k,c,s){k=normal(id,k);if(root.AbeNewGames.catalog[id])root.AbeNewGames.draw(id,k,c,s);else if(id==="car"&&k==="perspective")perspectiveCar(c,s);else if(k==="classic")defaults[id]?.(c,s);else alternate[id]?.(c,s,k);}
function cardPalette(k){k=normal("cards",k);return k==="royal"?{table:"#592b3b",back:"#702d45",face:"#fff4d6",line:"#d6ac63",ink:"#432337",red:"#a72d4a"}:k==="neon"?{table:"#111f3f",back:"#192f58",face:"#17283f",line:"#75e5fb",ink:"#98f1ff",red:"#ff86c5"}:{table:"#253d38",back:"#29475a",face:"#eeeade",line:"#a7a394",ink:"#1b292e",red:"#912e36"};}
root.AbeGameStyles=Object.freeze({options,normal,name,draw,cardPalette});
})(typeof window!=="undefined"?window:globalThis);
