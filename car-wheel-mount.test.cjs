const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data}),w=profile.wheels;
const create=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
// Source-derived central keyed bore depths are distinct from the wheel lip.
for(const [id,depth,offset] of [['56145',1,-.5],['41896',2,0],['44772',2,.15]]){
 const p=C.place(create('wheel',id,[0,0,0]));assert.equal(p.ports.length,1);assert.equal(p.ports[0].type,'cross');assert.equal(p.ports[0].depth,depth);assert.equal(p.ports[0].center[2],offset);
 assert(P.byId[id].boreSource.startsWith('https://library.ldraw.org/parts/'));assert(M.mesh(P.byId[id]).positions.length>100);
}
const correct=[create('wheel','44772',[0,0,0]),create('tyre','2997',[0,0,0]),create('shaft','3705',[0,0,0])];
assert(C.validateAssembly(correct).ok);
assert(!C.validateAssembly([...correct.slice(0,2),create('shaft','32062',[0,0,0])]).ok); // 2L cannot cover offset 2L bore
assert(!C.validateAssembly([...correct.slice(0,2),create('shaft','3705',[.5,0,0])]).ok);
assert(!C.validateAssembly([correct[0],create('wrong','41897',[0,0,0])]).ok);
const recess=C.place(correct[0]).cells.find(x=>x.rimRecess),hub=C.place(correct[0]).cells.find(x=>x.port),bush=C.place(create('bush','4265c',[0,0,1.4])).cells[0];
assert.equal(C.cellOverlap(recess,bush),false);assert.equal(C.cellOverlap(hub,bush),false);
const inside=C.place(create('bush','4265c',[0,0,.5])).cells[0];assert(C.cellOverlap(hub,inside));
const tilted=C.place(create('bush','4265c',[.4,0,1.4],[1,0,0],[0,1,0])).cells[0];assert(C.cellOverlap(recess,tilted));
function verify(base,result){
 assert.equal(result.mount.status,'nominal-mounted');assert.equal(result.wheelProposal.mounted,true);
 assert(result.validation.ok);assert(C.validateAssembly(result.placements).ok);assert.equal(result.validation.components.length,1);assert.equal(result.bom.reduce((n,row)=>n+row.quantity,0),result.placements.length);
 assert.equal(result.bom.find(p=>p.id===result.wheelProposal.tyre).quantity,4);assert.equal(result.bom.find(p=>p.id===result.wheelProposal.rim).quantity,4);
 assert.equal(result.mount.mounts.length,4);assert(!result.physicalFitCertified);assert(!result.buildabilityPromoted);assert(!result.mount.axialRetentionCertified);assert(result.mount.staticOnly);
 assert(result.mount.nominalSideGapStuds>=.5);assert.equal(result.mount.staticArchReservations.length,4);
 assert(result.mount.axleOffsetFromReferenceStuds.every(n=>Math.abs(n)<=1));
 for(const m of result.mount.mounts){const mates=result.validation.mates.filter(a=>a.shaft===m.axleId);assert.equal(mates.filter(x=>x.type==='free-rotation').length,m.roundBearingCount);assert(mates.some(a=>a.host===m.rimId&&a.type==='keyed'));assert(mates.some(a=>a.host==='mount-inboard-stop-'+m.id&&a.type==='keyed'));assert(mates.some(a=>a.host==='mount-outboard-stop-'+m.id&&a.type==='keyed'));assert(m.nominalUnfilledAxialSpaceStuds<.5+1e-8);}
 for(const a of result.mount.staticArchReservations){assert.equal(a.radiusStuds,result.wheelProposal.radiusStuds+.5);assert.equal(a.halfWidthStuds,result.wheelProposal.widthStuds/2+.5);assert(a.max.every((n,i)=>n>a.min[i]));}
 assert(Mount.guides(result).every(g=>g.lines.length&&g.lines.flat(2).every(Number.isFinite)));assert(!base.wheelProposal.mounted);assert(!('mount' in base));assert(!JSON.stringify(result).includes('"data":'));assert(result.placements.length<=M.MAX);
 // A nominal cladding piece crossing the reserved tyre cylinder is refused.
 const [x,y,z]=result.mount.mounts[0].centre,inside=create('inside','3024',[x,y,z]),above=create('above','3024',[x,Math.ceil(y+result.wheelProposal.radiusStuds+2),z]);
 assert(!Mount.screenCladding(result,[inside]).ok);assert(Mount.screenCladding(result,[inside]).conflicts.some(a=>a.partId==='inside'));assert(Mount.screenCladding(result,[above]).ok);assert(!Mount.screenCladding(result,[above]).physicalFitCertified);
}
for(const mode of ['wheel-56','wheel-81','1:12','1:8']){
 const base=Scale.generate(profile,w,{mode,realLengthMm:4600,realWidthMm:1900}),result=Mount.attach(base);
 verify(base,result);assert.deepEqual(Mount.attach(base),result);
}
const narrow=Mount.attach(Scale.generate(profile,w,{mode:'wheel-56',realLengthMm:4600,realWidthMm:1900}));assert.equal(narrow.mount.mounts[0].roundBearingCount,1);
const big=Mount.attach(Scale.generate(profile,w,{mode:'1:8',realLengthMm:4600,realWidthMm:1900}));assert.equal(big.mount.mounts[0].roundBearingCount,2);assert.equal(big.mount.mounts[0].shaftLengthStuds,16);
let accepted=0,withheld=0,ids=new Set();
for(let length=2200;length<=6400;length+=280)for(const mode of ['1:8','1:12']){
 const base=Scale.generate(profile,w,{mode,realLengthMm:length,realWidthMm:Math.round(length*.43)}),result=Mount.attach(base);
 if(result.mount.status==='nominal-mounted'){verify(base,result);accepted++;ids.add(result.wheelProposal.tyre);}
 else{assert.equal(result.mount.status,'withheld');assert(!result.wheelProposal.mounted);assert.deepEqual(result.placements,base.placements);assert.deepEqual(result.bom,base.bom);assert.equal(Mount.guides(result),null);withheld++;}
}
assert(accepted>=25);assert(withheld>=1);assert.deepEqual([...ids].sort(),['15413','2997','41897','44771']);
assert.throws(()=>Mount.attach(big),/valid unmounted/);
assert.throws(()=>Mount.screenCladding({mount:null},[]),/Generate mounted/);
console.log('PASS v0.60 wheel mounts: all four scale modes, '+accepted+' connected / '+withheld+' withheld measured-size variants, four source-backed tyre pairs, nominal bores, bearing & stop mates, conservative recess, rail joints, exact BOM, immutable fallback, reserved static arch gate and no physical approval.');
