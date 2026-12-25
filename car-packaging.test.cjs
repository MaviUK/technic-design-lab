const assert=require('node:assert/strict'),V=require('./car-vehicle-target'),Core=require('./car-photo-model'),P=require('./car-packaging'),C=require('./connections'),M=require('./editor-model');
const L=30,W=12,axles=[7,23],radius=3,tyreWidth=2;
function fixture(type,top=true,frontEnd='left'){
 const heights={coupe:9,hatchback:10,van:12,pickup:10,sports:7};
 const h=heights[type],deck=type==='sports'?4.5:5;
 const shape=x=>type==='van'?h:type==='hatchback'?deck+(h-deck)*Math.min(1,Math.max(0,(x-6)/5),Math.max(0,(30-x)/3)):type==='pickup'?deck+(h-deck)*Math.min(1,Math.max(0,(x-6)/4),Math.max(0,(18-x)/3)):deck+(h-deck)*Math.min(1,Math.max(0,(x-7)/5),Math.max(0,(24-x)/5));
 const stations=Array.from({length:L+1},(_,x)=>({x,top:shape(x),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=radius?radius-Math.sqrt(radius**2-(x-a)**2):Infinity)),planWidth:type==='van'?W:W-Math.max(0,3-Math.min(x,L-x))}));
 return {schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:top?{view:'top'}:null},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles.slice(),trackStuds:10},wheelProposal:{radiusStuds:radius,widthStuds:tyreWidth,centres:axles.flatMap(x=>[-5,5].map(z=>[x,radius,z]))},target:{stations}};
}
function endProfile(type,h,narrow=false){
 const width=144,height=h*10+20,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),half=type==='van'?6:Y>5?(narrow?2.5:4.5):6;
   const hit=Y>=0&&Y<=h&&Z<=half&&(Y>=2||Z>=4);
   data.set(hit?[80,100,125,255]:[255,255,255,255],(y*width+x)*4);
 }
 return Core.analyse({width,height,data},{view:'front'});
}
const results=[];
for(const type of ['coupe','hatchback','van','pickup','sports']){
 const plan=fixture(type),target=V.reconstruct(plan,{primaryEnd:endProfile(type,plan.dimensions.heightStuds)}),input=JSON.stringify(plan),grid=target.grid.cells.slice(),study=P.generate(target,plan);
 assert.equal(study.candidates.length,4);assert.equal(study.packages.length,2);assert.deepEqual(target.grid.cells,grid);assert.equal(JSON.stringify(plan),input);assert.deepEqual(study.summary,P.generate(target,plan).summary);
 assert.equal(study.summary.physicalFitCertified,false);assert(study.summary.depthEvidenceAdequate);
 for(const pkg of study.packages){
   assert.equal(pkg.zones.length,10);assert.equal(pkg.wheelReservations.length,4);
   assert.equal(pkg.complete,pkg.zones.every(z=>z.status==='reserved')&&!pkg.overlaps.length);
   for(const z of pkg.zones.filter(z=>z.status==='reserved')){
     assert(P.hullBox(target,z.box).inside);assert(pkg.wheelReservations.every(w=>!C.cellOverlap({box:z.box},w)));
   }
   const z=pkg.zones.filter(z=>z.status==='reserved');for(let i=0;i<z.length;i++)for(let j=i+1;j<z.length;j++)assert(!C.cellOverlap({box:z[i].box},{box:z[j].box}));
 }
 for(const c of study.candidates){
   assert(c.summary.attempts<=P.policy.maxFrameSearchAttemptsPerFamily);assert.equal(c.summary.physicalFitCertified,false);
   const pkg=study.packages.find(p=>p.id===c.packageId);if(!c.placements.length){assert.equal(c.summary.status,'withheld');continue;}
   const a=P.audit(target,pkg,c.placements);assert(a.ok);assert(C.validateAssembly(c.placements).ok);assert.equal(a.validation.components.length,1);assert(!a.conflicts.length);
   assert.deepEqual(a.bom,M.bom(c.placements));assert.equal(a.bom.reduce((sum,x)=>sum+x.quantity,0),c.placements.length);assert(a.bodyMountSites.length>0);
   assert(c.summary.crossmemberX.length>=P.policy.minimumCrossmembers);
   if(c.id.endsWith('spine')){assert(c.placements.some(p=>p.id.startsWith('rail-spine')));assert(c.summary.spineAttachments>=2);}
   else assert(!c.placements.some(p=>p.id.startsWith('rail-spine')));
   const e=P.exportFrame(study,c.id);assert.equal(e.schema,'technic-vehicle-frame-study-v1');assert.equal(e.physicalFitCertified,false);assert.deepEqual(e.placements,c.placements);assert.deepEqual(e.bom,a.bom);
   assert(P.guides(study,c.id).every(g=>g.lines.every(l=>l.every(p=>p.every(Number.isFinite)))));
   assert(!JSON.stringify(e).includes('"cells"'));assert(!JSON.stringify(study.summary).includes('"placements"'));
 }
 const valid=study.candidates.filter(c=>c.summary.status==='nominal-packaged-frame');assert.equal(!!study.preferredId,['coupe','hatchback','van'].includes(type));
 if(['coupe','hatchback','van'].includes(type)){assert(valid.some(c=>c.id.endsWith('ladder')));assert(valid.some(c=>c.id.endsWith('spine')));}
 else assert(!valid.length);
 results.push({type,eligible:valid.length,generated:study.candidates.filter(c=>c.placements.length).length,preferred:study.preferredId});
}
const plan=fixture('van'),target=V.reconstruct(plan,{primaryEnd:endProfile('van',12)}),study=P.generate(target,plan);
const candidate=study.candidates.find(c=>c.id===study.preferredId),pkg=study.packages.find(p=>p.id===candidate.packageId);
const part=(id,position)=>({id,part:'32523',position,axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});
const within=pkg.zones.find(z=>z.id==='transmission').box;
const intrusive=part('bad-transmission',[within.min[0]+.5,within.min[1]+.5,0]);
assert(P.audit(target,pkg,[...candidate.placements,intrusive]).conflicts.some(c=>c.zone==='transmission'));
const wheel=pkg.wheelReservations[0].radial.center;
assert(P.audit(target,pkg,[...candidate.placements,part('bad-wheel',wheel)]).conflicts.some(c=>c.zone.startsWith('wheel-')));
assert(P.audit(target,pkg,[...candidate.placements,part('bad-outside',[-3,4,0])]).conflicts.some(c=>c.zone==='target-envelope'));
assert(!P.audit(target,pkg,candidate.placements.filter(p=>!p.id.startsWith('cross-pin-'))).ok);
assert.throws(()=>P.exportFrame(study,'invalid'),/Choose/);
const provisional=fixture('van',false),missing=P.generate(V.reconstruct(provisional),provisional);
assert(!missing.preferredId);assert(!missing.summary.depthEvidenceAdequate);assert(missing.candidates.some(c=>c.summary.status==='nominal-frame-provisional-reference'));
const reverse=fixture('van',true,'right'),rt=V.reconstruct(reverse,{primaryEnd:endProfile('van',12)}),rs=P.generate(rt,reverse),front=rs.packages[0].zones.find(z=>z.id==='steering');
assert.equal((front.box.min[0]+front.box.max[0])/2,23);
assert.throws(()=>P.generate(target,{...plan,dimensions:{...plan.dimensions,lengthStuds:31}}),/matching/);
console.log('PASS v0.90 independent package-first chassis, separated real spine attachments, exact nominal connected frames and BOM, reservation/target intrusion rejection, five vehicle types, front reversal, provisional and impossible withholding, private frame export.',results);
