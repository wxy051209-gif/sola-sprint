'use strict';
const IDLE_INPUT={gas:false,brake:false,turn:0,drift:false};
const CRATE_FORMATIONS=[
  [-5.25,-1.75, 1.75, 5.25],
  [-4.90,-1.65, 1.65, 4.90],
  [-5.15,-2.35, 0.85, 4.45],
  [-4.45,-0.85, 2.35, 5.15],
  [-5.35,-2.85, 2.85, 5.35],
  [-4.05,-1.35, 1.35, 4.05]
];
const CRATE_STAGGER=[
  [0,0,0,0],
  [-3.2, 1.8, 1.8,-3.2],
  [-4.2,-1.4, 1.4, 4.2],
  [ 4.2, 1.4,-1.4,-4.2],
  [-2.2, 2.4,-2.4, 2.2],
  [ 2.4,-2.4,-2.4, 2.4]
];
class Race {
  constructor(track,sound=()=>{},opts={}) {
    this.track=track;
    this.theme=track.theme;
    this.sound=sound;
    this.difficulty=opts && typeof DIFFICULTY!=='undefined' && Object.hasOwn(DIFFICULTY,opts.difficulty)
      ? opts.difficulty : 'normal';
    this.players=opts && opts.players===2 ? 2 : 1;
    this.dynamicBoxes=!!(opts && opts.dynamicBoxes);
    this.boxSeed=opts && opts.boxSeed!=null ? opts.boxSeed : null;
    this.reset();
  }
  isHuman(c) {
    return c===this.player || (this.player2 && c===this.player2);
  }
  layoutBoxRow(rowIdx,rng,checkClear=false) {
    const L=this.track.length;
    const baseU=this.theme.pickups[rowIdx];
    const baseS=baseU*L;
    if(checkClear && this.cars) {
      for(const k of this.cars) {
        if(Math.abs(this.track.gap(k.s,baseS))<20) return;
      }
    }
    const shift=(rng()*2-1)*.032*L; // ±~34m longitudinal zone shift per race & per lap
    const form=CRATE_FORMATIONS[Math.floor(rng()*CRATE_FORMATIONS.length)];
    const stag=CRATE_STAGGER[Math.floor(rng()*CRATE_STAGGER.length)];
    const rowStart=rowIdx*4;
    for(let j=0;j<4;j++) {
      const box=this.boxes[rowStart+j];
      if(!box) continue;
      box.s=((baseS+shift+stag[j])%L+L)%L;
      box.d=form[j];
      box.rev=(box.rev||0)+1;
    }
  }
  rotateBoxesForLap(lapNum) {
    if(!this.dynamicBoxes || lapNum<=this.boxLapRotated) return;
    this.boxLapRotated=lapNum;
    for(let i=0;i<this.theme.pickups.length;i++) {
      this.layoutBoxRow(i,this.boxRng,true);
    }
  }
  reset() {
    this.phase='menu'; this.time=0; this.count=3.35; this.post=0;
    this.random=seeded(this.theme.scenery.seed);
    this.cars=this.theme.drivers.map((liv,i)=>{
      const copy=this.players===2 && i<2 ? [i===0?'P1':'P2',...liv.slice(1)] : liv;
      return makeRacer(copy,i,this.players);
    });
    this.player=this.cars[0];
    this.player2=this.players===2?this.cars[1]:null;
    this.order=[...this.cars].sort((a,b)=>a.rank-b.rank);
    this.boxes=this.theme.pickups.flatMap((t,i)=>[-5.25,-1.75,1.75,5.25].map((d,j)=>
      ({s:t*this.track.length,d,timer:0,owner:-1,claims:[],seed:i*7+j,rev:1})));
    this.boxLapRotated=1;
    if(this.dynamicBoxes) {
      const seedVal=this.boxSeed!=null ? this.boxSeed : ((Date.now()^Math.floor(Math.random()*1e9))>>>0);
      this.boxRng=seeded(seedVal||1);
      for(let i=0;i<this.theme.pickups.length;i++) this.layoutBoxRow(i,this.boxRng,false);
    }
    this.pads=this.theme.pads.map(([u,d])=>({s:u*this.track.length,d}));
    this.traps=[]; this.note=''; this.notice=0; this.flash=0;
    this.finalOrder=[];
    this.best=Infinity; this.record=false; this.startAt=-1; this.startAt2=-1; this.finishGrace=0;
  }
  start() {
    this.reset();
    this.phase='countdown';
    this.sound('count',3);
  }
  signal(c,sfx,word,detail=-1) {
    if(!this.isHuman(c)) return;
    this.sound(sfx,detail);
    if(word) {
      c.note=word; c.notice=1.02;
      if(c===this.player) {this.note=word;this.notice=1.02;}
    }
    if(sfx==='hit'||sfx==='wall'||sfx==='trapHit'||sfx==='tap'||sfx==='bump') {
      const f=(sfx==='hit'||sfx==='wall'||sfx==='trapHit')?.26:.095;
      c.flash=f;
      if(c===this.player) this.flash=f;
    }
  }
  ahead(c) {
    return this.order[c.rank-2];
  }
  use(c) {
    if(!c||this.phase!=='race'||c.spin||c.item<0||c.finish) return;
    const which=c.item;
    c.item=-1;
    if(which===0) c.boost=Math.max(c.boost,2.1);
    if(which===1) c.shield=10;
    if(which===2) this.traps.push({s:c.s-3.5,d:c.d,owner:c.id,life:11});
    if(which===3) c.magnet=this.ahead(c)?3.25:1.55;
    this.signal(c,'use',this.theme.items[which].name.toUpperCase(),which);
  }
  collect(c,dt,oldS=c.s) {
    const dist=s=>Math.abs(this.track.gap(c.s,s));
    const crossed=(s,margin)=>{
      if(dist(s)<=margin) return true;
      const move=c.s-oldS;
      if(move<=0) return false;
      const before=this.track.gap(oldS,s);
      return before>=-margin && before<=move+margin;
    };
    if(c.item===-1 && !c.spin) {
      let chosen=null, bestLat=Infinity, bestLon=Infinity;
      for(const box of this.boxes) {
        if(box.claims[c.id]===c.lap || !crossed(box.s,1.9)) continue;
        const lat=Math.abs(c.d-box.d);
        if(lat>2.35) continue;
        const lon=dist(box.s);
        if(lat<bestLat || (lat===bestLat && lon<bestLon)) {
          chosen=box; bestLat=lat; bestLon=lon;
        }
      }
      if(chosen) {
        const diff=(typeof DIFFICULTY!=='undefined' && DIFFICULTY[this.difficulty]) || {waitMul:1};
        const pool=c.rank<3?[1,2,2,0,1]:c.rank>=6?[3,0,3,1,0,2]:[0,1,2,3];
        c.item=pool[Math.floor(this.random()*pool.length)];
        c.wait=(.8+this.random()*2.2)*diff.waitMul;
        c.pickupFlash=.72;
        c.pickupBurst++;
        chosen.claims[c.id]=c.lap;
        chosen.timer=.72;
        chosen.owner=c.id;
        this.signal(c,'pickup',this.theme.items[c.item].name.toUpperCase(),c.item);
      }
    }
    for(const pad of this.pads) {
      if(crossed(pad.s,2.3) && Math.abs(c.d-pad.d)<2.05 && c.boost<.65 && !c.spin) {
        c.boost=1.02;
        this.signal(c,'slipstream','SLIPSTREAM');
      }
    }
    if(!c.safe) for(const trap of this.traps) {
      if(trap.life<=0 || trap.owner===c.id || !crossed(trap.s,1.72) || Math.abs(c.d-trap.d)>2) continue;
      trap.life=0;
      c.safe=1.6;
      if(c.shield) {c.shield=0;this.signal(c,'shieldBlock','BLOCKED');}
      else {
        c.v*=.56; c.spin=.59; c.charge=c.drift=c.boost=c.magnet=0;
        this.signal(c,'trapHit',this.theme.items[2].name.toUpperCase());
      }
      break;
    }
  }
  crossLine(c,oldS,dt) {
    const next=c.lap*this.track.length;
    if(c.s<next) return;
    const at=this.time-dt*(c.s-next)/(c.s-oldS);
    const lapTime=at-c.last;
    const prevBest=c.splits.length?Math.min(...c.splits):Infinity;
    c.splits.push(lapTime);
    c.last=at;
    if(c.lap===this.theme.laps) {
      c.finish=at;
      c.drift=c.charge=c.boost=c.magnet=c.shield=0;
    } else {
      c.lap++;
      const isFinal=c.lap===this.theme.laps;
      let labelText=isFinal?'FINAL LAP':'LAP '+c.lap;
      if(isFinite(prevBest)) {
        const diff=lapTime-prevBest;
        labelText+=(diff<=0?'  '+diff.toFixed(2)+'s BEST':'  +'+diff.toFixed(2)+'s');
      }
      this.signal(c,isFinal?'finalLap':'lap',labelText);
      if(this.isHuman(c)) this.rotateBoxesForLap(c.lap);
    }
  }
  step(input,dt,input2=null) {
    if(this.phase==='countdown') {
      const before=Math.ceil(this.count);
      this.count-=dt;
      if(input.gas && this.startAt<0) this.startAt=this.count;
      if(!input.gas) this.startAt=-1;
      if(this.player2) {
        const g2=!!(input2 && input2.gas);
        if(g2 && this.startAt2<0) this.startAt2=this.count;
        if(!g2) this.startAt2=-1;
      }
      if(this.count<=0) {
        this.phase='race';
        let launched=false;
        if(this.startAt>0 && this.startAt<1) {this.player.boost=.95; launched=true;}
        if(this.player2 && this.startAt2>0 && this.startAt2<1) {this.player2.boost=.95; launched=true;}
        this.sound('go');
        if(launched) this.sound('launch');
      } else if(Math.ceil(this.count)<before && before<=3) this.sound('count',Math.max(1,Math.ceil(this.count)));
      return;
    }
    if(this.phase==='finish') {
      this.post+=dt;
      for(const c of this.cars) {
        c.s+=dt*c.v;
        c.v*=Math.exp(-dt*2.8);
        c.slide=approach(c.slide,0,8,dt);
        c.angle=approach(c.angle,0,6,dt);
      }
      if(this.post>2.2) this.phase='results';
      return;
    }
    if(this.phase!=='race') return;
    this.time+=dt;
    for(const c of this.cars) {
      c.pickupFlash=Math.max(0,c.pickupFlash-dt);
      c.notice=Math.max(0,c.notice-dt);
      c.flash=Math.max(0,c.flash-dt);
    }
    this.notice=this.player.notice;
    this.flash=this.player.flash;
    for(const box of this.boxes) box.timer=Math.max(0,box.timer-dt);
    for(const trap of this.traps) trap.life-=dt;
    this.traps=this.traps.filter(o=>o.life>0);
    for(const c of this.cars) {
      if(c.finish) {c.s+=dt*c.v;c.v*=Math.exp(-dt*2);continue;}
      const old=c.s;
      const keys=c===this.player ? input : (c===this.player2 ? (input2||IDLE_INPUT) : rivalInput(this,c,dt));
      drive(this,c,keys,dt);
      this.collect(c,dt,old);
      this.crossLine(c,old,dt);
    }
    for(let i=0;i<this.cars.length;i++)
      for(let j=0;j<i;j++) resolveContact(this,this.cars[j],this.cars[i]);
    this.order.sort((a,b)=>a.finish||b.finish?(a.finish||Infinity)-(b.finish||Infinity):b.s-a.s);
    this.order.forEach((c,i)=>c.rank=i+1);
    let done=false;
    if(!this.player2) {
      done=!!this.player.finish;
    } else if(this.player.finish && this.player2.finish) {
      done=true;
    } else if(this.player.finish || this.player2.finish) {
      this.finishGrace+=dt;
      if(this.finishGrace>=6) done=true;
    }
    if(done) {
      this.finalOrder=this.order.slice();
      this.finalOrder.forEach(car=>{
        car.finalTime=car.finish || this.time+
          Math.max(0,(this.track.length*this.theme.laps-car.s)/Math.max(13,car.v));
      });
      this.finalOrder.sort((a,b)=>a.finalTime-b.finalTime);
      this.finalOrder.forEach((car,index)=>{car.finalRank=index+1;});
      this.phase='finish';
      this.sound('finish');
      this.best=this.player.splits.length?Math.min(...this.player.splits):Infinity;
    }
  }
}
