'use strict';
// The S-07 is a pocket roadster with a split tail, a striped fairing and
// an open cockpit. Body, helmet, scarf and axles articulate independently.
function createKart(livery,hero) {
  const [,number,body,helmet,accent]=livery;
  const black='#212634', rubber='#282634', grey='#59606a', chrome='#cccacd', cream='#fff2d6';
  const base=new THREE.Group(), rig=new THREE.Group();
  base.add(rig);
  const a=new Batch();
  a.hull([[-1.69,.67,.19,.38,.07],[-1.3,.86,.14,.49,.1],[.8,.89,.14,.54,.11],[1.54,.78,.18,.57,.06]],black);
  a.hull([[-1.72,.69,.32,.49,.056],[-1.3,.75,.32,.65,.1],[-.58,.65,.32,.79,.088],
    [.03,.65,.31,.52,.09],[.73,.78,.29,.88,.11],[1.35,.9,.28,.84,.13],[1.6,.81,.34,.74,.07]],body);
  a.hull([[-1.73,.135,.449,.508,.016],[-1.265,.135,.61,.674,.016],[-.56,.135,.76,.81,.014]],cream);
  a.box(0,.565,1.606,1.55,.243,.04,black);
  a.box(0,.27,1.52,1.27,.125,.22,grey);
  a.box(0,.74,.47,.79,.67,.25,black,-.17);
  for(const k of [-1,1]) {
    a.box(k*.78,.41,.035,.43,.42,1.31,body,0,0,k*.072);
    a.box(k*1.003,.39,.04,.05,.106,1.25,cream);
    a.box(k*.63,.787,1.02,.29,.33,.79,body,.08,0,k*-.16);
    a.box(k*.61,.565,1.634,.282,.146,.039,'#fc2b19');
    a.box(k*.61,.596,1.659,.246,.05,.018,'#ffb341');
    a.box(k*.39,.55,1.642,.066,.147,.032,'#c82221');
    a.tube(k*.48,.277,1.617,.119,.105,.26,chrome,12,PI/2);
    a.tube(k*.48,.277,1.756,.084,.085,.023,black,12,PI/2);
    a.box(k*.57,.94,1.297,.102,.41,.22,black,.32);
    a.box(k*.96,1.136,1.41,.064,.24,.46,body,-.176);
    a.box(k*.88,.379,-1.59,.66,.188,.19,body);
    a.box(k*.5,.544,-1.521,.23,.086,.16,'#fffada',.44);
    a.tube(k*.74,.69,-.38,.043,.039,.41,grey,6,0,0,k*-.97);
    a.box(k*.919,.803,-.369,.23,.135,.18,body,0,k*.25);
    for(let i=0;i<4;i++) a.box(k*(.1+.08*i),.318,1.64,.038,.16,.085,black);
  }
  a.box(0,1.125,1.41,1.94,.115,.39,body,-.12);
  a.box(0,1.178,1.42,.335,.043,.41,cream,-.12);
  a.box(0,1.194,1.42,.075,.025,.42,body,-.12);
  a.box(0,.998,.726,.779,.16,.29,grey);
  for(let i=0;i<5;i++) a.box((i-2)*.138,1.075,.726,.065,.044,.26,black);
  // Overalls, steering wheel, hands and collar
  a.rock(0,.939,.01,.41,.529,.34,body,1);
  a.tube(0,.97,-.459,.297,.283,.07,black,14,1.02);
  for(const k of [-1,1]) {
    a.rock(k*.376,.985,-.134,.163,.16,.32,helmet,0,-.17,k*-.19);
    a.rock(k*.287,1.048,-.4,.155,.14,.129,black);
  }
  a.tube(0,1.26,.017,.336,.292,.195,accent,12);
  const shell=a.mesh();shell.castShadow=false;rig.add(shell);

  const head=new Batch();
  head.rock(0,0,0,.499,.499,.512,helmet,hero?2:1);
  head.tube(0,-.316,0,.431,.378,.09,black,20);
  head.tube(0,-.238,0,.468,.444,.048,body,20);
  head.rock(0,.012,-.203,.512,.267,.39,'#102b3c',1);
  head.rock(0,.089,-.252,.497,.13,.348,'#215366',1);
  head.rock(-.134,.136,-.52,.20,.027,.077,'#99ecf1',1,0,-.21,.17);
  for(const k of [-1,1]) {
    head.tube(k*.478,0,-.062,.121,.121,.06,grey,12,0,0,PI/2);
    head.tube(k*.519,0,-.062,.074,.074,.03,body,12,0,0,PI/2);
  }
  for(let j=0;j<18;j++) {
    function stripe(a,x) {
      const r=Math.sqrt(.519**2-x*x);
      return [x,Math.sin(a)*r,Math.cos(a)*r];
    }
    const a=-.382+j*.153,d=a+.154;
    for(const k of [-1,1]) head.quad(stripe(a,k*.026),stripe(d,k*.026),
      stripe(d,k*.109),stripe(a,k*.109),body);
  }
  const cap=head.mesh(); cap.castShadow=false;cap.position.set(0,1.735,-.038);rig.add(cap);
  const scarf=new Batch();
  for(const k of [-1,1]) {
    const P=[0,.03,0], Q=[k*.156,.125,.28],R=[k*.107,-.048,.31],S=[k*.368,.29,.68],T=[k*.273,.104,.7];
    scarf.tri(P,Q,R,accent);scarf.quad(Q,S,T,R,accent);
    scarf.tri(S,T,[k*.566,k>0?.25:.41,k>0?1.18:1.55],accent);
  }
  const ribbon=scarf.mesh(); ribbon.castShadow=false;ribbon.position.set(.03,1.24,.26);rig.add(ribbon);
  const rubberBatch=new Batch();
  const segments=hero?24:12;
  for(const sign of [-1,1]) {
    rubberBatch.tube(sign*.213,0,0,.394,.394,.097,rubber,segments,0,0,PI/2);
    rubberBatch.tube(sign*.262,0,0,.31,.31,.03,'#131d29',segments,0,0,PI/2);
    rubberBatch.tube(sign*.28,0,0,.268,.268,.024,cream,segments,0,0,PI/2);
    rubberBatch.tube(sign*.298,0,0,.223,.223,.028,grey,segments,0,0,PI/2);
    rubberBatch.tube(sign*.316,0,0,.118,.118,.03,body,10,0,0,PI/2);
    if(hero) for(let j=0;j<6;j++) rubberBatch.tube(sign*.314,Math.cos(j*PI/3)*.172,Math.sin(j*PI/3)*.172,.044,.044,.023,black,6,0,0,PI/2);
  }
  rubberBatch.tube(0,0,0,.431,.431,.397,rubber,segments,0,0,PI/2);
  if(hero) for(const u of [-.141,.141]) rubberBatch.tube(u,0,0,.434,.434,.027,'#171c24',segments,0,0,PI/2);
  const wheel=rubberBatch.mesh();wheel.castShadow=false;
  const wheels=[];
  for(const k of [-1,1]) for(const front of [true,false]) {
    const w=wheel.clone();w.position.set(k*.977,front?.36:.43,front?-1.046:1.025);
    if(front) w.scale.set(.84,.84,.84);
    rig.add(w); wheels.push(w);
  }
  const plate=graphic(192,96,g=>{
    g.fillStyle=cream;g.fillRect(0,0,192,96);g.textAlign='center';g.fillStyle=black;
    g.font='italic 1000 99px Arial,sans-serif';g.fillText(number,96,82);
  });
  placard(plate,.45,.224,0,.569,1.649,rig);
  const shadow=graphic(128,128,g=>{
    const f=g.createRadialGradient(64,64,15,64,64,64);
    f.addColorStop(0,'#130f26ed');f.addColorStop(.63,'#181728bd');f.addColorStop(1,'#221b3700');
    g.fillStyle=f;g.fillRect(0,0,128,128);
  });
  const blob=placard(shadow,3.98,5.08,-.12,.059,-.15,rig);
  blob.rotation.x=-PI/2;
  const shield=new THREE.Mesh(new THREE.IcosahedronGeometry(1.97,1),
    new THREE.MeshBasicMaterial({color:0x42ebee,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide}));
  shield.position.y=.79;shield.scale.set(1.06,.74,1.06);rig.add(shield);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.98,.045,5,40),new THREE.MeshBasicMaterial({color:0x94ffff}));
  ring.rotation.x=PI/2;shield.add(ring);
  const fire=new Batch();
  for(const k of [-1,1]) {
    fire.tube(k*.48,0,.44,.012,.137,.88,'#ffae14',8,PI/2);
    fire.tube(k*.48,0,.189,.061,.148,.396,'#fffcc0',8,PI/2);
  }
  const jets=fire.mesh(poster,false);jets.position.set(0,.277,1.76);rig.add(jets);
  return {base,rig,cap,wheels,ribbon,jets,shield,ring};
}

