'use strict';
function pickupCrate() {
  const tile=graphic(256,256,(g,w,h)=>{
    g.fillStyle='#fffbda';g.fillRect(0,0,w,h);
    g.fillStyle='#057588';g.fillRect(9,9,238,238);
    g.fillStyle='#10cfc6';g.fillRect(14,14,228,228);
    g.fillStyle='#2ae0c6';g.beginPath();g.moveTo(14,14);g.lineTo(242,14);g.lineTo(14,242);g.fill();
    g.textAlign='center';g.font='italic 1000 223px Arial,sans-serif';
    g.lineWidth=20;g.strokeStyle='#164963';g.strokeText('?',123,208);g.fillStyle='#fff9df';g.fillText('?',123,204);
    for(const x of [32,224])for(const y of [32,224]){
      g.fillStyle='#fff095';g.fillRect(x-6,y-6,12,12);
    }
  });
  const base=new THREE.Group();
  const box=new THREE.Mesh(new THREE.BoxGeometry(1.48,1.48,1.48),new THREE.MeshBasicMaterial({map:tile}));
  const halo=new THREE.Mesh(new THREE.RingGeometry(.69,.78,6),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:'#fff6a3'}));
  halo.rotation.x=-PI/2;
  base.add(box,halo);
  return base;
}

function sandTrap() {
  const a=new Batch();
  a.tube(0,.044,0,1.63,1.72,.085,'#f68b18',10);
  a.tube(0,.09,0,1.27,1.4,.09,'#773c27',10);
  for(let i=0;i<8;i++) {
    const x=Math.cos(i*PI/4),z=Math.sin(i*PI/4);
    a.tube(x,.51,z,0,.36,.91,'#ffc01b',4);
  }
  a.rock(0,.37,0,.64,.76,.64,'#ff5d13');
  return a.mesh(enamel,false);
}

function midnightPickupCrate() {
  const tile=graphic(256,256,(g,w,h)=>{
    g.fillStyle='#081426';g.fillRect(0,0,w,h);
    // Subtle cyan telemetry scanlines
    g.fillStyle='rgba(0,240,255,0.09)';
    for(let y=0;y<h;y+=10) g.fillRect(0,y,w,3);
    // Crisp cyan neon border
    g.strokeStyle='#00F0FF';g.lineWidth=14;g.strokeRect(10,10,w-20,h-20);
    g.strokeStyle='rgba(0,240,255,0.35)';g.lineWidth=4;g.strokeRect(26,26,w-52,h-52);
    // Corner acid-lime calibration brackets
    g.fillStyle='#CCFF00';
    for(const x of [24,220]) for(const y of [24,220]) g.fillRect(x,y,12,12);
    // Glowing telemetry question glyph
    g.textAlign='center';g.font='700 176px ui-monospace, Consolas, monospace';
    g.shadowColor='#00F0FF';g.shadowBlur=18;
    g.fillStyle='#E6F1FF';g.fillText('?',128,192);
    g.shadowBlur=0;
  });
  const base=new THREE.Group();
  const box=new THREE.Mesh(
    new THREE.BoxGeometry(1.48,1.48,1.48),
    new THREE.MeshBasicMaterial({map:tile,transparent:true,opacity:.9})
  );
  const halo=new THREE.Mesh(
    new THREE.RingGeometry(.72,.86,6),
    new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:'#00F0FF',transparent:true,opacity:.85})
  );
  halo.rotation.x=-PI/2;
  base.add(box,halo);
  return base;
}

function midnightTrap() {
  const dark=new Batch(), glow=new Batch();
  dark.tube(0,.05,0,1.58,1.70,.10,'#0E1728',8);
  glow.tube(0,.10,0,1.66,1.66,.04,'#FF2A6D',8);
  glow.tube(0,.12,0,1.12,1.12,.05,'#00F0FF',6);
  for(let i=0;i<6;i++) {
    const x=Math.cos(i*PI/3)*.95, z=Math.sin(i*PI/3)*.95;
    glow.tube(x,.54,z,.02,.24,.96,'#FF2A6D',4);
  }
  glow.rock(0,.46,0,.52,.82,.52,'#FF2A6D');
  const group=new THREE.Group();
  group.add(dark.mesh(enamel,false),glow.mesh(poster,false));
  return group;
}

