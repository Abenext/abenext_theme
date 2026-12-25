/* Pure game rules, independent of Desk, DOM and networking. */
(function(root){
"use strict";
const rand=(rng,n)=>Math.min(n-1,Math.floor(rng()*n));
const same=(a,b)=>a.x===b.x&&a.y===b.y;
const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
function food(body,rng){
 const cells=[];for(let y=0;y<16;y++)for(let x=0;x<24;x++)if(!body.some(p=>p.x===x&&p.y===y))cells.push({x,y});
 return cells.length?cells[rand(rng,cells.length)]:null;
}
function snake(rng=Math.random){const body=[{x:10,y:8},{x:9,y:8},{x:8,y:8}];return {body,dir:"right",next:"right",turn:false,food:food(body,rng),score:0,over:false};}
function turn(s,d){if(s.over||s.turn||!Object.hasOwn(dirs,d))return;const a=dirs[s.dir],b=dirs[d];if(a[0]+b[0]===0&&a[1]+b[1]===0||d===s.dir)return;s.next=d;s.turn=true;}
function snakeStep(s,rng=Math.random){if(s.over)return;s.dir=s.next;s.turn=false;const d=dirs[s.dir],head={x:s.body[0].x+d[0],y:s.body[0].y+d[1]},eat=s.food&&same(head,s.food);
 if(head.x<0||head.x>=24||head.y<0||head.y>=16||s.body.slice(0,eat?s.body.length:-1).some(p=>same(p,head))){s.over=true;return;}
 s.body.unshift(head);if(eat){s.score+=10;s.food=food(s.body,rng);if(!s.food)s.over=true;}else s.body.pop();
}
function runner(kind){return {kind,x:360,y:kind==="car"?386:400,lane:1,objects:[],spawn:0,elapsed:0,score:0,bonus:0,over:false};}
function lane(s,d){s.lane=Math.max(0,Math.min(2,s.lane+d));}
function runnerStep(s,dt,keys,rng=Math.random){
 if(s.over)return;dt=Math.max(0,Math.min(.05,dt));s.elapsed+=dt;
 if(s.kind==="car")s.x+=(180+s.lane*180-s.x)*Math.min(1,dt*14);
 else if(keys.target){s.x+= (Math.max(32,Math.min(688,keys.target.x))-s.x)*Math.min(1,dt*15);s.y+=(Math.max(55,Math.min(430,keys.target.y))-s.y)*Math.min(1,dt*15);}
 else{s.x=Math.max(32,Math.min(688,s.x+((keys.right?1:0)-(keys.left?1:0))*dt*360));s.y=Math.max(55,Math.min(430,s.y+((keys.down?1:0)-(keys.up?1:0))*dt*320));}
 s.spawn-=dt;
 if(s.spawn<=0){const car=s.kind==="car";s.objects.push({x:car?180+rand(rng,3)*180:35+rng()*650,y:-60,w:car?57:28+rng()*22,h:car?86:32,bonus:!car&&rng()<.22});s.spawn=Math.max(car?.44:.22,(car?.95:.68)-s.elapsed*.007);}
 const speed=(s.kind==="car"?220:165)+Math.min(390,s.elapsed*6);
 for(const o of s.objects){o.y+=speed*dt;if(Math.abs(s.x-o.x)<(o.w/2+23)&&Math.abs(s.y-o.y)<(o.h/2+(s.kind==="car"?35:21))&&!o.hit){o.hit=true;if(o.bonus)s.bonus+=40;else s.over=true;}}
 s.objects=s.objects.filter(o=>!o.hit&&o.y<560);s.score=Math.floor(s.elapsed*10)+s.bonus;
}
function cards(rng=Math.random,pairs=8){pairs=Math.max(8,Math.min(12,Math.floor(pairs)||8));const deck=Array.from({length:pairs*2},(_,i)=>i%pairs);for(let i=deck.length-1;i>0;i--){const j=rand(rng,i+1);[deck[i],deck[j]]=[deck[j],deck[i]];}return {deck,open:[],matched:new Set(),moves:0,over:false};}
function flip(s,i){if(s.over||s.open.length===2||!Number.isInteger(i)||i<0||i>=s.deck.length||s.open.includes(i)||s.matched.has(i))return "ignored";s.open.push(i);if(s.open.length===1)return "first";s.moves++;const [a,b]=s.open;if(s.deck[a]===s.deck[b]){s.matched.add(a);s.matched.add(b);s.open=[];s.over=s.matched.size===s.deck.length;return s.over?"won":"match";}return "miss";}
function close(s){if(s.open.length===2)s.open=[];}
root.AbeGameEngine=Object.freeze({snake,turn,snakeStep,runner,lane,runnerStep,cards,flip,close});
})(typeof window!=="undefined"?window:globalThis);