'use strict';

const DIFFICULTY = {
  easy:   { label: 'EASY',   pace: .885, rubberLo: -.09, rubberHi: .02, decMul: 1.25, waitMul: 1.4  },
  normal: { label: 'NORMAL', pace: .956, rubberLo: -.07, rubberHi: .07, decMul: 1,    waitMul: 1    },
  hard:   { label: 'HARD',   pace: 1.008, rubberLo: -.04, rubberHi: .10, decMul: .85,  waitMul: .78  },
  hell:   { label: 'HELL',   pace: 1.052, rubberLo: -.02, rubberHi: .13, decMul: .72,  waitMul: .62  }
};
const DifficultyOrder = ['easy', 'normal', 'hard', 'hell'];

function makeRacer(livery,id,players=1) {
  // Player starts on row four, just to the inside of the centre line.
  // In 2P mode, P1 takes slot 7 (row 4 right) and P2 takes slot 6 (row 4 left).
  const slot = players===2 ? (id===0 ? 7 : id===1 ? 6 : id-2) : (id===0 ? 7 : id-1);
  return {id,livery, s:-4.6-Math.floor(slot/2)*6.25-(slot%2)*1.3,
    d:(slot%2?1:-1)*2.65, v:0, steer:0, angle:0, drift:0, slide:0, charge:0,
    boost:0,shield:0,magnet:0,spin:0,safe:0,bump:0,kick:0,item:-1,wait:0,
    rank:slot+1,finish:0,splits:[],last:0,lap:1,launch:0,wall:0,skid:0,
    lane:0,decision:0,pace:1,started:false,pickupFlash:0,pickupBurst:0,
    note:'',notice:0,flash:0};
}

function releaseDrift(race,c) {
  if(c.charge>=.48) {
    const superBoost=c.charge>=1.15;
    c.boost=Math.max(c.boost,superBoost?1.52:.84);
    race.signal(c,superBoost?'superBoost':'driftBoost',superBoost?'SUPER BOOST':'DRIFT BOOST');
  }
  c.drift=0;
  c.charge=0;
}

// Fixed-step steering rack and tyre response. The residual angle is relative
// to the road tangent. Some self-alignment keeps quick taps controllable.
function drive(race,c,input,dt) {
  const track=race.track, bend=track.bend(c.s);
  const target=clamp(input.turn,-1,1);
  c.steer=approach(c.steer,target,target?9.8:13,dt);
  c.bump=Math.max(0,c.bump-dt);
  c.wall=Math.max(0,c.wall-dt);
  c.safe=Math.max(0,c.safe-dt);
  c.spin=Math.max(0,c.spin-dt);
  c.boost=Math.max(0,c.boost-dt);
  c.magnet=Math.max(0,c.magnet-dt);
  c.shield=Math.max(0,c.shield-dt);
  if(!c.drift && input.drift && Math.abs(target)>.3 && c.v>12 && !c.spin && !c.wall) {
    c.drift=Math.sign(target);
    race.signal(c,'slide');
  }
  if(c.drift) {
    if(!input.drift || c.v<10 || c.spin) releaseDrift(race,c);
    else {
      const prevCharge=c.charge;
      const load=Math.max(0,c.drift*bend*32);
      c.charge=Math.min(1.6,c.charge+dt*(.24+.74*Math.min(1.2,load)+.18*Math.abs(c.steer)));
      if(prevCharge<.48 && c.charge>=.48) race.signal(c,'charge1');
      if(prevCharge<1.15 && c.charge>=1.15) race.signal(c,'charge2');
      if(c.charge===1.6) releaseDrift(race,c);
    }
  }
  c.slide=approach(c.slide,c.drift,10,dt);
  const pull=c.magnet>0, hot=c.boost>0;
  let max=32.8*c.pace;
  if(hot) max+=11;
  if(pull) max+=8;
  const thrust=hot || pull || input.gas;
  const grip=c.drift?.75:1;
  const drag=(c.v/max)**2;
  let acc=thrust? (hot?33:pull?25:14.8)*(1-.82*drag) : -4.7-5*drag;
  if(input.brake) acc=-24;
  if(c.v>max) acc=Math.min(acc,-14);
  if(c.spin) acc=-3;
  c.v=clamp(c.v+acc*dt,0,49);
  const steer=c.drift ? c.drift*.40 + c.steer*.68 : c.steer;
  const curve=steer*(c.drift?.046:.033);
  const assist=c.wall>0?.95:pull?.83:.44;
  const yaw=c.spin?0:curve-(1-assist)*bend;
  c.angle+=dt*(yaw*c.v - (3.85*grip+1.25*(1-Math.min(c.v/22,1)))*c.angle);
  c.angle=clamp(c.angle,-.56,.56);
  if(pull) {
    const ahead=race.ahead(c);
    if(ahead) c.angle+=clamp((ahead.d-c.d)*.07-c.angle,-.22,.22)*dt*3;
  }
  c.d+=dt*(c.v*Math.sin(c.angle)+c.kick);
  c.kick=approach(c.kick,0,6,dt);

  const edge=race.theme.halfWidth-.56;
  const cut=track.shortcut(c.s);
  const limit=edge+Math.max(0,cut*Math.sign(c.d));
  if(Math.abs(c.d)>limit) {
    const side=Math.sign(c.d);
    c.d=side*(limit-.045);
    if(!c.wall && c.v>3) {
      c.v*=.76-Math.abs(c.angle)*.26;
      c.kick=-side*3.1;
      c.charge=0; c.drift=0;
      c.boost=0;
      race.signal(c,'wall');
    }
    c.wall=.42;
    c.angle=-side*.115;
  }
  // An inside line travels a shorter arc. Aprons beyond the white edge
  // are usable shortcuts, with a tighter exit back onto the normal track.
  c.s+=dt*c.v*Math.cos(c.angle)/clamp(1-c.d*bend,.61,1.42);
  c.skid+=dt*c.v;
}

