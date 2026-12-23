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
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(1250,1250),new THREE.MeshBasicMaterial({color:c.water}));
  sea.rotation.x=-PI/2;sea.position.y=theme.scenery.sea;scene.add(sea);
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
        // Subtle cyan atmospheric horizon band
        float band=exp(-abs(v.y-.02)*14.);
        sky+=vec3(0.,.14,.22)*band*.42;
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
  const wire=new THREE.Mesh(terrGeo,new THREE.MeshBasicMaterial({
    color:c.cyan,wireframe:true,transparent:true,opacity:.23
  }));
  wire.position.y=.08;
  scene.add(wire);

  // Distant dark city skyline silhouettes with dot-matrix lit windows
  const city=new Batch(), lights=new Batch(), rand=seeded(theme.scenery.seed+17);
  for(let i=0;i<58;i++){
    const a=i/58*TAU+(rand()-.5)*.06;
    const r=258+rand()*86;
    const x=r*Math.sin(a), z=r*Math.cos(a);
    const bw=10+rand()*18, bd=10+rand()*16, bh=24+rand()*74;
    city.at(x,gridY-6,z,a);
    lights.at(x,gridY-6,z,a);
    city.box(0,bh/2,0,bw,bh,bd,'#0C1527');
    if(rand()<.45) city.box(0,bh+3,0,bw*.62,6,bd*.62,'#0E1A30');
    // Subtle dot-matrix window strips on inward face (-z faces origin when rotated by a)
    const rows=Math.min(7,Math.floor(bh/11));
    const cols=Math.min(4,Math.floor(bw/4.2));
    for(let row=0;row<rows;row++){
      if(rand()<.35)continue;
      const wy=10+row*9.5;
      for(let col=0;col<cols;col++){
        if(rand()<.45)continue;
        const wx=(col-(cols-1)/2)*(bw/(cols+1));
        const colHex=rand()<.72?c.cyan:rand()<.85?c.frost:'#FF9F1C';
        lights.box(wx,wy,-bd/2-.18,1.2,.42,.08,colHex);
      }
    }
    // Restrained vertical corner trim or rooftop aviation beacon
    if(bh>65) {
      lights.box(0,bh+6.6,0,.7,.7,.7,c.magenta);
      if(rand()<.5) lights.box(bw/2+.12,bh*.52,-bd/2-.12,.22,bh*.78,.22,'#0B6B82');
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
        // Soft vintage warm sun disc
        float r=distance(v,normalize(vec3(.38,.23,-1.)));
        sky=mix(sky,vec3(.965,.935,.86),.35*exp(-r*4.5));
        sky=mix(sky,vec3(.965,.935,.86),1.-smoothstep(.058,.062,r));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),mat);
  sky.renderOrder=4;sky.material.depthTest=true;scene.add(sky);

  // Capsule-shaped geometric vintage cream clouds with crisp charcoal ink outlines
  const clouds=new Batch(), rand=seeded(theme.scenery.seed+7);
  for(let i=0;i<22;i++) {
    const a=i/22*TAU+(rand()-.5)*.14;
    clouds.at(345*Math.sin(a),36+rand()*68,345*Math.cos(a),a);
    const w=22+rand()*20, h=5.5+rand()*4.5;
    clouds.box(0,0,0,w,h,8,c.paper);
    clouds.rock(-w*.46,0,0,h*.9,h*.55,5.5,c.paper,1);
    clouds.rock(w*.46,0,0,h*.9,h*.55,5.5,c.paper,1);
    clouds.rock(w*.12,h*.55,0,w*.32,h*.62,6,c.paper,1);
  }
  const cloudMesh=clouds.mesh(new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),false);
  const cloudInk=clouds.outlineMesh(.55,c.ink);
  cloudInk.material.fog=false;
  sky.add(cloudMesh,cloudInk);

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

  // Layered 3-tone Prussian-blue mountain ranges around the horizon with crisp charcoal outlines
  const hills=new Batch();
  const layers=[
    {r:245,count:26,hLo:18,hHi:32,col:'#6493AF'},
    {r:292,count:24,hLo:32,hHi:52,col:'#31678F'},
    {r:352,count:22,hLo:52,hHi:82,col:'#163C61'}
  ];
  for(const layer of layers) {
    for(let i=0;i<layer.count;i++) {
      const a=i/layer.count*TAU+(rand()-.5)*.08;
      const h=layer.hLo+rand()*(layer.hHi-layer.hLo);
      const w=52+rand()*54;
      hills.at(layer.r*Math.sin(a),-8,layer.r*Math.cos(a),a);
      hills.rock(0,h*.42,0,w,h,36,layer.col,0,.06,.1,.08);
    }
  }
  scene.add(hills.mesh(poster,false),hills.outlineMesh(.85,c.ink));
  return sky;
}
