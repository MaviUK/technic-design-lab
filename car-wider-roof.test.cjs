const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Skin=require('./car-exterior-skin'),C=require('./connections');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');


const Upper=require('./car-scale-upper'),Body=require('./car-scale-bodywork');
const led=Upper.assemblePanelLed(base);


const M=require('./editor-model'),Shape=require('./car-shape-review'),snapshot=JSON.stringify(led),out=Skin.refineWiderRoof(led,{features:[]}),r=out.widerRoof,v=C.validateAssembly(out.placements);
assert.equal(JSON.stringify(led),snapshot);assert(v.ok);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.groups.length,1);assert.equal(r.addedParts,6);assert.equal(r.physicalFitCertified,false);assert.equal(r.widthBasis,'half overall width or rail proxy');assert.equal(r.roofWidthProxyStuds,9.25);
assert.deepEqual(out.placements.slice(0,led.placements.length),led.placements);assert.deepEqual(out.mount,led.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(led,out.placements.slice(led.placements.length)).ok);
const mk=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),retained=new Set(v.mates.map(mk));assert(C.validateAssembly(led.placements).mates.every(m=>retained.has(mk(m))));
const group=r.groups[0],by=new Map(out.placements.map(p=>[p.id,p])),[a,b]=group.skinIds.map(id=>by.get(id));assert.equal(a.part,'15458');assert.equal(b.part,a.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);
for(const p of [a,b]){assert(Skin.isBodyPaint(out,p));const joints=v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint');assert.equal(joints.length,2);assert(joints.every(m=>v.mates.filter(n=>n.shaft===m.shaft&&n.type==='pin-joint').length===2));assert(C.place(p).cells.every(c=>Body.boxFits(led,c.box,true)&&Body.reserveFits(led,c.box)&&Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))<=r.roofWidthProxyStuds/2+.001));}
assert.deepEqual(r.before.slice(0,3),r.after.slice(0,3));assert.equal(r.before[3].cladSamples,132);assert.equal(r.after[3].cladSamples,396);assert.equal(r.after[3].samples,r.before[3].samples);assert.equal(r.after[3].nearSamples,r.after[3].cladSamples);
const before=Shape.review(led),after=Shape.review(out);assert(after.side.intersectionOverUnionPercent>=before.side.intersectionOverUnionPercent&&after.top.intersectionOverUnionPercent>=before.top.intersectionOverUnionPercent);
assert.deepEqual(Skin.refineWiderRoof(led,{features:[]}).placements,out.placements);
const cap=Skin.refineWiderRoof(led,{features:[]},{maxParts:led.placements.length+5});assert.equal(cap.widerRoof.status,'withheld');assert.deepEqual(cap.placements,led.placements);
const narrow=structuredClone(led);narrow.cabinBodywork={plan:{regions:[{cabinWidth:{upperWidthStuds:5}}]}};const withheld=Skin.refineWiderRoof(narrow,{features:[]});assert.equal(withheld.widerRoof.status,'withheld');assert.deepEqual(withheld.placements,narrow.placements);
console.log('Wider roof: 3 → 9 studs on original photo-derived panel-led layout; 132 → 396 near-height painted samples, exact seats, no regression, deterministic, narrower end-width and part-cap fallback.');
