'use strict';
// Flat shaded geometry is baked by neighbourhood. A house full of details
// costs no additional draw calls. Local forward is -Z in a road frame.
const Vec=THREE.Vector3, PI=Math.PI, TAU=2*PI;
const paints=new Map(), primitives=new Map();
function paint(value) {
  if(!paints.has(value)) paints.set(value,new THREE.Color(value));
  return paints.get(value);
}
function primitive(key,create) {
  if(!primitives.has(key)) {
    const raw=create();
    primitives.set(key,(raw.index?raw.toNonIndexed():raw).getAttribute('position'));
  }
  return primitives.get(key);
}
const enamel=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const poster=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
const geomTmp=new Vec();
class Batch {
  constructor() {
    this.points=[]; this.rgb=[];
    this.frame=new THREE.Matrix4();
  }
  at(x=0,y=0,z=0,yaw=0) {
    this.frame.makeRotationY(yaw).setPosition(x,y,z);
    return this;
  }
  road(p,rise=0,turn=0) { return this.at(p.x,p.y+rise,p.z,-p.h+turn); }
  push(v,c) {
    this.points.push(v.x,v.y,v.z);
    this.rgb.push(c.r,c.g,c.b);
  }
  tri(a,b,c,color) {
    const col=paint(color);
    for(const p of [a,b,c]) this.push(geomTmp.set(...p).applyMatrix4(this.frame),col);
  }
  quad(a,b,c,d,color) {
    this.tri(a,b,c,color); this.tri(a,c,d,color);
  }
  solid(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
    const mat=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ'));
    mat.scale(new Vec(w,h,d)).setPosition(x,y,z).premultiply(this.frame);
    const col=paint(color);
    for(let i=0;i<shape.count;i++) this.push(geomTmp.fromBufferAttribute(shape,i).applyMatrix4(mat),col);
  }
  box(x,y,z,w,h,d,color,rx,ry,rz) {
    this.solid(primitive('box',()=>new THREE.BoxGeometry()),x,y,z,w,h,d,color,rx,ry,rz);
  }
  tube(x,y,z,top,base,h,color,n=10,rx,ry,rz) {
    const taper=top/base;
    this.solid(primitive('c'+n+','+taper,()=>new THREE.CylinderGeometry(taper,1,1,n)),
      x,y,z,base,h,base,color,rx,ry,rz);
  }
  rock(x,y,z,w,h,d,color,detail=0,rx,ry,rz) {
    this.solid(primitive('r'+detail,()=>new THREE.DodecahedronGeometry(1,detail)),
      x,y,z,w,h,d,color,rx,ry,rz);
  }
  // Hull sections run from the nose to the tail.
  hull(rows,color) {
    let last;
    for(const [z,w,b,t,chamfer] of rows) {
      const r=chamfer;
      const ring=[[-w+r,b],[w-r,b],[w,b+r],[w,t-r],[w-r,t],[-w+r,t],[-w,t-r],[-w,b+r]].map(([x,y])=>[x,y,z]);
      if(last) for(let j=0;j<8;j++) this.quad(last[j],last[(j+1)%8],ring[(j+1)%8],ring[j],color);
      else for(let j=1;j<7;j++) this.tri(ring[0],ring[j+1],ring[j],color);
      last=ring;
    }
    for(let j=1;j<7;j++) this.tri(last[0],last[j],last[j+1],color);
  }
  mesh(mat=enamel,shadows=true) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mat);
    m.castShadow=m.receiveShadow=shadows;
    return m;
  }
  outlineMesh(thickness=.055,color='#1C1B1A') {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3));
    g.computeVertexNormals();
    const pos=g.attributes.position, nrm=g.attributes.normal;
    // Average normals at shared vertex coordinates so flat-shaded ink outlines never split at creases
    const sums=new Map();
    const keyOf=i=>Math.round(pos.getX(i)*200)+','+Math.round(pos.getY(i)*200)+','+Math.round(pos.getZ(i)*200);
    for(let i=0;i<pos.count;i++) {
      const k=keyOf(i);
      let s=sums.get(k);
      if(!s) { s=[0,0,0]; sums.set(k,s); }
      s[0]+=nrm.getX(i); s[1]+=nrm.getY(i); s[2]+=nrm.getZ(i);
    }
    for(let i=0;i<pos.count;i++) {
      const s=sums.get(keyOf(i));
      const len=Math.hypot(s[0],s[1],s[2])||1;
      pos.setXYZ(i,
        pos.getX(i)+s[0]/len*thickness,
        pos.getY(i)+s[1]/len*thickness,
        pos.getZ(i)+s[2]/len*thickness
      );
    }
    pos.needsUpdate=true;
    g.computeBoundingSphere();
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.BackSide}));
    m.castShadow=m.receiveShadow=false;
    return m;
  }
}
function graphic(w,h,draw) {
  const tile=document.createElement('canvas');
  tile.width=w; tile.height=h;
  const g=tile.getContext('2d');
  draw(g,w,h);
  const texture=new THREE.CanvasTexture(tile);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
function placard(map,w,h,x,y,z,parent,yaw=0) {
  const material=new THREE.MeshBasicMaterial({map,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  m.position.set(x,y,z); m.rotation.y=yaw;
  parent.add(m); return m;
}
function place(obj,p,rise=0) {
  obj.position.set(p.x,p.y+rise,p.z);
  obj.rotation.set(p.grade,-p.h,0,'YXZ');
}

// Cull unseen portions of long ribbons and distributed scenery as city blocks.
// The optional low detail pass bakes lighting into static faces once.
function partitionScenery(scene) {
  const blocks=[];
  for(const mesh of [...scene.children]) {
    if(!mesh.isMesh) continue;
    const isOutline=mesh.material && mesh.material.side===THREE.BackSide && !mesh.geometry.attributes.color;
    if(!isOutline && ![poster,enamel].includes(mesh.material)) continue;
    const {position,color}=mesh.geometry.attributes;
    if(position.count<8000)continue;
    const buckets=new Map();
    for(let i=0;i<position.count;i+=3) {
      const key=Math.floor(position.getX(i)/70)+32*Math.floor(position.getZ(i)/70);
      if(!buckets.has(key))buckets.set(key,new Batch());
      const b=buckets.get(key);
      for(let j=i;j<i+3;j++) {
        b.points.push(position.getX(j),position.getY(j),position.getZ(j));
        if(color) b.rgb.push(color.getX(j),color.getY(j),color.getZ(j));
      }
    }
    for(const b of buckets.values()) {
      let sub;
      if(isOutline) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(b.points,3));
        g.computeBoundingSphere();
        sub=new THREE.Mesh(g,mesh.material);
        sub.castShadow=sub.receiveShadow=false;
      } else {
        sub=b.mesh(mesh.material,mesh.receiveShadow);
        sub.castShadow=mesh.castShadow;
      }
      scene.add(sub);
      blocks.push(sub);
    }
    scene.remove(mesh);
    mesh.geometry.dispose();
  }
  return blocks;
}

function bakeDaylight(blocks,sun) {
  const light=sun.position.clone().normalize(),n=new Vec();
  for(const b of blocks) {
    if(b.material!==enamel)continue;
    const {normal,color}=b.geometry.attributes;
    for(let i=0;i<color.count;i++) {
      n.fromBufferAttribute(normal,i);
      if(n.y<-.4)n.negate();
      const f=Math.max(0,light.dot(n))*.77;
      color.setXYZ(i,color.getX(i)*(.56+f),color.getY(i)*(.55+f*.9),color.getZ(i)*(.56+f*.76));
    }
    color.needsUpdate=true;
    b.material=poster;
  }
}
