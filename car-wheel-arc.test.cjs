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


const opts={maxGroups:1,maxParts:seed.placements.length+12},before=Skin.reviewArchArcs(seed),snapshot=JSON.stringify(seed),out=Skin.refineArchArcs(seed,{features:[]},opts),r=out.archArcSkin,after=Skin.reviewArchArcs(out),q=r.groups[0];
assert.equal(JSON.stringify(seed),snapshot);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.addedParts,12);assert.equal(q.mode,'supported-mudguard');assert.equal(q.root,'existing-bores');assert.equal(q.newArcScore,194);
assert.deepEqual(r.arcBefore,before);assert.deepEqual(r.arcAfter,after);
assert.deepEqual(after.map(v=>v.coveredSectors),[0,0,11,11]);assert.deepEqual(after.map(v=>v.nearSectors),[0,0,9,9]);assert.deepEqual(after.map(v=>v.longestNearRun),[0,0,9,9]);
assert(Skin.compareArchArcs(before,after).eligible);assert(!Skin.compareArchArcs(after,before).eligible);
assert.equal(Skin.compareArchArcs(before,after).gain,q.newArcScore);
assert.deepEqual(out.placements.slice(0,seed.placements.length),seed.placements);assert.deepEqual(out.mount,seed.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(seed,out.placements.slice(seed.placements.length)).ok);
const a=C.validateAssembly(seed.placements),v=C.validateAssembly(out.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(v.mates.map(key));assert(v.ok);assert(a.mates.every(m=>keys.has(key(m))));
for(const p of out.placements.slice(seed.placements.length).filter(p=>p.part==='2780'))assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
for(const id of q.armIds){const mates=v.mates.filter(m=>m.host===id&&m.type==='pin-joint');assert.equal(mates.length,4);assert.equal(new Set(mates.map(m=>m.port)).size,4);}
const s=Shape.review(seed),t=Shape.review(out);assert(t.side.intersectionOverUnionPercent>=s.side.intersectionOverUnionPercent&&t.top.intersectionOverUnionPercent>=s.top.intersectionOverUnionPercent);
const neutral={...out,featureBodywork:{appearance:{[q.skinIds[0]]:'neutral'}}};assert(!Skin.compareArchArcs(after,Skin.reviewArchArcs(neutral)).eligible,'a neutral unpainted arch cannot be credited by its unchanged silhouette');
const trade=structuredClone(after);trade[2].sectors[5].firstStep++;trade[2].sectors[0].firstStep-=4;trade[2].score+=3;assert(!Skin.compareArchArcs(after,trade).eligible,'aggregate gains may not hide a worse existing sector');
assert.deepEqual(Skin.refineArchArcs(seed,{features:[]},{maxParts:seed.placements.length}).placements,seed.placements);
assert.deepEqual(Skin.refineArchArcs(seed,{features:[]},opts).placements,out.placements);assert.equal(r.physicalFitCertified,false);
console.log('Radial arch shape: 11/11 sampled sectors visible per rear flank; nine adjacent near sectors per side; independent no-regression veto, budget, actual mirrored 12-piece mounted assembly and exact mates.');
