'use strict';
// Hand-built architecture kit for the coastal circuit.
function buildPort(scene,track) {
  const {scenery:set,colors:c}=track.theme,L=track.length;
  const rand=seeded(set.seed),pick=arr=>arr[Math.floor(rand()*arr.length)];
  let b=new Batch();
  function flush() { if(b.points.length) scene.add(b.mesh()); b=new Batch(); }
  function arcade(s) {
    b.road(track.sample(s));
    const col=c.wall, rc=8.95, z=1.28;
    for(const side of [-1,1]) {
      const x=side*10.4;
      b.box(x,-4,0,2.88,16,2.56,col);
      b.box(x,3.8,0,3.23,.42,2.95,'#f5dfbd');
      b.box(x,.83,0,3,1.66,2.9,c.stone);
      b.box(x,1.62,0,3.08,.22,3.03,col);
      b.box(x,8.52,0,2.92,9.1,2.56,col);
      b.box(x,13.07,0,3.15,.36,2.86,c.stone);
      b.box(x,13.49,0,1.55,.61,1.94,col);
      if(side<0) b.box(side*16,11,0,9,4,2.56,col);
    }
    const arch=(a,h)=>[Math.cos(a)*rc,3.96+Math.sin(a)*7.25,h];
    for(let i=0;i<24;i++) {
      const a=i/24*PI,d=(i+1)/24*PI;
      for(const h of [-z,z]) {
        const A=arch(a,h),D=arch(d,h);
        b.quad(A,D,[D[0],13,h],[A[0],13,h],col);
      }
      b.quad(arch(a,z),arch(d,z),arch(d,-z),arch(a,-z),'#D9C39F');
    }
    b.box(0,13,0,24,.34,2.88,c.stone);
    b.box(0,13.29,0,23.7,.3,2.43,col);
    b.box(0,11.99,z,1.14,1.8,.22,c.stone);
    b.tube(0,12.06,z+.15,.39,.39,.08,c.stripe,12,PI/2);
    // Warm shaded contact base plinths under arcade piers
    for(const side of [-1,1]) b.box(side*10.4,.04,0,3.35,.08,3.2,'#465861');
  }
  function cypress(x,y,z,h) {
    b.tube(x,y+.9,z,.14,.23,2,c.wood,6);
    b.rock(x,y+h*.54+.74,z,h*.147,h*.6,h*.147,pick(c.greens),0,.05,rand(),.04);
  }
  function palm(x,y,z,h) {
    b.tube(x,y+h/2,z,.135,.29,h,c.wood,7,0,0,.07);
    x-=h*.035;
    for(let j=0;j<9;j++) {
      const a=j*2.4, k=.8+rand()*.45, col=pick(c.greens);
      const leaf=(r,dy,w)=>[x+Math.cos(a)*r*k+Math.sin(a)*w,y+h+dy,z+Math.sin(a)*r*k-Math.cos(a)*w];
      const A=leaf(0,0,0),B=leaf(1.58,.63,.54),C=leaf(1.45,.82,0),D=leaf(1.5,.57,-.52),E=leaf(3.35,rand()*2-1.6,0);
      b.quad(A,B,E,C,col); b.quad(A,D,E,C,col);
    }
  }
  function parasol(x,y,z) {
    b.tube(x,y+1.48,z,.055,.055,2.98,c.wood,6);
    const top=[x,y+3.3,z], col=pick(c.roofs);
    const rim=a=>[x+Math.cos(a)*1.95,y+2.7,z+Math.sin(a)*1.95];
    for(let j=0;j<12;j++) b.tri(top,rim(j*PI/6),rim((j+1)*PI/6),j%2?col:c.wall);
    b.tube(x,y+1,z,.8,.67,.12,c.stone,8);
  }
  function villa(x,y,z,w,h,near) {
    const roof=pick(c.roofs),wall=rand()<.13?'#ffcf92':c.wall;
    b.box(x,y+h/2-5,z,w,h+10,8,wall);
    b.box(x,y+h-.3,z,w+.3,.52,8.25,roof);
    b.box(x,y+h+.13,z,w+.55,.28,8.45,c.wall);
    if(rand()<.7) {
      b.box(x+.15*w,y+h+1.24,z-.5,w*.53,2.55,5,c.wall);
      b.box(x+.15*w,y+h+2.58,z-.5,w*.56,.23,5.25,roof);
      b.box(x+.15*w,y+h+1.12,z+2.03,1.13,2.18,.06,'#357788');
    } else {
      b.tube(x,y+h+1,z,w*.26,w*.26,2,wall,14);
      b.rock(x,y+h+2,z,w*.271,w*.23,w*.271,roof,1);
      b.tube(x,y+h+2+w*.21,z,.09,.13,1,c.wood,6);
    }
    const cols=w>9?3:2;
    for(let row=0;row<(near?Math.min(3,Math.floor(h/3.6)):2);row++) {
      for(let j=0;j<cols;j++) {
        const a=x+(j-(cols-1)/2)*w/cols, v=y+h-2.65-row*3.65;
        b.box(a,v,z+4.04,1.48,2.12,.13,'#264e5a');
        b.box(a,v-.99,z+4.23,1.86,.19,.59,c.stone);
        if(near) {
          b.box(a,v+.17,z+4.14,.083,1.8,.1,c.wall);
          for(const k of [-1,1]) b.box(a+k*.93,v,z+4.14,.37,2.02,.16,'#3c9692');
        }
      }
    }
    if(!near) return;
    if(h>7.5) {
      b.box(x,y+3.69,z+4.76,w*.87,.35,1.6,c.wall);
      b.box(x,y+4.38,z+5.51,w*.87,.085,.09,c.shadow);
      for(let i=-5;i<=5;i++) b.box(x+w*i*.085,y+4,z+5.52,.064,.78,.06,c.shadow);
      if(rand()<.55) for(let j=0;j<7;j++)
        b.rock(x+w*(rand()-.5)*.8,y+4.28+rand()*.27,z+5.49,.62,.48,.56,j%3?'#e04367':'#55964a');
    }
    b.box(x,y+1.45,z+4.12,2.07,2.91,.25,'#176578');
    for(let j=-3;j<=3;j++) b.box(x+j*.62,y+2.87,z+4.91,.623,.14,1.91,j%2?roof:c.wall,.32);
  }
  function tower(u,d) {
    const p=track.sample(u*L,d);
    b.at(p.x,0,p.z);
    b.rock(0,1,0,13,6,12,'#b99177',0,.12,.43);
    b.tube(0,5,0,7,9,5,c.stone,10);
    for(let i=0;i<5;i++) b.tube(0,9+i*4.05,0,3.6-i*.28,3.88-i*.28,4.1,i%2?c.stripe:c.wall,16);
    b.tube(0,27.28,0,3.38,2.41,.84,c.shadow,16);
    b.tube(0,29,0,1.86,1.86,3.1,'#ffb71c',12);
    for(let i=0;i<8;i++) {
      const a=i*PI/4;
      b.box(Math.sin(a)*1.89,29,Math.cos(a)*1.89,.19,3.45,.2,c.shadow);
    }
    b.tube(0,30.73,0,2.4,2.4,.42,c.shadow,16);
    b.tube(0,31.9,0,.18,2.71,2.05,c.stripe,16);
    b.tube(0,33.2,0,.07,.13,1.5,c.shadow,8);
    b.box(0,8,5.3,5,4,4,c.wall); b.box(0,10.06,5.3,5.5,.4,4.5,c.stripe);
  }
  for(const u of set.arcades) arcade(u*L);
  // Festive Mediterranean Bauhaus bunting strings sagging across key coastal straights
  const buntingCols=[c.stripe,'#ffbf25','#41daca',c.wall];
  for(const u of [.048,.073,.198,.322,.568,.735,.845,.922]) {
    b.road(track.sample(u*L));
    const span=10.2, segs=12;
    for(let j=0;j<segs;j++) {
      const f0=j/segs, f1=(j+1)/segs, fm=(f0+f1)/2;
      const x0=mix(-span,span,f0), x1=mix(-span,span,f1), xm=(x0+x1)/2;
      const y0=6.9-1.15*Math.sin(f0*PI), y1=6.9-1.15*Math.sin(f1*PI), ym=6.9-1.15*Math.sin(fm*PI)-.82;
      b.tri([x0,y0,0],[x1,y1,0],[xm,ym,0],buntingCols[j%4]);
    }
  }
  for(const [u,d] of set.lighthouse) tower(u,d);
  // Hero stone harbour breakwater pier & moored sails near the primary lighthouse
  const pierBase=track.sample(.124*L,24);
  b.at(pierBase.x,set.sea,pierBase.z,.52);
  b.box(0,.7,0,22,1.6,4.2,c.stone);
  b.box(0,1.55,0,22.4,.28,4.5,c.wall);
  b.box(0,.05,0,25,.08,7.2,'#abebda');
  b.tube(10,2.4,0,.85,1.0,2.4,c.stripe,10);
  b.tube(10,3.9,0,.45,.45,.7,'#ffbf25',10);
  flush();
  // Facets cut from the same road frames keep the cliff lip continuous.
  const contour=(s,d,y)=>{
    const p=track.sample(s,d);
    return [p.x,p.y+y,p.z];
  };
  const n=190;
  for(let i=0;i<n;i++) {
    const s=i*L/n,t=(i+1)*L/n;
    b.at();
    const a=contour(s,9.13,-.08),e=contour(t,9.13,-.08);
    const f=contour(s,14+Math.cos(i)*2,-27),g=contour(t,14+Math.cos(i+1)*2,-27);
    const cliffCol=i%5===0?'#C9976B':pick(c.cliff);
    b.tri(a,e,g,cliffCol); b.tri(a,g,f,cliffCol);
    // Shore foam line along cliff sea base
    const seaA=contour(s,13.6,-(track.sample(s).y-set.sea)+.06);
    const seaE=contour(t,13.6,-(track.sample(t).y-set.sea)+.06);
    const seaF=contour(s,16.8,-(track.sample(s).y-set.sea)+.06);
    const seaG=contour(t,16.8,-(track.sample(t).y-set.sea)+.06);
    b.quad(seaA,seaE,seaG,seaF,'#abebda');
    b.quad(contour(s,-11,-.1),contour(t,-11,-.1),contour(t,-30,-.2),contour(s,-30,-.2),c.summit);
    if(i%3===0) {
      b.road(track.sample(s,-22-rand()*5));
      const height=5+rand()*12;
      b.rock(0,1,0,9,height,14,pick(c.cliff),0,.1,.05,.22);
      b.rock(0,height*.76,0,7,height*.3,10,c.summit,0,.04,.32,.16);
    }
    if(i%2===0 && rand()<.64) {
      b.road(track.sample(s,-11.6-rand()*1.7));
      if(rand()<.21) palm(0,0,0,5+rand()*4);
      else cypress(0,0,0,3.6+rand()*4.1);
      for(let j=0;j<3;j++) b.rock(0,.61,j*1.6,1.32,1+rand(),1.63,pick(c.greens));
    }
  }
  flush();
  for(const [from,to] of set.village) {
    for(let s=from*L+4;s<to*L;s+=11.7) {
      const w=7.8+rand()*3.6;
      b.road(track.sample(s,-17.67-rand()*2),-.45,PI/2);
      villa(0,0,0,w,7.23+Math.floor(rand()*3)*3.65,true);
      villa(1.9,8.4,-9,12,8+rand()*8,false);
      if(rand()<.32) parasol(-3,0,6.53);
      if(rand()<.39) {
        for(let i=0;i<13;i++) b.box(-4+i*.44,i*.24,5.7,.47,.49+i*.48,1.86,c.wall);
      }
    }
    flush();
  }
  for(const [a,d] of set.beachfront) {
    for(let s=a*L;s<d*L;s+=12) {
      b.road(track.sample(s,18),-5,-PI/2);
      villa(0,-6,0,9,6+rand()*5,false); palm(-4,0,2,7);
    }
  }
  for(const u of set.flags) for(const side of [-1,1]) {
    const p=track.sample(u*L,side*9.52);
    b.road(p,0,-side*.41);
    b.tube(0,3,0,.048,.095,6.24,c.shadow,7);
    const color=(Math.round(u*1000)+side)%3===0?'#ffb819':(side>0?c.stripe:'#089a9d');
    b.quad([0,2.29,0],[side*1.02,2.76,0],[side*1.42,5.82,0],[0,6.12,0],color);
    for(let k=0;k<2;k++) {
      const y=3.12+k*.43;
      b.quad([0,y,.014],[side*1.1,y+.5,.014],[side*1.13,y+.69,.014],[0,y+.19,.014],c.wall);
    }
  }
  // Moored coastal lateen sailboats near harbor straights for lively foreground sea depth
  for(const [bu,bd,ang,hull] of [[.17,22,.4,c.stripe],[.205,25,-.5,'#089a9d'],[.24,23,.25,c.wood]]) {
    const p=track.sample(bu*L,bd);
    b.at(p.x,set.sea,p.z,p.h+ang);
    b.rock(0,.62,0,4.6,1.08,1.72,hull);
    b.tube(0,5.2,0,.06,.11,10.4,c.wood,6);
    b.tri([-.16,10.3,0],[-.16,2.05,0],[-3.8,2.05,0],c.wall);
    b.tri([.18,8.5,0],[.18,1.95,0],[3.2,1.95,0],hull===c.stripe?'#ffc752':c.stripe);
    b.rock(0,.02,0,6.1,.04,2.45,'#d7f9e5');
  }
  // Sunlit coastal promenade lamp-posts with warm amber lanterns & seaside café terraces
  for(let i=0;i<18;i++) {
    const u=(i+.35)/18;
    const side=i%2?1:-1;
    const p=track.sample(u*L,side*9.95);
    b.road(p,0,-side*.15);
    b.tube(0,2.35,0,.07,.12,4.7,c.shadow,6);
    b.box(0,.28,0,.46,.56,.46,c.wall);
    b.box(-side*.42,4.62,0,.92,.1,.1,c.shadow);
    b.tube(-side*.78,4.35,0,.22,.16,.44,'#FFE38A',6);
    b.box(-side*.78,4.62,0,.38,.12,.38,c.shadow);
  }
  for(const u of [.085,.215,.345,.555,.785]) {
    const p=track.sample(u*L,-11.8);
    b.road(p,0,PI/2);
    b.box(0,.16,0,7.2,.32,3.4,'#EBD7B7');
    for(const tx of [-2.2,0,2.2]) {
      b.tube(tx,.56,0,.48,.48,.12,c.wall,8);
      b.tube(tx,.3,0,.06,.08,.52,c.shadow,6);
    }
    parasol(-2.2,.2,0);
    parasol(2.2,.2,0);
  }
  // Primary-color geometric markers make the Bauhaus language legible at a
  // glance without turning the coastal architecture into a billboard wall.
  for(const [u,side,shape,color] of set.bauhaus) {
    const p=track.sample(u*L,side*10.9);
    b.road(p,0,-side*.22);
    b.tube(0,1.55,0,.055,.065,3.1,c.shadow,6);
    if(shape==='circle') b.tube(0,3.24,0,1.15,1.15,.28,color,18,PI/2);
    else if(shape==='triangle') b.rock(0,3.25,0,1.55,1.55,.28,color,0,0,.24,PI/4);
    else b.box(0,3.22,0,2.18,2.18,.28,color);
    b.box(0,3.22,.18,1.25,1.25,.08,c.wall);
  }
  flush();
  // A harbour full of lateen sails, with sunlit crests and island silhouettes.
  for(let i=0;i<71;i++) {
    const p=track.sample(rand()*L,33+rand()*88);
    b.at(p.x,set.sea,p.z,rand()*TAU);
    if(i%3) {
      b.rock(0,.56,0,4,.98,1.52,pick([c.wall,c.wood,c.stripe,c.shadow]));
      b.tube(0,5,0,.05,.105,10,c.wood,5);
      b.tri([-.15,10,0],[-.15,1.95,0],[-3.4,1.95,0],c.wall);
      b.tri([.16,8.23,0],[.16,1.9,0],[2.98,1.9,0],pick([c.wall,'#ffc752',c.stripe]));
      b.rock(0,.013,0,5.4,.035,2.1,'#d7f9e5');
    } else {
      b.rock(0,0,0,6+rand()*9,2+rand()*9,8,'#b09a83',0,.27,.11,.08);
      b.rock(0,0,0,12,.19,11,'#67d3c7');
    }
  }
  for(let i=0;i<29;i++) {
    const a=i/29*TAU;
    b.at(371*Math.sin(a),-14,371*Math.cos(a),a);
    b.rock(0,0,0,50+rand()*67,32+rand()*39,41,'#89b9b9',0,.11,.1,.1);
  }
  flush();
  return buildGate(scene,track);
}

