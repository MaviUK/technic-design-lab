const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin'),C=require('./connections');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');



const arch=structuredClone(base);arch.dimensions.heightStuds=16;arch.target.stations=arch.target.stations.map(p=>({...p,top:16,bottom:0,planWidth:18.5}));

const M=require('./editor-model'),Shape=require('./car-shape-review'),Body=require('./car-scale-bodywork'),snapshot=JSON.stringify(arch);
const direct=Skin.refineShaped(arch,{features:[]});assert.equal(direct.shapedSkin.groups.length,0);
const out=Skin.refineArchSupports(arch,{features:[]}),r=out.supportedArches,v=C.validateAssembly(out.placements),old=C.validateAssembly(arch.placements);
assert.equal(JSON.stringify(arch),snapshot);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.groups.length,1);assert.equal(r.physicalFitCertified,false);assert(r.trials<=90);assert.equal(r.addedParts,36);assert(v.ok);assert.deepEqual(out.placements.slice(0,arch.placements.length),arch.placements);assert.deepEqual(out.mount,arch.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(arch,out.placements.slice(arch.placements.length)).ok);
const k=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(v.mates.map(k));assert(old.mates.every(m=>keys.has(k(m))));
const group=r.groups[0],by=new Map(out.placements.map(p=>[p.id,p]));assert.equal(group.root,'two-frame-towers');assert.equal(group.layers,3);assert.equal(group.axle,37);assert.equal(group.armIds.length,6);assert.equal(Object.keys(group.supportPins).length,10);
for(const [id,ids] of Object.entries(group.supportPins)){assert.equal(ids.length,2);assert(ids.every(p=>v.mates.filter(m=>m.type==='pin-joint'&&m.host===id&&m.shaft===p).length===1));}
for(const p of out.placements.slice(arch.placements.length)){assert(C.place(p).cells.every(c=>Body.boxFits(arch,c.box,true)&&Body.reserveFits(arch,c.box)));if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);}
const [a,b]=group.skinIds.map(id=>by.get(id));assert.equal(a.part,'42545');assert.equal(b.part,a.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);for(const p of [a,b]){assert(Skin.isBodyPaint(out,p));assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint').length,2);}
assert(r.after.every((e,i)=>e.cladSamples>=r.before[i].cladSamples&&e.nearSamples>=r.before[i].nearSamples));assert(r.after.slice(0,2).every((e,i)=>e.cladSamples-r.before[i].cladSamples===160));
const before=Shape.review(arch),after=Shape.review(out);assert(after.side.intersectionOverUnionPercent>=before.side.intersectionOverUnionPercent&&after.top.intersectionOverUnionPercent>=before.top.intersectionOverUnionPercent);
assert.deepEqual(Skin.refineArchSupports(arch,{features:[]}).placements,out.placements);
// Both entry paths: strip only relay arms and panel, leaving actual independently
// pinned transverse towers to serve as the pre-existing mount line.
const existing=structuredClone(arch);existing.placements.push(...out.placements.slice(arch.placements.length).filter(p=>p.id.includes('-base-')));assert(C.validateAssembly(existing.placements).ok);
const relay=Skin.refineArchSupports(existing,{features:[]});assert.equal(relay.supportedArches.groups[0].root,'existing-bores');assert.equal(relay.supportedArches.addedParts,24);
assert(C.validateAssembly(relay.placements).ok);assert.deepEqual(relay.placements.slice(0,existing.placements.length),existing.placements);
const capped=Skin.refineArchSupports(arch,{features:[]},{maxParts:arch.placements.length+5});assert.equal(capped.supportedArches.status,'withheld');assert.deepEqual(capped.placements,arch.placements);
const low=structuredClone(arch);low.target.stations=low.target.stations.map(p=>({...p,top:7.5}));const rejected=Skin.refineArchSupports(low,{features:[]});assert.equal(rejected.supportedArches.status,'withheld');assert.deepEqual(rejected.placements,low.placements);
console.log('Generated mudguard support: 36 actual parts, two independently pinned frame towers, layered support arms, 160 new visible samples per flank, original mates and static tyres preserved. Existing-bore relay and budget/low-envelope fallbacks passed.');
