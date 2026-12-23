'use strict';
function coast(scene,theme) {
  const c=theme.colors;
  const mat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{zenith:{value:paint(c.sky)},haze:{value:paint(c.horizon)}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 zenith,haze;
      varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        float h=smoothstep(-.04,.46,v.y);
        vec3 sky=mix(haze,zenith,pow(h,.55));
        float r=distance(v,normalize(vec3(.39,.202,-1.)));
        sky=mix(sky,vec3(1.,.844,.49),.46*exp(-r*5.));
        sky=mix(sky,vec3(1.,1.,.89),1.-smoothstep(.056,.059,r));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(490,32,14),mat);
  sky.renderOrder=4; sky.material.depthTest=true;scene.add(sky);
  const clouds=new Batch(), rand=seeded(436);
  for(let i=0;i<26;i++) {
    const a=rand()*TAU;
    clouds.at(355*Math.sin(a),20+rand()*74,355*Math.cos(a),a);
    for(let j=0;j<4;j++) clouds.rock(j*16,rand()*3,0,16+rand()*16,2+rand()*7,11,'#fffae8',0,0,0,.033);
  }
  const bank=clouds.mesh(new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),false);
  sky.add(bank);
  // Radial depth-graded Mediterranean sea (bright turquoise shoal near coast -> deep cerulean horizon)
  const seaTex=graphic(512,512,(g,w,h)=>{
    const rg=g.createRadialGradient(w/2,h/2,55,w/2,h/2,w*.49);
    rg.addColorStop(0,'#2AC4BC');
    rg.addColorStop(.32,'#0A9BAA');
    rg.addColorStop(.68,'#067790');
    rg.addColorStop(1,'#095874');
    g.fillStyle=rg;g.fillRect(0,0,w,h);
  });
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(1250,1250),new THREE.MeshBasicMaterial({map:seaTex}));
  sea.rotation.x=-PI/2;sea.position.y=theme.scenery.sea;scene.add(sea);
  // Sunlit horizontal golden-white sea shimmer path aligned toward the sun (.39, .20, -1)
  const glintTex=graphic(256,512,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const grd=g.createLinearGradient(0,h,0,0);
    grd.addColorStop(0,'rgba(255,244,205,0)');
    grd.addColorStop(.25,'rgba(255,244,205,0.22)');
    grd.addColorStop(.68,'rgba(255,235,175,0.44)');
    grd.addColorStop(1,'rgba(255,250,225,0.08)');
    g.fillStyle=grd;
    g.beginPath();g.moveTo(w*.34,h);g.lineTo(w*.66,h);g.lineTo(w*.92,0);g.lineTo(w*.08,0);g.closePath();g.fill();
    g.fillStyle='rgba(255,252,232,0.58)';
    for(let y=18;y<h-24;y+=14) {
      const span=(1-y/h)*w*.34+14;
      const cx=w/2+Math.sin(y*.7)*14;
      g.fillRect(cx-span/2,y,span,3.2);
    }
  });
  const glint=new THREE.Mesh(new THREE.PlaneGeometry(240,460),new THREE.MeshBasicMaterial({
    map:glintTex,transparent:true,opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false
  }));
  glint.rotation.x=-PI/2;glint.rotation.z=-.37;
  glint.position.set(165,theme.scenery.sea+.05,-230);
  scene.add(glint);
  const waves=new Batch();
  for(let i=0;i<3300;i++) {
    const a=rand()*TAU,r=90+rand()*205,x=r*Math.sin(a),z=r*Math.cos(a),w=.76+rand()*6.6;
    const h=theme.scenery.sea+.016+rand()*.026;
    waves.at(x,h,z,rand()*.23);
    const depth=rand()**3*1.35+.057;
    waves.quad([-w,0,0],[0,0,depth],[w,0,0],[.4,0,-depth],
      i%8===0?'#abebda':i%3===0?'#057e94':'#20a6ae');
  }
  scene.add(waves.mesh(poster,false));
  return sky;
}

