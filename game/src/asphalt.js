'use strict';
function buildCircuit(scene,track) {
  if(track.theme.night) return buildMidnightCircuit(scene,track);
  if(track.theme.riso) return buildRisoCircuit(scene,track);
  const {colors:c,halfWidth:w,cuts,pads}=track.theme, L=track.length;
  const n=Math.ceil(L/1.26);
  const road=new Batch(), trim=new Batch();
  function point(s,d,h) {
    const p=track.sample(s,d);
    return [p.x,p.y+h,p.z];
  }
  function strip(b,s,t,d,e,h,color,endD=d,endE=e,endH=h) {
    b.quad(point(s,d,h),point(s,e,h),point(t,endE,endH),point(t,endD,endH),color);
  }
  for(let i=0;i<n;i++) {
    const s=i*L/n,t=(i+1)*L/n;
    const a=track.shortcut(s), b=track.shortcut(t);
    const bend=track.bend(s);
    strip(road,s,t,-w+Math.min(a,0),w+Math.max(a,0),0,c.asphalt,-w+Math.min(b,0),w+Math.max(b,0));
    if(i%7<3 && s>4 && t<L-31) strip(road,s,t,-.081,.081,.017,'#e1d7c1');
    for(const side of [-1,1]) {
      const x=w*side+side*Math.max(0,side*a),z=w*side+side*Math.max(0,side*b);
      const line=(left,right,y,color)=>strip(road,s,t,x+side*left,x+side*right,y,color,z+side*left,z+side*right);
      line(-.75,-.577,.019,'#fff9e8');
      line(-.52,-.45,.019,'#ded4bf');
      line(-.39,.45,.014,(i>>1)%2?c.stripe:'#fff7db');
      line(.44,side===1?1.8:5.8,0,c.stone);
      const height=side===1?.54:.77;
      const base=side===1?1.04:1.55;
      const wall=(off,y1,y2,col)=>road.quad(point(s,x+side*off,y1),point(t,z+side*off,y1),
        point(t,z+side*off,y2),point(s,x+side*off,y2),col);
      wall(base,-.2,height,c.wall);
      wall(base+.5,-.4,height,c.wall);
      line(base,base+.5,height,'#fffae7');
      wall(base-.02,.02,.15,'#c7b9a2');
      if(Math.abs(bend)>.016 && side*bend<0 && i%4===0) {
        const p=track.sample(s,x+side*(base+.23));
        trim.road(p,0,-side*.82);
        trim.box(0,1.17,0,.105,1.5,.1,c.shadow);
        trim.box(0,1.6,0,1.54,1.16,.11,c.shadow);
        const dir=-side;
        for(const y of [-1,1]) trim.quad([-.55*dir,1.6+y*.48,.065],[.05*dir,1.6+y*.48,.065],
          [.56*dir,1.6,.065],[-.04*dir,1.6,.065],'#ffca28');
      }
    }
  }
  for(const [a,b,side] of cuts) {
    for(let j=0;j<8;j++) {
      const s=L*mix(a,b,.22+j*.071);
      strip(road,s,s+1.35,side*(w-.4),side*(w+Math.abs(track.shortcut(s))-.96),.029,'#efbb53');
    }
  }
  // A pair of subtle rubber lines left at each apex.
  for(const offset of [-1,1]) {
    const rubber=new Batch();
    for(let i=0;i<n;i++) {
      const s=i*L/n,t=(i+1)*L/n;
      if(Math.abs(track.bend(s))<.012) continue;
      const d=offset+clamp(track.bend(s)*84,-3,3),e=offset+clamp(track.bend(t)*84,-3,3);
      strip(rubber,s,t,d-.12,d+.12,.012,'#42362e',e-.12,e+.12);
    }
    scene.add(rubber.mesh(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.115,depthWrite:false,side:THREE.DoubleSide}),false));
  }
  for(let i=0;i<8;i++) {
    const s=-4.6-Math.floor(i/2)*6.25-i%2*1.3, x=i%2?2.65:-2.65;
    for(const side of [-1,1]) {
      const d=x+side*1.68;
      strip(road,s-.98,s+1.96,d-.07,d+.07,.018,c.wall);
      strip(road,s-1.96,s-1.28,d-.07,d+.07,.018,c.wall);
    }
    strip(road,s+1.82,s+1.99,x-1.74,x+1.74,.021,c.wall);
    strip(road,s-2,s-1.81,x-.7,x+.7,.021,'#ffba29');
  }
  for(let i=0;i<24;i++) for(let j=0;j<3;j++)
    strip(road,(j-1)*.55-.275,(j-1)*.55+.275,(i-12)*.55,(i-11)*.55,.026,(i+j)%2?'#253744':'#fff9ea');
  for(const [u,x] of pads) {
    const s=u*L;
    strip(road,s-2.5,s+2.5,x-1.95,x+1.95,.046,'#f77c18');
    for(let i=-1;i<=1;i++) for(const k of [-1,1]) {
      const a=s+i*1.55;
      road.quad(point(a-.72,x+1.8*k,.074),point(a+.12,x+1.8*k,.074),
        point(a+.94,x,.074),point(a+.10,x,.074),'#fff27a');
    }
  }
  const route=road.mesh(); route.castShadow=false;scene.add(route,trim.mesh());
}

