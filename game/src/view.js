'use strict';

class ChaseView {
  constructor(canvas,race,renderer) {
    this.race=race;
    const {track,theme}=race;
    const {light,colors}=theme;
    const r=this.renderer=renderer||new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.camera=new THREE.PerspectiveCamera(theme.camera.fov,1,.13,580);
    r.shadowMap.enabled=!theme.night && !theme.riso;
    r.shadowMap.type=THREE.PCFShadowMap;
    r.shadowMap.autoUpdate=false;
    r.shadowMap.needsUpdate=!theme.night && !theme.riso;
    r.setClearColor(colors.sky||'#090D16',1);
    const scene=this.scene=new THREE.Scene();
    scene.fog=new THREE.Fog(colors.mist,...light.fog);
    scene.add(new THREE.HemisphereLight(light.skyLight||'#fffaff',light.groundLight||'#c8c2c6',light.ambient));
    const sun=new THREE.DirectionalLight(colors.sun,light.power);
    sun.position.set(...light.sun).multiplyScalar(260);
    if(!theme.night && !theme.riso) {
      sun.castShadow=true;
      Object.assign(sun.shadow.camera,{left:-199,right:199,top:199,bottom:-199,near:100,far:625});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias=.084;
      sun.shadow.bias=-.00015;
      sun.shadow.radius=.87;
      const shadowSize=Math.min(r.capabilities.maxTextureSize,4096);
      sun.shadow.mapSize.set(shadowSize,shadowSize);
    }
    scene.add(sun);
    this.sky=theme.night?midnightSky(scene,theme):theme.riso?risoSky(scene,theme):coast(scene,theme);
    buildCircuit(scene,track);
    const gate=theme.night?buildMidnightWorld(scene,track):theme.riso?buildRisoWorld(scene,track):buildPort(scene,track);
    this.bulbs=gate.bulbs;
    this.gateBoards=gate.boards;
    this.gateLabel='';
    this.blocks=partitionScenery(scene);
    this.sun=sun;
    const makeKart=theme.night?createMidnightKart:theme.riso?createRisoKart:createKart;
    this.models=theme.drivers.map((livery,i)=>{
      const model=makeKart(livery,!i || (race.players===2 && i===1));
      scene.add(model.base); return model;
    });
    this.badgeTextures=createItemBadgeTextures(theme);
    this.badges=race.cars.map(()=>{
      const mat=new THREE.SpriteMaterial({map:this.badgeTextures[0],transparent:true,depthTest:true,depthWrite:false});
      const sp=new THREE.Sprite(mat);
      sp.visible=false;
      sp.renderOrder=10;
      scene.add(sp);
      return sp;
    });
    const makeCrate=theme.night?midnightPickupCrate:theme.riso?risoPickupCrate:pickupCrate;
    this.crateRev=[];
    this.crates=race.boxes.map((box,i)=>{
      const model=i?this.crate.clone():this.crate=makeCrate();
      place(model,track.sample(box.s,box.d),.08);
      this.crateRev[i]=box.rev||0;
      scene.add(model);return model;
    });
    this.hazards=[];
    this.fx=new Effects(scene,theme);
    this.clock=0;
    this.zoom=0;
    this.zoom2=0;
    this.scale=1;
    this.onResize=()=>this.resize();
    this.resize();
    window.addEventListener('resize',this.onResize);
  }
  dispose() {
    window.removeEventListener('resize',this.onResize);
    if(this.sun?.shadow?.dispose) this.sun.shadow.dispose();
    if(this.fx?.dispose) this.fx.dispose();
    const badgeSet=new Set(this.badgeTextures||[]);
    for(const tex of badgeSet) tex.dispose();
    this.scene.traverse(o=>{
      if(o.isInstancedMesh && typeof o.dispose==='function') o.dispose();
      if(o.geometry) o.geometry.dispose();
      if(o.material) {
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const m of mats) {
          if(m!==enamel && m!==poster) {
            if(m.map && !badgeSet.has(m.map)) m.map.dispose();
            m.dispose();
          }
        }
      }
    });
    if(this.renderer?.renderLists?.dispose) this.renderer.renderLists.dispose();
  }
  simplify() {
    if(this.low)return;
    this.low=true;
    bakeDaylight(this.blocks,this.sun);
    this.scale=.52;
    this.resize();
  }
  resize() {
    this.camera.aspect=innerWidth/innerHeight;
    this.camera.updateProjectionMatrix();
    const res=Math.min(devicePixelRatio,1920/innerWidth,1200/innerHeight)*this.scale;
    this.renderer.setSize(Math.round(innerWidth*res),Math.round(innerHeight*res),false);
  }
  updateBadges(camPos,t,menu,end,activeCar) {
    const {race,models,badges,badgeTextures}=this;
    for(const car of race.cars) {
      const sp=badges[car.id], m=models[car.id];
      if(menu || end || car.finish || car.item<0 || !m.base.visible) {
        sp.visible=false; continue;
      }
      const dist=m.base.position.distanceTo(camPos);
      if(dist>88) {sp.visible=false; continue;}
      const tex=badgeTextures[car.item];
      if(sp.material.map!==tex) {sp.material.map=tex; sp.material.needsUpdate=true;}
      const self=car===activeCar;
      const pop=car.pickupFlash>.54 ? 1+.24*Math.sin(((.72-car.pickupFlash)/.18)*PI) : 1;
      sp.position.copy(m.base.position);
      sp.position.y+=(self?2.48:2.30)+Math.sin(t*4.5+car.id)*.065;
      if(self) {
        const s=.72*pop;
        sp.scale.set(s,s,1);
        sp.material.opacity=.86;
      } else {
        const s=clamp(.82+dist*.031,1.0,2.45)*pop;
        sp.scale.set(s,s,1);
        sp.material.opacity=dist>65?clamp(1-(dist-65)/23,0,.96):.96;
      }
      sp.visible=true;
    }
  }
  renderViewport(c,zoomProp,vx,vy,vw,vh,t,dt,menu,end,grid) {
    const {race,camera,models}=this;
    const {theme,track}=race;
    const p=track.sample(c.s,c.d);
    for(const car of race.cars) {
      const m=models[car.id];
      const gap=track.gap(c.s,car.s);
      m.base.visible=car===c || (grid
        ? !car.finish
        : (!(end||menu||car.finish) && gap>-80 && gap<182));
      if(m.base.visible) poseKart(m,car,track.sample(car.s,car.d),t,car===race.player||car===race.player2);
    }
    const cfg=theme.camera;
    this[zoomProp]=approach(this[zoomProp],c.boost||c.magnet?1:0,6.8,dt);
    const zoom=this[zoomProp];
    camera.aspect=vw/Math.max(1,vh);
    const split=race.players===2 && !menu && !end;
    const narrow=Math.max(0,1.56-camera.aspect);
    camera.fov=cfg.fov+zoom*cfg.boostFov+Math.min(18,narrow*18);
    camera.setViewOffset(vw,vh,0,0,vw,vh);
    let focus;
    if(menu || end) {
      const center=menu?track.sample(.075*track.length,-.3):p;
      const car=models[0];
      if(menu) {
        place(car.base,center,.028);
        car.rig.rotation.y=.31;car.cap.rotation.y=-.54;
      }
      const a=(menu?2.36:-2.34)+Math.sin(t*.25)*.118,dist=menu?6.14:6.42;
      const pos=new Vec(Math.sin(a)*dist,menu?2.21:2.55,Math.cos(a)*dist);
      pos.applyQuaternion(car.base.quaternion);
      camera.position.copy(car.base.position).add(pos);
      focus=car.base.position.clone().add(new Vec(0,1,0));
      camera.fov=42+narrow*18;
      camera.setViewOffset(vw,vh,vw*(menu?-.193:.198),-vh*.057,vw,vh);
    } else {
      const start=grid?1:Math.max(0,1-race.time*.7);
      const back=cfg.distance+(split?.55:0)+start*1.35+zoom*.55;
      const yaw=p.h+.20*c.angle;
      const side=-c.slide*.68-start*c.d*.4;
      camera.position.set(p.x-Math.sin(yaw)*back+Math.cos(yaw)*side,
        p.y+cfg.height+(split?.22:0)+start*1.22-p.grade*back,p.z+Math.cos(yaw)*back+Math.sin(yaw)*side);
      const ahead=track.sample(c.s+9.8,c.d*.73);
      focus=new Vec(ahead.x,ahead.y+1.02+start*.23,ahead.z);
      camera.setViewOffset(vw,vh,0,vh*((split?.068:.089)-.055*start),vw,vh);
    }
    camera.updateProjectionMatrix();
    camera.lookAt(focus);
    camera.rotateZ(-.024*c.slide-.012*c.steer);
    this.sky.position.copy(camera.position);
    for(let i=0;i<race.boxes.length;i++) {
      const o=race.boxes[i],m=this.crates[i];
      if((o.rev||0)!==this.crateRev[i]) {
        place(m,track.sample(o.s,o.d),.08);
        this.crateRev[i]=o.rev||0;
      }
      const gap=track.gap(c.s,o.s);
      const boxLap=Math.max(1,Math.floor((c.s+gap)/track.length)+1);
      m.visible=!menu && o.claims[c.id]!==boxLap && gap>-3 && gap<144;
      if(!m.visible)continue;
      m.children[0].position.y=1.27+.14*Math.sin(t*3+i*1.7);
      m.children[0].rotation.set(.08,Math.sin(t*2+i*.45)*.57,.14*Math.cos(t*2+i));
      if(m.children[2]) {
        m.children[2].position.copy(m.children[0].position);
        m.children[2].rotation.copy(m.children[0].rotation);
      }
    }
    this.updateBadges(camera.position,t,menu,end,c);
    if(this.low) for(const b of this.blocks) {
      const {center,radius}=b.geometry.boundingSphere;
      b.visible=center.distanceTo(camera.position)-radius<140;
    }
    this.renderer.setViewport(vx,vy,vw,vh);
    if(this.renderer.getScissorTest()) this.renderer.setScissor(vx,vy,vw,vh);
    this.renderer.render(this.scene,camera);
  }
  draw(dt) {
    const {race,models}=this;
    const {player:c,player2:c2,phase,theme,track}=race;
    const menu=phase==='menu',end=phase==='results', grid=phase==='countdown';
    const t=this.clock+=dt;
    const gateLabel=phase==='menu'||phase==='countdown'?'START':'FINISH';
    if(this.gateLabel!==gateLabel) {
      this.gateLabel=gateLabel;
      for(const key of Object.keys(this.gateBoards)) this.gateBoards[key].visible=key===gateLabel;
    }
    for(let i=0;i<Math.max(this.hazards.length,race.traps.length);i++) {
      const trap=race.traps[i];
      if(!this.hazards[i]) {
        const hazard=theme.night?midnightTrap():theme.riso?risoTrap():sandTrap();this.scene.add(hazard);this.hazards.push(hazard);
      }
      const m=this.hazards[i];
      m.visible=!!trap;
      if(trap) {place(m,track.sample(trap.s,trap.d),.056);m.scale.setScalar(Math.min(1,trap.life*2));}
    }
    this.bulbs.forEach((lamp,i)=>{
      lamp.material.opacity=grid?.78:1;
      if(theme.night) {
        lamp.material.color.set(!grid?'#CCFF00':
          race.count<3-Math.floor(i/2)?(i>=4?'#00F0FF':'#FF2A6D'):'#18263C');
      } else if(theme.riso) {
        lamp.material.color.set(!grid?'#4B8B6F':
          race.count<3-Math.floor(i/2)?(i>=4?'#F2A900':'#E63B2E'):'#3D3935');
      } else {
        lamp.material.color.set(!grid?'#49ffb4':
          race.count<3-Math.floor(i/2)?'#ff4925':'#392e39');
      }
    });
    // Ensure human kart poses are current before spawning exhaust/sparks
    poseKart(models[0],c,track.sample(c.s,c.d),t,true);
    if(c2) poseKart(models[1],c2,track.sample(c2.s,c2.d),t,true);
    this.fx.update(dt,c2?[[c,models[0]],[c2,models[1]]]:[[c,models[0]]],phase);
    const size=this.renderer.getSize(new THREE.Vector2());
    const W=size.x, H=size.y;
    if(c2 && !menu && !end) {
      // Left / Right split-screen: P1 (WASD) on left, P2 (Arrows) on right
      const half=Math.floor(W/2);
      this.renderer.setScissorTest(true);
      this.renderViewport(c,'zoom',0,0,half,H,t,dt,menu,end,grid);
      this.renderViewport(c2,'zoom2',half,0,W-half,H,t,dt,menu,end,grid);
      this.renderer.setScissorTest(false);
    } else {
      this.renderer.setScissorTest(false);
      this.renderViewport(c,'zoom',0,0,W,H,t,dt,menu,end,grid);
    }
  }
}
