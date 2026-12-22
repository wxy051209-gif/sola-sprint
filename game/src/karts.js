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
  jets.scale.z=1.44+.56*Math.sin(74*t);
  shield.visible=!c.finish && (c.shield>0||c.magnet>0);
  shield.material.opacity=c.shield>0?.062:0;
  ring.rotation.y=.14*Math.sin(t*6);
  ring.material.color.set(c.shield>0?'#a1ffff':'#ffd74b');
}