function midnightSky(scene,theme) {
  const c=theme.colors, gridY=theme.scenery.gridY;
  const mat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{zenith:{value:paint(c.sky)},haze:{value:paint(c.horizon)}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 zenith,haze;
      varying vec3 ray;
      float hash(vec2 p){
        return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
      }
      void main(){
        vec3 v=normalize(ray);
        float h=smoothstep(-.05,.38,v.y);
        vec3 sky=mix(haze,zenith,pow(h,.58));
        // Subtle cyan-to-magenta atmospheric horizon glow band (restrained ~24% peak)
        float band=exp(-abs(v.y-.022)*15.);
        float sweep=.5+.5*sin(atan(v.x,v.z)*2.0+.8);
        vec3 glowCol=mix(vec3(0.,.82,1.),vec3(1.,.16,.44),sweep*.42);
        sky+=glowCol*band*.26;
        // Restrained crisp starfield in upper sky
        if(v.y>.07){
          vec2 uv=vec2(atan(v.x,v.z)*38.,v.y*90.);
          vec2 cell=floor(uv);
          vec2 f=fract(uv)-.5;
          float r=hash(cell);
          if(r>.986){
            float d=length(f);
            float star=smoothstep(.16,.02,d)*smoothstep(.07,.24,v.y);
            vec3 scol=r>.995?vec3(0.,.94,1.):vec3(.9,.95,1.);
            sky+=scol*star*.75;
          }
        }
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(510,32,16),mat);
  sky.renderOrder=4;sky.material.depthTest=true;scene.add(sky);

  // Dark undulating wireframe telemetry terrain abyss below the elevated circuit
  const span=760, segs=64;
  const terrGeo=new THREE.PlaneGeometry(span,span,segs,segs);
  terrGeo.rotateX(-PI/2);
  const pos=terrGeo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i);
    const dist=Math.hypot(x,z);
    // Keep basin low beneath the track, rise into geometric wireframe ridges outside
    const rim=clamp((dist-155)/140,0,1);
    const hill=(Math.sin(x*.024)*Math.cos(z*.021)+.5*Math.sin((x+z)*.015))*14*rim + rim*rim*26;
    const micro=(Math.sin(x*.055)*Math.cos(z*.048))*1.8;
    pos.setY(i,gridY+hill+micro);
  }
  terrGeo.computeVertexNormals();
  const baseFloor=new THREE.Mesh(terrGeo,new THREE.MeshBasicMaterial({color:'#090D16',polygonOffset:true,polygonOffsetFactor:1}));
  scene.add(baseFloor);
  // Vertex-colored wireframe terrain grid: dimmed softly right beside the track, glowing crisply 40m+ out
  const wireGeo=terrGeo.clone();
  const wPos=wireGeo.attributes.position;
  const wCols=new Float32Array(wPos.count*3);
  const cNear=paint('#083448'), cFar=paint(c.cyan);
  for(let i=0;i<wPos.count;i++){
    const dist=Math.hypot(wPos.getX(i),wPos.getZ(i));
    const f=clamp((dist-138)/65,0,1);
    wCols[i*3]=mix(cNear.r,cFar.r,f);
    wCols[i*3+1]=mix(cNear.g,cFar.g,f);
    wCols[i*3+2]=mix(cNear.b,cFar.b,f);
  }
  wireGeo.setAttribute('color',new THREE.BufferAttribute(wCols,3));
  const wire=new THREE.Mesh(wireGeo,new THREE.MeshBasicMaterial({
    vertexColors:true,wireframe:true,transparent:true,opacity:.26
  }));
  wire.position.y=.08;
  scene.add(wire);

  // Multi-layer dark indigo-violet city skyline silhouettes with crisp cyan/white windows & magenta roof beacons
  const city=new Batch(), lights=new Batch(), rand=seeded(theme.scenery.seed+17);
  for(let i=0;i<64;i++){
    const near=i<24;
    const a=i/(near?24:40)*TAU+(rand()-.5)*.08;
    const r=near?(225+rand()*36):(276+rand()*82);
    const x=r*Math.sin(a), z=r*Math.cos(a);
    const bw=10+rand()*18, bd=10+rand()*16, bh=near?(30+rand()*68):(24+rand()*84);
    const towerCol=near?(i%3===0?'#15203A':'#111B33'):'#0B1324';
    city.at(x,gridY-6,z,a);
    lights.at(x,gridY-6,z,a);
    city.box(0,bh/2,0,bw,bh,bd,towerCol);
    if(rand()<.5) city.box(0,bh+3.2,0,bw*.58,6.4,bd*.58,near?'#192746':'#0E1A30');
    const rows=Math.min(8,Math.floor(bh/10));
    const cols=Math.min(4,Math.floor(bw/4.0));
    for(let row=0;row<rows;row++){
      if(rand()<(near?.28:.42))continue;
      const wy=10+row*9.2;
      for(let col=0;col<cols;col++){
        if(rand()<.42)continue;
        const wx=(col-(cols-1)/2)*(bw/(cols+1));
        const colHex=rand()<.74?c.cyan:rand()<.92?c.frost:'#FF9F1C';
        lights.box(wx,wy,-bd/2-.18,1.35,.46,.08,colHex);
      }
    }
    if(bh>58) {
      lights.box(0,bh+6.8,0,.78,.78,.78,c.magenta);
      if(near && rand()<.65) lights.box(bw/2+.12,bh*.52,-bd/2-.12,.22,bh*.78,.22,'#0C7D96');
    }
  }
  scene.add(city.mesh(poster,false),lights.mesh(poster,false));
  return sky;
}