function buildMidnightCircuit(scene,track) {
  const {colors:c,halfWidth:w,cuts,pads}=track.theme, L=track.length;
  const n=Math.ceil(L/1.26);
  const road=new Batch(), glow=new Batch(), trim=new Batch(), glowTrim=new Batch();
  const cyanRefl=new Batch();
  const magSpots=[];
  function point(s,d,h) {
    const p=track.sample(s,d);
    return [p.x,p.y+h,p.z];
  }
  function strip(b,s,t,d,e,h,color,endD=d,endE=e,endH=h) {
    b.quad(point(s,d,h),point(s,e,h),point(t,endE,endH),point(t,endD,endH),color);
  }
  for(let i=0;i<n;i++) {
    const s=i*L/n, t=(i+1)*L/n;
    const a=track.shortcut(s), b=track.shortcut(t);
    const bend=track.bend(s);
    const L0=-w+Math.min(a,0), R0=w+Math.max(a,0);
    const L1=-w+Math.min(b,0), R1=w+Math.max(b,0);
    // Wet slate asphalt deck + darker wet center channel + elevated viaduct side fascia
    strip(road,s,t,L0,R0,0,c.asphalt,L1,R1);
    strip(road,s,t,-3.4,3.4,.008,c.lane);
    if(i%6<3 && s>4 && t<L-31) strip(glow,s,t,-.075,.075,.018,'#4D7BA3');
    // Subtle longitudinal wet sheen streaks
    for(const laneX of [-4.1,4.1]) strip(road,s,t,laneX-.16,laneX+.16,.01,'#1C2B47');
    for(const side of [-1,1]) {
      const x=w*side+side*Math.max(0,side*a), z=w*side+side*Math.max(0,side*b);
      const line=(batch,left,right,y,color)=>strip(batch,s,t,x+side*left,x+side*right,y,color,z+side*left,z+side*right);
      // Telemetry cyan glowing track limit line + wet inward reflection bleed
      line(glow,-.62,-.44,.022,c.cyan);
      line(cyanRefl,-1.65,-.45,.016,c.cyan);
      // Outer dark shoulder & low stealth guardrail
      line(road,-.44,1.35,.006,c.stone);
      const height=.62, base=.92;
      const wall=(batch,off,y1,y2,col)=>batch.quad(point(s,x+side*off,y1),point(t,z+side*off,y1),
        point(t,z+side*off,y2),point(s,x+side*off,y2),col);
      wall(road,base,-.18,height,c.rail);
      wall(road,base+.34,-1.05,height,c.deck);
      line(road,base,base+.34,height,'#243A5E');
      // Restrained glowing cyan guardrail reflector stripe
      wall(glow,base-.02,height-.13,height-.04,(i>>1)%2?c.cyan:'#0D5A73');
      // Elevated underside deck lip
      line(road,-.2,base+.34,-1.05,c.shadow);
      // Sharp corner warning magenta chevron arrays + soft wet road reflection
      if(Math.abs(bend)>.016 && side*bend<0) {
        if(i%4===0) {
          magSpots.push({s,d:x-side*2.4});
          const p=track.sample(s,x+side*(base+.24));
          trim.road(p,0,-side*.82);
          glowTrim.road(p,0,-side*.82);
          trim.box(0,1.22,0,.11,1.65,.11,'#0D1628');
          trim.box(0,1.72,0,1.68,1.24,.1,'#0D1628');
          const dir=-side;
          for(const y of [-1,1]) glowTrim.quad(
            [-.58*dir,1.72+y*.48,.07],[.04*dir,1.72+y*.48,.07],
            [.58*dir,1.72,.07],[-.04*dir,1.72,.07],c.magenta);
          // Thin secondary echo chevron
          for(const y of [-1,1]) glowTrim.quad(
            [-.84*dir,1.72+y*.42,.068],[-.66*dir,1.72+y*.42,.068],
            [-.24*dir,1.72,.068],[-.42*dir,1.72,.068],'#9E1A49');
        }
      }
    }
  }
  // Optimal cut aprons: dark wet slate with glowing acid-lime telemetry bars
  for(const [a,b,side] of cuts) {
    for(let j=0;j<8;j++) {
      const s=L*mix(a,b,.22+j*.071);
      strip(glow,s,s+1.25,side*(w-.45),side*(w+Math.abs(track.shortcut(s))-.98),.03,c.lime);
    }
  }
  // Start grid telemetry boxes
  for(let i=0;i<8;i++) {
    const s=-4.6-Math.floor(i/2)*6.25-i%2*1.3, x=i%2?2.65:-2.65;
    for(const side of [-1,1]) {
      const d=x+side*1.68;
      strip(glow,s-.98,s+1.96,d-.06,d+.06,.02,c.cyan);
      strip(glow,s-1.96,s-1.28,d-.06,d+.06,.02,c.cyan);
    }
    strip(glow,s+1.82,s+1.99,x-1.74,x+1.74,.022,c.frost);
    strip(glow,s-2,s-1.81,x-.7,x+.7,.022,c.lime);
  }
  // High-contrast cyber start/finish checker
  for(let i=0;i<24;i++) for(let j=0;j<3;j++)
    strip(glow,(j-1)*.55-.275,(j-1)*.55+.275,(i-12)*.55,(i-11)*.55,.028,(i+j)%2?'#090D16':c.cyan);
  // Boost pads: dark tech pad with glowing acid-lime chevrons & cyan rails
  for(const [u,x] of pads) {
    const s=u*L;
    strip(road,s-2.6,s+2.6,x-2.0,x+2.0,.042,'#0A1526');
    strip(glow,s-2.6,s+2.6,x-2.0,x-1.82,.054,c.cyan);
    strip(glow,s-2.6,s+2.6,x+1.82,x+2.0,.054,c.cyan);
    for(let i=-1;i<=1;i++) for(const k of [-1,1]) {
      const a=s+i*1.55;
      glow.quad(point(a-.72,x+1.75*k,.074),point(a+.12,x+1.75*k,.074),
        point(a+.94,x,.074),point(a+.10,x,.074),c.lime);
    }
  }
  const route=road.mesh(enamel,false);
  const glowMesh=glow.mesh(poster,false);
  const cyanMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  scene.add(route,glowMesh,trim.mesh(enamel,false),glowTrim.mesh(poster,false),
    cyanRefl.mesh(cyanMat,false));
  // Elongated wet-road magenta reflection streaks beside sharp corner chevrons
  const magTex=graphic(128,256,(ctx,gw,gh)=>{
    const lg=ctx.createLinearGradient(0,0,0,gh);
    lg.addColorStop(0,'rgba(255,42,109,0)');
    lg.addColorStop(.26,'rgba(255,42,109,0.20)');
    lg.addColorStop(.50,'rgba(255,68,132,0.34)');
    lg.addColorStop(.74,'rgba(255,42,109,0.20)');
    lg.addColorStop(1,'rgba(255,42,109,0)');
    ctx.fillStyle=lg;ctx.fillRect(0,0,gw,gh);
    // Lateral specular shaping so reflection reads as a slick wet lane streak
    ctx.globalCompositeOperation='destination-in';
    const xg=ctx.createLinearGradient(0,0,gw,0);
    xg.addColorStop(0,'rgba(0,0,0,0)');
    xg.addColorStop(.24,'rgba(0,0,0,0.65)');
    xg.addColorStop(.52,'rgba(0,0,0,1)');
    xg.addColorStop(.78,'rgba(0,0,0,0.65)');
    xg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=xg;ctx.fillRect(0,0,gw,gh);
  });
  const magMat=new THREE.MeshBasicMaterial({map:magTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const magGeo=new THREE.PlaneGeometry(4.8,14.5);
  magGeo.rotateX(-PI/2);
  for(const spot of magSpots) {
    const m=new THREE.Mesh(magGeo,magMat);
    place(m,track.sample(spot.s,spot.d),.026);
    scene.add(m);
  }
}

function buildRisoCircuit(scene,track) {
  const {colors:c,halfWidth:w,cuts,pads}=track.theme, L=track.length;
  const n=Math.ceil(L/1.26);
  const road=new Batch(), trim=new Batch(), fence=new Batch();
  function point(s,d,h) {
    const p=track.sample(s,d);
    return [p.x,p.y+h,p.z];
  }
  function strip(b,s,t,d,e,h,color,endD=d,endE=e,endH=h) {
    b.quad(point(s,d,h),point(s,e,h),point(t,endE,endH),point(t,endD,endH),color);
  }
  for(let i=0;i<n;i++) {
    const s=i*L/n, t=(i+1)*L/n;
    const a=track.shortcut(s), b=track.shortcut(t);
    const bend=track.bend(s);
    const L0=-w+Math.min(a,0), R0=w+Math.max(a,0);
    const L1=-w+Math.min(b,0), R1=w+Math.max(b,0);
    // Warm vintage printed rally tarmac
    strip(road,s,t,L0,R0,0,c.asphalt,L1,R1);
    // Bold cream dashed centerline with thin charcoal ink edges
    if(i%6<3 && s>4 && t<L-31) {
      strip(road,s,t,-.14,.14,.016,c.ink);
      strip(road,s,t,-.085,.085,.020,c.paper);
    }
    for(const side of [-1,1]) {
      const x=w*side+side*Math.max(0,side*a), z=w*side+side*Math.max(0,side*b);
      const line=(left,right,y,color)=>strip(road,s,t,x+side*left,x+side*right,y,color,z+side*left,z+side*right);
      // Thick charcoal ink road border + vintage vermilion & cream striped curbs
      line(-.80,-.62,.020,c.ink);
      line(-.62,-.44,.022,c.paper);
      line(-.44,-.34,.022,c.ink);
      line(-.34,.44,.018,(i>>1)%2?c.vermilion:c.paper);
      line(.44,.56,.020,c.ink);
      line(.56,side===1?1.8:4.4,0,c.stone);
      if(side===-1) {
        // Inner countryside low stone retaining wall with crisp charcoal ink mortar cap
        const height=.78, base=1.35;
        const wall=(off,y1,y2,col)=>road.quad(point(s,x+side*off,y1),point(t,z+side*off,y1),
          point(t,z+side*off,y2),point(s,x+side*off,y2),col);
        wall(base,-.2,height,i%3===0?'#BFA983':c.wall);
        wall(base+.55,-.4,height,c.wall);
        line(base,base+.55,height,c.stone);
        wall(base-.03,height-.09,height+.02,c.ink);
        wall(base-.03,height*.48-.03,height*.48+.03,c.ink);
        line(base-.02,base+.06,height+.01,c.ink);
        line(base+.48,base+.57,height+.01,c.ink);
      } else {
        // Outer rustic European wooden rally post-and-rail fence
        const base=1.18;
        const rail=(y1,y2,col)=>road.quad(point(s,x+side*base,y1),point(t,z+side*base,y1),
          point(t,z+side*base,y2),point(s,x+side*base,y2),col);
        rail(.44,.56,c.wood);
        rail(.76,.88,c.wood);
        rail(.88,.93,c.ink);
        rail(.40,.44,c.ink);
        if(i%3===0) {
          const p=track.sample(s,x+side*base);
          fence.road(p);
          fence.box(0,.52,0,.18,1.08,.18,c.wood);
        }
      }
      // Bold mustard ochre corner chevron signs with thick charcoal ink borders
      if(Math.abs(bend)>.016 && side*bend<0 && i%4===0) {
        const p=track.sample(s,x+side*1.58);
        trim.road(p,0,-side*.82);
        trim.box(0,1.18,0,.12,1.55,.12,c.ink);
        trim.box(0,1.64,0,1.66,1.22,.11,c.ink);
        trim.box(0,1.64,.02,1.46,1.02,.10,c.ochre);
        const dir=-side;
        for(const y of [-1,1]) trim.quad([-.52*dir,1.64+y*.44,.08],[.06*dir,1.64+y*.44,.08],
          [.54*dir,1.64,.08],[-.04*dir,1.64,.08],c.ink);
      }
    }
  }
  // Cut aprons: vintage mustard ochre hatched bars framed in charcoal ink
  for(const [a,b,side] of cuts) {
    for(let j=0;j<8;j++) {
      const s=L*mix(a,b,.22+j*.071);
      strip(road,s-.1,s+1.45,side*(w-.34),side*(w+Math.abs(track.shortcut(s))-.88),.024,c.ink);
      strip(road,s,s+1.35,side*(w-.42),side*(w+Math.abs(track.shortcut(s))-.96),.030,c.ochre);
    }
  }
  // Hand-inked dark skid lines hugging the apexes
  for(const offset of [-1.05,1.05]) {
    const rubber=new Batch();
    for(let i=0;i<n;i++) {
      const s=i*L/n, t=(i+1)*L/n;
      if(Math.abs(track.bend(s))<.011) continue;
      const d=offset+clamp(track.bend(s)*84,-3,3), e=offset+clamp(track.bend(t)*84,-3,3);
      strip(rubber,s,t,d-.14,d+.14,.014,c.ink,e-.14,e+.14);
    }
    scene.add(rubber.mesh(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.24,depthWrite:false,side:THREE.DoubleSide}),false));
  }
  // Classic painted cream start grid boxes with charcoal ink borders
  for(let i=0;i<8;i++) {
    const s=-4.6-Math.floor(i/2)*6.25-i%2*1.3, x=i%2?2.65:-2.65;
    for(const side of [-1,1]) {
      const d=x+side*1.68;
      strip(road,s-.98,s+1.96,d-.09,d+.09,.018,c.paper);
      strip(road,s-1.96,s-1.28,d-.09,d+.09,.018,c.paper);
    }
    strip(road,s+1.80,s+2.01,x-1.76,x+1.76,.022,c.paper);
    strip(road,s-2.0,s-1.80,x-.72,x+.72,.022,c.vermilion);
  }
  // High-contrast charcoal-and-cream checkered start/finish line
  for(let i=0;i<24;i++) for(let j=0;j<3;j++)
    strip(road,(j-1)*.55-.275,(j-1)*.55+.275,(i-12)*.55,(i-11)*.55,.028,(i+j)%2?c.ink:c.paper);
  // Vintage overprint boost pads (charcoal frame + vermilion base + mustard ochre chevrons)
  for(const [u,x] of pads) {
    const s=u*L;
    strip(road,s-2.65,s+2.65,x-2.1,x+2.1,.038,c.ink);
    strip(road,s-2.48,s+2.48,x-1.92,x+1.92,.048,c.vermilion);
    for(let i=-1;i<=1;i++) for(const k of [-1,1]) {
      const a=s+i*1.55;
      road.quad(point(a-.72,x+1.74*k,.072),point(a+.12,x+1.74*k,.072),
        point(a+.94,x,.072),point(a+.10,x,.072),c.ochre);
    }
  }
  const route=road.mesh(enamel,false);
  scene.add(route,trim.mesh(enamel,false),fence.mesh(enamel,false),fence.outlineMesh(.04,c.ink));
}
