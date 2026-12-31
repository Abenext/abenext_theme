/* Carrom, Cricket, Connect 4 and Pakki Paanch. Original vector art, no remote assets.
 * One module, one shape for all four: rules (mirrored by game_more_rules.py, which decides
 * online matches), a computer player, touch/mouse input, short animations and drawing.
 * Board coordinates are 720 x 480; a phone shows only the part that boardView() names. */
(function(root){
"use strict";
const W=720,H=480,PI=Math.PI,TAU=PI*2,IDS=["carrom","cricket","four","paanch"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),copy=b=>JSON.parse(JSON.stringify(b));
const below=n=>Math.floor(Math.random()*n),narrow=v=>!!v&&v.w<600;
const has=id=>IDS.includes(id);
const catalog={
 carrom:[["classic","Classic Maple"],["walnut","Dark Walnut"]],
 cricket:[["classic","Day Match"],["night","Night Match"]],
 four:[["classic","Classic Blue"],["wood","Wooden Rack"],["neon","Neon Grid"]],
 paanch:[["classic","Truck Art"],["night","Night Table"]]
};
/* ---- drawing helpers ---- */
function rect(c,x,y,w,h,r,fill,stroke,lw=1){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
function disc(c,x,y,r,fill,stroke,lw=1){c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
function line(c,x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function poly(c,p,fill){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
function grad(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([a,b])=>g.addColorStop(a,b));return g;}
function ball(c,x,y,r,hi,mid,low){const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,hi);g.addColorStop(.55,mid);g.addColorStop(1,low);disc(c,x,y,r,g);}
function txt(c,x,y,t,size=12,col="#fff",align="center",weight=700){c.font=weight+" "+size+"px system-ui,sans-serif";c.fillStyle=col;c.textAlign=align;c.textBaseline="middle";c.fillText(t,x,y);}
function seatCard(c,x,title,rows,color,on){
 rect(c,x,48,118,104,10,on?grad(c,x,48,x+118,152,[[0,color],[1,"#14202f"]]):"#152131e0",on?"#ffe3a3":"#ffffff30");
 disc(c,x+18,68,8,color,"#ffffffaa");txt(c,x+32,69,title,12,"#fff","left");
 rows.forEach((t,i)=>txt(c,x+11,94+i*20,t,i?11:14,i?"#c6d2e2":"#fff","left"));
}
/* ==== Connect 4 ==== */
const fourLines=[];
for(let r=0;r<6;r++)for(let q=0;q<7;q++)for(const [a,b] of [[0,1],[1,0],[1,1],[1,-1]]){
 const er=r+a*3,eq=q+b*3;if(er>5||eq>6||eq<0)continue;fourLines.push([0,1,2,3].map(k=>(r+a*k)*7+q+b*k));
}
const fourRow=(cells,col)=>{for(let r=5;r>=0;r--)if(!cells[r*7+col])return r;return -1;};
const fourWin=(cells,seat)=>fourLines.find(l=>l.every(i=>cells[i]===seat))||null;
const four={
 initial(){return {cells:Array(42).fill(0),turn:1,winner:null,last:null,line:null,message:"Drop a disc in any column",reason:""};},
 apply(b,seat,a){
  if(a?.type!=="drop"||!Number.isInteger(a.col)||a.col<0||a.col>6)throw Error("Invalid column");
  const r=fourRow(b.cells,a.col);if(r<0)throw Error("That column is full");
  const i=r*7+a.col;b.cells[i]=seat;b.last=i;b.line=fourWin(b.cells,seat);
  if(b.line){b.winner=seat;b.reason="four in a row";b.message="Four in a row!";}
  else if(b.cells.every(Boolean)){b.winner=0;b.reason="board full";b.message="Board full";}
  else{b.turn=3-seat;b.message="Drop a disc in any column";}
 },
 points(b,seat){return b.winner===seat?300:b.winner===0?100:0;},
 think(b,level){
  const order=[3,2,4,1,5,0,6],cells=b.cells.slice(),me=b.turn,depth=[1,2,2,3,3,4,4,5,6,6][level-1],slip=Math.max(0,.34-level*.045);
  const value=()=>{let v=0;for(const l of fourLines){let m=0,o=0;for(const i of l)cells[i]===me?m++:cells[i]&&o++;if(!o)v+=[0,1,8,40,0][m];else if(!m)v-=[0,1,9,55,0][o];}for(let r=0;r<6;r++)v+=cells[r*7+3]===me?4:cells[r*7+3]?-4:0;return v;};
  const wins=(i,s)=>{const r=Math.floor(i/7),q=i%7;for(const [a,b2] of [[0,1],[1,0],[1,1],[1,-1]]){let n=1;for(const d of [1,-1])for(let k=1;k<4;k++){const y=r+a*k*d,x=q+b2*k*d;if(y<0||y>5||x<0||x>6||cells[y*7+x]!==s)break;n++;}if(n>=4)return true;}return false;};
  function go(s,d,lo,hi){
   if(!d)return value();let any=false,best=s===me?-1e9:1e9;
   for(const q of order){const r=fourRow(cells,q);if(r<0)continue;any=true;const i=r*7+q;cells[i]=s;
    const v=wins(i,s)?(s===me?1e5+d:-1e5-d):go(3-s,d-1,lo,hi);cells[i]=0;
    if(s===me){best=Math.max(best,v);lo=Math.max(lo,v);}else{best=Math.min(best,v);hi=Math.min(hi,v);}if(lo>=hi)break;}
   return any?best:0;
  }
  const open=order.filter(q=>fourRow(cells,q)>=0);if(Math.random()<slip)return {type:"drop",col:open[below(open.length)]};
  let pick=open[0],top=-1e9;
  for(const q of open){const i=fourRow(cells,q)*7+q;cells[i]=me;const v=wins(i,me)?1e6:go(3-me,depth-1,-1e9,1e9)+Math.random();cells[i]=0;if(v>top){top=v;pick=q;}}
  return {type:"drop",col:pick};
 },
 ui(){return {col:null};},
 input(b,seat,ui,kind,x){
  const q=Math.floor((x-143)/62),col=q>=0&&q<7?q:null;
  if(kind==="move"||kind==="down"){const old=ui.col;ui.col=col;return {changed:old!==col};}
  if(kind==="up"&&col!==null&&fourRow(b.cells,col)>=0){ui.col=null;return {action:{type:"drop",col}};}
  return {};
 },
 transition(o,n){return n.last===null||n.last===o.last?null:{dur:.16+.055*Math.floor(n.last/7),seat:n.cells[n.last],cell:n.last,board:o,end:"pool-hit"};},
 panel(){return ["First disc","Second disc"];},
 draw(c,b,o){
  const k=o.skin,P=k==="wood"?{a:"#4a3322",z:"#1f150e",f:["#b9824a","#8a5a2c"],h:"#2b1c10",d:[["#fff0d0","#e8c07a","#a87430"],["#b9604a","#7c2c1e","#43130c"]]}:k==="neon"?{a:"#0b0f2a",z:"#1c0b33",f:["#1c2a66","#131b47"],h:"#070a1c",d:[["#c9fbff","#27d3f2","#0a6f97"],["#ffd0ef","#ff4aa8","#9b1364"]]}:{a:"#dfeaf7",z:"#a9c3e2",f:["#2f6fe0","#1f4fb4"],h:"#dbe7f6",d:[["#fff3b8","#ffc928","#d48c06"],["#ffc2ba","#ef3f35","#a3150f"]]};
  c.fillStyle=grad(c,0,0,W,H,[[0,P.a],[1,P.z]]);c.fillRect(0,0,W,H);
  const X=q=>174+q*62,Y=r=>115+r*62-4;
  if(o.active&&o.ui?.col!=null&&!o.anim)ball(c,X(o.ui.col),52,25,...P.d[o.seat-1]);
  if(o.anim){const a=o.anim,r=Math.floor(a.cell/7),p=clamp(a.t/a.dur,0,1);ball(c,X(a.cell%7),52+(Y(r)-52)*p*p,26,...P.d[a.seat-1]);}
  c.save();c.beginPath();if(c.roundRect)c.roundRect(135,76,450,388,18);else c.rect(135,76,450,388);
  for(let i=0;i<42;i++){const x=X(i%7),y=Y(Math.floor(i/7));c.moveTo(x+26,y);c.arc(x,y,26,0,TAU,true);}
  c.fillStyle=grad(c,0,76,0,464,[[0,P.f[0]],[1,P.f[1]]]);c.fill("evenodd");c.restore();
  for(let i=0;i<42;i++){const x=X(i%7),y=Y(Math.floor(i/7)),v=b.cells[i];if(v)ball(c,x,y,26,...P.d[v-1]);disc(c,x,y,26.5,null,"#0000003a",2);if(v)disc(c,x,y,17,null,"#00000022",2);}
  if(b.line){for(const i of b.line)disc(c,X(i%7),Y(Math.floor(i/7)),24,null,"#fff",4);}
  else if(b.last!==null&&!o.anim)disc(c,X(b.last%7),Y(Math.floor(b.last/7)),7,"#ffffffcc");
  if(!narrow(o.view)){const col=[P.d[0][1],P.d[1][1]];
   seatCard(c,8,"YOU",[o.turn===o.seat?"YOUR TURN":"WAIT","Connect four","in a row"],col[o.seat-1],o.turn===o.seat);
   seatCard(c,594,o.rival,[o.turn===3-o.seat?"PLAYING":"WAIT"],col[2-o.seat],o.turn===3-o.seat);}
 }
};
/* ==== Pakki Paanch: rules and board order from the owner's own first version ==== */
const CORNER=new Set([0,9,90,99]),LAYOUT=Array(100).fill(null),WINDOWS=[],AT=Array.from({length:100},()=>[]);
{const path=[];for(let r=0;r<5;r++)for(let k=0;k<10;k++){const i=r*10+(r%2?9-k:k);if(!CORNER.has(i))path.push(i);}
 const cards=[..."SDCH"].flatMap(s=>[..."23456789TQKA"].map(r=>r+s));path.forEach((i,k)=>{LAYOUT[i]=LAYOUT[99-i]=cards[k];});
 for(let r=0;r<10;r++)for(let q=0;q<10;q++)for(const [a,b] of [[0,1],[1,0],[1,1],[1,-1]]){const er=r+a*4,eq=q+b*4;if(er>9||eq>9||eq<0)continue;const w=[0,1,2,3,4].map(k=>(r+a*k)*10+q+b*k);WINDOWS.push(w);w.forEach(i=>AT[i].push(w));}}
const eyeOne=c=>c==="JS"||c==="JH",eyeTwo=c=>c==="JD"||c==="JC";
function shuffle(a,rng=below){for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const lineCount=(b,s)=>b.lines.filter(l=>l.seat===s).length;
function spots(b,s,card){const out=[];for(let i=0;i<100;i++){if(CORNER.has(i))continue;if(eyeOne(card)?b.chips[i]===3-s&&!b.locked[i]:!b.chips[i]&&(eyeTwo(card)||LAYOUT[i]===card))out.push(i);}return out;}
function completes(b,w,s){let old=0,fresh=0;for(const i of w){if(CORNER.has(i))continue;if(b.chips[i]!==s)return false;b.locked[i]?old++:fresh++;}return old<=2&&fresh>=3;}
function newLines(b,cell,s){let best=[];for(const w of AT[cell]){if(!completes(b,w,s))continue;const mine=w.filter(i=>!CORNER.has(i)&&!b.locked[i]);mine.forEach(i=>b.locked[i]=1);const got=[w,...newLines(b,cell,s)];mine.forEach(i=>b.locked[i]=0);if(got.length>best.length)best=got;}return best;}
function takeCard(b,s,rng){if(!b.deck.length){b.deck=shuffle(b.gone,rng);b.gone=[];}if(b.deck.length)b.hands[s-1].push(b.deck.pop());}
function dropCard(b,s,card){const h=b.hands[s-1],k=h.indexOf(card);if(k<0)throw Error("That card is not in your hand");h.splice(k,1);b.gone.push(card);}
const dead=(b,s,card)=>!spots(b,s,card).length,stuck=(b,s)=>b.hands[s-1].every(k=>dead(b,s,k));
const BASE={own:[1,5,24,130,5000],stop:[.5,3,16,120,2600],held:.35,wild:170,eye:140,cut:[0,1,10,80,1300],open:50};
const EASY={...BASE,stop:[0,0,4,40,700],wild:0,eye:60},KEEP={...BASE,wild:900,eye:700};
function reach(b,w,s){let n=0,old=0;for(const i of w){if(CORNER.has(i)){n++;continue;}if(b.chips[i]===s){n++;if(b.locked[i])old++;}else if(b.chips[i])return -1;}return old>2?-1:n;}
function worth(b,cell,s,hand,k){let v=0;for(const w of AT[cell]){const a=reach(b,w,s),e=reach(b,w,3-s);if(a>=4&&lineCount(b,s)+1>=b.need)v+=1e6;else if(a>=0){let held=0;for(const i of w)if(i!==cell&&!b.chips[i]&&!CORNER.has(i)&&hand.includes(LAYOUT[i]))held++;v+=k.own[Math.min(a,4)]*(1+held*k.held);}if(e>=0)v+=(e>=4&&lineCount(b,3-s)+1>=b.need?3:1)*k.stop[Math.min(e,4)];}return v;}
function worthCut(b,cell,s,k){const e=3-s;let v=0;for(const w of AT[cell]){const n=reach(b,w,e);if(n>=0)v+=k.cut[Math.min(n,4)]*(n>=4&&lineCount(b,e)+1>=b.need?3:1);b.chips[cell]=0;const a=reach(b,w,s);b.chips[cell]=e;if(a>=3)v+=k.open*(a>=4?10:1);}return v;}
const cardName=k=>(k[0]==="T"?"10":k[0])+({S:"♠",H:"♥",D:"♦",C:"♣"})[k[1]];
function paanchLayout(v){return narrow(v)?{x:203,y:3,s:31.4,hx:203,hy:345,hw:43,hh:62,gap:2.1,cols:7,bx:290,by:424,bw:140,bh:36,tx:360,ty:331}:{x:12,y:15,s:45,hx:482,hy:196,hw:52,hh:76,gap:6,cols:4,bx:482,by:364,bw:226,bh:38,tx:595,ty:178};}
const paanch={
 initial(rng=below,need=2){
  const deck=[];for(let d=0;d<2;d++)for(const s of "SHDC")for(const r of "A23456789TQKJ")deck.push(r+s);shuffle(deck,rng);
  return {need,turn:1,deck,gone:[],hands:[deck.splice(0,7),deck.splice(0,7)],chips:Array(100).fill(0),locked:Array(100).fill(0),lines:[],swapped:0,winner:null,moves:0,last:null,message:"Make "+need+(need>1?" lines":" line")+" of five",reason:""};
 },
 apply(b,seat,a,rng=below){
  const kind=a?.type,card=a?.card;
  if(kind==="pass"){if(!b.swapped||!stuck(b,seat))throw Error("You still have a move");b.last={kind:"pass",seat};b.message="No move left, turn passed";b.turn=3-seat;b.swapped=0;b.moves++;return;}
  if(typeof card!=="string"||!b.hands[seat-1].includes(card))throw Error("That card is not in your hand");
  if(kind==="swap"){if(b.swapped||!dead(b,seat,card))throw Error("This card still has a place");dropCard(b,seat,card);takeCard(b,seat,rng);b.swapped=1;b.last={kind:"swap",seat,card};b.message="Card changed";return;}
  if(kind!=="play"||!spots(b,seat,card).includes(a.cell))throw Error("That card can't go there");
  dropCard(b,seat,card);const cell=a.cell;
  if(eyeOne(card)){b.chips[cell]=0;b.message=cardName(card)+" removed a chip";}
  else{
   b.chips[cell]=seat;const made=newLines(b,cell,seat);
   for(const w of made){w.forEach(i=>{if(!CORNER.has(i))b.locked[i]=1;});b.lines.push({seat,cells:w});}
   b.message=made.length?"Pakki paanch! A line is locked":"Played "+cardName(card);
   if(lineCount(b,seat)>=b.need){b.winner=seat;b.reason=b.need+(b.need>1?" lines":" line")+" of five";}
   else if(b.chips.every((v,i)=>v||CORNER.has(i))){const x=lineCount(b,1),y=lineCount(b,2);b.winner=x===y?0:x>y?1:2;b.reason="board full";}
  }
  takeCard(b,seat,rng);b.last={kind:"play",seat,card,cell};b.turn=3-seat;b.swapped=0;b.moves++;
 },
 points(b,seat){return lineCount(b,seat)*200+(b.winner===seat?300:0);},
 // Top levels: play the best few moves out in imagined games. The other hand is unknown, so it is dealt again each time.
 plan(b,ms){
  const s=b.turn,hand=b.hands[s-1],list=[];
  for(const card of new Set(hand)){const rest=hand.slice();rest.splice(rest.indexOf(card),1);for(const cell of spots(b,s,card))list.push({card,cell,v:eyeOne(card)?worthCut(b,cell,s,KEEP)-300:worth(b,cell,s,rest,KEEP)-(eyeTwo(card)?400:0),sum:0,n:0});}
  list.sort((x,y)=>y.v-x.v);if(!list.length)return null;if(list[0].v>=9e5||list.length===1)return list[0];
  const few=list.slice(0,6),end=Date.now()+ms,unseen=b.deck.concat(b.hands[2-s]);
  for(let k=0;k<24&&Date.now()<end;k++){const cards=shuffle(unseen.slice()),other=cards.splice(0,b.hands[2-s].length);
   for(const m of few){const x={...b,deck:cards.slice(),gone:b.gone.slice(),chips:b.chips.slice(),locked:b.locked.slice(),lines:b.lines.slice(),hands:s===1?[hand.slice(),other.slice()]:[other.slice(),hand.slice()]};
    this.apply(x,s,{type:"play",card:m.card,cell:m.cell});for(let d=0;d<14&&x.winner===null;d++)this.apply(x,x.turn,this.think(x,7));
    m.sum+=x.winner===s?1:x.winner?-1:(lineCount(x,s)-lineCount(x,3-s))*.45;m.n++;}}
  return few.reduce((x,y)=>y.sum/(y.n||1)>x.sum/(x.n||1)?y:x);
 },
 think(b,level){
  if(level>=8){const m=this.plan(b,(level-7)*70);if(m)return {type:"play",card:m.card,cell:m.cell};}
  const s=b.turn,hand=b.hands[s-1],k=level<=3?EASY:level<=6?BASE:KEEP,noise=level<=3?.95-level*.1:level<=6?.4:Math.max(0,.4-(level-6)*.1);
  if(level<=3&&Math.random()<.5-level*.1){const any=hand.filter(q=>q[0]!=="J").flatMap(card=>spots(b,s,card).map(cell=>({type:"play",card,cell})));if(any.length)return any[below(any.length)];}
  let best=null;
  for(const card of new Set(hand)){const rest=hand.slice();rest.splice(rest.indexOf(card),1);
   for(const cell of spots(b,s,card)){let v=eyeOne(card)?worthCut(b,cell,s,k)-k.eye:worth(b,cell,s,rest,k)-(eyeTwo(card)?k.wild:0);v-=Math.abs(v)*Math.random()*noise*(v>=1e6?0:1);if(!best||v>best.v)best={v,card,cell};}}
  if(best)return {type:"play",card:best.card,cell:best.cell};
  return b.swapped?{type:"pass"}:{type:"swap",card:hand[0]};
 },
 ui(){return {card:null};},
 input(b,seat,ui,kind,x,y,view){
  if(kind!=="up")return {};
  const L=paanchLayout(view),hand=b.hands[seat-1];
  if(ui.card!==null&&!hand.includes(ui.card))ui.card=null;
  for(let i=0;i<hand.length;i++){const X=L.hx+(i%L.cols)*(L.hw+L.gap),Y=L.hy+Math.floor(i/L.cols)*(L.hh+L.gap);if(x>=X&&x<=X+L.hw&&y>=Y-3&&y<=Y+L.hh+3){ui.card=ui.card===hand[i]&&ui.at===i?null:hand[i];ui.at=i;return {changed:true};}}
  if(x>=L.bx&&x<=L.bx+L.bw&&y>=L.by&&y<=L.by+L.bh){
   if(b.swapped&&stuck(b,seat))return {action:{type:"pass"}};
   if(ui.card&&!b.swapped&&dead(b,seat,ui.card)){const card=ui.card;ui.card=null;return {action:{type:"swap",card}};}
   return {};
  }
  const q=Math.floor((x-L.x)/L.s),r=Math.floor((y-L.y)/L.s);if(q<0||q>9||r<0||r>9)return {};
  const cell=r*10+q,card=ui.card&&spots(b,seat,ui.card).includes(cell)?ui.card:hand.find(h=>h[0]!=="J"&&spots(b,seat,h).includes(cell));
  if(!card)return {changed:true};
  ui.card=null;return {action:{type:"play",card,cell}};
 },
 transition(o,n){return n.moves!==o.moves&&n.last?.kind==="play"?{dur:n.lines.length>o.lines.length?1.1:.5,last:n.last,board:n,end:n.lines.length>o.lines.length?"score":"pool-hit"}:null;},
 panel(b){return [lineCount(b,1)+" / "+b.need+" lines",lineCount(b,2)+" / "+b.need+" lines"];},
 draw(c,b,o){
  const night=o.skin==="night",L=paanchLayout(o.view),small=narrow(o.view),hues=[["#bfe3ff","#2378d8","#0d3f80"],["#ffd2b8","#e2542b","#8c260c"]];
  c.fillStyle=night?grad(c,0,0,W,H,[[0,"#101a33"],[1,"#060a16"]]):grad(c,0,0,W,H,[[0,"#0f6b57"],[1,"#0a3f3a"]]);c.fillRect(0,0,W,H);
  rect(c,L.x-4,L.y-3,L.s*10+8,L.s*10+7,6,night?"#22305a":"#c8252f",night?"#6e83c4":"#ffd54a",2);
  const held=o.active&&!o.anim&&o.ui?.card&&b.hands[o.seat-1].includes(o.ui.card)?new Set(spots(b,o.seat,o.ui.card)):null,mine=o.active&&!o.anim&&!held?new Set(b.hands[o.seat-1].filter(k=>k[0]!=="J")):null;
  for(let i=0;i<100;i++){
   const X=L.x+(i%10)*L.s,Y=L.y+Math.floor(i/10)*L.s,s=L.s-1.6,k=LAYOUT[i],lit=held?held.has(i):mine?.has(k)&&!b.chips[i];
   rect(c,X+.8,Y+.8,s,s,3,k?(night?"#e3e6f2":"#fffaf0"):(night?"#3a4a86":"#ffd54a"),lit?"#12b76a":null,2.4);
   if(!k){const x=X+L.s/2,y=Y+L.s/2;c.beginPath();for(let a=0;a<10;a++){const q=a*PI/5-PI/2,z=(a%2?.17:.38)*L.s;c.lineTo(x+Math.cos(q)*z,y+Math.sin(q)*z);}c.closePath();c.fillStyle=night?"#ffd54a":"#c8252f";c.fill();continue;}
   const red=k[1]==="H"||k[1]==="D",ink=red?"#c8202c":"#1b2230",t=k[0]==="T"?"10":k[0],sym=({S:"♠",H:"♥",D:"♦",C:"♣"})[k[1]];
   txt(c,X+L.s*.3,Y+L.s*.3,t,L.s*.36,ink);txt(c,X+L.s*.64,Y+L.s*.66,sym,L.s*.5,ink);
   if(held&&!lit&&!b.chips[i])rect(c,X+.8,Y+.8,s,s,3,night?"#0a102099":"#0a3f3a88");
   if(b.chips[i]&&!(o.anim?.last.cell===i)){const x=X+L.s/2,y=Y+L.s/2,z=L.s*.37;disc(c,x+1,y+2,z,"#0005");ball(c,x,y,z,...hues[b.chips[i]-1]);disc(c,x,y,z*.62,null,"#ffffff88",1.3);if(b.locked[i])txt(c,x,y+.5,"★",z*1.05,"#ffe27a");if(held&&lit)disc(c,x,y,z+1,null,"#ff3b30",3);}
   if(b.last?.cell===i&&b.last.kind==="play"&&!o.anim)rect(c,X+1.5,Y+1.5,s-1.4,s-1.4,3,null,"#ffb300",2.2);
  }
  if(o.anim){const a=o.anim.last,p=clamp(o.anim.t/.4,0,1),x=L.x+(a.cell%10+.5)*L.s,y=L.y+(Math.floor(a.cell/10)+.5)*L.s,z=L.s*.37;if(eyeOne(a.card)){c.globalAlpha=1-p;ball(c,x,y-p*22,z,...hues[2-a.seat]);c.globalAlpha=1;}else ball(c,x,y-(1-p)*34,z*(1.7-.7*p),...hues[a.seat-1]);}
  for(const l of b.lines){const f=l.cells[0],t=l.cells[4],P=i=>[L.x+(i%10+.5)*L.s,L.y+(Math.floor(i/10)+.5)*L.s];line(c,...P(f),...P(t),hues[l.seat-1][1]+"99",4);}
  const hand=b.hands[o.seat-1];
  hand.forEach((k,i)=>{
   const X=L.hx+(i%L.cols)*(L.hw+L.gap),sel=o.ui?.card===k&&o.ui.at===i,Y=L.hy+Math.floor(i/L.cols)*(L.hh+L.gap)-(sel?6:0),red=k[1]==="H"||k[1]==="D",ink=red?"#c8202c":"#1b2230",no=o.active&&dead(b,o.seat,k);
   c.globalAlpha=no?.55:1;rect(c,X,Y,L.hw,L.hh,6,"#fffdf7",sel?"#12b76a":"#0003",sel?3.5:1);
   txt(c,X+L.hw*.3,Y+L.hh*.22,k[0]==="T"?"10":k[0],L.hw*.38,ink);txt(c,X+L.hw/2,Y+L.hh*(k[0]==="J"?.52:.62),({S:"♠",H:"♥",D:"♦",C:"♣"})[k[1]],L.hw*(k[0]==="J"?.5:.68),ink);
   if(k[0]==="J")txt(c,X+L.hw/2,Y+L.hh*.84,eyeOne(k)?"REMOVE":"ANY",L.hw*(eyeOne(k)?.2:.24),eyeOne(k)?"#c8202c":"#0b8a50");c.globalAlpha=1;
  });
  const pass=o.active&&b.swapped&&stuck(b,o.seat),swap=o.active&&!pass&&o.ui?.card&&!b.swapped&&dead(b,o.seat,o.ui.card);
  if(pass||swap){rect(c,L.bx,L.by,L.bw,L.bh,8,"#ffd54a","#fff");txt(c,L.bx+L.bw/2,L.by+L.bh/2+1,pass?"Pass turn":"Change this card",14,"#241a02");}
  else txt(c,L.bx+L.bw/2,L.by+L.bh/2,!o.active?"":o.turn!==o.seat?"":held?"Tap a green space":"Pick a card",small?12:14,"#ffffffcc");
  txt(c,L.tx,L.ty,"YOUR CARDS",small?10:12,"#ffffffb0");
  if(!small){
   const box=(y,s,name)=>{const on=o.turn===s;rect(c,482,y,226,62,9,on?grad(c,482,y,708,y+62,[[0,hues[s-1][1]],[1,"#101a2c"]]):"#0b1626b0",on?"#ffe3a3":"#ffffff30");ball(c,506,y+31,13,...hues[s-1]);txt(c,528,y+20,name+(on?" · TURN":""),13,"#fff","left");txt(c,528,y+42,lineCount(b,s)+" of "+b.need+" lines",12,"#d6e1ef","left");};
   box(22,o.seat,"YOU");box(92,3-o.seat,o.rival);
   txt(c,595,428,"J♦ J♣ any space  ·  J♠ J♥ remove",11,"#ffffffa0");txt(c,595,448,"★ = locked line, corners are free",11,"#ffffffa0");
  }
 }
};
/* ==== Carrom ==== */
const CX0=160,CX1=560,CY0=40,CY1=440,CR=9.5,SR=13,DT=1/120,SLOW=2.6,MASS=2.6,PK=[[174,54],[546,54],[174,426],[546,426]];
const side=n=>n===0?0:n===1?3:n<11?1:2,rad=n=>n?CR:SR,baseY=s=>s===1?382:98;
const coin=(b,n)=>b.pieces[n],leftOf=(b,s)=>b.pieces.filter(p=>side(p.n)===s&&!p.out).length;
function openSpot(b,p){
 const free=(x,y)=>b.pieces.every(q=>q===p||q.out||Math.hypot(q.x-x,q.y-y)>=2*CR+.4);
 for(let ring=0;ring<9;ring++)for(let k=0;k<Math.max(1,ring*6);k++){const a=k*TAU/Math.max(1,ring*6),x=360+Math.cos(a)*ring*20,y=240+Math.sin(a)*ring*20;if(free(x,y)){Object.assign(p,{x,y,vx:0,vy:0,out:false});return;}}
 Object.assign(p,{x:360,y:240,vx:0,vy:0,out:false});
}
const clearAt=(b,s,x)=>b.pieces.every(q=>!q.n||q.out||Math.hypot(q.x-x,q.y-baseY(s))>=CR+SR+.2);
function nearX(b,s,x){x=clamp(Math.round(x),230,490);for(let d=0;d<=260;d++)for(const v of [x+d,x-d])if(v>=230&&v<=490&&clearAt(b,s,v))return v;return null;}
function strike(b,a){
 const p=coin(b,0),q=a.angle*PI/1800,v=a.power*11;Object.assign(p,{x:a.x,y:baseY(b.turn),vx:Math.cos(q)*v,vy:Math.sin(q)*v,out:false});
 return {seat:b.turn,pots:[],ticks:0,quiet:0,hits:0,a};
}
function slide(b,s){
 s.ticks++;const all=b.pieces;
 for(const p of all){if(p.out)continue;p.x+=p.vx*DT;p.y+=p.vy*DT;const r=rad(p.n);
  if(p.x<CX0+r){p.x=CX0+r;if(p.vx<0)p.vx*=-.78;}if(p.x>CX1-r){p.x=CX1-r;if(p.vx>0)p.vx*=-.78;}
  if(p.y<CY0+r){p.y=CY0+r;if(p.vy<0)p.vy*=-.78;}if(p.y>CY1-r){p.y=CY1-r;if(p.vy>0)p.vy*=-.78;}}
 for(let i=0;i<all.length;i++){const a=all[i];if(a.out)continue;for(let j=i+1;j<all.length;j++){const q=all[j];if(q.out)continue;
  let dx=q.x-a.x,dy=q.y-a.y;const m=rad(a.n)+rad(q.n);if(dx>m||dx<-m||dy>m||dy<-m)continue;let d=Math.sqrt(dx*dx+dy*dy);if(d>=m)continue;if(d<1e-8){dx=1;dy=0;d=1;}
  const nx=dx/d,ny=dy/d,sep=(m-d+.001)/2;a.x-=nx*sep;a.y-=ny*sep;q.x+=nx*sep;q.y+=ny*sep;
  const rel=(a.vx-q.vx)*nx+(a.vy-q.vy)*ny;if(rel<=0)continue;const ma=a.n?1:MASS,t=rel*1.92/(1/ma+1);
  a.vx-=nx*t/ma;a.vy-=ny*t/ma;q.vx+=nx*t;q.vy+=ny*t;if(rel>60)s.hits++;}}
 let moving=false;
 for(const p of all){if(p.out)continue;
  if(PK.some(([x,y])=>(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y)<196)){p.out=true;p.vx=p.vy=0;s.pots.push(p.n);continue;}
  const sp=Math.sqrt(p.vx*p.vx+p.vy*p.vy),v=Math.max(0,sp-SLOW),f=sp>0?v/sp:0;p.vx*=f;p.vy*=f;if(v<4)p.vx=p.vy=0;else moving=true;}
 s.quiet=moving?0:s.quiet+1;return s.quiet>=8||s.ticks>=1200;
}
function settle(b,s){
 const seat=s.seat,other=3-seat,own=s.pots.filter(n=>side(n)===seat),queen=s.pots.includes(1),foul=s.pots.includes(0);
 for(const p of b.pieces)p.vx=p.vy=0;coin(b,0).out=true;b.shots++;b.last_shot=s.a;let note,keep=false;
 if(foul){
  for(const n of own)openSpot(b,coin(b,n));
  const debt=b.pieces.find(p=>side(p.n)===seat&&p.out);if(debt)openSpot(b,debt);
  if(queen||b.due===seat){openSpot(b,coin(b,1));b.due=0;}
  note="Striker pocketed, a coin comes back";
 }else if(queen){keep=true;if(own.length){b.queen=seat;note="Queen covered!";}else{b.due=seat;note="Queen! Now cover it with your own coin";}}
 else if(b.due===seat){b.due=0;if(own.length){b.queen=seat;keep=true;note="Queen covered!";}else{openSpot(b,coin(b,1));note="Queen not covered, it comes back";}}
 else if(own.length){keep=true;note="Coin pocketed, play again";}
 else note=s.pots.length?"Opponent's coin pocketed":"Turn changed";
 for(const p of [seat,other]){
  if(b.winner!==null||leftOf(b,p))continue;
  if(b.queen){b.winner=p;b.reason="all coins pocketed";note="All coins pocketed!";}
  else{openSpot(b,b.pieces.find(q=>side(q.n)===p));if(p===seat&&b.due!==seat){keep=false;note="Take the queen before your last coin";}}
 }
 b.turn=keep?seat:other;b.message=note;
 if(b.winner===null&&b.shots>=160){const x=leftOf(b,1),y=leftOf(b,2);b.winner=x===y?0:x<y?1:2;b.reason="shot limit";b.message="Shot limit reached";}
}
function pathFree(b,x,y,X,Y,r,skip){const dx=X-x,dy=Y-y,n=dx*dx+dy*dy;if(n<1)return false;return b.pieces.every(p=>{if(!p.n||p.out||p.n===skip)return true;const t=clamp(((p.x-x)*dx+(p.y-y)*dy)/n,0,1);return Math.hypot(p.x-x-t*dx,p.y-y-t*dy)>r+CR;});}
const carrom={
 initial(){
  const pieces=[{n:0,x:360,y:382,vx:0,vy:0,out:true},{n:1,x:360,y:240,vx:0,vy:0,out:false}],white=[],black=[],d=2*CR+.4;
  for(let k=0;k<6;k++)(k%2?black:white).push([Math.cos(k*PI/3)*d,Math.sin(k*PI/3)*d]);
  for(let k=0;k<12;k++){const z=k%2?Math.sqrt(3)*d:2*d;(k%2?black:white).push([Math.cos(k*PI/6)*z,Math.sin(k*PI/6)*z]);}
  let n=2;for(const [x,y] of white.concat(black)){pieces.push({n:n++,x:Math.round((360+x)*1000)/1000,y:Math.round((240+y)*1000)/1000,vx:0,vy:0,out:false});}
  return {pieces,turn:1,queen:0,due:0,winner:null,shots:0,last_shot:null,message:"Break the coins",reason:""};
 },
 check(b,a){
  if(a?.type!=="shot"||![a.x,a.angle,a.power].every(Number.isInteger)||a.x<230||a.x>490||a.angle<0||a.angle>=3600||a.power<10||a.power>100)throw Error("Invalid shot");
  if(!clearAt(b,b.turn,a.x)&&nearX(b,b.turn,a.x)!==null)throw Error("The striker touches a coin");
 },
 apply(b,seat,a){this.check(b,a);const s=strike(b,{type:"shot",x:a.x,angle:a.angle,power:a.power});while(!slide(b,s));settle(b,s);},
 points(b,seat){return (9-leftOf(b,seat))*50+(b.queen===seat?150:0)+(b.winner===seat?300:0);},
 think(b,level){
  const s=b.turn,y0=baseY(s),plans=[],last=leftOf(b,s)===1&&!b.queen&&b.due!==s;
  const goal=b.pieces.filter(p=>p.n&&!p.out&&(side(p.n)===s&&!last||p.n===1&&!b.due&&(last||leftOf(b,s)<8)));
  for(let x=230;x<=490;x+=20){if(!clearAt(b,s,x))continue;for(const p of goal)for(const [X,Y] of PK){
   const dx=X-p.x,dy=Y-p.y,d=Math.hypot(dx,dy);if(d<4)continue;const gx=p.x-dx/d*(CR+SR),gy=p.y-dy/d*(CR+SR),D=Math.hypot(gx-x,gy-y0);
   if(gx<CX0+SR||gx>CX1-SR||gy<CY0+SR||gy>CY1-SR||D<4)continue;const cut=((gx-x)*dx+(gy-y0)*dy)/(D*d);if(cut<.3)continue;
   if(!pathFree(b,x,y0,gx,gy,SR-.5,p.n)||!pathFree(b,p.x,p.y,X,Y,CR-1,p.n))continue;
   const v=(Math.sqrt(2*312*d)+130)/(1.387*cut),power=clamp(Math.round(Math.sqrt(v*v+2*312*D)/11),12,100);
   plans.push({x,X:gx,Y:gy,power,rank:D+d+(1-cut)*260-(p.n===1?60:0)});}}
  plans.sort((a,q)=>a.rank-q.rank);const angle=(x,X,Y)=>(Math.round(Math.atan2(Y-y0,X-x)*1800/PI)+3600)%3600;
  let pick=plans[0]&&{type:"shot",x:plans[0].x,angle:angle(plans[0].x,plans[0].X,plans[0].Y),power:plans[0].power};
  if(level>=4&&plans.length>1){let top=-1e9;for(const p of plans.slice(0,level-1)){const a={type:"shot",x:p.x,angle:angle(p.x,p.X,p.Y),power:p.power},t=copy(b);this.apply(t,s,a);const v=(leftOf(b,s)-leftOf(t,s))*10+(leftOf(t,3-s)-leftOf(b,3-s))*6+(t.turn===s?6:0)+(t.queen===s&&!b.queen?25:0)+(t.winner===s?500:0);if(v>top){top=v;pick=a;}}}
  if(!pick){const t=goal[0]||b.pieces.find(p=>p.n&&!p.out),x=nearX(b,s,t.x)??360;pick={type:"shot",x,angle:angle(x,t.x,t.y),power:b.shots<2?96:62};}
  const miss=Math.round((Math.random()-.5)*(11-level)*7);pick.angle=(pick.angle+miss+3600)%3600;return pick;
 },
 ui(){return {x:360,mode:null,angle:0,power:0};},
 input(b,seat,ui,kind,x,y){
  if(seat===2){x=W-x;y=H-y;}
  const Y=baseY(seat),at=nearX(b,seat,ui.x)??360;ui.x=at;
  if(kind==="down"){
   if(Math.hypot(x-at,y-Y)>=26&&Math.abs(y-Y)<22&&x>205&&x<515){ui.mode="slide";ui.x=nearX(b,seat,x)??ui.x;return {changed:true};}
   ui.mode="aim";ui.from=[x,y];ui.power=0;return {changed:true};
  }
  if(kind==="move"&&ui.mode==="slide"){ui.x=nearX(b,seat,x)??ui.x;return {changed:true};}
  if(kind==="move"&&ui.mode==="aim"){const dx=ui.from[0]-x,dy=ui.from[1]-y,d=Math.hypot(dx,dy);ui.power=clamp(Math.round(d/.9),0,100);if(d>3)ui.angle=(Math.round(Math.atan2(dy,dx)*1800/PI)+3600)%3600;return {changed:true};}
  if(kind==="up"){const go=ui.mode==="aim"&&ui.power>=10;ui.mode=null;if(go){const a={type:"shot",x:ui.x,angle:ui.angle,power:ui.power};ui.power=0;return {action:a};}ui.power=0;return {changed:true};}
  if(kind==="cancel"){ui.mode=null;ui.power=0;return {changed:true};}
  return {};
 },
 transition(o,n){if(n.shots!==o.shots+1||!n.last_shot)return null;const board=copy(o);return {dur:Infinity,board,shot:strike(board,n.last_shot),acc:0,start:"pool-shot"};},
 move(a,dt){
  const cues=[];a.acc+=Math.min(.05,dt);let done=false;
  while(a.acc>=DT&&!done){a.acc-=DT;const h=a.shot.hits,p=a.shot.pots.length;done=slide(a.board,a.shot);if(a.shot.hits!==h)cues.push("pool-hit");if(a.shot.pots.length!==p)cues.push("pool-pocket");}
  return {done,cues};
 },
 panel(b){return [1,2].map(s=>leftOf(b,s)+" left"+(b.queen===s?" · Queen":""));},
 draw(c,b,o){
  const dark=o.skin==="walnut",A=dark?["#8b5a34","#5e3819"]:["#f3d9a4","#dfb974"],F=dark?["#3b2212","#1d1008"]:["#7a4322","#43210f"],ink=dark?"#f0d6a8":"#5b2a12",B=o.anim?.board||b;
  c.fillStyle=grad(c,0,0,W,H,[[0,"#1d2b3c"],[1,"#0c141f"]]);c.fillRect(0,0,W,H);
  rect(c,137,17,446,446,14,grad(c,137,17,583,463,[[0,F[0]],[1,F[1]]]),"#0008",2);rect(c,CX0,CY0,400,400,4,grad(c,CX0,CY0,CX1,CY1,[[0,A[0]],[1,A[1]]]),"#0006",2);
  for(const y of [98,382])for(const v of [false,true]){c.save();if(v){c.translate(360,240);c.rotate(PI/2);c.translate(-360,-240);}rect(c,218,y-11,284,22,11,null,ink+"cc",1.4);for(const x of [229,491])disc(c,x,y,9.5,"#c2313a",ink,1.2);c.restore();}
  for(let k=0;k<4;k++){const a=k*PI/2+PI/4,x=Math.cos(a),y=Math.sin(a);line(c,360+x*95,240+y*95,360+x*205,240+y*205,ink+"99",1.2);disc(c,360+x*95,240+y*95,5,null,ink+"99",1.2);}
  disc(c,360,240,64,null,ink+"cc",1.6);disc(c,360,240,58,null,ink+"77",1);disc(c,360,240,11,"#c2313a55",ink+"aa",1);
  for(const [x,y] of PK){disc(c,x,y,17,"#0a0d12","#0009",3);disc(c,x+1,y+2,13,"#1b222c");}
  const flip=o.seat===2;c.save();if(flip){c.translate(W,H);c.rotate(PI);}
  const piece=(n,x,y,al=1)=>{const r=rad(n),t=side(n);c.globalAlpha=al;disc(c,x+1.2,y+2,r,"#0004");if(!n){ball(c,x,y,r,"#ffffff","#e8eef7","#8fa3bd");disc(c,x,y,r*.66,null,"#2b64b8",2);disc(c,x,y,r*.28,"#2b64b8");}else{const k=t===1?["#ffffff","#f0e2c4","#b69a68"]:t===2?["#77706c","#2f2a29","#0e0c0c"]:["#ffb0bd","#d41f3f","#7a0b20"];ball(c,x,y,r,...k);disc(c,x,y,r*.62,null,t===2?"#ffffff33":"#0000002e",1.2);}c.globalAlpha=1;};
  for(const p of B.pieces)if(!p.out)piece(p.n,p.x,p.y);
  if(!o.anim&&b.winner===null&&o.ui){
   const mine=o.turn===o.seat,x=mine?nearX(b,o.seat,o.ui.x)??360:360,y=baseY(o.turn);piece(0,x,y,mine?1:.45);
   if(mine&&o.active){
    if(o.ui.mode==="aim"&&o.ui.power>=10){const a=o.ui.angle*PI/1800,ux=Math.cos(a),uy=Math.sin(a);let far=430,hit=null;
     for(const p of b.pieces){if(!p.n||p.out)continue;const t=(p.x-x)*ux+(p.y-y)*uy,q=Math.abs((p.x-x)*uy-(p.y-y)*ux),m=CR+SR;if(t>0&&q<m){const z=t-Math.sqrt(m*m-q*q);if(z<far){far=z;hit=p;}}}
     for(const [v,p,lo,hi] of [[ux,x,CX0+SR,CX1-SR],[uy,y,CY0+SR,CY1-SR]])if(Math.abs(v)>1e-6){const z=((v>0?hi:lo)-p)/v;if(z>0&&z<far){far=z;hit=null;}}
     c.setLineDash([7,6]);line(c,x+ux*SR,y+uy*SR,x+ux*far,y+uy*far,dark?"#fff":"#1f4fa8",2);c.setLineDash([]);disc(c,x+ux*far,y+uy*far,SR,null,dark?"#fffc":"#1f4fa8",1.5);
     if(hit){const dx=hit.x-x-ux*far,dy=hit.y-y-uy*far,d=Math.hypot(dx,dy)||1;line(c,hit.x,hit.y,hit.x+dx/d*46,hit.y+dy/d*46,"#d41f3f",2.4);}
     line(c,x,y,x-ux*(16+o.ui.power*.5),y-uy*(16+o.ui.power*.5),o.ui.power>75?"#e5383b":o.ui.power>40?"#f4a11d":"#24a05a",5);
    }else{disc(c,x,y,SR+6,null,"#24a05a",2.4);poly(c,[[x-SR-22,y],[x-SR-12,y-6],[x-SR-12,y+6]],"#24a05a");poly(c,[[x+SR+22,y],[x+SR+12,y-6],[x+SR+12,y+6]],"#24a05a");}
   }
  }
  c.restore();
  if(o.ui?.mode==="aim"&&o.ui.power>=10)txt(c,360,473,"Power "+o.ui.power+"%",13,"#fff");
  if(!narrow(o.view)){const row=s=>[leftOf(b,s)+" left",s===1?"WHITE":"BLACK",b.queen===s?"Queen covered":b.due===s?"Cover the queen":""],hue=s=>s===1?"#b99a5c":"#4a4f5b";
   seatCard(c,8,"YOU",row(o.seat),hue(o.seat),o.turn===o.seat);seatCard(c,594,o.rival,row(3-o.seat),hue(3-o.seat),o.turn===3-o.seat);
   if(o.turn===o.seat&&o.active)["Tap the line:","move striker","Pull back and","let go: shoot"].forEach((t,i)=>txt(c,67,190+i*18+(i>1?10:0),t,12,"#c6d2e2"));}
 }
};
/* ==== Cricket: two overs, three wickets. Time the ball, hit it into the gap. ==== */
const BALLS=12,WICKETS=3,newBall=(rng,pace)=>({time:pace+rng(6)*60,line:rng(3)-1,stumps:rng(100)<60?1:0,gap:rng(3),luck:rng(100)});
function ballResult(n,error,dir){
 const a=error===null?999:Math.abs(error),open=dir===n.gap,k=n.luck,R=(runs,text,out=0)=>({runs,out,text});
 if(a>170)return n.stumps?R(0,"BOWLED!",1):R(0,"Missed");
 if(a<=35)return open||k<60?R(6,"SIX!"):R(4,"FOUR!");
 if(a<=75)return open?R(4,"FOUR!"):k<45?R(2,"Two runs"):k<92?R(1,"One run"):R(0,"CAUGHT!",1);
 if(a<=120)return open?(k<60?R(2,"Two runs"):R(1,"One run")):k<55?R(1,"One run"):k<85?R(0,"Straight to the fielder"):R(0,"CAUGHT!",1);
 return k<30?R(1,"Edged, one run"):k<65?R(0,"Edged"):R(0,"CAUGHT!",1);
}
const side0=()=>({runs:0,balls:0,out:0,log:[]}),overs=n=>Math.floor(n/6)+"."+n%6;
const cricket={
 initial(rng=below){return {innings:[side0(),side0()],turn:1,target:null,next:newBall(rng,1000),winner:null,last:null,count:0,message:"Two overs, three wickets",reason:""};},
 solo(level){const b=this.initial(below),t=8+Math.round(level*3.6);b.innings[1]={runs:t-1,balls:BALLS,out:1,log:[]};b.target=t;b.pace=1420-level*52;b.next=newBall(below,b.pace);b.message="Score "+t+" in "+BALLS+" balls";return b;},
 apply(b,seat,a,rng=below){
  const e=a?.error;if(a?.type!=="ball"||!(e===null||Number.isInteger(e)&&e>=-900&&e<=900)||![0,1,2].includes(a.dir))throw Error("Invalid stroke");
  const r=ballResult(b.next,e,a.dir),i=b.innings[seat-1];i.runs+=r.runs;i.balls++;i.out+=r.out;i.log.push(r.out?"W":String(r.runs));
  b.last={...r,seat,dir:a.dir,error:e,ball:b.next};b.count++;b.message=r.text;
  if(b.target!==null&&i.runs>=b.target){b.winner=seat;b.reason="target reached";}
  else if(i.balls>=BALLS||i.out>=WICKETS){
   if(b.target===null){b.target=i.runs+1;b.turn=3-seat;b.message="Innings over. Target "+b.target;}
   else{b.winner=i.runs===b.target-1?0:3-seat;b.reason=b.winner?"target defended":"scores level";}
  }
  b.next=newBall(rng,b.pace||1000);
 },
 points(b,seat){return b.innings[seat-1].runs*10+(b.winner===seat?100:0);},
 ui(){return {phase:"wait",t:0,auto:false,swing:null,wait:0};},
 tick(b,seat,ui,dt){
  if(ui.phase==="wait"){if(ui.auto){ui.wait+=dt;if(ui.wait>.7){ui.phase="run";ui.t=0;}}return {};}
  ui.t+=dt;if(ui.phase==="run"){if(ui.t>=.8){ui.phase="ball";ui.t=0;ui.swing=null;return {cues:["pool-shot"]};}return {};}
  const T=b.next.time/1000;
  if(ui.phase==="ball"&&ui.t>=T+(ui.swing&&Math.abs(ui.swing.error)<=170?0:.17)){const s=ui.swing;ui.phase="sent";return {action:{type:"ball",error:s?s.error:null,dir:s?s.dir:1}};}
  return {};
 },
 hit(b,ui,dir){
  if(ui.phase==="wait"){ui.auto=true;ui.wait=9;return {changed:true};}
  if(ui.phase!=="ball"||ui.swing)return {};
  const error=Math.round(ui.t*1000-b.next.time);if(error<-350)return {};ui.swing={error,dir,at:ui.t};return {changed:true};
 },
 input(b,seat,ui,kind,x){if(kind!=="down")return {};return this.hit(b,ui,x<318?0:x>402?2:1);},
 transition(o,n){return n.count===o.count+1?{dur:n.last.runs>=4||n.last.out?1.6:1.15,last:n.last,board:o,start:n.last.error!==null&&Math.abs(n.last.error)<=170?"pool-hit":null,end:n.last.runs>=4?"score":n.last.out?"miss":null}:null;},
 done(ui){if(ui){ui.phase="wait";ui.wait=0;ui.t=0;ui.swing=null;}},
 panel(b){return b.innings.map(i=>i.runs+"/"+i.out+" ("+overs(i.balls)+")");},
 draw(c,b,o){
  const night=o.skin==="night",ui=o.ui||{phase:"wait",t:0},a=o.anim,bat=o.turn||b.turn,n=a?a.last.ball:b.next,small=narrow(o.view),L=small?200:0,R=small?520:W;
  c.fillStyle=grad(c,0,0,0,150,night?[[0,"#070d22"],[1,"#1b2c56"]]:[[0,"#6db7f0"],[1,"#d4ecfb"]]);c.fillRect(0,0,W,160);
  c.fillStyle=night?"#232c49":"#8b97ac";c.fillRect(0,96,W,42);
  for(let i=0;i<170;i++){c.fillStyle=["#e4573d","#f3c13a","#3d7de4","#f4f6fb","#39a86b"][i*7%5]+(night?"99":"cc");c.fillRect(4+(i*37)%712,100+(i*13)%34,3.4,3.4);}
  if(night)for(const x of [L+32,R-32]){line(c,x,20,x,100,"#8d99b5",3);rect(c,x-18,12,36,14,3,"#fdf6d8");const g=c.createRadialGradient(x,20,2,x,20,90);g.addColorStop(0,"#fff6c8aa");g.addColorStop(1,"#fff6c800");c.fillStyle=g;c.fillRect(x-90,-70,180,180);}
  c.fillStyle=grad(c,0,138,0,H,night?[[0,"#1f6a3f"],[1,"#0f4226"]]:[[0,"#5fb95a"],[1,"#2f8a3c"]]);c.fillRect(0,138,W,H-138);
  for(let i=0;i<7;i++){c.fillStyle="#ffffff0b";if(i%2)c.fillRect(0,138+i*i*7,W,(2*i+1)*7);}
  c.fillStyle="#fff";c.fillRect(0,137,W,3);
  const spot=[[small?238:140,172],[360,150],[small?482:580,172]];
  spot.forEach(([x,y],i)=>{const go=i===n.gap;
   if(go){txt(c,x+(i===1?52:0),y+2,"GAP",small?13:15,"#fff36b");poly(c,[[x+(i===1?52:0),y-24],[x-8+(i===1?52:0),y-11],[x+8+(i===1?52:0),y-11]],"#fff36b");}
   else{const q=x+(i===1?46:0);line(c,q,y-9,q,y+4,"#1d4fa8",6);disc(c,q,y-14,4,"#c58c5e");line(c,q-2,y+4,q-3,y+13,"#f3f6fb",3);line(c,q+2,y+4,q+3,y+13,"#f3f6fb",3);}});
  poly(c,[[333,176],[387,176],[468,H],[252,H]],night?"#a98b56":"#dcbf84");line(c,322,192,398,192,"#fff",1.6);line(c,266,418,454,418,"#fff",3);
  const stumps=(x,y,s,down)=>{for(const d of [-1,0,1]){c.save();c.translate(x+d*6*s,y);if(down)c.rotate(d*.45+.2);line(c,0,0,0,-30*s,"#f6e2ae",3*s);c.restore();}if(!down)line(c,x-7*s,y-30*s,x+7*s,y-30*s,"#c89a4c",2*s);};
  stumps(360,188,.45,false);
  const run=ui.phase==="run"&&!a?clamp(ui.t/.8,0,1):ui.phase==="wait"&&!a?0:1,bx=386-run*8,by=158+run*24,leg=Math.sin(run*22)*4*(run<1?1:0);
  line(c,bx,by-14,bx,by-2,"#c62f3b",6);disc(c,bx,by-19,4,"#a8713f");line(c,bx,by-2,bx-3+leg,by+8,"#f4f6fa",2.6);line(c,bx,by-2,bx+3-leg,by+8,"#f4f6fa",2.6);line(c,bx,by-12,bx-6,by-(run===1?22:8),"#a8713f",2.4);
  const hitAt=[360+n.line*20,384],T=n.time/1000,p=a?1:ui.phase==="ball"||ui.phase==="sent"?clamp(ui.t/T,0,1.2):0;
  const swing=a?a.last.error===null?0:1:ui.swing?clamp((ui.t-ui.swing.at)/.12,0,1):0,out=a&&a.last.out&&a.last.text[0]==="B";
  stumps(360,424,1,out&&a.t>.12);
  const px=322+n.line*8;disc(c,px+4,428,20,"#0002");line(c,px-5,388,px-9,424,"#f3f5fa",9);line(c,px+5,388,px+10,424,"#f3f5fa",9);
  rect(c,px-14,342,28,48,9,bat===2?"#d4472f":"#2266c9");disc(c,px+1,331,10,bat===2?"#8e2414":"#123f86");disc(c,px+7,333,5,"#c58c5e");
  c.save();c.translate(px+15,364);c.rotate(swing?-1.5+swing*.35:.5);line(c,0,-4,0,12,"#3d2a18",5);rect(c,-5,10,10,42,3,"#e6c07a","#9a7237");c.restore();line(c,px+10,352,px+15,364,"#c58c5e",6);
  if((ui.phase==="ball"||ui.phase==="sent")&&!a||a&&a.t<.05){
   const q=Math.pow(Math.min(p,1.2),1.75),x=373+(hitAt[0]-373)*q,y=172+(hitAt[1]-172)*q,z=p<.62?Math.abs(Math.sin((p/.62)*PI*.5+PI/2))*34*(.4+q):Math.sin((p-.62)/.38*PI*.62)*26;
   disc(c,x,y+4,2.2+q*5,"#0004");ball(c,x,y-z*.8,2.4+q*5.4,"#ff9a8a","#d02323","#7a0b0b");
   if(o.turn===o.seat){const gap=T-ui.t;if(gap>-.05)disc(c,hitAt[0],hitAt[1]-12,13+Math.max(0,gap)*70,null,gap<.12?"#fff36b":"#ffffffb0",2.6);}
  }
  if(a){
   const r=a.last,k=clamp(a.t/(a.dur*.75),0,1),good=r.error!==null&&Math.abs(r.error)<=170;
   if(good){const D=[[small?150:-60,130],[360+(small?8:20),60],[small?570:780,130]][r.dir],far=r.runs===6?1:r.runs===4?.95:r.out?.66:.3+r.runs*.12,x=hitAt[0]+(D[0]-hitAt[0])*k*far,y=hitAt[1]-10+(D[1]+(r.runs===6?-40:30)-hitAt[1])*k*far-(r.runs===6?110:r.out?90:16)*Math.sin(k*PI);if(k<1)ball(c,x,y,7.5-4.5*k*far,"#ff9a8a","#d02323","#7a0b0b");}
   const s=1+.25*Math.max(0,1-a.t*5),big=r.runs>=4||r.out;c.save();c.translate(360,250);c.scale(s,s);c.font="800 "+(big?48:26)+"px system-ui,sans-serif";c.textAlign="center";c.textBaseline="middle";c.lineWidth=big?9:6;c.lineJoin="round";c.strokeStyle="#0a1424d0";c.strokeText(r.text,0,0);c.fillStyle=r.out?"#ff6b5e":r.runs>=4?"#ffe14a":"#fff";c.fillText(r.text,0,0);c.restore();
   if(r.error!==null&&a.t>.15)txt(c,360,292,Math.abs(r.error)<=35?"Perfect timing":r.error<0?"Too early "+-r.error+" ms":"Late "+r.error+" ms",13,"#fff");
  }
  const i=b.innings[bat-1],w=R-L-12;rect(c,L+6,6,w,44,9,"#0b1626d8","#ffffff30");
  txt(c,L+18,20,(bat===o.seat?"YOU":o.rival)+" BATTING",11,"#a9bbd2","left");txt(c,L+18,37,i.runs+"/"+i.out,18,"#fff","left");txt(c,L+72,38,"("+overs(i.balls)+" / 2 ov)",12,"#c6d2e2","left");
  if(b.target!==null){txt(c,R-18,20,"TARGET "+b.target,12,"#ffe14a","right");txt(c,R-18,38,Math.max(0,b.target-i.runs)+" off "+(BALLS-i.balls),13,"#fff","right");}
  const log=i.log.slice(-6);log.forEach((v,k)=>{const x=R-24-(log.length-1-k)*24;disc(c,x,66,10,v==="W"?"#c72c35":v>="4"?"#1a9b52":"#0b1626c0","#ffffff55");txt(c,x,66.5,v==="0"?"•":v,11);});
  if(o.active&&!a&&ui.phase==="wait"&&o.turn===o.seat&&!ui.auto){rect(c,250,222,220,58,14,"#0b1626e0","#ffe14a",2);txt(c,360,242,"Tap to face the ball",16);txt(c,360,263,"Tap again as the ring closes",12,"#c6d2e2");}
  if(o.active&&ui.phase==="ball"&&o.turn===o.seat&&!ui.swing&&!a)txt(c,360,466,"◀ leg    straight    off ▶",12,"#ffffffd0");
 }
};
/* ==== shared shell ==== */
const all={carrom,cricket,four,paanch};
const names={carrom:"Carrom",cricket:"Cricket",four:"Connect 4",paanch:"Pakki Paanch"};
function begin(a){if(a){a.t=0;}return a;}
function transition(id,o,n){return begin(all[id].transition(o,n));}
function moveAnim(id,a,dt){a.t+=dt;if(all[id].move){return all[id].move(a,dt);}return {done:a.t>=a.dur,cues:[]};}
function create(id,level=1){
 level=clamp(Math.floor(Number(level)||1),1,10);
 const game=id==="cricket"?cricket.solo(level):id==="paanch"?paanch.initial(below,level<=3?1:2):all[id].initial();
 return {w:0,more:id,level,game,ui:all[id].ui(),anim:null,wait:.7,score:0,over:false,won:false,draw:false,cues:[]};
}
function run(s,action){
 const g=all[s.more],old=copy(s.game);g.apply(s.game,s.game.turn,action);s.anim=transition(s.more,old,s.game);if(s.anim?.start)s.cues.push(s.anim.start);s.wait=.7;if(!s.anim)after(s);
}
function after(s){
 const b=s.game;s.score=all[s.more].points(b,1);if(s.more==="cricket")cricket.done(s.ui);
 if(b.winner!==null){s.over=true;s.won=b.winner===1;s.draw=b.winner===0;}
}
function step(s,dt){
 if(s.over)return;
 if(s.anim){const a=s.anim,r=moveAnim(s.more,a,dt);s.cues.push(...r.cues);if(r.done){s.anim=null;if(a.end)s.cues.push(a.end);after(s);}return;}
 if(s.more==="cricket"){const r=cricket.tick(s.game,1,s.ui,dt);if(r.cues)s.cues.push(...r.cues);if(r.action)run(s,r.action);return;}
 if(s.game.turn===2){s.wait-=dt;if(s.wait<=0)run(s,all[s.more].think(s.game,s.level));}
}
function pointer(s,kind,x,y,view){
 if(s.over||s.anim||s.game.turn!==1)return false;
 const r=all[s.more].input(s.game,1,s.ui,kind,x,y,view);if(r.action)run(s,r.action);return !!(r.action||r.changed);
}
const keyDir={ArrowLeft:0,a:0," ":1,ArrowUp:1,w:1,ArrowRight:2,d:2};
function key(s,k){if(s.more!=="cricket"||!Object.hasOwn(keyDir,k)||s.over||s.anim)return false;cricket.hit(s.game,s.ui,keyDir[k]);return true;}
function draw(c,id,b,o){
 c.save();try{const anim=o.anim||null,shown=anim&&id!=="paanch"?anim.board:b;
  all[id].draw(c,shown,{rival:"COMPUTER",skin:"classic",...o,anim,turn:b.winner!==null&&!anim?0:shown.turn,active:!!o.active&&!anim&&b.winner===null});}finally{c.restore();}
}
function drawState(c,s,skin){draw(c,s.more,s.game,{seat:1,ui:s.ui,anim:s.anim,view:s.view,skin,active:s.viewPhase==="running"});}
/* Words for the bar above the board, for solo and online alike. */
function panel(id,b,seat,o){
 const p=all[id].panel(b),mine=b.turn===seat,rival=o.online?"Opponent":"Computer";
 const ask={carrom:"Your turn: pull back from the striker and let go",cricket:"You are batting",four:"Your turn: choose a column",paanch:"Your turn: pick a card, then a green space"}[id];
 const title=o.phase==="ready"?"Ready to play":o.phase==="waiting"?"Waiting for opponent":o.phase==="paused"?"Paused, press Resume":o.phase==="offline"?"Offline":b.winner!==null&&!o.anim?(b.winner===0?"Draw":b.winner===seat?"You won!":rival+" won"):o.anim?({carrom:"Coins sliding…",cricket:"Ball in play",four:"Disc dropping…",paanch:"Chip placed"})[id]:o.busy?"Sending…":mine?ask:rival+(id==="cricket"?" is batting":" is playing…");
 if(id==="four"){p[0]="Yellow";p[1]="Red";}
 return {title,note:b.message+(b.winner!==null&&b.reason&&!b.message.toLowerCase().includes(b.reason)?" · "+b.reason:""),me:p[seat-1],other:p[2-seat],turn:o.phase!=="running"||b.winner!==null?"neutral":mine?"blue":"red"};
}
/* Online: the screen acts at once, the server decides. */
const online={
 ui:id=>all[id].ui(),done:(id,ui)=>{if(id==="cricket")cricket.done(ui);},
 input:(id,b,seat,ui,kind,x,y,view)=>all[id].input(b,seat,ui,kind,x,y,view),
 live:(id,ui)=>id==="cricket"&&(ui.phase!=="wait"||ui.auto)&&ui.phase!=="sent",
 tick:(id,b,seat,ui,dt)=>id==="cricket"?cricket.tick(b,seat,ui,dt):{},
 key:(id,b,ui,k)=>id==="cricket"&&Object.hasOwn(keyDir,k)?cricket.hit(b,ui,keyDir[k]):{},
 rest:(id,ui)=>{if(id==="cricket"){cricket.done(ui);ui.auto=false;}else if(id==="carrom"){ui.mode=null;ui.power=0;}}
};
function preview(id){
 const s=create(id,1);
 if(id==="four"){[3,3,4,2,4,4,2,5,1,3,5,2].forEach(q=>four.apply(s.game,s.game.turn,{type:"drop",col:q}));}
 if(id==="carrom"){s.game.pieces.slice(2).forEach((p,i)=>{p.x=250+(i*97)%230;p.y=120+(i*61)%215;});}
 if(id==="cricket"){s.game.innings[0]={runs:16,balls:5,out:0,log:["4","1","6","1","4"]};s.game.target=24;s.anim={t:.35,dur:1.6,board:s.game,last:{runs:6,out:0,text:"SIX!",dir:1,error:null,ball:s.game.next}};}
 if(id==="paanch"){[[33,1],[34,1],[35,1],[36,1],[45,2],[54,2],[63,2],[27,2],[37,1],[72,1],[56,2]].forEach(([i,v])=>s.game.chips[i]=v);[33,34,35,36,37].forEach(i=>s.game.locked[i]=1);s.game.lines=[{seat:1,cells:[33,34,35,36,37]}];}
 return s;
}
const views={carrom:{x:134,w:452},cricket:{x:200,w:320},four:{x:131,w:458},paanch:{x:200,w:320}};
root.AbeMore=Object.freeze({IDS,has,names,catalog,views,create,step,pointer,key,draw,drawState,panel,transition,moveAnim,online,preview,rules:all,ballResult});
})(typeof window!=="undefined"?window:globalThis);
if(typeof module!=="undefined")module.exports=globalThis.AbeMore;
