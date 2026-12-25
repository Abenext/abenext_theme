/* Original synthesized arcade audio; no downloaded music, no network. */
(function(){
"use strict";
const R=window.AbeGameRecords, valid=s=>/^[a-f0-9]{64}$/.test(s||""), audioKey=id=>"abe-game-zone:audio:v1:"+id;
let owner=null,settings={effects:false,music:false},context=null,gesture=false,active=new Set(),timer=0,noteIndex=0,lastCue=new Map(),musicNodes=new Set();
function account(){
 const id=valid(R.owner())?R.owner():"guest";
 if(id===owner)return;
 owner=id;settings={effects:false,music:false};active.clear();stopMusic();lastCue.clear();
 try{const p=JSON.parse(localStorage.getItem(audioKey(owner))||"{}");settings={effects:p.effects===true,music:p.music===true};}catch(_){}
 render();
}
function render(){
 for(const b of document.querySelectorAll("[data-arcade-audio]")){
  const kind=b.dataset.arcadeAudio,on=!!settings[kind];b.setAttribute("aria-pressed",String(on));
  b.textContent=(kind==="music"?"Music":"Sound")+": "+(on?"On":"Off");
 }
}
function persist(){try{localStorage.setItem(audioKey(owner),JSON.stringify(settings));}catch(_){}}
function unlock(){
 if(document.hidden||(!settings.effects&&!settings.music))return;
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
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),now+.012);
 g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 o.connect(g);g.connect(context.destination);
 if(music)musicNodes.add(o);
 o.onended=()=>{musicNodes.delete(o);try{o.disconnect();g.disconnect();}catch(_){}};
 o.start(now);o.stop(now+duration+.02);
}
const sounds={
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
 if(now-prev<(kind==="score"?180:kind==="action"?100:250))return;
 lastCue.set(kind,now);for(const note of sounds[kind]||sounds.action)tone(...note);
}
// A short original arpeggio arrangement with sparse, quiet bass and lead.
const chords=[[196,247,294,392],[164.81,220,261.63,329.63],[174.61,220,261.63,349.23],[146.83,196,246.94,293.66]];
const order=[0,2,1,3,2,1,3,2];
function musicTick(){
 if(!settings.music||!active.size||document.hidden||!context||context.state!=="running"){stopMusic();return;}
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
  if(!timer){musicTick();timer=setInterval(musicTick,235);}
 }else stopMusic();
}
function activity(id,on){if(active.has(id)===!!on)return;if(on)active.add(id);else active.delete(id);syncMusic();}
for(const b of document.querySelectorAll("[data-arcade-audio]"))b.addEventListener("click",()=>{
 account();const kind=b.dataset.arcadeAudio;if(!["effects","music"].includes(kind))return;
 settings[kind]=!settings[kind];persist();render();gesture=true;unlock();syncMusic();if(kind==="effects"&&settings.effects)cue("action");
});
function userGesture(){gesture=true;unlock();}
document.addEventListener("pointerdown",userGesture,{capture:true,passive:true});
document.addEventListener("keydown",userGesture,{capture:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopMusic();else syncMusic();});
window.addEventListener("pagehide",()=>{active.clear();stopMusic();});
window.addEventListener("abe-game-profile-changing",()=>{active.clear();stopMusic();settings={effects:false,music:false};owner=null;render();});
window.addEventListener("abe-game-records",account);
window.AbeArcadeAudio=Object.freeze({cue,activity});
account();
})();
