'use strict';
const clamp = (x,lo,hi) => Math.min(hi, Math.max(lo,x));
const wrap = (x,len) => x - Math.floor(x/len)*len;
const mix = (a,b,t) => a+(b-a)*t;
const approach = (a,b,rate,dt) => mix(a,b,1-Math.exp(-rate*dt));
const angleDelta = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));
function seeded(seed) {
  return () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296);
}

// A closed ribbon with an arc-length table. Positive offset is the driver's right.
class Circuit {
  constructor(theme) {
    this.theme = theme;
    const curve = new THREE.CatmullRomCurve3(theme.path.map(p=>new THREE.Vector3(...p)),true);
    curve.arcLengthDivisions = 8192;
    this.length = curve.getLength();
    this.count = Math.ceil(this.length*2);
    this.unit = this.length/this.count;
    const points = curve.getSpacedPoints(this.count);
    const get = i => points[wrap(i,this.count)];
    this.table = points.map((p,i)=>{
      const v = get(i+2).clone().sub(get(i-2)).normalize();
      const h = Math.atan2(v.x,-v.z);
      return {x:p.x,y:p.y,z:p.z,h,grade:Math.asin(v.y),bend:0};
    });
    this.table.forEach((f,i)=>{
      const span = 8;
      f.bend = angleDelta(this.table[wrap(i-span,this.count)].h,
        this.table[wrap(i+span,this.count)].h)/(span*2*this.unit);
    });
  }
  gap(a,b) { return wrap(b-a+this.length/2,this.length)-this.length/2; }
  sample(s,d=0) {
    const n=wrap(s,this.length)/this.unit;
    const i=Math.min(Math.floor(n),this.count-1), f=n-i;
    const a=this.table[i], b=this.table[i+1], h=a.h+angleDelta(a.h,b.h)*f;
    return {x:mix(a.x,b.x,f)+Math.cos(h)*d,y:mix(a.y,b.y,f),z:mix(a.z,b.z,f)+Math.sin(h)*d,
      h,grade:mix(a.grade,b.grade,f),bend:mix(a.bend,b.bend,f)};
  }
  bend(s) { return this.table[Math.floor(wrap(s,this.length)/this.unit)].bend; }
  shortcut(s) {
    const u=wrap(s,this.length)/this.length;
    for(const [a,b,side] of this.theme.cuts) {
      if(u>a && u<b) return side*3.2*Math.sin(Math.PI*(u-a)/(b-a))**2;
    }
    return 0;
  }
}
