const assert=require('node:assert/strict'),Shell=require('./car-shell-bodywork'),Shape=require('./car-shape-review'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(rear=false){
 const x=rear?23.5:2.5,sign=rear?1:-1;
 return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:22,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,11],[9,2,-11],[17,2,11],[17,2,-11]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:6.5,bottom:0,planWidth:Math.min(22,16+(rear?26-i:i)*2.2)}))},placements:[raw('lower','32278',[x,2,-7]),raw('upper','32278',[x,4,-7]),raw('upright','32523',[x-sign,2,0],X,Y),raw('low-pin','2780',[x-sign*.5,2,0],X,Y),raw('high-pin','2780',[x-sign*.5,4,0],X,Y)],shellBodywork:{appearance:{},panels:[],partIds:[]}};
}
function audited(l){
 const r=Shape.regionalReview(l);assert.equal(r.regions.length,10);
 for(const v of [r.side,r.top]){
  assert.equal(v.regions.reduce((n,x)=>n+x.targetSamples,0)*.25,v.targetAreaStuds);
  assert.equal(v.regions.reduce((n,x)=>n+x.coveredSamples,0)*.25,v.coveredAreaStuds);
  assert.equal(v.regions.reduce((n,x)=>n+x.protrudingSamples,0)*.25,v.protrudingAreaStuds);
  assert.equal(v.regions.reduce((n,x)=>n+x.missingSamples,0)*.25,v.missingAreaStuds);
 }
 return r;
}
const key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
for(const rear of [false,true]){
 const seed=fixture(rear),frozen=JSON.stringify(seed),before=audited(seed),out=Shell.refineRegional(seed,{maxPanels:2}),r=out.regionalBodywork,after=audited(out);
 assert.equal(JSON.stringify(seed),frozen);assert.equal(r.status,'nominal-shell-panels');assert.equal(r.physicalFitCertified,false);assert.equal(r.panels.length,2);assert.equal(r.addedParts,6);assert.equal(r.targets.length,1);
 assert.equal(r.targets[0].plane,'top');assert(r.targets[0].coveredGain>0);assert(r.targets[0].after>r.targets[0].before);assert(r.after>r.before);assert.deepEqual(r.beforeRegions,before.regions);assert.deepEqual(r.afterRegions,after.regions);assert(Shape.preservesRegions(before.regions,after.regions));
 assert.deepEqual(out.placements.slice(0,seed.placements.length),seed.placements);assert.deepEqual(out.shellBodywork,seed.shellBodywork);assert.deepEqual(out.mount,seed.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(seed,out.placements.slice(seed.placements.length)).ok);
 const v=C.validateAssembly(out.placements),keys=new Set(v.mates.map(key));assert(v.ok);assert(C.validateAssembly(seed.placements).mates.every(m=>keys.has(key(m))));
 const roots=r.panels.flatMap(p=>p.roots);assert.equal(new Set(roots.map(x=>x.hostPort)).size,4);for(const root of roots){const j=v.mates.filter(m=>m.shaft===root.pinId&&m.type==='pin-joint');assert.equal(j.length,2);assert(j.some(m=>m.host+':'+m.port===root.hostPort));assert(j.some(m=>m.host+':'+m.port===root.panelPort));}
 for(const p of r.panels)assert(Skin.isBodyPaint(out,C.place(out.placements.find(x=>x.id===p.id))));
 const [a,b]=r.panels.map(p=>out.placements.find(x=>x.id===p.id));assert.deepEqual([a.position[0],a.position[1],-a.position[2]],b.position);
 assert.deepEqual(Shell.refineRegional(seed,{maxPanels:2}),out);assert.deepEqual(Shell.refineRegional(seed,{maxParts:seed.placements.length}).placements,seed.placements);
 let called=0;const veto=Shell.refineRegional(seed,{maxPanels:2,protectBody:()=>{called++;return false;}});assert(called>0);assert.deepEqual(veto.placements,seed.placements);
 const reversed=audited({...seed,source:{frontEnd:'right'}});assert.equal(reversed.side.regions[0].region,'rear-overhang');assert.equal(reversed.side.regions[4].region,'front-overhang');assert.deepEqual(reversed.side.regions.map(x=>x.coveredSamples),before.side.regions.map(x=>x.coveredSamples));
 // A small local regression cannot disappear behind a large gain elsewhere.
 const regression=structuredClone(after.regions),k=regression.findIndex((x,i)=>before.regions[i].coveredSamples>0);regression[k].protrudingSamples+=10000;assert(!Shape.preservesRegions(before.regions,regression));assert(!Shape.preservesRegions(after.regions,regression));
 console.log(rear?'Rear fixture':'Front fixture',r.before,'→',r.after,'%',r.targets[0]);
}
const baseline=fixture();const outside=audited({...baseline,placements:baseline.placements.concat(raw('outside','32523',[-2,4,0],X,Z))});assert(outside.side.regions[0].protrudingSamples>0);assert.equal(outside.side.regions.slice(1).reduce((n,x)=>n+x.protrudingSamples,0),0);
const missingAxles=fixture();missingAxles.dimensions.axlesStuds=[];assert.deepEqual(Shell.refineRegional(missingAxles).placements,missingAxles.placements);
console.log('Ten fixed region grids, exact coverage/area accounting, paired supported regional repair, reverse naming, local regression, preservation veto and budget passed.');
// Full original photo-derived body-first pipeline. Do not demand a
// panel where no legal candidate exists; demand a safe completed result.
const Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Accuracy=require('./car-accuracy');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900})),full=Accuracy.assembleBodyFirst(base,Skin,{features:[]},null,{regionalRepair:true}),r=full.regionalBodywork;
assert(r);assert.equal(r.physicalFitCertified,false);assert.deepEqual(full.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(full.mount,base.mount);assert(C.validateAssembly(full.placements).ok);assert(Shape.preservesRegions(r.beforeRegions,r.afterRegions));assert(Shape.review(full).meanOverlapPercent>=74.25);assert.deepEqual(audited(full).regions,r.finalRegions);assert.equal(r.finalOverlap,Shape.review(full).meanOverlapPercent);assert(full.placements.length<=M.MAX);
if(r.status==='withheld')assert(r.reason&&r.addedParts===0);
console.log('Original photo-derived whole-car comparison:',full.bodyFirstStudy.selected,r.status,r.before,'→',r.after,r.earlyTrial||'late candidate selected');
