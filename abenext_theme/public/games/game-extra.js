/* Additional offline arcade and puzzle rules. */
(function(root){
"use strict";
const random=(r,n)=>Math.min(n-1,Math.floor(r()*n));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function brick(){return {x:360,bx:360,by:340,vx:180,vy:-260,lives:3,score:0,over:false,won:false,blocks:Array.from({length:48},(_,i)=>({x:42+i%8*80,y:40+Math.floor(i/8)*25,live:true}))};}
function brickStep(s,dt,keys){
 if(s.over)return;dt=clamp(dt,0,.025);s.x=clamp(s.x+((keys.right?1:0)-(keys.left?1:0))*dt*440,58,662);
 s.bx+=s.vx*dt;s.by+=s.vy*dt;
 if(s.bx<8||s.bx>712){s.bx=clamp(s.bx,8,712);s.vx*=-1;}
 if(s.by<8){s.by=8;s.vy=Math.abs(s.vy);}
 if(s.vy>0&&s.by>=424&&s.by<=444&&Math.abs(s.bx-s.x)<=64){s.by=423;s.vy=-Math.min(470,Math.abs(s.vy)+6);s.vx=(s.bx-s.x)*5.2;if(Math.abs(s.vx)<50)s.vx=s.vx<0?-50:50;}
 for(const b of s.blocks){if(b.live&&s.bx+8>=b.x&&s.bx-8<=b.x+76&&s.by+8>=b.y&&s.by-8<=b.y+20){b.live=false;s.score+=10;s.vy*=-1;s.by+=Math.sign(s.vy)*4;break;}}
 if(s.blocks.every(b=>!b.live)){s.over=s.won=true;return;}
 if(s.by>493){s.lives--;if(!s.lives){s.over=true;return;}s.bx=s.x;s.by=340;s.vx=180;s.vy=-260;}
}
function spawn(s,r){const empty=s.board.map((v,i)=>v?null:i).filter(i=>i!==null);if(empty.length)s.board[empty[random(r,empty.length)]]=r()<.9?2:4;}
function tiles(r=Math.random){const s={board:Array(16).fill(0),score:0,over:false,won:false};spawn(s,r);spawn(s,r);return s;}
function tileMove(s,d,r=Math.random){
 if(s.over||!["left","right","up","down"].includes(d))return false;
 const before=s.board.slice();for(let k=0;k<4;k++){
 const ids=Array.from({length:4},(_,i)=>d==="left"?k*4+i:d==="right"?k*4+3-i:d==="up"?i*4+k:(3-i)*4+k);
 const vals=ids.map(i=>s.board[i]).filter(Boolean),merged=[];
 for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){const v=vals[i]*2;merged.push(v);s.score+=v;i++;}else merged.push(vals[i]);}
 ids.forEach((id,i)=>s.board[id]=merged[i]||0);}
 if(before.every((v,i)=>v===s.board[i]))return false;spawn(s,r);if(s.board.includes(2048))s.won=true;
 if(!s.board.includes(0)&&!s.board.some((v,i)=>(i%4!==3&&v===s.board[i+1])||(i<12&&v===s.board[i+4])))s.over=true;return true;
}
const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winner(b){return wins.map(a=>a.map(i=>b[i])).find(a=>a[0]&&a.every(v=>v===a[0]))?.[0]||null;}
function tic(){return {board:Array(9).fill(""),score:0,over:false,won:false,draw:false};}
function ticMove(s,i,r=Math.random){if(s.over||!Number.isInteger(i)||i<0||i>8||s.board[i])return false;
 const b=s.board;b[i]="X";if(winner(b)==="X"){s.score=100;s.won=s.over=true;return true;}
 const free=b.map((v,j)=>v?null:j).filter(j=>j!==null);if(!free.length){s.draw=s.over=true;s.score=25;return true;}
 const tryWin=mark=>free.find(j=>{b[j]=mark;const yes=winner(b)===mark;b[j]="";return yes;});
 const pick=tryWin("O")??tryWin("X")??(b[4]===""?4:free[random(r,free.length)]);
 b[pick]="O";if(winner(b)==="O")s.over=true;else if(b.every(Boolean)){s.draw=s.over=true;s.score=25;}return true;
}
function mines(){return {board:Array(64).fill(0),shown:new Set(),flags:new Set(),seeded:false,score:0,over:false,won:false};}
function adjacent(i){const a=[];for(let y=Math.max(0,Math.floor(i/8)-1);y<=Math.min(7,Math.floor(i/8)+1);y++)for(let x=Math.max(0,i%8-1);x<=Math.min(7,i%8+1);x++)if(y*8+x!==i)a.push(y*8+x);return a;}
function mineMove(s,i,flag=false,r=Math.random){
 if(s.over||!Number.isInteger(i)||i<0||i>=64||s.shown.has(i))return false;
 if(flag){if(s.flags.has(i))s.flags.delete(i);else if(s.flags.size<10)s.flags.add(i);return true;}
 if(s.flags.has(i))return false;
 if(!s.seeded){const allowed=Array.from({length:64},(_,j)=>j).filter(j=>j!==i&&!adjacent(i).includes(j));for(let n=0;n<10;n++)s.board[allowed.splice(random(r,allowed.length),1)[0]]=-1;s.board=s.board.map((v,j)=>v===-1?-1:adjacent(j).filter(k=>s.board[k]===-1).length);s.seeded=true;}
 if(s.board[i]===-1){s.over=true;return true;}
 const todo=[i];while(todo.length){const j=todo.pop();if(s.shown.has(j)||s.flags.has(j)||s.board[j]===-1)continue;s.shown.add(j);if(s.board[j]===0)todo.push(...adjacent(j));}
 s.score=s.shown.size*10;if(s.shown.size===54)s.over=s.won=true;return true;
}
root.AbeExtraGames=Object.freeze({brick,brickStep,tiles,tileMove,tic,ticMove,mines,mineMove});
})(typeof window!=="undefined"?window:globalThis);