function poseKart(model,c,frame,t,hero) {
  const {rig,cap,ribbon,wheels,jets,shield,ring}=model;
  place(model.base,frame,.025);
  rig.rotation.y=-c.angle-c.slide*.51+(c.spin?TAU*c.spin/.59:0);
  rig.rotation.z=.049*c.steer*Math.min(1,c.v/18);
  rig.position.y=.009*Math.sin(t*41+c.id)*Math.min(1,c.v/8);
  cap.rotation.y=-.35*c.steer;
  cap.rotation.z=-.16*c.steer;
  ribbon.rotation.y=.63+.42*c.slide+.19*Math.sin(t*11);
  ribbon.rotation.x=.37-.36*Math.min(1,c.v/20)+.1*Math.sin(t*15);
  for(let j=0;j<wheels.length;j++) wheels[j].rotation.set(-c.skid*2.35,j%2?0:-.34*c.steer+.46*c.slide,0,'YXZ');
  jets.visible=c.boost>0||c.magnet>0;
  jets.scale.z=model.night?(1.0+.30*Math.sin(74*t)):(1.44+.56*Math.sin(74*t));
  if(model.night) {
    shield.visible=!c.finish && c.shield>0;
    shield.material.opacity=.18;
    ring.rotation.y=.18*Math.sin(t*6);
    ring.material.color.set('#00F0FF');
    if(model.tailStreak) {
      model.tailStreak.visible=!c.finish && c.v>4;
      model.tailStreak.scale.y=.55+Math.min(1.4,c.v/24);
    }
    if(model.lock) {
      model.lock.visible=!c.finish && c.magnet>0;
      if(model.lock.visible) {
        const ret=model.lock.children[0];
        ret.rotation.z=.22*Math.sin(t*7);
        const s=1+.08*Math.sin(t*14);
        ret.scale.set(s,s,1);
      }
    }
  } else if(model.riso) {
    shield.visible=!c.finish && c.shield>0;
    shield.material.opacity=.14;
    ring.rotation.y=.18*Math.sin(t*6);
    ring.material.color.set('#1E4E79');
    if(model.lock) {
      model.lock.visible=!c.finish && c.magnet>0;
      if(model.lock.visible) {
        model.lock.position.z=-.35*Math.sin(t*14);
      }
    }
  } else {
    shield.visible=!c.finish && (c.shield>0||c.magnet>0);
    shield.material.opacity=c.shield>0?.062:0;
    ring.rotation.y=.14*Math.sin(t*6);
    ring.material.color.set(c.shield>0?'#a1ffff':'#ffd74b');
  }
}

