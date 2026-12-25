const assert=require('node:assert/strict'),S=require('./two-stage-gearbox'),A=require('./axial-motion'),C=require('./connections');
const settings={targetRatio:4,axialRangeFilter:false,connectedFrameOnly:true,maxWidth:16,maxHeight:12,retainAxles:true,runningClearanceStuds:.05,maxAxialPlayStuds:1,minFaceOverlapStuds:0};
function generate(o={}){return S.generate({...settings,...o}).proposals[0];}
const p=generate(),raw=JSON.stringify(p.placements),a=A.prepare(p.placements),r=a.report;
assert.equal(r.coordinates.length,7);assert.equal(r.placements.length,30);
assert.deepEqual(r.engagement.map(m=>m.minimumFaceOverlapStuds),[.6,.6]);
assert.deepEqual(r.engagement.map(m=>m.maximumFaceOverlapStuds),[1,1]);
assert.equal(r.interference.warnings.length,3);assert.equal(r.interference.nominalContactPairs.length,14);
assert(r.interference.boreChecks>0);assert(r.interference.minimumBoreEngagementMarginStuds>0);
assert.equal(A.sample(a).activeWarnings.length,0);
assert.equal(r.physicalVerification,'not-tested');assert(!r.readyForPublicLearning&&!r.buildabilityPromoted);
for(const m of r.engagement){
 const pose=A.sample(a,m.worstPose,123);
 assert.equal(pose.engagement.find(e=>e.stage===m.stage).faceOverlapStuds,m.minimumFaceOverlapStuds);
}
for(const w of r.interference.warnings){
 const pose=A.sample(a,w.pose,100),found=pose.activeWarnings.find(x=>x.partIds.join('|')===w.partIds.join('|'));
 assert(found);assert.equal(found.axialExtentStuds,w.maximumAxialIntersectionStuds);
 // Independently compare shifted Z intervals and circle/box projection.
 const [gear,bush]=w.partIds.map(id=>p.placements.find(x=>x.id===id)).sort((x,y)=>Number(y.id.startsWith('stage'))-Number(x.id.startsWith('stage')));
 const g=C.place(gear),b=C.place(bush),gp=pose.placements.find(x=>x.id===gear.id),bp=pose.placements.find(x=>x.id===bush.id);
 const overlap=Math.max(0,Math.min(gp.position[2]+g.def.depth/2,bp.position[2]+b.def.length/2)-Math.max(gp.position[2]-g.def.depth/2,bp.position[2]-b.def.length/2));
 assert(Math.abs(overlap-found.axialExtentStuds)<1e-6);
 const box=b.cells[0].box,xy=Math.hypot(...[0,1].map(i=>Math.max(box.min[i]-gp.position[i],0,gp.position[i]-box.max[i])));
 assert(xy<g.def.radius);
}
const values={'input-axle':.05,'stage1-driver':-.05},moved=A.sample(a,values,90);
assert.equal(moved.placements.find(x=>x.id==='input-axle').position[2],3.05);
assert.equal(moved.placements.find(x=>x.id==='stage1-driver').position[2],2);
assert.equal(moved.placements.find(x=>x.id==='axial-input-axle-front').position[2],-1);
assert.equal(moved.placements.find(x=>x.id==='support-front-input').position[2],0);
assert.equal(JSON.stringify(p.placements),raw);assert.equal(moved.status,'axial-range-render-pose-only');
assert.throws(()=>A.sample(a,{'input-axle':.1}),/outside/);assert.throws(()=>A.sample(a,{other:1}),/Unknown/);
assert.throws(()=>A.sample(a,{'input-axle':NaN}),/outside/);
const exported=A.safeExport(a,r.interference.warnings[0].pose,45);assert.equal(exported.selectedPose.activeWarnings.length,1);
assert.equal(exported.selectedPose.inputDegrees,45);assert(!exported.buildabilityPromoted);
// Independent enumeration of each axis min/zero/max: 3^7 positions. The exact
// range minima and maximum warning extents must agree at all sampled corners.
const min=[Infinity,Infinity],max=[0,0],maxWarnings=new Map();let count=0;
function enumerate(i,pose){
 if(i===r.coordinates.length){
   count++;const v=A.sample(a,pose);
   for(let j=0;j<2;j++){min[j]=Math.min(min[j],v.engagement[j].faceOverlapStuds);max[j]=Math.max(max[j],v.engagement[j].faceOverlapStuds);}
   for(const w of v.activeWarnings){const k=w.partIds.join('|');maxWarnings.set(k,Math.max(maxWarnings.get(k)||0,w.axialExtentStuds));}
   return;
 }
 const b=r.coordinates[i];for(const x of [b.min,0,b.max])enumerate(i+1,{...pose,[b.id]:x});
}
enumerate(0,{});assert.equal(count,2187);assert.deepEqual(min,[.6,.6]);assert.deepEqual(max,[1,1]);
for(const w of r.interference.warnings)assert.equal(maxWarnings.get(w.partIds.join('|')),w.maximumAxialIntersectionStuds);
for(const [targetRatio,g,expected,warnings] of [[4,.1,.45,5],[4,.2,.15,5],[2.25,.05,.6,0],[6.25,.05,.6,0]]){
 const p=generate({targetRatio,runningClearanceStuds:g}),x=A.prepare(p.placements).report;
 assert.equal(Math.min(...x.engagement.map(y=>y.minimumFaceOverlapStuds)),expected);assert.equal(x.interference.warnings.length,warnings);
 assert.equal(x.engagement[0].minimumFaceOverlapStuds,p.axialReview.meshes.find(y=>y.gearIds.includes('stage1-driver')).conditionalMinimumFaceOverlapStuds);
}
const fixture=generate({connectedFrameOnly:false,offsetOnly:true});assert(A.prepare(fixture.placements).report.externalFixtureRequired);
assert.throws(()=>A.prepare(generate({runningClearanceStuds:0}).placements),/positive-clearance/);
assert.throws(()=>A.prepare(S.generate().proposals[0].placements),/positive-clearance/);
assert.throws(()=>A.prepare(p.placements.filter(x=>x.id==='axial-input-axle-front'||!x.id.startsWith('axial-'))));
console.log('PASS axial range: seven independent coordinates, 2187-state replay and analytic extrema, exact shared shaft movement, warning witnesses, bore checks, ratio/clearance variants, bounds, unchanged editor, safe export.');
