'use strict';
function buildCircuit(scene,track) {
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