function buildGate(scene,track) {
  const base=track.sample(0), c=track.theme.colors;
  const b=new Batch().road(base);
  for(const s of [-1,1]) {
    b.box(s*9.85,4,0,2.2,11.5,2.5,c.wall);
    b.box(s*9.85,5.8,1.27,1.12,7,.21,c.stripe);
    b.box(s*9.85,1.32,0,2.55,3.3,2.78,c.shadow);
    b.box(s*9.85,10.29,0,2.4,.56,2.56,c.stripe);
    b.tube(s*9.85,12,0,.06,.085,4,c.shadow,7);
    b.quad([s*9.85,14,0],[s*12.98,13.56,0],[s*12.98,12.33,0],[s*9.85,12.67,0],'#ffb723');
    for(let j=0;j<3;j++) b.box(s*9.85,2+j*.64,1.42,1.58,.18,.1,c.wall,0,0,-s*.35);
  }
  b.box(0,8.94,0,21.82,3.06,2.31,c.wall);
  b.box(0,10.52,0,22.26,.28,2.56,'#ffac1d');
  b.box(0,7.38,0,21.4,.23,1.76,c.stripe);
  b.box(0,6.73,0,5.98,.97,.72,c.shadow);
  scene.add(b.mesh());
  const makeBoard=(label)=>graphic(1536,216,(g,w,h)=>{
    g.fillStyle='#103947';g.fillRect(0,0,w,h);
    g.fillStyle='#fff7e6';
    for(let row=0;row<4;row++) for(let col=0;col<6;col++) if((row+col)%2===0) {
      g.fillRect(col*54,row*54,54,54);g.fillRect(w-(col+1)*54,row*54,54,54);
    }
    g.textAlign='center'; g.font='italic 1000 170px Arial, sans-serif';
    g.lineWidth=7; g.strokeStyle=g.fillStyle;
    g.strokeText(label,w/2,174);g.fillText(label,w/2,174);
    g.fillStyle='#ffbb16';
    for(const k of [-1,1]) for(let i=0;i<2;i++) {
      const x=w/2+k*(355+i*49);
      g.beginPath(); g.moveTo(x,56); g.lineTo(x-25*k,108);g.lineTo(x,160);
      g.lineWidth=24;g.strokeStyle=g.fillStyle;g.stroke();
    }
  });
  const startBoard=placard(makeBoard('START'),16.9,2.39,base.x,base.y+8.94,base.z+1.171,scene);
  const finishBoard=placard(makeBoard('FINISH'),16.9,2.39,base.x,base.y+8.94,base.z+1.171,scene);
  finishBoard.visible=false;
  const bulbs=[];
  for(let i=0;i<6;i++) {
    const lamp=new THREE.Mesh(new THREE.CircleGeometry(.319,14),new THREE.MeshBasicMaterial({transparent:true}));
    lamp.position.set(base.x+(i-2.5)*.94,base.y+6.78,base.z+.39);
    scene.add(lamp);bulbs.push(lamp);
  }
  return {bulbs,boards:{START:startBoard,FINISH:finishBoard}};
}
