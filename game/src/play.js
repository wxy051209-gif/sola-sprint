'use strict';
const audio=new MotorAudio(el('music'));
const circuit=new Circuit(Solar);
const race=new Race(circuit,event=>audio.event(event));
const view=new ChaseView(el('world'),race);
const hud=new RaceHUD(race);
const keys=new Set();
let paused=false,prev=0,bank=0,frameCost=0,frameCount=0;
const step=1/120;

function startRace() {
  document.activeElement?.blur();
  audio.paused=false;
  audio.unlock();
  audio.music.currentTime=0;
  el('modal').hidden=true;
  paused=false;bank=0;
  keys.clear();
  race.start();
}
function pauseRace(show) {
  document.activeElement?.blur();
  if(show && !['menu','race','countdown'].includes(race.phase))return;
  const help=race.phase==='menu';
  paused=show;
  keys.clear();bank=0;
  audio.paused=paused;
  audio.sync();
  el('modal').hidden=!show;
  el('restart').hidden=help;el('exit').hidden=help;
  label('dialogTitle',help?'How to play':'Paused');
  label('resume',help?'Back':'Resume');
}
function home() {
  race.reset();
  pauseRace(false);
  audio.music.pause();
}
function toggleMute() {
  audio.muted=!audio.muted;
  audio.unlock();
  el('mute').classList.toggle('off',audio.muted);
  el('mute').setAttribute('aria-label',audio.muted?'Turn sound on':'Mute audio');
}
for(const id of ['start','again','restart']) el(id).onclick=startRace;
for(const id of ['home','exit']) el(id).onclick=home;
el('mute').onclick=toggleMute;
el('pause').onclick=el('how').onclick=()=>pauseRace(true);
el('resume').onclick=()=>pauseRace(false);
el('item').onclick=()=>{if(!paused)race.use(race.player);};
const controls=new Set(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyA','KeyW','KeyS','KeyD','Space','Enter','Escape','KeyM','ShiftLeft','ShiftRight']);
addEventListener('keydown',e=>{
  if(!controls.has(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Enter' && document.activeElement?.tagName==='BUTTON' && document.activeElement.matches(':focus-visible'))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='KeyM')return toggleMute();
  if(e.code==='Escape')return pauseRace(!paused);
  if(e.code==='Enter') {
    if(paused)return pauseRace(false);
    if(race.phase==='menu'||race.phase==='results')startRace();
    return;
  }
  if(paused)return;
  keys.add(e.code);
  if(e.code.startsWith('Shift'))race.use(race.player);
});
addEventListener('keyup',e=>keys.delete(e.code));
function loseFocus() {
  keys.clear();
  if(['countdown','race'].includes(race.phase)) pauseRace(true);
}
addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();prev=0;});
function readControls() {
  const held=(a,b)=>keys.has(a)||keys.has(b);
  return {gas:held('KeyW','ArrowUp'),brake:held('KeyS','ArrowDown'),
    turn:Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft')),drift:keys.has('Space')};
}
function animate(now) {
  const elapsed=prev?Math.max(0,(now-prev)/1000):0;
  prev=now;
  if(!paused) {
    const dt=Math.min(.25,elapsed);
    bank+=dt;
    const input=readControls();
    while(bank+1e-10>=step) {race.step(input,step);bank-=step;}
    if(elapsed>0 && !document.hidden) {
      frameCost+=elapsed;
      frameCount++;
      if(!view.low && frameCount>=8 && frameCost/frameCount>.062) {
        view.simplify();
        frameCost=frameCount=0;
      } else if(frameCount===90) {
        const previous=view.scale;
        if(frameCost>1.91) view.scale=Math.max(view.low?.41:.65,view.scale-.13);
        else if(frameCost<1.6) view.scale=Math.min(1,view.scale+.05);
        if(previous!==view.scale)view.resize();
        frameCost=frameCount=0;
      }
    }
    view.draw(dt);
    hud.draw();
    audio.update(race);
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
