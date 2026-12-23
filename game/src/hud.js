'use strict';
const el=id=>document.getElementById(id);
function label(id,str) {
  const box=el(id);
  if(box.textContent!==String(str)) box.textContent=str;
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
    const theme=race.theme;
    for(const [k,v] of Object.entries(theme.hud)) document.documentElement.style.setProperty('--'+k,v);
    el('world').style.filter='saturate('+theme.effects.saturation+')';
    this.icons=theme.items.map((item,i)=>{
      const url='assets/'+item.id+theme.iconSuffix;
      const img=new Image();img.src=url;img.alt=item.name;
      const row=document.createElement('div'),detail=document.createElement('span'),desc=document.createElement('small');
      detail.textContent=item.name;
      desc.textContent=['Burst of speed','Block one trap','Drop behind you','Chase the next kart'][i];
      detail.append(desc); row.append(img.cloneNode(),detail);el('guide').append(row);
      return img;
    });
    this.map=el('map').getContext('2d');
    this.line=new Path2D();
    for(let i=0;i<=240;i++) {
      const {x,z}=race.track.sample(race.track.length*i/240);
      this.line.lineTo(224+x,169+z);
    }
    try {this.pb=Number(localStorage.getItem(theme.storageKey))||Infinity;}
    catch {this.pb=Infinity;}
  }
  drawMap() {
    const g=this.map,r=this.race;
    g.clearRect(0,0,428,336);
    g.lineJoin='round';
    g.lineWidth=24;g.strokeStyle=r.theme.hud.ink;g.stroke(this.line);
    g.lineWidth=14;g.strokeStyle='#fff9e9';g.stroke(this.line);
    const start=r.track.sample(0);
    g.fillStyle=r.theme.hud.hot;g.fillRect(209+start.x,164+start.z,31,9);
    for(let i=r.cars.length-1;i>=0;i--) {
      const c=r.cars[i],p=r.track.sample(c.s);
      g.beginPath();g.arc(224+p.x,169+p.z,i?9:15,0,TAU);
      g.strokeStyle=i?r.theme.hud.ink:'#fffdf8';g.lineWidth=i?5:9;
      g.stroke();g.fillStyle=c.livery[2];g.fill();
    }
  }
  results() {
    const r=this.race,c=r.player;
    const record=c.finish<this.pb;
    if(record) {
      this.pb=c.finish;
      try{localStorage.setItem(r.theme.storageKey,String(this.pb));}catch{}
    }
    label('outcome',c.rank===1?'Victory!':c.rank+suffix(c.rank)+' place');
    label('total',clockText(c.finish));
    label('record',(record?'NEW PERSONAL BEST':'PERSONAL BEST')+'  /  '+clockText(this.pb));
    const standings=el('standings');
    standings.replaceChildren();
    const order=(r.finalOrder.length?r.finalOrder:r.order).slice().sort((a,b)=>
      (a.finalRank||a.rank)-(b.finalRank||b.rank));
    let shownTime=c.finish;
    order.forEach((car,index)=>{
      const row=document.createElement('div');
      const time=car.finalTime||car.finish||r.time;
      shownTime=index===0?time:Math.max(time,shownTime+.01);
      const delta=Math.max(0,shownTime-c.finish);
      row.className=car===c?'current':'';
      row.innerHTML='<b class="standing-rank">'+(index+1)+'</b>'+ 
        '<i style="--livery:'+car.livery[2]+'"></i>'+ 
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
  }
  draw() {
    const r=this.race,c=r.player;
    if(document.body.dataset.phase!==r.phase) {
      document.body.dataset.phase=r.phase;
      if(r.phase==='results')this.results();
    }
    if(r.phase==='menu'||r.phase==='results')return;
    label('rank',c.rank);label('suffix',suffix(c.rank));
    label('lap',c.lap+' / '+r.theme.laps);
    label('elapsed',clockText(c.finish||r.time));
    label('velocity',String(Math.round(c.v*3.6)).padStart(3,'0'));
    const fill=el('fill');
    const hot=c.boost>0||c.magnet>0;
    fill.style.transform='scaleX('+Math.min(1,c.drift?c.charge/1.15:c.v/42)+')';
    fill.style.background=c.drift?(c.charge>=1.15?'#ff602c':c.charge>=.48?'#ffdf33':'#fff7e6'):hot?'var(--mint)':'var(--gold)';
    label('power',c.finish?'':c.drift?(c.charge>=1.15?'SUPER DRIFT':c.charge>=.48?'RELEASE  »':'DRIFT'):c.magnet?'MAG PULL':hot?'BOOST':c.shield?'SHIELD  '+Math.ceil(c.shield):'');
    if(this.icon!==c.item) {
      this.icon=c.item;
      el('item').classList.toggle('loaded',c.item>=0);
      if(c.item>=0) el('icon').replaceChildren(this.icons[c.item]);
      else el('icon').innerHTML='<b>?</b>';
    }
    const grid=r.phase==='countdown',end=r.phase==='finish',start=r.phase==='race'&&r.time<.79;
    el('announce').className=grid?'counting':'';
    label('word',grid?Math.min(3,Math.ceil(r.count)):start?'GO!':end?'FINISH!':'');
    label('above',end?c.rank+suffix(c.rank).toUpperCase()+' PLACE':'');
    label('below',end?clockText(c.finish):'');
    label('toast',r.notice && !end&&!start?r.note:'');
    el('grade').style.backgroundColor=r.flash?'rgba(255,66,21,'+r.flash+')':'';
    this.drawMap();
  }
}