// Stealth fighter midnight telemetry kart: faceted dark matte body, glowing edge trims,
// full-width rear light bar, futuristic visor helmet, and twin frosty-white headlight cones.
function createMidnightKart(livery,hero) {
  const [,number,body,helmet,accent]=livery;
  const dark='#0B101B', stealth='#162033', slate='#21314C', rubber='#0E131D', gun='#2A3B56';
  const cyan='#00F0FF', lime='#CCFF00', magenta='#FF2A6D', frost='#E6F1FF';
  const rimCol=hero?lime:accent;
  const tailCol=hero?lime:magenta;
  const trimCol=hero?cyan:accent;

  const base=new THREE.Group(), rig=new THREE.Group();
  base.add(rig);

  const a=new Batch(), g=new Batch();
  // Low angular stealth diffuser & chassis undertray
  a.hull([[-1.76,.62,.17,.35,.04],[-1.32,.86,.13,.46,.06],[.86,.91,.13,.50,.07],[1.60,.82,.17,.54,.04]],dark);
  // Faceted angular stealth fighter upper fuselage
  a.hull([[-1.82,.64,.30,.46,.03],[-1.32,.74,.30,.63,.05],[-.56,.64,.30,.76,.05],
    [.05,.62,.29,.52,.05],[.74,.78,.28,.86,.06],[1.38,.90,.27,.82,.07],[1.64,.80,.33,.70,.04]],body);
  // Center hood spine crease
  a.hull([[-1.78,.14,.44,.51,.015],[-1.24,.15,.60,.67,.015],[-.54,.14,.74,.80,.012]],slate);
  // Glowing center hood telemetry spine & cockpit rim contours
  g.box(0,.56,-1.52,.075,.04,.62,trimCol,.22);
  g.box(0,.73,-.86,.075,.04,.72,trimCol,.18);
  // Rear diffuser housing & vertical aero fins
  a.box(0,.55,1.62,1.58,.26,.06,dark);
  a.box(0,.26,1.56,1.32,.14,.24,gun);
  a.box(0,.73,.48,.78,.66,.26,dark,-.18);
  // Full-width signature rear neon light bar + crisp upper cyan contour rail
  g.box(0,.57,1.67,1.56,.105,.055,tailCol);
  g.box(0,.67,1.66,1.46,.05,.045,hero?cyan:frost);
  g.box(0,.78,1.46,1.54,.045,.045,trimCol);

  for(const k of [-1,1]) {
    // Angular stealth sidepods + bright wide glowing cyan/accent side contour rails
    a.box(k*.79,.40,.04,.44,.40,1.34,stealth,0,0,k*.12);
    g.box(k*1.03,.44,.04,.072,.075,1.32,trimCol);
    g.box(k*.92,.62,.04,.055,.045,1.22,hero?cyan:trimCol);
    // Swept rear haunches + bold glowing upper ridge contour
    a.box(k*.64,.77,1.02,.30,.32,.80,stealth,.08,0,k*-.18);
    g.box(k*.80,.90,1.02,.068,.062,.80,trimCol,.08);
    g.box(k*.52,.94,.94,.05,.045,.72,hero?cyan:trimCol,.08);
    // Dual rear thruster exhaust nozzles
    a.tube(k*.46,.28,1.63,.13,.11,.28,gun,10,PI/2);
    g.tube(k*.46,.28,1.78,.095,.095,.03,hero?lime:tailCol,10,PI/2);
    // Rear aero wing struts & sharp stealth endplates with bright edge trims
    a.box(k*.58,.96,1.30,.10,.42,.24,dark,.32);
    a.box(k*.97,1.14,1.42,.06,.26,.50,stealth,-.16);
    g.box(k*1.01,1.18,1.42,.052,.068,.52,rimCol,-.16);
    g.box(k*1.01,1.06,1.42,.042,.045,.48,trimCol,-.16);
    // Front stealth splitter wings + twin frosty-white headlight emitters
    a.box(k*.88,.37,-1.64,.66,.16,.22,stealth);
    g.box(k*.88,.45,-1.74,.54,.045,.04,trimCol);
    g.box(k*.50,.53,-1.56,.26,.075,.14,frost,.40);
    // Aero diffuser fins
    for(let i=0;i<4;i++) a.box(k*(.10+.08*i),.31,1.66,.038,.16,.09,dark);
  }
  // Sharp low-drag rear wing + bright cyan trailing & leading edge contours
  a.box(0,1.14,1.42,1.98,.10,.40,stealth,-.12);
  g.box(0,1.19,1.62,2.00,.065,.055,trimCol,-.12);
  g.box(0,1.14,1.22,1.94,.04,.04,hero?frost:trimCol,-.12);
  // Engine bay telemetry heat-sink & glowing core bar
  a.box(0,.99,.73,.78,.15,.30,gun);
  g.box(0,1.08,.73,.58,.055,.14,hero?lime:trimCol);

  // Pilot suit, steering yoke, gloves, luminous collar
  a.rock(0,.93,.01,.40,.52,.33,stealth,1);
  a.tube(0,.97,-.46,.29,.28,.07,dark,12,1.02);
  for(const k of [-1,1]) {
    a.rock(k*.37,.98,-.13,.16,.16,.32,helmet,0,-.17,k*-.19);
    a.rock(k*.28,1.04,-.40,.15,.14,.13,dark);
  }
  g.tube(0,1.24,.02,.32,.28,.11,trimCol,12);
  const shell=a.mesh(enamel,false);
  const glowShell=g.mesh(poster,false);
  rig.add(shell,glowShell);

  // Futuristic angular helmet with luminous wrap-around visor & bright dorsal crown telemetry stripe
  const head=new Batch(), visor=new Batch();
  head.rock(0,0,0,.49,.49,.51,helmet,hero?2:1);
  head.tube(0,-.31,0,.43,.38,.09,dark,18);
  visor.tube(0,-.22,0,.48,.45,.055,trimCol,18);
  visor.tube(0,.03,0,.502,.502,.085,hero?cyan:accent,20);
  visor.rock(0,.02,-.24,.51,.17,.37,hero?cyan:accent,1);
  visor.rock(0,.04,-.36,.46,.08,.25,frost,1);
  for(let j=0;j<14;j++) {
    const ang=-.30+j*.22, ang2=ang+.225;
    const pt=(angVal,x)=>{
      const r=Math.sqrt(.52**2-x*x);
      return [x,Math.sin(angVal)*r,Math.cos(angVal)*r];
    };
    visor.quad(pt(ang,-.062),pt(ang2,-.062),pt(ang2,.062),pt(ang,.062),hero?cyan:accent);
    visor.quad(pt(ang,-.022),pt(ang2,-.022),pt(ang2,.022),pt(ang,.022),frost);
  }
  for(const k of [-1,1]) {
    head.tube(k*.48,0,-.06,.12,.12,.06,gun,10,0,0,PI/2);
    visor.tube(k*.52,0,-.06,.075,.075,.035,rimCol,10,0,0,PI/2);
  }
  const cap=new THREE.Group();
  cap.add(head.mesh(enamel,false),visor.mesh(poster,false));
  cap.position.set(0,1.72,-.04);
  rig.add(cap);

  // Sleek telemetry twin-fin aero streamer (replaces cloth scarf cleanly)
  const fin=new Batch();
  for(const k of [-1,1]) {
    fin.quad([k*.06,.06,0],[k*.12,.14,.42],[k*.09,.06,.44],[k*.04,0,0],trimCol);
  }
  const ribbon=fin.mesh(poster,false);
  ribbon.position.set(0,1.24,.28);
  rig.add(ribbon);

  // Stealth slick tyres with glowing neon wheel rim rings
  const tyre=new Batch(), tyreGlow=new Batch();
  const segments=hero?24:12;
  for(const sign of [-1,1]) {
    tyre.tube(sign*.213,0,0,.394,.394,.097,rubber,segments,0,0,PI/2);
    tyre.tube(sign*.262,0,0,.31,.31,.03,dark,segments,0,0,PI/2);
    tyreGlow.tube(sign*.284,0,0,.27,.27,.026,rimCol,segments,0,0,PI/2);
    tyre.tube(sign*.298,0,0,.22,.22,.028,slate,segments,0,0,PI/2);
    tyreGlow.tube(sign*.316,0,0,.09,.09,.03,trimCol,10,0,0,PI/2);
  }
  tyre.tube(0,0,0,.431,.431,.397,rubber,segments,0,0,PI/2);
  const wheelProto=new THREE.Group();
  wheelProto.add(tyre.mesh(enamel,false),tyreGlow.mesh(poster,false));
  const wheels=[];
  for(const k of [-1,1]) for(const front of [true,false]) {
    const w=wheelProto.clone();
    w.position.set(k*.977,front?.36:.43,front?-1.046:1.025);
    if(front) w.scale.set(.84,.84,.84);
    rig.add(w); wheels.push(w);
  }

  // Telemetry rear race number plate
  const plate=graphic(192,96,ctx=>{
    ctx.fillStyle='#090D16';ctx.fillRect(0,0,192,96);
    ctx.strokeStyle=trimCol;ctx.lineWidth=6;ctx.strokeRect(4,4,184,88);
    ctx.textAlign='center';ctx.fillStyle=frost;
    ctx.font='700 72px ui-monospace, Consolas, monospace';ctx.fillText(number,96,74);
  });
  placard(plate,.46,.23,0,.43,1.66,rig);

  // Underbody wet-road neon reflection + subtle contact shadow
  const glowCanvas=graphic(128,128,ctx=>{
    const f=ctx.createRadialGradient(64,64,10,64,64,62);
    f.addColorStop(0,hero?'rgba(204,255,0,0.42)':'rgba(255,42,109,0.40)');
    f.addColorStop(.52,hero?'rgba(0,240,255,0.22)':'rgba(255,42,109,0.16)');
    f.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=f;ctx.fillRect(0,0,128,128);
  });
  const underGlow=new THREE.Mesh(
    new THREE.PlaneGeometry(4.2,5.6),
    new THREE.MeshBasicMaterial({map:glowCanvas,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})
  );
  underGlow.rotation.x=-PI/2;
  underGlow.position.set(0,.055,.15);
  rig.add(underGlow);

  // Speed-scaled wet-road trailing tail-light reflection streak behind every Midnight kart
  const streakTex=graphic(128,256,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,hero?'rgba(204,255,0,0.44)':'rgba(255,42,109,0.52)');
    grad.addColorStop(.45,hero?'rgba(0,240,255,0.22)':'rgba(255,42,109,0.22)');
    grad.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='destination-in';
    const xg=ctx.createLinearGradient(0,0,w,0);
    xg.addColorStop(0,'rgba(0,0,0,0)');xg.addColorStop(.3,'rgba(0,0,0,1)');
    xg.addColorStop(.7,'rgba(0,0,0,1)');xg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=xg;ctx.fillRect(0,0,w,h);
  });
  const tailStreak=new THREE.Mesh(
    new THREE.PlaneGeometry(2.3,6.8),
    new THREE.MeshBasicMaterial({map:streakTex,transparent:true,opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})
  );
  tailStreak.rotation.x=-PI/2;
  tailStreak.position.set(0,.06,5.1);
  rig.add(tailStreak);

  // Twin frosty-white headlight cones cutting through the midnight gloom (soft feathered edges)
  const beamTex=graphic(128,256,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,h,0,0);
    grad.addColorStop(0,'rgba(230,241,255,0)');
    grad.addColorStop(.08,'rgba(230,241,255,0.34)');
    grad.addColorStop(.38,'rgba(195,236,255,0.14)');
    grad.addColorStop(1,'rgba(0,240,255,0)');
    ctx.fillStyle=grad;
    ctx.beginPath();
    ctx.moveTo(w*.38,h);ctx.lineTo(w*.62,h);ctx.lineTo(w*.94,0);ctx.lineTo(w*.06,0);
    ctx.closePath();ctx.fill();
    // Soft lateral fade so cone sides never look hard-edged
    ctx.globalCompositeOperation='destination-in';
    const side=ctx.createLinearGradient(0,0,w,0);
    side.addColorStop(0,'rgba(0,0,0,0)');
    side.addColorStop(.26,'rgba(0,0,0,1)');
    side.addColorStop(.74,'rgba(0,0,0,1)');
    side.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=side;ctx.fillRect(0,0,w,h);
  });
  const beamMat=new THREE.MeshBasicMaterial({
    map:beamTex,transparent:true,opacity:hero?.78:.34,
    blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide
  });
  for(const k of [-1,1]) {
    const beam=new THREE.Mesh(new THREE.PlaneGeometry(hero?2.9:2.0,hero?13.5:8.2),beamMat);
    beam.rotation.x=-PI/2;
    beam.position.set(k*.62,.075,hero?-8.3:-5.6);
    rig.add(beam);
  }

  // Hexagonal phase shield dome + cyan energy ring (ONLY active for Phase Shield)
  const shield=new THREE.Mesh(new THREE.IcosahedronGeometry(1.98,1),
    new THREE.MeshBasicMaterial({color:0x00f0ff,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,wireframe:true}));
  shield.position.y=.79;shield.scale.set(1.06,.74,1.06);rig.add(shield);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.98,.05,6,6),new THREE.MeshBasicMaterial({color:0x00f0ff}));
  ring.rotation.x=PI/2;shield.add(ring);

  // Signal Lock forward target reticle & slipstream pull beams (ONLY active for Signal Lock / magnet)
  const lock=new THREE.Group();
  const retBatch=new Batch();
  // Forward glowing diamond/bracket target reticle (raised cleanly ahead of helmet into chase sightline)
  for(let i=0;i<4;i++) {
    const a0=i*PI/2+PI/4, r0=1.22, r1=1.52;
    const cx=Math.cos(a0)*r0, cy=Math.sin(a0)*r0;
    retBatch.box(cx,cy,0,.52,.09,.07,i%2?lime:cyan,0,0,a0+PI/2);
    retBatch.box(Math.cos(a0)*r1,Math.sin(a0)*r1,0,.24,.065,.06,frost,0,0,a0);
  }
  // Inner crisp crosshair pips
  for(const k of [-1,1]) {
    retBatch.box(k*.52,0,0,.28,.055,.05,lime);
    retBatch.box(0,k*.52,0,.055,.28,.05,cyan);
  }
  const reticle=retBatch.mesh(poster,false);
  reticle.position.set(0,1.76,-6.8);
  lock.add(reticle);
  // Twin forward slipstream lock rails + forward pull chevrons on road plane
  const beamPull=new Batch();
  for(const k of [-1,1]) {
    beamPull.quad([k*.72,.52,-1.75],[k*.82,.52,-1.75],[k*.55,1.62,-6.5],[k*.45,1.62,-6.5],cyan);
    beamPull.quad([k*.66,.46,-1.75],[k*.72,.46,-1.75],[k*.45,1.58,-6.5],[k*.38,1.58,-6.5],lime);
  }
  for(let j=0;j<3;j++) {
    const z=-2.8-j*1.65, wCh=1.08-j*.12;
    beamPull.quad([-wCh,.18,z],[0,.18,z-.62],[0,.18,z-.42],[-wCh,.18,z+.20],j===1?lime:cyan);
    beamPull.quad([wCh,.18,z],[0,.18,z-.62],[0,.18,z-.42],[wCh,.18,z+.20],j===1?lime:cyan);
  }
  const lockBeams=beamPull.mesh(new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide
  }),false);
  lock.add(lockBeams);
  lock.visible=false;
  rig.add(lock);

  // Acid-lime afterburner boost flames (~32% tighter so chassis & plate stay clean)
  const fire=new Batch();
  for(const k of [-1,1]) {
    fire.tube(k*.46,0,.36,.012,.118,.72,hero?lime:trimCol,8,PI/2);
    fire.tube(k*.46,0,.15,.052,.108,.30,frost,8,PI/2);
  }
  const jets=fire.mesh(poster,false);jets.position.set(0,.28,1.78);rig.add(jets);
  return {base,rig,cap,wheels,ribbon,jets,shield,ring,lock,tailStreak,night:true};
}

