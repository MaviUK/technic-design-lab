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

const S=require('./car-part-selection'),B=require('./car-coordinated-body'),I=require('./car-part-portfolio');
const summary=[];
for(const type of ['coupe','hatchback','van','pickup','sports']){
 const plan=fixture(type),target=V.reconstruct(plan,{primaryEnd:endProfile(type,plan.dimensions.heightStuds)}),pack=P.generate(target,plan),parts=S.generate(pack),baseSnapshot=JSON.stringify(pack.summary),partSnapshot=JSON.stringify(parts.summary);
 const b=B.generate(pack,parts);
 assert.equal(b.candidates.length,2);assert.equal(b.summary.completedBody,false);assert.equal(b.summary.physicalFitCertified,false);assert.equal(JSON.stringify(pack.summary),baseSnapshot);assert.equal(JSON.stringify(parts.summary),partSnapshot);
 assert(!JSON.stringify(b.summary).includes('"placements"'));assert(!JSON.stringify(b.summary).includes('"cells"'));assert(!JSON.stringify(b.summary).includes('"pixels"'));
 if(!pack.preferredId){assert.equal(b.preferredId,null);assert(b.candidates.every(c=>!c.placements.length&&c.summary.status==='withheld'));}
 for(const c of b.candidates){
   const s=c.summary;if(!c.placements.length){assert.equal(s.status,'withheld');continue;}
   assert.deepEqual(c.placements.slice(0,c.base.placements.length),c.base.placements);assert(s.modules<=B.policy.maxModulesPerCandidate);assert(s.search.proposals<=(B.policy.maxModulesPerCandidate+B.policy.maxRepairModules*B.policy.maxRepairBranches)*B.policy.maxProposalsPerStep);
   assert(s.search.fullAudits<=(B.policy.maxModulesPerCandidate+B.policy.maxRepairModules*B.policy.maxRepairBranches)*B.policy.maxAuditsPerStep);
   assert(P.audit(target,c.pkg,c.placements).ok);assert.equal(s.connectedGroups,1);assert.equal(s.nominalIssues,0);assert.equal(s.reservationConflicts,0);assert.equal(s.review.outsideHullVoxels,0);
   const e=B.exportStudy(b,c.id);assert.deepEqual(e.bom,M.bom(c.placements));assert.equal(e.bom.reduce((n,p)=>n+p.quantity,0),c.placements.length);assert.equal(e.validation.ok,true);assert.equal(e.physicalFitCertified,false);assert.equal(e.buildabilityPromoted,false);assert.equal(e.completedBody,false);
   assert.equal(e.modules.flatMap(m=>m.attachments).length,s.pins);assert.equal(new Set(e.modules.flatMap(m=>m.attachments.map(a=>a.pin))).size,s.pins);
   assert.deepEqual(e.review,s.review);assert(!JSON.stringify(e).includes('"cells"'));
   const ids=new Set();for(const d of e.dependencies){assert(d.dependsOn.every(id=>ids.has(id)));ids.add(d.id);}
   assert.equal(e.dependencies.filter(d=>d.dependsOn.length).length,s.dependentModules);
   if(s.status==='nominal-multi-module-study'){assert(s.modules>=B.policy.minimumModules);assert(s.improvedThirds>=B.policy.minimumCoveredThirds);assert(s.score>s.baselineScore);}
   assert((s.search.repairAttempts||[]).length<=B.policy.maxRepairBranches);
   if(s.search.repair?.accepted){assert(s.search.repair.trialScore>s.search.repair.beforeScore);assert(!s.search.repair.removedModules.some(id=>ids.has(id)));assert(s.search.repair.replacementModules.every(id=>ids.has(id)));}
 }
 if(type==='coupe'||type==='van'){assert(b.preferredId);assert(b.candidates.some(c=>c.summary.modules>=3&&c.summary.dependentModules>0));}
 if(type==='van'){
   assert(b.candidates.some(c=>c.summary.bracedOutriggers>0));assert(b.candidates.some(c=>c.summary.search?.repair?.accepted));
   assert.deepEqual(B.generate(pack,parts).summary,b.summary);
   const c=b.candidates.find(c=>c.id===b.preferredId),m=c.modules[0],saved=m.expected;
   m.expected=[saved[0],...saved.slice(0,-1)];assert.throws(()=>B.exportStudy(b,c.id),/Duplicate|contact|audit/);m.expected=saved;
   const originalPkg=c.pkg;c.pkg={...originalPkg,id:'wrong-package'};assert.throws(()=>B.exportStudy(b,c.id),/base or package/);c.pkg=originalPkg;
   const pos=c.placements.at(-1);c.placements[c.placements.length-1]={...pos,position:[-1,0,0]};assert.throws(()=>B.exportStudy(b,c.id),/changed|audit/);c.placements[c.placements.length-1]=pos;
   const dependent=c.modules.find(q=>c.graph.find(d=>d.id===q.id).dependsOn.length);
   const broken=c.modules.filter(m=>m.id!==c.graph.find(d=>d.id===dependent.id).dependsOn[0]);const orig=c.modules;c.modules=broken;
   assert.throws(()=>B.exportStudy(b,c.id),/dependency|changed/);c.modules=orig;
 }
 summary.push({type,preferred:b.preferredId,candidates:b.candidates.map(c=>({id:c.id,status:c.summary.status,modules:c.summary.modules,dependencies:c.summary.dependentModules,parts:c.summary.parts,score:c.summary.score,repair:c.summary.search?.repair?.accepted}))});
}
const plan=fixture('van',false),target=V.reconstruct(plan),pack=P.generate(target,plan);assert.equal(B.generate(pack).preferredId,null);
console.log('PASS v0.92 fixed package, original nested mirrored and braced modules, bounded global projected surface search, dependency removal and replacement, deterministic exact export, provisional and infeasible withholding',JSON.stringify(summary));
