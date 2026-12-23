'use strict';
const Themes={solar:Solar,midnight:Midnight,riso:Riso};
const ThemeOrder=['solar','midnight','riso'];
const queryParams=(()=>{
  try { return new URLSearchParams(location.search); }
  catch { return new URLSearchParams(); }
})();
const initialKey=(()=>{
  const q=queryParams.get('theme');
  return q && Object.hasOwn(Themes,q) ? q : 'solar';
})();
const initialDiff=(()=>{
  const q=queryParams.get('difficulty');
  return q && Object.hasOwn(DIFFICULTY,q) ? q : 'normal';
})();
const initialPlayers=queryParams.get('players')==='2'?2:1;

const audio=new MotorAudio(el('music'));
let activeThemeKey=initialKey;
let activeDifficulty=initialDiff;
let activePlayers=initialPlayers;
let circuit=new Circuit(Themes[activeThemeKey]);
let race=new Race(circuit,(event,detail)=>audio.event(event,detail),{difficulty:activeDifficulty,players:activePlayers,dynamicBoxes:true});
let view=new ChaseView(el('world'),race);
const hud=new RaceHUD(race);
audio.setTheme(race.theme);

const keys=new Set();
let paused=false,prev=0,bank=0,frameCost=0,frameCount=0;
const step=1/120;

function rebuildSession(key,fromUser=false) {
  const renderer=view.renderer;
  const low=view.low;
  view.dispose();
  circuit=new Circuit(Themes[key]);
  race=new Race(circuit,(event,detail)=>audio.event(event,detail),{difficulty:activeDifficulty,players:activePlayers,dynamicBoxes:true});
  view=new ChaseView(el('world'),race,renderer);
  if(low) view.simplify();
  hud.applyTheme(race);
  audio.setTheme(race.theme);
  if(fromUser && !audio.muted) audio.unlock();
  document.body.dataset.phase='menu';
  paused=false;bank=0;keys.clear();
}

function selectTheme(key,fromUser=false) {
  document.activeElement?.blur();
  if(!Object.hasOwn(Themes,key) || (key===activeThemeKey && race.phase==='menu')) return;
  activeThemeKey=key;
  rebuildSession(key,fromUser);
}

function selectDifficulty(diff) {
  document.activeElement?.blur();
  if(!Object.hasOwn(DIFFICULTY,diff) || diff===activeDifficulty) return;
  activeDifficulty=diff;
  race.difficulty=diff;
  hud.syncMeta();
}

function selectPlayers(n) {
  document.activeElement?.blur();
  const count=n===2?2:1;
  if(count===activePlayers) return;
  activePlayers=count;
  rebuildSession(activeThemeKey,false);
}

function startRace() {
  document.activeElement?.blur();
  audio.paused=false;
  audio.unlock();
  if(activeThemeKey==='solar') audio.music.currentTime=0;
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
}
function syncVolumeUI() {
  const pct=Math.round(audio.volume*100);
  const slider=el('volSlider');
  if(slider && Number(slider.value)!==pct) slider.value=String(pct);
  label('volVal',audio.muted?'0%':pct+'%');
  el('mute').classList.toggle('off',audio.muted);
  el('mute').setAttribute('aria-label',audio.muted?'Turn sound on':'Mute audio');
}
function setAudioVolume(v,fromUser=true) {
  audio.setVolume(v);
  if(fromUser && !audio.muted) audio.unlock();
  syncVolumeUI();
}
function toggleMute() {
  audio.muted=!audio.muted;
  if(!audio.muted && audio.volume<=.001) audio.volume=.5;
  audio.unlock();
  syncVolumeUI();
}
syncVolumeUI();
for(const id of ['start','again','restart']) el(id).onclick=startRace;
for(const id of ['home','exit']) el(id).onclick=home;
el('mute').onclick=toggleMute;
if(el('volDown')) el('volDown').onclick=()=>{document.activeElement?.blur();audio.stepVolume(-.1);if(!audio.muted)audio.unlock();syncVolumeUI();};
if(el('volUp')) el('volUp').onclick=()=>{document.activeElement?.blur();audio.stepVolume(.1);if(!audio.muted)audio.unlock();syncVolumeUI();};
if(el('volSlider')) {
  el('volSlider').oninput=e=>setAudioVolume(Number(e.target.value)/100,true);
  el('volSlider').onchange=()=>document.activeElement?.blur();
  el('volSlider').onpointerup=()=>document.activeElement?.blur();
}
el('pause').onclick=el('how').onclick=()=>pauseRace(true);
el('resume').onclick=()=>pauseRace(false);
el('item').onclick=()=>{if(!paused)race.use(race.player);};
if(el('item2')) el('item2').onclick=()=>{if(!paused && race.player2)race.use(race.player2);};
el('pickSolar').onclick=()=>selectTheme('solar',true);
el('pickMidnight').onclick=()=>selectTheme('midnight',true);
el('pickRiso').onclick=()=>selectTheme('riso',true);
for(const btn of document.querySelectorAll('.diff-opt')) btn.onclick=()=>selectDifficulty(btn.dataset.diff);
for(const btn of document.querySelectorAll('.mode-opt')) btn.onclick=()=>selectPlayers(Number(btn.dataset.players));

