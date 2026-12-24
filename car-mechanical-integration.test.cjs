const assert=require('node:assert/strict'),V=require('./car-vehicle-target'),Core=require('./car-photo-model'),Pack=require('./car-packaging'),ME=require('./car-mechanical-integration'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
function fixture({type='van',frontEnd='left',top=true,wide=false}={}){
 const L=wide?48:36,W=wide?23:17.5,h=wide?16:12,rim=P.byId[wide?'44772':'41896'],tyre=P.byId[wide?'2997':'41897'],r=tyre.radius,z=W/2-tyre.depth/2,axles=wide?[10.5,37.5]:[7.5,28.5];
 const stations=Array.from({length:L+1},(_,x)=>({x,top:type==='van'?h:5+(h-5)*Math.min(1,Math.max(0,(x-6)/6),Math.max(0,(L-2-x)/6)),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=r?r-Math.sqrt(r*r-(x-a)**2):Infinity)),planWidth:type==='van'?W:W-Math.max(0,2-Math.min(x,L-x))}));
 const plan={schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:top?{view:'top'}:null},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles,trackStuds:2*z},wheelProposal:{rim:rim.id,tyre:tyre.id,radiusStuds:r,widthStuds:tyre.depth,centres:axles.flatMap(x=>[-z,z].map(z=>[x,r,z]))},target:{stations}};
 const width=Math.round(W*10)+20,height=h*10+20,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),hit=Y>=0&&Y<=h&&Z<=W/2&&(Y>=2||Z>=W/2-2.5);
   data.set(hit?[90,110,125,255]:[255,255,255,255],(y*width+x)*4);
 }
 const target=V.reconstruct(plan,{primaryEnd:Core.analyse({width,height,data},{view:'front'})});
 return {plan,pack:Pack.generate(target,plan)};
}
const outcomes=[];
for(const settings of [{type:'van'},{type:'hatchback',frontEnd:'right'},{type:'van',wide:true}]){
 const {plan,pack}=fixture(settings),initial=JSON.stringify(pack.summary),raw=JSON.stringify(plan),study=ME.generate(pack,plan);
 assert.equal(JSON.stringify(plan),raw);assert.equal(JSON.stringify(pack.summary),initial);assert.equal(study.summary.physicalFitCertified,false);
 assert.equal(study.candidates.length,2);if(settings.wide){assert(!study.summary.preferredId);assert(study.candidates.every(c=>!c.placements.length&&c.summary.failures['Intrudes on reserved engine']>0));}else assert(study.summary.preferredId);
 for(const c of study.candidates){
   assert(c.summary.attempts<=ME.policy.maxTrialsPerPackage);if(!c.placements.length)continue;
   const e=ME.exportStudy(study,c.id);assert(C.validateAssembly(c.placements).ok);assert.equal(e.validation.components.length,1);assert.deepEqual(e.placements,c.placements);assert.deepEqual(e.bom,M.bom(c.placements));assert.equal(e.bom.reduce((n,p)=>n+p.quantity,0),e.placements.length);
   assert.equal(e.bom.find(p=>p.id===plan.wheelProposal.tyre).quantity,4);assert.equal(e.bom.find(p=>p.id===plan.wheelProposal.rim).quantity,4);assert.equal(e.mounts.length,4);assert.equal(new Set(e.mounts.map(m=>m.shaftId)).size,4);
   assert(e.mounts.every(m=>m.rimTyreSeated&&m.bearingContacts.length>=1&&m.frameAttachments.length>=4&&m.axialSpaceStuds<.5+1e-7));
   assert(e.mounts.every(m=>m.role===(m.station===(settings.frontEnd==='right'?1:0)?'front':'rear')));
   assert(e.mounts.every(m=>Math.abs(m.offsetFromReferenceStuds[0])<=.5&&Math.abs(m.offsetFromReferenceStuds[1])<=.25&&Math.abs(m.offsetFromReferenceStuds[2])<=.5));
   assert(e.consumedBays.every(b=>e.remainingZones.find(z=>z.id===b.id).status==='occupied-by-wheel-support'));
   assert(e.reallocatedBays.every(b=>b.id==='transmission'&&b.after.min[0]>=b.before.min[0]&&b.after.max[0]<=b.before.max[0]&&b.after.max[0]-b.after.min[0]>=3));
   assert(!e.physicalFitCertified&&!e.axialRetentionCertified&&!e.buildabilityPromoted&&!e.completedVehicle);
   assert.equal(e.actualWheelReservations.length,4);
   for(const p of e.placements.filter(p=>!p.id.startsWith('wheel-stack-')).map(C.place)){
     const cells=p.rod?[{box:p.rod.box}]:p.cells;
     assert(cells.every(c=>e.actualWheelReservations.every(w=>!C.cellOverlap(c,w))));
   }
   for(const m of e.mounts){const mates=e.validation.mates.filter(q=>q.shaft===m.shaftId);assert.equal(mates.filter(q=>q.type==='free-rotation').length,m.bearingContacts.length);assert([m.rimId,m.inboardId,m.outboardId,...m.spacerIds].every(id=>mates.some(q=>q.type==='keyed'&&q.host===id)));}
   const ps=c.placements;c.placements=ps.slice(0,-1);assert.throws(()=>ME.exportStudy(study,c.id),/changed|audit/);c.placements=ps;
   const ms=c.summary.mounts;c.summary.mounts=ms.slice(1);assert.throws(()=>ME.exportStudy(study,c.id),/changed/);c.summary.mounts=ms;
   const cfg=c.config;c.config={...cfg,z:cfg.z+1};assert.throws(()=>ME.exportStudy(study,c.id),/changed/);c.config=cfg;
   if(c.body){
     assert(c.summary.bodyModules>=3&&c.summary.bodyModules<=ME.policy.maxBodyModules);assert(c.summary.bodyStructureHull.after>c.summary.bodyStructureHull.before);assert(e.bodyModules.length>=3);assert.deepEqual(e.placements.slice(0,c.mountedPlacements.length),c.mountedPlacements);assert.equal(e.bodyStructureReview.outsideHullVoxels,0);
     const graph=c.body.modules,old=graph[0].expected;graph[0].expected=[old[0],...old.slice(0,-1)];assert.throws(()=>ME.exportStudy(study,c.id),/Duplicate|audit|identities/);graph[0].expected=old;
     assert(e.bodyDependencies.every((d,i)=>d.dependsOn.every(id=>e.bodyDependencies.slice(0,i).some(p=>p.id===id))));
   }
 }
 outcomes.push({settings,candidates:study.candidates.map(c=>[c.summary.status,c.summary.parts,c.summary.bearingContacts,c.summary.bodyModules??0])});
 if(settings.type==='van'&&!settings.wide){
   assert.deepEqual(ME.generate(pack,plan).summary,study.summary);
   const unsupported=structuredClone(plan);unsupported.wheelProposal.rim='55982';const denied=ME.generate(pack,unsupported);assert(!denied.summary.preferredId&&denied.candidates.every(c=>!c.placements.length));assert.throws(()=>ME.exportStudy(denied,denied.candidates[0].id),/Choose/);
 }
}
assert(outcomes.some(s=>s.candidates.some(c=>c[3]>=3)));
const provisional=fixture({top:false});assert(!ME.generate(provisional.pack,provisional.plan).summary.preferredId);
console.log('PASS v0.95 mounted wheels, actual bearing and collar contacts, static clearance at reference and installed wheel positions, exact transformed pin modules/BOM, nominal bay reallocation, deterministic, front reversal, fallback and tamper rejection',JSON.stringify(outcomes));