// 1970s European Grand Prix vintage cigar-shaped racer with thick charcoal ink outlines,
// original cream racing roundels (zero brand logos), exposed spoked tyres, leather pilot & goggles.
function createRisoKart(livery,hero) {
  const [,number,body,helmet,accent]=livery;
  const ink='#1C1B1A', paper='#F6EFE0', chrome='#D9D2C4', leather='#76482B', blue='#1E4E79', ochre='#F2A900';
  const base=new THREE.Group(), rig=new THREE.Group();
  base.add(rig);

  const a=new Batch();
  // Classic tapered cigar/torpedo Grand Prix fuselage (smooth chamfered oval cross-sections, no modern wings!)
  a.hull([
    [-1.96,.24,.26,.46,.09],
    [-1.65,.46,.22,.60,.16],
    [-1.15,.58,.20,.72,.20],
    [-.45,.66,.19,.79,.22],
    [.15,.68,.19,.58,.21],
    [.75,.64,.20,.88,.22],
    [1.38,.50,.23,.82,.19],
    [1.76,.32,.29,.66,.12]
  ],body);
  // Dark undertray chassis & vintage nose oval radiator intake grille
  a.box(0,.22,0,.92,.14,2.85,ink);
  a.tube(0,.36,-1.94,.20,.20,.08,ink,14,PI/2);
  a.tube(0,.36,-1.96,.15,.15,.06,'#33302D',14,PI/2);
  // Team longitudinal vintage racing stripe along the cigar cowl
  a.hull([[-1.76,.11,.55,.61,.02],[-1.12,.12,.69,.75,.02],[-.46,.12,.76,.82,.02]],accent);
  a.hull([[.72,.12,.84,.90,.02],[1.36,.11,.78,.84,.02]],accent);
  // Exposed tubular front/rear suspension arms + classic chrome roll-hoop behind cockpit
  for(const k of [-1,1]) {
    a.tube(k*.62,.36,-1.05,.045,.045,.72,ink,6,0,0,PI/2);
    a.tube(k*.62,.42,1.02,.05,.05,.72,ink,6,0,0,PI/2);
    // Iconic twin sweeping vintage chrome side exhaust pipes
    a.tube(k*.68,.64,.95,.075,.085,1.25,chrome,10,PI/2+.06);
    a.tube(k*.68,.60,1.59,.055,.055,.06,ink,10,PI/2);
    // Retro bullet side mirrors
    a.tube(k*.62,.84,-.42,.03,.03,.24,chrome,6,0,0,k*-.4);
    a.rock(k*.70,.94,-.42,.10,.08,.15,chrome,1);
    // Small classic round tail lamps
    a.tube(k*.24,.46,1.76,.08,.08,.06,'#E63B2E',10,PI/2);
  }
  // Vintage tubular chrome roll-bar hoop
  a.tube(-.26,1.08,.56,.048,.048,.52,chrome,8);
  a.tube(.26,1.08,.56,.048,.048,.52,chrome,8);
  a.tube(0,1.34,.56,.05,.05,.54,chrome,8,0,0,PI/2);
  // Small windscreen lip ahead of cockpit
  a.box(0,.88,-.46,.56,.18,.04,paper,.52);
  // Vintage brown leather driver torso, steering wheel, and leather gloves
  a.rock(0,.93,.04,.39,.50,.32,leather,1);
  a.tube(0,.98,-.42,.29,.28,.06,ink,14,1.05);
  for(const k of [-1,1]) {
    a.rock(k*.35,.97,-.12,.15,.15,.30,leather,0,-.15,k*-.18);
    a.rock(k*.26,1.04,-.38,.13,.12,.12,ink);
  }
  a.tube(0,1.24,.03,.30,.27,.14,accent,12);
  const shell=a.mesh(enamel,false);
  const shellInk=a.outlineMesh(.048,ink);
  rig.add(shell,shellInk);

  // Vintage open-face leather/cream racing helmet + oversized aviator goggles!
  const head=new Batch();
  head.rock(0,0,0,.47,.47,.49,helmet,hero?2:1);
  head.tube(0,-.26,0,.44,.40,.14,leather,16);
  // Racing stripe over vintage helmet crown
  for(let j=0;j<12;j++) {
    const ang=-.25+j*.24, ang2=ang+.245;
    const pt=(angVal,x)=>{
      const r=Math.sqrt(.50**2-x*x);
      return [x,Math.sin(angVal)*r,Math.cos(angVal)*r];
    };
    head.quad(pt(ang,-.065),pt(ang2,-.065),pt(ang2,.065),pt(ang,.065),body);
  }
  // Oversized twin aviator goggles + thick charcoal goggle strap
  head.tube(0,.05,0,.49,.49,.09,ink,18);
  for(const k of [-1,1]) {
    head.tube(k*.17,.06,-.44,.15,.15,.10,ink,12,PI/2);
    head.tube(k*.17,.06,-.49,.11,.11,.05,ochre,12,PI/2);
  }
  const cap=new THREE.Group();
  cap.add(head.mesh(enamel,false),head.outlineMesh(.042,ink));
  cap.position.set(0,1.68,-.02);
  rig.add(cap);

  // Classic fluttering cream/ochre vintage silk racing scarf
  const scarf=new Batch();
  for(const k of [-1,1]) {
    const P=[0,.03,0], Q=[k*.15,.12,.28], R=[k*.10,-.05,.31], S=[k*.36,.28,.68], T=[k*.27,.10,.70];
    scarf.tri(P,Q,R,accent); scarf.quad(Q,S,T,R,accent);
    scarf.tri(S,T,[k*.56,k>0?.25:.40,k>0?1.16:1.52],accent);
  }
  const ribbon=new THREE.Group();
  ribbon.add(scarf.mesh(enamel,false),scarf.outlineMesh(.03,ink));
  ribbon.position.set(.03,1.22,.26);
  rig.add(ribbon);

  // Exposed vintage treaded charcoal tyres with cream wire-dish wheel hubs + ink outline
  const tyre=new Batch();
  const segments=hero?22:12;
  for(const sign of [-1,1]) {
    tyre.tube(sign*.20,0,0,.40,.40,.10,ink,segments,0,0,PI/2);
    tyre.tube(sign*.25,0,0,.30,.30,.03,paper,segments,0,0,PI/2);
    tyre.tube(sign*.27,0,0,.24,.24,.03,chrome,segments,0,0,PI/2);
    tyre.tube(sign*.29,0,0,.11,.11,.04,ink,10,0,0,PI/2);
  }
  tyre.tube(0,0,0,.44,.44,.38,ink,segments,0,0,PI/2);
  const wheelProto=new THREE.Group();
  wheelProto.add(tyre.mesh(enamel,false),tyre.outlineMesh(.036,ink));
  const wheels=[];
  for(const k of [-1,1]) for(const front of [true,false]) {
    const w=wheelProto.clone();
    w.position.set(k*.98,front?.38:.44,front?-1.05:1.02);
    if(front) w.scale.set(.86,.86,.86);
    rig.add(w); wheels.push(w);
  }

  // Original cream circular racing number roundels (tail cowl + both side flanks, ZERO commercial logos!)
  const roundelTex=graphic(192,192,ctx=>{
    ctx.clearRect(0,0,192,192);
    ctx.fillStyle=paper;
    ctx.beginPath();ctx.arc(96,96,86,0,TAU);ctx.fill();
    ctx.lineWidth=12;ctx.strokeStyle=ink;ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='900 106px Impact, "Arial Black", sans-serif';
    ctx.fillStyle=ink;ctx.fillText(number,96,102);
  });
  // Top rear cowl roundel (clearly readable from chase cam!)
  const topRoundel=placard(roundelTex,.64,.64,0,.90,1.08,rig);
  topRoundel.rotation.x=-PI/2+.16;
  // Side flank roundels
  for(const k of [-1,1]) {
    const sideR=placard(roundelTex,.52,.52,k*.69,.52,-.04,rig,k*PI/2);
    sideR.rotation.y=k*PI/2;
  }

  // Hard graphic Risograph halftone-dot ink underbody shadow
  const shadowTex=graphic(128,128,ctx=>{
    ctx.clearRect(0,0,128,128);
    ctx.fillStyle='rgba(28,27,26,0.34)';
    ctx.beginPath();ctx.ellipse(64,64,44,54,0,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(28,27,26,0.58)';
    for(let y=12;y<118;y+=8) for(let x=16;x<112;x+=8) {
      const dx=(x-64)/48, dy=(y-64)/58;
      if(dx*dx+dy*dy<=1) {
        ctx.beginPath();ctx.arc(x,y,2.3,0,TAU);ctx.fill();
      }
    }
  });
  const blob=placard(shadowTex,3.5,4.9,.18,.045,.12,rig);
  blob.rotation.x=-PI/2;

  // Vintage Spring Bumper Shield (Prussian blue + ochre concentric hoop, ONLY active for shield)
  const shield=new THREE.Mesh(new THREE.IcosahedronGeometry(1.94,1),
    new THREE.MeshBasicMaterial({color:0x1E4E79,transparent:true,opacity:.15,depthWrite:false,side:THREE.DoubleSide,wireframe:true}));
  shield.position.y=.78;shield.scale.set(1.06,.74,1.06);rig.add(shield);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.96,.07,6,28),new THREE.MeshBasicMaterial({color:0x1E4E79}));
  ring.rotation.x=PI/2;shield.add(ring);

  // Vintage Overprint Draft Tow slipstream ribbons & forward chevron bands (clearly readable in chase view!)
  const lock=new THREE.Group();
  const draft=new Batch();
  // Twin aerodynamic Prussian-blue & mustard ochre print slipstream ribbons streaming forward from flanks
  for(const k of [-1,1]) {
    draft.quad([k*.76,.56,-1.65],[k*.92,.56,-1.65],[k*.62,1.35,-6.6],[k*.46,1.35,-6.6],blue);
    draft.quad([k*.94,.52,-1.65],[k*1.04,.52,-1.65],[k*.74,1.30,-6.6],[k*.64,1.30,-6.6],ochre);
  }
  // Forward drafting chevrons raised into clean chase sightline
  for(let j=0;j<3;j++) {
    const z=-3.2-j*1.65, y=.95+j*.26, wCh=1.12-j*.12;
    const col=j===1?ochre:j===0?'#E63B2E':blue;
    draft.quad([-wCh,y,z],[0,y+.08,z-.65],[0,y+.08,z-.38],[-wCh,y,z+.26],col);
    draft.quad([wCh,y,z],[0,y+.08,z-.65],[0,y+.08,z-.38],[wCh,y,z+.26],col);
  }
  lock.add(draft.mesh(poster,false),draft.outlineMesh(.03,ink));
  lock.visible=false;
  rig.add(lock);

  // Comic-book vermilion + mustard ochre overprint exhaust flames
  const fire=new Batch();
  for(const k of [-1,1]) {
    fire.tube(k*.68,0,.38,.014,.11,.74,'#E63B2E',8,PI/2);
    fire.tube(k*.68,0,.16,.05,.095,.32,ochre,8,PI/2);
  }
  const jets=fire.mesh(poster,false);jets.position.set(0,.60,1.62);rig.add(jets);
  return {base,rig,cap,wheels,ribbon,jets,shield,ring,lock,riso:true};
}