const controls=new Set([
  'ArrowLeft','ArrowUp','ArrowDown','ArrowRight',
  'KeyA','KeyW','KeyS','KeyD','KeyQ','KeyE','Tab',
  'Space','Enter','NumpadEnter','Numpad0','Numpad1','NumpadDecimal','NumpadDivide',
  'Slash','Period','Minus','Equal','NumpadSubtract','NumpadAdd',
  'Escape','KeyM','ShiftLeft','ShiftRight','Digit1','Digit2','Digit3'
]);
const P2ItemCodes=new Set(['Enter','NumpadEnter','Slash','NumpadDivide','Period','NumpadDecimal','Numpad1']);
const P2ItemKeys=new Set(['/','?','、','.','Enter']);
function isP2ItemEvent(e) {
  return P2ItemCodes.has(e.code) || P2ItemKeys.has(e.key);
}
addEventListener('keydown',e=>{
  const isP2Item=activePlayers===2 && race.phase==='race' && isP2ItemEvent(e);
  if(!isP2Item && (!controls.has(e.code)||e.altKey||e.ctrlKey||e.metaKey))return;
  if(e.code==='Enter' && race.phase==='menu' && document.activeElement?.tagName==='BUTTON' && document.activeElement.matches(':focus-visible'))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='KeyM')return toggleMute();
  if(e.code==='Minus'||e.code==='NumpadSubtract') {
    audio.stepVolume(-.1); if(!audio.muted) audio.unlock(); return syncVolumeUI();
  }
  if(e.code==='Equal'||e.code==='NumpadAdd') {
    audio.stepVolume(.1); if(!audio.muted) audio.unlock(); return syncVolumeUI();
  }
  if(e.code==='Escape')return pauseRace(!paused);
  if(race.phase==='menu' && !paused) {
    if(e.code==='Digit1') return selectTheme('solar',true);
    if(e.code==='Digit2') return selectTheme('midnight',true);
    if(e.code==='Digit3') return selectTheme('riso',true);
    if(e.code==='ArrowLeft'||e.code==='KeyA') {
      const i=(ThemeOrder.indexOf(activeThemeKey)+ThemeOrder.length-1)%ThemeOrder.length;
      return selectTheme(ThemeOrder[i],true);
    }
    if(e.code==='ArrowRight'||e.code==='KeyD') {
      const i=(ThemeOrder.indexOf(activeThemeKey)+1)%ThemeOrder.length;
      return selectTheme(ThemeOrder[i],true);
    }
    if(e.code==='KeyQ') {
      const i=(DifficultyOrder.indexOf(activeDifficulty)+DifficultyOrder.length-1)%DifficultyOrder.length;
      return selectDifficulty(DifficultyOrder[i]);
    }
    if(e.code==='KeyE') {
      const i=(DifficultyOrder.indexOf(activeDifficulty)+1)%DifficultyOrder.length;
      return selectDifficulty(DifficultyOrder[i]);
    }
    if(e.code==='Tab') return selectPlayers(activePlayers===1?2:1);
  }
  if(e.code==='Enter'||e.code==='NumpadEnter') {
    if(paused)return pauseRace(false);
    if(race.phase==='menu'||race.phase==='results') return startRace();
    if(race.phase==='race' && race.player2) return race.use(race.player2);
    return;
  }
  if(paused)return;
  if(e.code) keys.add(e.code);
  if(activePlayers===2) {
    if(e.code==='ShiftLeft') race.use(race.player);
    else if(isP2ItemEvent(e)) race.use(race.player2);
  } else {
    if(e.code.startsWith('Shift')) race.use(race.player);
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
function loseFocus() {
  keys.clear();
  if(['countdown','race'].includes(race.phase)) pauseRace(true);
}
addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();prev=0;});
function readControls() {
  if(activePlayers===2) {
    return {gas:keys.has('KeyW'),brake:keys.has('KeyS'),
      turn:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),drift:keys.has('Space')};
  }
  const held=(a,b)=>keys.has(a)||keys.has(b);
  return {gas:held('KeyW','ArrowUp'),brake:held('KeyS','ArrowDown'),
    turn:Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft')),drift:keys.has('Space')};
}
function readControls2() {
  if(activePlayers!==2) return null;
  return {gas:keys.has('ArrowUp'),brake:keys.has('ArrowDown'),
    turn:Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),
    drift:keys.has('ShiftRight')||keys.has('Numpad0')};
}
function animate(now) {
  const elapsed=prev?Math.max(0,(now-prev)/1000):0;
  prev=now;
  if(!paused) {
    const dt=Math.min(.25,elapsed);
    bank+=dt;
    const input=readControls();
    const input2=readControls2();
    while(bank+1e-10>=step) {race.step(input,step,input2);bank-=step;}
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
