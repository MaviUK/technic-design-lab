const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Skin=require('./car-exterior-skin'),C=require('./connections');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');
const m=Accuracy.assembleBodyFirst(base,Skin),r=m.bodyFirstStudy;
console.log(JSON.stringify(r.comparisons.map(s=>({name:s.name,parts:s.parts,iou:s.meanOverlap,side:s.sideOverlap,top:s.topOverlap,cladding:s.cladding.map(v=>v.cladPercent)}))));

assert.equal(r.physicalFitCertified,false);assert.deepEqual(m.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(m.mount,base.mount);assert(C.validateAssembly(m.placements).ok);assert(m.placements.length<=500);assert(r.after.meanOverlap>r.baseline.meanOverlap);assert(r.after.cladding[0].cladSamples>r.baseline.cladding[0].cladSamples);assert(r.after.cladding[1].cladSamples>r.baseline.cladding[1].cladSamples);assert(r.after.cladding.every((v,i)=>v.cladSamples>=r.baseline.cladding[i].cladSamples));assert(r.after.sideOverlap>=r.baseline.sideOverlap-2.5&&r.after.topOverlap>=r.baseline.topOverlap);assert(Mount.screenCladding(base,m.placements.slice(base.placements.length)).ok);
console.log('body-first original synthetic silhouette: connected nominal static exterior, fixed mounting and non-regression gates passed');
