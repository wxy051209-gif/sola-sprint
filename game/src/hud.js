'use strict';
const el=id=>document.getElementById(id);
function label(id,str) {
  const box=el(id);
  if(box && box.textContent!==String(str)) box.textContent=str;
}
const suffix=n=>['','st','nd','rd'][n]||'th';
function clockText(t) {
  const two=x=>String(x).padStart(2,'0');
  return two(Math.floor(t/60))+':'+two(Math.floor(t)%60)+'.'+two(Math.floor(t*100)%100);
}
class RaceHUD {
  constructor(race) {
    this.race=race;
    this.icon=-2;
    this.icon2=-2;
    this.map=el('map').getContext('2d');
    this.chart=el('telemetryChart')?.getContext('2d')||null;
    this.tacho=el('tacho')?.getContext('2d')||null;
    this.tacho2=el('tacho2')?.getContext('2d')||null;
    this.applyTheme(race);
  }
  syncMeta() {
    const r=this.race;
    const diff=r.difficulty||'normal';
    const diffLabel=(DIFFICULTY[diff]||DIFFICULTY.normal).label;
    const two=r.players===2;
    document.body.dataset.difficulty=diff;
    document.body.dataset.players=two?'2':'1';
    for(const btn of document.querySelectorAll('.diff-opt')) {
      const active=btn.dataset.diff===diff;
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-checked',String(active));
    }
    for(const btn of document.querySelectorAll('.mode-opt')) {
      const active=Number(btn.dataset.players)===(two?2:1);
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-checked',String(active));
    }
    label('diffChip',diffLabel);
    label('resDiff',diffLabel);
    label('itemKey',two?'L-SHIFT':'SHIFT');
    const ks=el('keystrip');
    if(ks) {
      ks.innerHTML=two
        ?'<span><b>P1(L)</b> <kbd>WASD</kbd>+<kbd>SPACE</kbd>+<kbd>L-SHIFT</kbd></span>'+
          '<span><b>P2(R)</b> <kbd>↑←↓→</kbd>+<kbd>R-SHIFT</kbd>+<kbd>ENTER</kbd>/<kbd>/</kbd></span>'+
          '<span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Scene</span>'+
          '<span><kbd>-</kbd><kbd>+</kbd> Vol</span>'
        :'<span><kbd>WASD</kbd> Steer</span>'+
          '<span><kbd>SPACE</kbd> Drift</span>'+
          '<span><kbd>SHIFT</kbd> Item</span>'+
          '<span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Scene</span>'+
          '<span><kbd>Q</kbd><kbd>E</kbd> Diff</span>'+
          '<span><kbd>TAB</kbd> 1P/2P</span>'+
          '<span><kbd>-</kbd><kbd>+</kbd> Vol</span>';
    }
    const bar=el('controlsBar');
    if(bar) {
      bar.innerHTML=two
        ?'<span><b>P1</b> <kbd>WASD</kbd></span><i>•</i><span><kbd>SPACE</kbd> DRIFT</span><i>•</i><span><kbd>L-SHIFT</kbd> ITEM</span>'
        :'<span><kbd>WASD</kbd> STEER</span><i>•</i><span><kbd>SPACE</kbd> DRIFT BOOST</span><i>•</i><span><kbd>SHIFT</kbd> ITEM</span>';
    }
  }
  applyTheme(race) {
    this.race=race;
    this.icon=-2;
    this.icon2=-2;
    const theme=race.theme;
    const night=!!theme.night, riso=!!theme.riso;
    document.body.dataset.theme=theme.id||'solar';
    document.title=(night?'Midnight Telemetry — ':riso?'Riso Grand Prix — ':'Sola Sprint — ')+theme.title;
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute('content',night?'#090D16':riso?'#F6EFE0':'#103644');
    for(const [k,v] of Object.entries(theme.hud)) document.documentElement.style.setProperty('--'+k,v);
    el('world').style.filter='saturate('+theme.effects.saturation+')';
    label('menuPlace',theme.eyebrow||theme.title.toUpperCase());
    label('menuSeries',theme.series||'GRAND PRIX');
    label('heroTop',(theme.heroTitle&&theme.heroTitle[0])||'SOLA');
    label('heroBottom',(theme.heroTitle&&theme.heroTitle[1])||'SPRINT');
    label('resPlace',theme.eyebrow||theme.title.toUpperCase());
    label('modalTip',night
      ?'Hit gas on 1 for launch boost. Ride acid-lime cut strips and cyan gates to shave sector time.'
      :riso
      ?'Hit gas on 1 for a clean getaway. Clip ochre inner aprons and vermilion pads to trim lap times.'
      :'Hit the gas on 1 for a launch boost. Cut across gold aprons to shave time off a lap.');
    el('guide').replaceChildren();
    this.icons=theme.items.map((item,i)=>{
      const url='assets/'+item.id+theme.iconSuffix;
      const img=new Image();img.src=url;img.alt=item.name;
      const row=document.createElement('div'),detail=document.createElement('span'),desc=document.createElement('small');
      detail.textContent=item.name;
      desc.textContent=['Burst of speed','Block one hazard','Drop behind you','Chase the next kart'][i];
      detail.append(desc); row.append(img.cloneNode(),detail);el('guide').append(row);
      return img;
    });
    el('item').classList.remove('loaded');
    el('icon').innerHTML='<b>?</b>';
    label('itemName','');
    if(el('item2')) {
      el('item2').classList.remove('loaded');
      el('icon2').innerHTML='<b>?</b>';
      label('itemName2','');
    }
    for(const btn of document.querySelectorAll('.theme-opt')) {
      const active=btn.dataset.pick===(theme.id||'solar');
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-checked',String(active));
    }
    this.syncMeta();
    this.line=new Path2D();
    for(let i=0;i<=240;i++) {
      const {x,z}=race.track.sample(race.track.length*i/240);
      if(i===0) this.line.moveTo(224+x,169+z);
      else this.line.lineTo(224+x,169+z);
    }
    try {this.pb=Number(localStorage.getItem(theme.storageKey))||Infinity;}
    catch {this.pb=Infinity;}
  }
  drawMap() {
    const g=this.map,r=this.race,night=!!r.theme.night,riso=!!r.theme.riso;
    g.clearRect(0,0,428,336);
    if(riso) {
      // Vintage poster paper circuit card with misregistered offset red shadow & ink border
      g.fillStyle='rgba(230,59,46,0.38)';
      g.fillRect(18,18,400,308);
      g.fillStyle='#F6EFE0';
      g.fillRect(10,10,400,308);
      g.lineWidth=6;g.strokeStyle='#1C1B1A';g.strokeRect(10,10,400,308);
      g.lineJoin='round';
      g.lineWidth=26;g.strokeStyle='#1C1B1A';g.stroke(this.line);
      g.lineWidth=14;g.strokeStyle='#F6EFE0';g.stroke(this.line);
      const start=r.track.sample(0);
      g.fillStyle='#E63B2E';g.fillRect(209+start.x,164+start.z,31,10);
      for(let i=r.cars.length-1;i>=0;i--) {
        const c=r.cars[i],p=r.track.sample(c.s),human=i===0||(r.player2&&i===1);
        g.beginPath();g.arc(224+p.x,169+p.z,human?14:9,0,TAU);
        g.strokeStyle=i===1&&r.player2?'#4B8B6F':'#1C1B1A';g.lineWidth=human?7:5;
        g.stroke();
        g.fillStyle=c.livery[2];g.fill();
      }
      return;
    }
    if(night) {
      g.fillStyle='rgba(9,13,22,0.72)';
      g.fillRect(10,10,408,316);
      g.strokeStyle='rgba(0,240,255,0.14)';
      g.lineWidth=1;
      for(let x=42;x<418;x+=36){g.beginPath();g.moveTo(x,10);g.lineTo(x,326);g.stroke();}
      for(let y=42;y<326;y+=36){g.beginPath();g.moveTo(10,y);g.lineTo(418,y);g.stroke();}
      g.strokeStyle='rgba(0,240,255,0.45)';
      g.lineWidth=2;
      g.strokeRect(10,10,408,316);
      g.lineJoin='round';
      g.lineWidth=22;g.strokeStyle='rgba(0,240,255,0.22)';g.stroke(this.line);
      g.lineWidth=10;g.strokeStyle='#152036';g.stroke(this.line);
      g.lineWidth=3.5;g.strokeStyle='#00F0FF';g.stroke(this.line);
      const start=r.track.sample(0);
      g.fillStyle='#CCFF00';g.fillRect(209+start.x,164+start.z,31,8);
      for(let i=r.cars.length-1;i>=0;i--) {
        const c=r.cars[i],p=r.track.sample(c.s),human=i===0||(r.player2&&i===1);
        g.beginPath();g.arc(224+p.x,169+p.z,human?13:7.5,0,TAU);
        g.strokeStyle=human?'#E6F1FF':'#090D16';g.lineWidth=human?6:4;
        g.stroke();
        g.fillStyle=i===0?'#CCFF00':(i===1&&r.player2?'#00F0FF':(c.livery[4]||'#FF2A6D'));
        g.fill();
      }
      return;
    }
    g.lineJoin='round';
    g.lineWidth=24;g.strokeStyle=r.theme.hud.ink;g.stroke(this.line);
    g.lineWidth=14;g.strokeStyle='#fff9e9';g.stroke(this.line);
    const start=r.track.sample(0);
    g.fillStyle=r.theme.hud.hot;g.fillRect(209+start.x,164+start.z,31,9);
    for(let i=r.cars.length-1;i>=0;i--) {
      const c=r.cars[i],p=r.track.sample(c.s),human=i===0||(r.player2&&i===1);
      g.beginPath();g.arc(224+p.x,169+p.z,human?15:9,0,TAU);
      g.strokeStyle=human?'#fffdf8':r.theme.hud.ink;g.lineWidth=human?9:5;
      g.stroke();g.fillStyle=c.livery[2];g.fill();
    }
  }
  drawTelemetryChart(splits,best) {
    const g=this.chart;
    if(!g) return;
    const w=440,h=78;
    g.clearRect(0,0,w,h);
    if(!splits.length) return;
    g.fillStyle='rgba(9,13,22,0.72)';
    g.fillRect(0,0,w,h);
    g.strokeStyle='rgba(0,240,255,0.22)';
    g.lineWidth=1;
    for(let y=18;y<h;y+=20){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    const lo=Math.min(...splits), hi=Math.max(...splits), span=Math.max(.5,hi-lo);
    const pts=splits.map((v,i)=>({
      x:52+i*((w-104)/Math.max(1,splits.length-1)),
      y:58-((hi-v)/span)*36,
      v
    }));
    // Area glow beneath split telemetry line
    const grad=g.createLinearGradient(0,12,0,h);
    grad.addColorStop(0,'rgba(0,240,255,0.28)');
    grad.addColorStop(1,'rgba(0,240,255,0)');
    g.beginPath();
    g.moveTo(pts[0].x,h-8);
    for(const p of pts) g.lineTo(p.x,p.y);
    g.lineTo(pts[pts.length-1].x,h-8);
    g.closePath();g.fillStyle=grad;g.fill();
    // Crisp cyan polyline
    g.beginPath();
    pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
    g.strokeStyle='#00F0FF';g.lineWidth=2.5;g.stroke();
    // Nodes & labels
    g.font='700 12px ui-monospace, Consolas, monospace';
    g.textAlign='center';
    pts.forEach((p,i)=>{
      const isBest=p.v===best;
      g.beginPath();g.arc(p.x,p.y,isBest?5.5:4,0,TAU);
      g.fillStyle=isBest?'#CCFF00':'#E6F1FF';g.fill();
      g.fillStyle=isBest?'#CCFF00':'#8EC6DE';
      g.fillText('L0'+(i+1)+' '+clockText(p.v),p.x,p.y-10);
    });
  }
  drawTachometer(c,g=this.tacho) {
    if(!g) return;
    const cx=120, cy=120, R=102;
    g.clearRect(0,0,240,240);
    // Misregistered Risograph Prussian-blue shadow ring
    g.beginPath();g.arc(cx+5,cy+5,R+5,0,TAU);
    g.fillStyle='rgba(30,78,121,0.42)';g.fill();
    // Outer heavy charcoal ink bezel & cream dial face
    g.beginPath();g.arc(cx,cy,R+6,0,TAU);g.fillStyle='#1C1B1A';g.fill();
    g.beginPath();g.arc(cx,cy,R-2,0,TAU);g.fillStyle='#F6EFE0';g.fill();
    g.beginPath();g.arc(cx,cy,R-9,0,TAU);g.lineWidth=2;g.strokeStyle='#1C1B1A';g.stroke();
    // Sweeping gauge angles: 135 deg -> 405 deg (270 deg sweep)
    const a0=PI*.75, sweep=PI*1.5;
    // Vermilion redline band (8..10) & mustard charge arc
    g.beginPath();
    g.arc(cx,cy,R-17,a0+sweep*.78,a0+sweep);
    g.lineWidth=11;g.strokeStyle='#E63B2E';g.stroke();
    if(c.drift && c.charge>0) {
      g.beginPath();
      g.arc(cx,cy,R-17,a0,a0+sweep*Math.min(1,c.charge/1.15));
      g.lineWidth=9;g.strokeStyle=c.charge>=1.15?'#E63B2E':'#F2A900';g.stroke();
    }
    // Tick marks & retro numerals 0..10
    g.textAlign='center';g.textBaseline='middle';
    g.font='900 18px Impact, "Arial Black", sans-serif';
    for(let i=0;i<=20;i++) {
      const ang=a0+sweep*(i/20);
      const major=i%2===0;
      const r1=R-10, r2=major?R-25:R-19;
      g.beginPath();
      g.moveTo(cx+Math.cos(ang)*r1,cy+Math.sin(ang)*r1);
      g.lineTo(cx+Math.cos(ang)*r2,cy+Math.sin(ang)*r2);
      g.lineWidth=major?3.5:2;
      g.strokeStyle=i>=16?'#E63B2E':'#1C1B1A';
      g.stroke();
      if(major) {
        const rx=cx+Math.cos(ang)*(R-34), ry=cy+Math.sin(ang)*(R-34);
        g.fillStyle=i>=16?'#E63B2E':'#1C1B1A';
        g.fillText(String(i/2),rx,ry);
      }
    }
    // Gear box & digital km/h window inside lower dial (clean clearance from 0 and 10)
    const kmh=Math.round(c.v*3.6);
    const gear=Math.max(1,Math.min(5,1+Math.floor(kmh/34)));
    g.fillStyle='#1C1B1A';
    g.font='italic 900 26px Georgia, serif';
    g.fillText(String(gear),cx,cy-24);
    g.font='900 26px Impact, "Arial Black", sans-serif';
    g.fillText(String(kmh).padStart(3,'0'),cx,cy+46);
    g.font='800 12px Arial, sans-serif';
    g.fillText('KM/H',cx,cy+66);
    // Mechanical sweeping vermilion needle with ink shadow
    const frac=clamp(c.v/45,0,1);
    const needleAng=a0+sweep*frac;
    g.save();
    g.translate(cx,cy);
    g.rotate(needleAng);
    g.beginPath();
    g.moveTo(-18,-4);g.lineTo(R-24,-1.5);g.lineTo(R-24,1.5);g.lineTo(-18,4);g.closePath();
    g.fillStyle='#E63B2E';g.fill();
    g.lineWidth=2;g.strokeStyle='#1C1B1A';g.stroke();
    g.restore();
    // Center brass/ink hub cap
    g.beginPath();g.arc(cx,cy,10,0,TAU);g.fillStyle='#1C1B1A';g.fill();
    g.beginPath();g.arc(cx,cy,4.5,0,TAU);g.fillStyle='#F2A900';g.fill();
  }
  results() {
    const r=this.race,c=r.player,c2=r.player2,night=!!r.theme.night,riso=!!r.theme.riso;
    const p1Time=c.finish||c.finalTime||r.time;
    const record=c.finish>0 && c.finish<this.pb;
    if(record) {
      this.pb=c.finish;
      try{localStorage.setItem(r.theme.storageKey,String(this.pb));}catch{}
    }
    if(c2) {
      const r1=c.finalRank||c.rank, r2=c2.finalRank||c2.rank;
      const winText=r1===1?'P1 Victory!':r2===1?'P2 Victory!':(r1<=r2?'P1 Leads!':'P2 Leads!');
      label('outcome',winText);
      label('total','P1 #'+r1+' · P2 #'+r2);
      label('record','P1 '+clockText(p1Time)+'  /  P2 '+clockText(c2.finish||c2.finalTime||r.time));
    } else {
      label('outcome',c.rank===1?'Victory!':c.rank+suffix(c.rank)+' place');
      label('total',clockText(p1Time));
      label('record',(record?'NEW PERSONAL BEST':'PERSONAL BEST')+'  /  '+clockText(this.pb));
    }
    const ratingEl=el('rating');
    if(ratingEl) {
      const bestRank=c2?Math.min(c.finalRank||c.rank,c2.finalRank||c2.rank):c.rank;
      const grade=bestRank===1?'S':bestRank<=3?'A':'B';
      ratingEl.textContent=night?'RANK '+grade:riso?'EDITION \'74':'';
    }
    const diffLabel=(DIFFICULTY[r.difficulty]||DIFFICULTY.normal).label;
    label('resDiff',diffLabel);
    const standings=el('standings');
    standings.replaceChildren();
    const order=(r.finalOrder.length?r.finalOrder:r.order).slice().sort((a,b)=>
      (a.finalRank||a.rank)-(b.finalRank||b.rank));
    const leaderTime=order.length?(order[0].finalTime||order[0].finish||r.time):p1Time;
    let shownTime=leaderTime;
    order.forEach((car,index)=>{
      const row=document.createElement('div');
      const time=car.finalTime||car.finish||r.time;
      shownTime=index===0?leaderTime:Math.max(time,shownTime+.01);
      const delta=Math.max(0,shownTime-leaderTime);
      const badgeColor=night?(car.livery[4]||'#00F0FF'):car.livery[2];
      row.className=car===c?'current':car===c2?'current2':'';
      row.innerHTML='<b class="standing-rank">'+(index+1)+'</b>'+
        '<i style="--livery:'+badgeColor+'"></i>'+
        '<span><strong>'+car.livery[0]+'</strong><small>#'+car.livery[1]+'</small></span>'+
        '<time>'+(index===0?clockText(shownTime):'+'+clockText(delta))+'</time>';
      standings.append(row);
    });
    const list=el('splits');list.replaceChildren();
    c.splits.forEach((v,i)=>{
      const row=document.createElement('div');
      row.innerHTML='<small>LAP 0'+(i+1)+'</small>'+(v===r.best?'<b class="best">BEST</b>':'')+'<b>'+clockText(v)+'</b>';
      list.append(row);
    });
    if(night) this.drawTelemetryChart(c.splits,r.best);
  }
  drawPlayerPanel(c,ids,iconKey,tachoCtx,grid,end,start) {
    const r=this.race,night=!!r.theme.night,riso=!!r.theme.riso;
    label(ids.rank,c.rank);label(ids.suffix,suffix(c.rank));
    label(ids.lap,c.lap+' / '+r.theme.laps);
    label(ids.elapsed,clockText(c.finish||r.time));
    label(ids.velocity,String(Math.round(c.v*3.6)).padStart(3,'0'));
    const fill=el(ids.fill);
    const hot=c.boost>0||c.magnet>0;
    fill.style.transform='scaleX('+Math.min(1,c.drift?c.charge/1.15:c.v/42)+')';
    if(night) {
      fill.style.background=c.drift?(c.charge>=1.15?'#CCFF00':c.charge>=.48?'#00F0FF':'#E6F1FF'):hot?'#CCFF00':'#00F0FF';
    } else if(riso) {
      fill.style.background=c.drift?(c.charge>=1.15?'#E63B2E':c.charge>=.48?'#F2A900':'#1E4E79'):hot?'#E63B2E':'#F2A900';
      this.drawTachometer(c,tachoCtx);
    } else {
      fill.style.background=c.drift?(c.charge>=1.15?'#ff602c':c.charge>=.48?'#ffdf33':'#fff7e6'):hot?'var(--mint)':'var(--gold)';
    }
    const rawPower=c.finish?'':c.drift?(c.charge>=1.15?'SUPER DRIFT':c.charge>=.48?'RELEASE  »':'DRIFT'):c.magnet?(night?'SIGNAL LOCK':riso?'DRAFT TOW':'MAG PULL'):hot?(night?'OVERCLOCK':riso?'OVERPRINT TURBO':'BOOST'):c.shield?'SHIELD  '+Math.ceil(c.shield):'';
    const toastText=c.notice && !end&&!start?c.note:'';
    label(ids.power,toastText && rawPower===toastText?'':rawPower);
    if(this[iconKey]!==c.item) {
      this[iconKey]=c.item;
      el(ids.item).classList.toggle('loaded',c.item>=0);
      if(c.item>=0) {
        el(ids.icon).replaceChildren(this.icons[c.item].cloneNode());
        label(ids.itemName,(night||riso)?r.theme.items[c.item].name.toUpperCase():'');
      } else {
        el(ids.icon).innerHTML='<b>?</b>';
        label(ids.itemName,'');
      }
    }
    label(ids.toast,toastText);
    const gradeEl=el(ids.grade);
    if(gradeEl) gradeEl.style.backgroundColor=c.flash?(night?'rgba(255,42,109,'+c.flash+')':riso?'rgba(230,59,46,'+c.flash+')':'rgba(255,66,21,'+c.flash+')'):'';
  }
  draw() {
    const r=this.race,c=r.player,c2=r.player2;
    if(document.body.dataset.phase!==r.phase) {
      document.body.dataset.phase=r.phase;
      if(r.phase==='results')this.results();
    }
    if(r.phase==='menu'||r.phase==='results') {
      const sl=el('speedLines'); if(sl) sl.style.opacity='0';
      return;
    }
    const grid=r.phase==='countdown',end=r.phase==='finish',start=r.phase==='race'&&r.time<.79;
    this.drawPlayerPanel(c,{rank:'rank',suffix:'suffix',lap:'lap',elapsed:'elapsed',velocity:'velocity',fill:'fill',power:'power',item:'item',icon:'icon',itemName:'itemName',toast:'toast',grade:'grade'},'icon',this.tacho,grid,end,start);
    if(c2) {
      this.drawPlayerPanel(c2,{rank:'rank2',suffix:'suffix2',lap:'lap2',elapsed:'elapsed2',velocity:'velocity2',fill:'fill2',power:'power2',item:'item2',icon:'icon2',itemName:'itemName2',toast:'toast2',grade:'grade2'},'icon2',this.tacho2,grid,end,start);
    }
    el('announce').className=grid?'counting':'';
    label('word',grid?Math.min(3,Math.ceil(r.count)):start?'GO!':end?'FINISH!':'');
    label('above',end?(c2?'P1 #'+c.rank+' · P2 #'+c2.rank:c.rank+suffix(c.rank).toUpperCase()+' PLACE'):'');
    label('below',end?clockText(c.finish||r.time):'');
    const sl=el('speedLines');
    if(sl) {
      const fast=(c.boost>0||c.magnet>0)||(c2&&(c2.boost>0||c2.magnet>0));
      const topV=c2?Math.max(c.v,c2.v):c.v;
      const alpha=r.phase==='race'&&fast?clamp((topV-26)/14,0,1)*.52:0;
      sl.style.opacity=alpha.toFixed(3);
    }
    this.drawMap();
  }
}