function resolveContact(race,a,b) {
  if(Math.abs(race.track.gap(a.s,b.s))>4.8 || a.finish || b.finish) return;
  const u=race.track.sample(a.s,a.d), v=race.track.sample(b.s,b.d);
  const dx=v.x-u.x, dz=v.z-u.z;
  const side=dx*Math.cos(u.h)+dz*Math.sin(u.h);
  const along=dx*Math.sin(u.h)-dz*Math.cos(u.h);
  if((side/2.24)**2+(along/3.2)**2>=1) return;
  const dir=Math.sign(side)||1;
  const shift=Math.min(.14, (2.24-Math.abs(side))*.45);
  a.d-=dir*shift; b.d+=dir*shift;
  if(a.bump || b.bump) return;
  const rear=along>0?a:b, leader=rear===a?b:a;
  const impact=Math.max(0,rear.v-leader.v);
  rear.v=Math.max(0,rear.v*.97-impact*.45);
  leader.v+=impact*.19;
  a.kick=-dir*3.2; b.kick=dir*3.2;
  a.bump=b.bump=.38;
  if(race.isHuman ? race.isHuman(a) : !a.id) race.signal(a,'bump');
  else if(race.isHuman ? race.isHuman(b) : !b.id) race.signal(b,'bump');
}

// Opponents anticipate bends and change their line for other cars and hazards.
// Difficulty adjusts AI pace, rubber-banding ceiling, and decision cadence only.
function rivalInput(race,c,dt) {
  const {track,cars,player,player2}=race;
  const diff=(typeof DIFFICULTY!=='undefined' && DIFFICULTY[race.difficulty]) || DIFFICULTY.normal;
  const bend=track.bend(c.s), upcoming=track.bend(c.s+13);
  c.decision-=dt;
  if(c.decision<=0) {
    c.decision=(.21+race.random()*.17)*diff.decMul;
    const preferred=Math.sin(c.id*32+c.s*.019)*2.75+upcoming*59;
    let cost=Infinity;
    for(const lane of [-5.1,-2.55,0,2.55,5.1]) {
      let score=Math.abs(lane-preferred)+.48*Math.abs(c.d-lane)+race.random()*1.7;
      for(const other of cars) {
        const gap=track.gap(c.s,other.s);
        if(c!==other && gap>0 && gap<14 && Math.abs(other.d-lane)<2.45) score+=9-gap*.41;
      }
      for(const trap of race.traps) {
        const gap=track.gap(c.s,trap.s);
        if(gap>0 && gap<22 && Math.abs(trap.d-lane)<2.9) score+=13;
      }
      if(score<cost) {cost=score;c.lane=lane;}
    }
  }
  const load=Math.abs(upcoming)*.32+Math.abs(bend)*.68;
  const leadS=player2 ? Math.max(player.s,player2.s) : player.s;
  c.pace=diff.pace-.012*c.id+clamp((leadS-c.s)*.00096,diff.rubberLo,diff.rubberHi)-load*2.35;
  if(!c.started && race.time>.1+c.id*.055) c.started=true;
  const wish=clamp((c.lane-c.d)*.065,-.25,.25);
  const turn=(.56*bend+(wish*3.8+(wish-c.angle)*3)/Math.max(c.v,12))/.033;
  const drift=Math.abs(bend)>.025 && Math.abs(c.d)<4 && c.id%3!==0 && Math.sign(turn)===Math.sign(bend);
  if(c.item>=0 && (c.wait-=dt)<0) race.use(c);
  return {gas:c.started,brake:false,turn,drift};
}