function risoPickupCrate() {
  const tile=graphic(256,256,(g,w,h)=>{
    g.fillStyle='#F6EFE0';g.fillRect(0,0,w,h);
    // Bold charcoal postage-stamp frame + mustard ochre print plate
    g.fillStyle='#F2A900';g.fillRect(18,18,w-36,h-36);
    // Offset Prussian-blue misregistration shadow for '?'
    g.textAlign='center';g.font='italic 900 186px Georgia, "Times New Roman", serif';
    g.fillStyle='rgba(30,78,121,0.55)';g.fillText('?',136,196);
    g.fillStyle='#E63B2E';g.fillText('?',126,188);
    g.lineWidth=10;g.strokeStyle='#1C1B1A';g.strokeText('?',126,188);
    // Thick charcoal ink border & perforated corner registration dots
    g.lineWidth=14;g.strokeStyle='#1C1B1A';g.strokeRect(10,10,w-20,h-20);
    g.fillStyle='#1C1B1A';
    for(const x of [30,226]) for(const y of [30,226]) {
      g.beginPath();g.arc(x,y,8,0,TAU);g.fill();
    }
  });
  const base=new THREE.Group();
  const box=new THREE.Mesh(new THREE.BoxGeometry(1.48,1.48,1.48),new THREE.MeshBasicMaterial({map:tile}));
  const outline=new THREE.Mesh(
    new THREE.BoxGeometry(1.62,1.62,1.62),
    new THREE.MeshBasicMaterial({color:'#1C1B1A',side:THREE.BackSide})
  );
  const halo=new THREE.Mesh(new THREE.RingGeometry(.72,.88,12),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:'#1C1B1A'}));
  halo.rotation.x=-PI/2;
  base.add(box,halo,outline);
  return base;
}

function risoTrap() {
  const a=new Batch();
  // Charcoal ink splash puddle + striped vintage vermilion/ochre rally cone
  a.tube(0,.03,0,1.65,1.72,.05,'#1C1B1A',12);
  a.tube(0,.10,0,1.25,1.35,.06,'#1E4E79',10);
  a.tube(0,.42,0,.55,.86,.56,'#E63B2E',10);
  a.tube(0,.78,0,.32,.55,.32,'#F2A900',10);
  a.tube(0,1.06,0,.06,.32,.32,'#E63B2E',10);
  const group=new THREE.Group();
  group.add(a.mesh(enamel,false),a.outlineMesh(.055,'#1C1B1A'));
  return group;
}