function risoSky(scene,theme) {
  const c=theme.colors;
  // Warm vintage poster cream-to-Prussian-blue sky with subtle Risograph halftone dot banding
  const mat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{zenith:{value:paint(c.sky)},haze:{value:paint(c.horizon)},blue:{value:paint(c.blue)}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 zenith,haze,blue;
      varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        float h=smoothstep(-.02,.52,v.y);
        vec3 sky=mix(haze,zenith,pow(h,.68));
        // Subtle Risograph halftone dot pattern in mid-upper sky
        vec2 grid=vec2(atan(v.x,v.z)*95.,v.y*170.);
        float dotDist=length(fract(grid)-.5);
        float dotMask=1.-smoothstep(.16,.24,dotDist);
        sky=mix(sky,blue,dotMask*smoothstep(.08,.48,v.y)*.16);
        // Vintage warm sun disc + subtle Risograph offset vermilion misprint ring
        float r=distance(v,normalize(vec3(.38,.23,-1.)));
        float rOff=distance(v,normalize(vec3(.396,.218,-1.)));
        float ring=smoothstep(.066,.061,rOff)*(1.-smoothstep(.056,.052,rOff));
        sky=mix(sky,vec3(.90,.23,.18),ring*.48);
        sky=mix(sky,vec3(.965,.935,.86),.35*exp(-r*4.5));
        sky=mix(sky,vec3(.965,.935,.86),1.-smoothstep(.058,.062,r));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),mat);
  sky.renderOrder=4;sky.material.depthTest=true;scene.add(sky);

  // Capsule-shaped geometric vintage cream clouds with charcoal ink outlines + Risograph ochre misprint echo
  const clouds=new Batch(), rand=seeded(theme.scenery.seed+7);
  for(let i=0;i<22;i++) {
    const a=i/22*TAU+(rand()-.5)*.14;
    clouds.at(345*Math.sin(a),36+rand()*66,345*Math.cos(a),a);
    const w=22+rand()*20, h=5.5+rand()*4.5;
    clouds.box(0,0,0,w,h,8,c.paper);
    clouds.rock(-w*.46,0,0,h*.9,h*.55,5.5,c.paper,1);
    clouds.rock(w*.46,0,0,h*.9,h*.55,5.5,c.paper,1);
    clouds.rock(w*.12,h*.55,0,w*.32,h*.62,6,c.paper,1);
  }
  const cloudMesh=clouds.mesh(new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),false);
  const cloudInk=clouds.outlineMesh(.52,c.ink);
  cloudInk.material.fog=false;
  const cloudEcho=new THREE.Mesh(
    cloudMesh.geometry.clone(),
    new THREE.MeshBasicMaterial({color:'#F2A900',transparent:true,opacity:.32,fog:false,depthWrite:false})
  );
  cloudEcho.position.set(2.4,-1.4,0);
  sky.add(cloudEcho,cloudMesh,cloudInk);

  // Rolling European countryside floor beneath the valley
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(1300,1300),new THREE.MeshBasicMaterial({color:'#4B8B6F'}));
  floor.rotation.x=-PI/2;floor.position.y=-2.5;scene.add(floor);

  // Patchwork printed meadow fields across the valley
  const meadows=new Batch();
  for(let i=0;i<90;i++) {
    const a=rand()*TAU, r=60+rand()*230;
    meadows.at(r*Math.sin(a),-2.35,r*Math.cos(a),rand()*PI);
    meadows.box(0,0,0,26+rand()*42,.15,18+rand()*30,i%3===0?'#7BA36A':i%2?'#5B9675':'#3E7A60');
  }
  scene.add(meadows.mesh(poster,false));

  // Correct aerial-perspective 3-layer Prussian-blue mountain ranges (near darker -> far pale misty blue!)
  const layers=[
    {r:232,count:26,hLo:14,hHi:24,col:'#3A6D8E',outline:.72},
    {r:288,count:24,hLo:20,hHi:32,col:'#6A96B0',outline:.48},
    {r:348,count:22,hLo:26,hHi:40,col:'#9CB8C8',outline:.30}
  ];
  for(const layer of layers) {
    const hills=new Batch();
    for(let i=0;i<layer.count;i++) {
      const a=i/layer.count*TAU+(rand()-.5)*.08;
      const h=layer.hLo+rand()*(layer.hHi-layer.hLo);
      const w=56+rand()*52;
      hills.at(layer.r*Math.sin(a),-6,layer.r*Math.cos(a),a);
      hills.rock(0,h*.42,0,w,h,34,layer.col,0,.05,.08,.06);
    }
    scene.add(hills.mesh(poster,false),hills.outlineMesh(layer.outline,c.ink));
  }
  return sky;
}
