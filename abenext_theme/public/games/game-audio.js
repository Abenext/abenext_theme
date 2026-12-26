/* Original synthesized arcade audio; no downloaded music, no network. */
(function(){
"use strict";
const R=window.AbeGameRecords, valid=s=>/^[a-f0-9]{64}$/.test(s||""), audioKey=id=>"abe-game-zone:audio:v1:"+id;
let owner=null,settings={effects:false,music:false,dice:false},context=null,gesture=false,active=new Map(),timer=0,noteIndex=0,musicGame="",noiseBuffer=null,diceDuckUntil=0,lastCue=new Map(),musicNodes=new Set();
function account(){
 const id=valid(R.owner())?R.owner():"guest";
 if(id===owner)return;
 owner=id;settings={effects:false,music:false,dice:false};active.clear();stopMusic();lastCue.clear();diceDuckUntil=0;
 try{const p=JSON.parse(localStorage.getItem(audioKey(owner))||"{}");settings={effects:p.effects===true,music:p.music===true,dice:typeof p.dice==="boolean"?p.dice:p.effects===true||p.music===true};}catch(_){}
 render();
}
function render(){
 for(const b of document.querySelectorAll("[data-arcade-audio]")){
  const kind=b.dataset.arcadeAudio,on=!!settings[kind];b.setAttribute("aria-pressed",String(on));
  b.textContent=(kind==="dice"?"Dice Sound":kind==="music"?"Music":"Sound")+": "+(on?"On":"Off");
 }
}
function persist(){try{localStorage.setItem(audioKey(owner),JSON.stringify(settings));}catch(_){}}
function unlock(){
 if(document.hidden||(!settings.effects&&!settings.music&&!settings.dice))return;
 try{
  if(!context){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;context=new C();}
  if(context.state!=="running")Promise.resolve(context.resume()).then(syncMusic).catch(()=>{});
  else syncMusic();
 }catch(_){}
}
function tone(freq,duration,volume,kind="sine",delay=0,endFreq=null,music=false){
 if(!context||context.state!=="running"||document.hidden)return;
 const now=context.currentTime+delay,o=context.createOscillator(),g=context.createGain();
 o.type=kind;o.frequency.setValueAtTime(freq,now);
 if(endFreq)o.frequency.exponentialRampToValueAtTime(endFreq,now+duration);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*(music&&performance.now()<diceDuckUntil?.28:1)),now+.012);
 g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 o.connect(g);g.connect(context.destination);
 if(music)musicNodes.add(o);
 o.onended=()=>{musicNodes.delete(o);try{o.disconnect();g.disconnect();}catch(_){}};
 o.start(now);o.stop(now+duration+.02);
}
// Small filtered impact transients imitate physical wooden counters and dice.
// These are synthesized, not recordings, and require no additional assets.
function knock(kind,variant=0){
 if(!(kind==="step"?settings.effects:settings.dice)||!gesture||document.hidden||!context||context.state!=="running")return;
 const wood=kind==="step",land=kind==="settle";if(!wood)diceDuckUntil=performance.now()+350;
 try{
  if(!noiseBuffer){
   noiseBuffer=context.createBuffer(1,Math.ceil(context.sampleRate*.13),context.sampleRate);
   const samples=noiseBuffer.getChannelData(0);
   let seed=9137;
   for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=(seed/2147483648-1);}
  }
  const src=context.createBufferSource(),f=context.createBiquadFilter(),gain=context.createGain(),now=context.currentTime;
  src.buffer=noiseBuffer;f.type="bandpass";f.frequency.value=wood?1450+variant%3*170:land?1750:2050+variant%4*210;f.Q.value=wood?.8:1.05;
  const len=wood?.055:land?.085:.045;
  gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(wood?.14:land?.24:.18,now+.002);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
  src.connect(f);f.connect(gain);gain.connect(context.destination);
  src.onended=()=>{try{src.disconnect();f.disconnect();gain.disconnect();}catch(_){}};
  src.start(now);src.stop(now+len+.002);
 }catch(_){}
 tone(wood?480+variant%3*55:land?420:650+variant%4*65,.045,wood?.04:.023,"triangle",0,wood?230:330);
}
const ludoProgress=new WeakMap();
function ludoFrame(anim,elapsed=anim?.elapsed||0){
 if(!anim||!["roll","move"].includes(anim.kind))return;
 let index=anim.kind==="roll"?Math.min(7,Math.floor(elapsed/.115)):Math.min(anim.steps.length-1,Math.floor(elapsed/.145));
 const last=ludoProgress.get(anim)??-1;
 if(elapsed>=anim.duration&&anim.kind==="roll")index=8;
 if(index<=last)return;
 ludoProgress.set(anim,index);
 // One sound per actual animation step, never a burst of missed sounds after a pause.
 knock(anim.kind==="move"?"step":index===8?"settle":"rattle",index);
}
const sounds={
 "adventure-jump":[[350,.11,.026,"triangle",0,720]],
 "adventure-coin":[[880,.07,.028,"sine"],[1320,.13,.022,"triangle",.055]],
 "adventure-hit":[[185,.17,.039,"triangle",0,75]],
 "adventure-checkpoint":[[523,.10,.018,"sine"],[784,.13,.015,"triangle",.085]],
 "hockey-hit":[[430,.045,.045,"triangle",0,160],[140,.065,.029,"sine",0,85]],
 "hockey-wall":[[250,.04,.018,"triangle",0,120]],
 "hockey-goal":[[523,.11,.035,"triangle"],[659,.11,.033,"triangle",.09],[784,.22,.03,"sine",.18]],
 "hockey-concede":[[290,.12,.027,"triangle",0,200]],
 slice:[[840,.085,.034,"triangle",0,245],[390,.07,.022,"sine",.025,170]],
 bomb:[[155,.23,.055,"sawtooth",0,45],[82,.30,.035,"triangle",.025,30]],
 start:[[330,.10,.037,"triangle"],[495,.14,.035,"triangle",.09],[660,.19,.032,"sine",.19]],
 action:[[440,.085,.021,"triangle",0,520]],
 match:[[523,.10,.034,"triangle"],[659,.12,.027,"sine",.10]],
 score:[[620,.10,.025,"sine",0,880]],
 miss:[[260,.14,.026,"triangle",0,150]],
 win:[[392,.11,.042,"triangle"],[523,.12,.04,"triangle",.11],[659,.14,.035,"triangle",.24],[784,.26,.032,"sine",.38]],
 lose:[[330,.15,.03,"triangle"],[247,.18,.025,"triangle",.15],[165,.30,.021,"sine",.32]],
 draw:[[392,.13,.029,"triangle"],[440,.17,.026,"sine",.13]],
 dice:[[240,.07,.025,"triangle"],[315,.07,.02,"triangle",.10],[270,.07,.024,"triangle",.21],[375,.10,.025,"triangle",.33],[480,.13,.026,"sine",.49]],
 token:[[350,.065,.024,"triangle"],[440,.065,.021,"triangle",.09]],
 capture:[[510,.11,.03,"triangle"],[260,.16,.027,"sine",.12]],
 pause:[[330,.10,.02,"sine",0,240]]
};
function cue(kind){
 if(!settings.effects||!gesture||document.hidden||!context||context.state!=="running")return;
 const now=performance.now(),prev=lastCue.get(kind)||-Infinity;
 if(now-prev<(kind==="hockey-hit"||kind==="hockey-wall"?65:kind==="adventure-coin"?65:kind==="slice"?65:kind==="score"?180:kind==="action"?100:250))return;
 lastCue.set(kind,now);for(const note of sounds[kind]||sounds.action)tone(...note);
}
// A short original arpeggio arrangement with sparse, quiet bass and lead.
const chords=[[196,247,294,392],[164.81,220,261.63,329.63],[174.61,220,261.63,349.23],[146.83,196,246.94,293.66]];
const order=[0,2,1,3,2,1,3,2];
// Original, soft plucked-board-game melody in 3/4, distinct from the arcade loop.
const ludoChords=[[261.63,329.63,392,523.25],[220,261.63,329.63,440],[174.61,261.63,349.23,440],[196,246.94,293.66,392]];
const ludoMelody=[4,2,3,1,2,0,3,2,4,2,1,0,2,3,4,3,2,1,3,2,1,2,0,-1];
function ludoMusic(){
 const i=noteIndex%24,beat=i%6,chord=ludoChords[Math.floor(i/6)];
 if(beat===0)tone(chord[0]/2,.32,.016,"sine",0,null,true);
 if(beat===2||beat===4){tone(chord[1],.16,.009,"triangle",0,null,true);tone(chord[2],.20,.006,"sine",.018,null,true);}
 const note=ludoMelody[i];if(note>=0){
  const f=note===4?chord[3]*1.12246:chord[note];
  tone(f*2,.13,.012,"triangle",0,null,true);
  tone(f*2,.075,.005,"sine",.012,null,true);
 }
 noteIndex=(i+1)%24;
}
const adventureTunes={
 snow:{chords:[[261.63,329.63,392],[220,261.63,329.63],[174.61,261.63,349.23],[196,246.94,293.66]],notes:[2,1,0,1,2,-1,1,2,0,1,2,1,1,0,2,-1,2,1,0,2,1,0,1,-1]},
 ocean:{chords:[[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66],[164.81,207.65,246.94]],notes:[0,-1,2,1,-1,2,1,0,-1,2,-1,1,2,1,-1,0,1,-1,2,-1,1,0,-1,0]},
 jungle:{chords:[[293.66,349.23,440],[233.08,293.66,349.23],[261.63,329.63,392],[220,261.63,329.63]],notes:[0,2,1,2,1,0,2,1,0,2,1,0,2,0,1,2,0,1,2,1,0,2,1,-1]}
};
function adventureMusic(kind){
 const song=adventureTunes[kind];if(!song)return;
 const i=noteIndex%24,b=i%6,chord=song.chords[Math.floor(i/6)],note=song.notes[i];
 if(b===0||kind==="jungle"&&b===3)tone(chord[0]/2,.24,.014,"sine",0,null,true);
 if(b===2||b===4)tone(chord[1],.20,.007,"triangle",0,null,true);
 if(note>=0){const f=chord[note]*(kind==="ocean"?1:2);tone(f,kind==="ocean"?.32:.15,.012,kind==="ocean"?"sine":"triangle",0,null,true);}
 noteIndex=(i+1)%24;
}
function musicTick(){
 if(!settings.music||!active.size||document.hidden||!context||context.state!=="running"){stopMusic();return;}
 if(musicGame==="ludo"){ludoMusic();return;}
 if(musicGame.startsWith("adventure-")){adventureMusic(musicGame.slice(10));return;}
 const chord=chords[Math.floor(noteIndex/8)%chords.length],i=noteIndex%8;
 if(i%2===0)tone(chord[order[i]]*2,.22,.011,"triangle",0,null,true);
 if(i===0||i===4)tone(chord[0]/2,.38,.015,"sine",0,null,true);
 if(i===2||i===6)tone(chord[1],.28,.008,"sine",0,null,true);
 noteIndex=(noteIndex+1)%32;
}
function stopMusic(){
 if(timer)clearInterval(timer);timer=0;
 for(const n of musicNodes){try{n.stop();}catch(_){}}
 musicNodes.clear();
}
function syncMusic(){
 if(settings.music&&gesture&&active.size&&!document.hidden&&context?.state==="running"){
  const next=[...active.values()].at(-1)||"arcade";
  if(next!==musicGame){stopMusic();musicGame=next;noteIndex=0;}
  if(!timer){musicTick();timer=setInterval(musicTick,musicGame==="adventure-ocean"?320:musicGame==="adventure-snow"?275:musicGame==="adventure-jungle"?195:musicGame==="ludo"?265:235);}
 }else stopMusic();
}
function activity(id,on,game="arcade"){if(on&&active.get(id)===game||!on&&!active.has(id))return;if(on)active.set(id,game);else active.delete(id);syncMusic();}
for(const b of document.querySelectorAll("[data-arcade-audio]"))b.addEventListener("click",()=>{
 account();const kind=b.dataset.arcadeAudio;if(!["effects","music","dice"].includes(kind))return;
 settings[kind]=!settings[kind];persist();render();gesture=true;unlock();syncMusic();if(kind==="effects"&&settings.effects)cue("action");if(kind==="dice"&&settings.dice)knock("settle");
});
function userGesture(){gesture=true;unlock();}
document.addEventListener("pointerdown",userGesture,{capture:true,passive:true});
document.addEventListener("keydown",userGesture,{capture:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopMusic();else syncMusic();});
window.addEventListener("pagehide",()=>{active.clear();stopMusic();});
window.addEventListener("abe-game-profile-changing",()=>{active.clear();stopMusic();settings={effects:false,music:false,dice:false};owner=null;render();});
window.addEventListener("abe-game-records",account);
window.AbeArcadeAudio=Object.freeze({cue,activity,ludoFrame});
account();
})();