class Effects {
  constructor(scene,theme) {
    this.theme=theme;
    this.list=[];
    this.rnd=seeded(183);
    this.shapes=[
      new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),theme.riso?new THREE.MeshBasicMaterial({transparent:true,opacity:.92,depthWrite:false}):enamel.clone(),128),
      new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial(),220),
      new THREE.InstancedMesh(new THREE.BoxGeometry(.14,.28,.02),new THREE.MeshBasicMaterial(),340)
    ];
    if(!theme.riso) Object.assign(this.shapes[0].material,{vertexColors:false,transparent:true,opacity:.83,depthWrite:false,side:THREE.FrontSide});
    for(const m of this.shapes) {m.frustumCulled=false; m.count=0;scene.add(m);}
    this.transform=new THREE.Object3D();
    this.clock=0;
    this.pickupBurst=-1;
  }
  dispose() {
    for(const m of this.shapes) {
      m.geometry.dispose();
      m.material.dispose();
      if(typeof m.dispose==='function') m.dispose();
    }
  }
  update(dt,c,kart,phase) {
    const {effects:e,hud}=this.theme;
    const rnd=this.rnd;
    this.clock+=dt;
    const drift=c.drift || c.spin || c.wall>.34;
    const race=phase==='race';
    const celebrate=phase==='finish';
    const steps=Math.min(5,Math.floor(this.clock*38));
    this.clock-=steps/38;
    if(phase==='countdown'||phase==='menu'||phase==='results') {
      this.list.length=0;
      if(phase!=='results') this.pickupBurst=-1;
    }
    if(race && c.pickupBurst>0 && c.pickupBurst!==this.pickupBurst) {
      this.pickupBurst=c.pickupBurst;
      const origin=kart.base.localToWorld(new Vec(0,.95,-.22));
      for(let i=0;i<14;i++) {
        const angle=rnd()*TAU, speed=4+rnd()*8;
        this.list.push({kind:i%3,pos:origin.clone(),
          vel:new Vec(Math.cos(angle)*speed,3+rnd()*6,Math.sin(angle)*speed),
          size:.16+rnd()*.25,life:.34+rnd()*.36,
          color:this.theme.night?(i%2?'#CCFF00':'#00F0FF'):this.theme.riso?(i%2?'#E63B2E':'#F2A900'):(i%2?'#fff4b5':'#21d8c2')});
      }
    }
    for(let i=0;i<steps;i++) {
      if(race && (drift || c.boost || c.magnet)) for(const k of [-1,1]) {
        const pos=kart.rig.localToWorld(new Vec(k*.96,.24,1.12));
        const forward=new Vec(0,0,1).applyQuaternion(kart.base.quaternion);
        const right=new Vec(1,0,0).applyQuaternion(kart.base.quaternion);
        if(drift) {
          this.list.push({kind:0,pos:pos.clone(),vel:forward.clone().multiplyScalar(-c.v*.5)
            .addScaledVector(right,k*rnd()*4).add(new Vec(0,.5+rnd()*1.7,0)),
            size:this.theme.riso?(.15+rnd()*.16):(.112+rnd()*.192),
            life:this.theme.riso?(.30+rnd()*.24):(.27+rnd()*.29),
            color:this.theme.riso?(rnd()<.78?'#F6EFE0':'#EFE2C4'):e.smoke});
        }
        const sparkCount=this.theme.night?2:this.theme.riso?2:3;
        for(let j=0;j<sparkCount;j++) {
          const vel=forward.clone().multiplyScalar(5+rnd()*10).addScaledVector(right,k*(2.4+rnd()*8.5));
          vel.y=rnd()*(this.theme.night?4.6:this.theme.riso?4.2:6.5);
          const hotCol=this.theme.night
            ?(j===0?e.spark:(rnd()<.35?'#E6F1FF':e.fire))
            :this.theme.riso
              ?(j===0?'#1C1B1A':(rnd()<.55?e.fire:e.spark))
              :(j===0?'#ffffa8':j===1?e.spark:e.fire);
          const size=this.theme.night?(rnd()*.33+.16):this.theme.riso?(rnd()*.36+.22):(rnd()*.48+.23);
          const life=this.theme.night?(.14+rnd()*.18):(.17+rnd()*.23);
          this.list.push({kind:1,pos:pos.clone(),vel,size,life,color:hotCol});
        }
      }
      if(celebrate) for(let j=0;j<6;j++) {
        const pos=kart.base.localToWorld(new Vec((rnd()-.5)*17,6+rnd()*8,-rnd()*12));
        const palette=this.theme.night
          ?['#00F0FF','#CCFF00','#FF2A6D','#E6F1FF','#38BDF8']
          :this.theme.riso
            ?['#E63B2E','#F2A900','#1E4E79','#4B8B6F','#F6EFE0']
            :[hud.hot,hud.gold,hud.mint,hud.paper,'#1064bd'];
        this.list.push({kind:2,pos,vel:new Vec(2*rnd()-1,-4-rnd()*6,1),size:1,life:1.55,
          color:palette[j%5]});
      }
    }
    const obj=this.transform;
    for(const m of this.shapes) m.count=0;
    this.list=this.list.filter(o=>{
      o.life-=dt;
      if(o.life<=0)return false;
      o.pos.addScaledVector(o.vel,dt);
      obj.position.copy(o.pos);
      obj.rotation.set(o.life*4,o.pos.x,o.life*7);
      const m=this.shapes[o.kind];
      if(o.kind===1) {
        obj.quaternion.setFromUnitVectors(new Vec(0,0,1),o.vel.clone().normalize());
        obj.scale.set(.043,.047,o.size*Math.min(1,o.life*6));
      } else obj.scale.setScalar(o.size*(o.kind===0?Math.min(1,o.life*5):1));
      obj.updateMatrix();
      if(m.count<m.instanceMatrix.count) {
        m.setMatrixAt(m.count,obj.matrix);
        m.setColorAt(m.count++,paint(o.color));
      }
      return true;
    });
    for(const m of this.shapes) {
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }
}
