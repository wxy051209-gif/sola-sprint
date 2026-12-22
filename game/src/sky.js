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
