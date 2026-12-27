const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Shape=require('./car-shape-review');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');
// Original controlled nominal envelope: exercise the attachment route,
// independently of whether a particular real photo has space for it.
const arch=structuredClone(base);arch.dimensions.heightStuds=16;arch.target.stations=arch.target.stations.map(p=>({...p,top:16,bottom:0,planWidth:18.5}));
const old=Skin.refineArchSupports(arch,{features:[]}),g=old.supportedArches.groups[0];assert.equal(g.layers,3);
const trim=new Set(g.partIds.filter(id=>id.includes('-arm--1-2')||id.includes('-arm-1-2')||id.includes('-arch-pin-')||id.includes('-shape-')));
const seed={...arch,placements:old.placements.filter(p=>!trim.has(p.id))};assert(C.validateAssembly(seed.placements).ok);
const original=JSON.stringify(seed),opts={maxGroups:1,maxParts:seed.placements.length+12},out=Skin.refineQuarters(seed,{features:[]},opts),r=out.quarterSkin,q=r.groups[0];
assert.equal(JSON.stringify(seed),original);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.physicalFitCertified,false);assert.equal(r.groups.length,1);assert.equal(r.addedParts,12);assert.equal(q.mode,'supported-mudguard');assert.equal(q.layers,1);assert.equal(q.root,'existing-bores');assert.equal(q.armIds.length,2);assert.equal(q.newQuarterSamples,256);
const v=C.validateAssembly(out.placements),a=C.validateAssembly(seed.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(v.mates.map(key));assert(v.ok);assert(a.mates.every(m=>keys.has(key(m))));assert.deepEqual(out.placements.slice(0,seed.placements.length),seed.placements);assert.deepEqual(out.mount,seed.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(seed,out.placements.slice(seed.placements.length)).ok);
for(const p of out.placements.slice(seed.placements.length))if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
for(const id of q.armIds){const joints=v.mates.filter(m=>m.host===id&&m.type==='pin-joint');assert.equal(joints.length,4);assert.equal(new Set(joints.map(m=>m.port)).size,4);assert.equal(joints.filter(m=>q.supportPins[id].includes(m.shaft)).length,2);}
const moulds=q.skinIds.map(id=>out.placements.find(p=>p.id===id));assert(moulds.every(p=>p.part==='42545'&&Skin.isBodyPaint(out,p)));assert.deepEqual(moulds[0].position,[moulds[1].position[0],moulds[1].position[1],-moulds[1].position[2]]);
const before=Skin.reviewQuarters(seed),after=Skin.reviewQuarters(out);assert.deepEqual(after,r.after.slice(-4));assert.deepEqual(before.map(x=>x.view),['front-left-quarter','front-right-quarter','rear-left-quarter','rear-right-quarter']);assert.deepEqual(after.map((x,i)=>x.cladSamples-before[i].cladSamples),[0,0,128,128]);
assert(r.after.every((x,i)=>x.view===r.before[i].view&&x.samples===r.before[i].samples&&x.cladSamples>=r.before[i].cladSamples&&x.nearSamples>=r.before[i].nearSamples));
const u=Shape.review(seed),w=Shape.review(out);assert(w.side.intersectionOverUnionPercent>=u.side.intersectionOverUnionPercent&&w.top.intersectionOverUnionPercent>=u.top.intersectionOverUnionPercent);
const reversed=structuredClone(out);reversed.source.frontEnd='right';assert.deepEqual(Skin.reviewQuarters(reversed).map(x=>x.view),['rear-left-quarter','rear-right-quarter','front-left-quarter','front-right-quarter']);
const refused=Skin.refineQuarters(seed,{features:[]},{maxParts:seed.placements.length});assert.equal(refused.quarterSkin.status,'withheld');assert.deepEqual(refused.placements,seed.placements);
assert.deepEqual(Skin.refineQuarters(seed,{features:[]},opts).placements,out.placements);
console.log('Four separate wheel-quarter targets; compact 12-part mirrored mudguard assembly, four disjoint pin bores per new arm, 128 extra visible samples per rear flank, preserved originals and static clearance.');
