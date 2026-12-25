const assert=require('node:assert/strict'),R=require('./axial-retention'),G=require('./mechanism-generator'),S=require('./two-stage-gearbox'),
 A=require('./assembly-sequence'),M=require('./gear-motion'),T=require('./gear-profile'),Mesh=require('./gear-mesh-section'),C=require('./connections');
const settings={connectedFrameOnly:true,targetRatio:4,maxWidth:16,maxHeight:11,retainAxles:true};
const cases=[[G,{targetRatio:3,maxHeight:7},10,4,0],[G,{connectedFrameOnly:true,targetRatio:2,maxWidth:16,maxHeight:7},16,4,0],
 [S,{targetRatio:9,maxHeight:11},22,6,7],...[4,2.25,6.25].map(targetRatio=>[S,{...settings,targetRatio},30,6,7])];
for(const [engine,options,count,outer,inner] of cases){
 const result=engine.generate({...options,retainAxles:true}),p=result.proposals[0];assert(p);
 const raw=p.placements,r=p.axialReview;
 assert.equal(r.status,'conditional-nominal-stack-pass');assert.equal(raw.length,count);
 assert.equal(r.exteriorBushCount,outer);assert.equal(r.interiorSpacerCount,inner);
 assert.equal(r.readyForPublicLearning,false);assert.equal(r.physicalVerification,'not-tested');
 assert(C.validateAssembly(raw).ok);assert.equal(p.bom.find(x=>x.id==='3713').quantity,outer+inner);
 assert(r.shafts.every(x=>x.totalTravelStuds===0&&x.frontExtensionStuds>=1&&x.backExtensionStuds>=1&&x.gears.every(g=>g.negativeGapStuds===0&&g.positiveGapStuds===0)));
 assert(r.meshes.every(m=>m.conditionalMinimumFaceOverlapStuds===1));
 const exported=engine.safeExport(result);assert.equal(exported.axialReview.status,r.status);assert.equal(exported.bom.find(x=>x.id==='3713').quantity,outer+inner);
 const assembly=A.analyse(raw);assert.equal(assembly.steps.length,count);assert(assembly.axles.every(x=>x.retentionStatus==='conditional-bush-stack'));
 for(const shaft of r.shafts){
   const at=id=>assembly.steps.find(s=>s.id===id).number;
   assert(at(shaft.axleId)<at(shaft.frontBushId));assert(at(shaft.axleId)<at(shaft.backBushId));
 }
 for(let i=0;i<assembly.steps.length;i++){
   const step=assembly.steps[i],prefix=assembly.steps.slice(0,i+1).map(s=>s.placement);
   assert(A.inspectExits(prefix,step.id).find(x=>x.directionLabel===step.fromDirectionLabel)?.clear);
 }
 if(engine===S){
   assert.equal(S.review(raw).status,'nominal-preflight-pass');
   assert.equal(T.twoStageLayout(raw),p.supportLayout);const prepared=M.prepare(raw),sample=M.sample(prepared,90);
   assert.equal(sample.placements.length,count);assert.equal(prepared.axialReview.status,r.status);
   const shaft=sample.placements.find(x=>x.id==='input-axle'),bush=sample.placements.find(x=>x.id==='axial-input-axle-front');
   assert.deepEqual(bush.along,shaft.along);assert.equal(M.analyse(raw).axialReview.status,r.status);
   assert(Mesh.supportedGearboxIds(raw).length>=2);
 }
}
const report=S.generate(settings),p=report.proposals[0],stock=p.bom.map(x=>x.id+':'+x.quantity).join(',');
assert(S.generate({...settings,availableParts:stock}).proposals.length);
assert.equal(S.generate({...settings,availableParts:stock.replace('3713:13','3713:12')}).proposals.length,0);
assert.equal(S.generate({...settings,maxHeight:10}).proposals.length,0);
const missing=p.placements.filter(x=>x.id!=='axial-input-axle-front');
assert.equal(R.review(missing).status,'review-needed');assert.equal(S.review(missing).status,'review-needed');assert.equal(A.analyse(missing).steps.length,0);
const moved=p.placements.map(x=>x.id==='axial-input-axle-front'?{...x,position:[x.position[0],0,-1.5]}:x);
assert.equal(R.review(moved).status,'review-needed');assert.equal(R.review(moved).shafts[0].positiveTravelStuds,.5);
assert.equal(S.review(moved).status,'review-needed');
const short=p.placements.map(x=>x.id==='input-axle'?{...x,part:'60485'}:x);assert.equal(R.review(short).status,'review-needed');
const extra=[...p.placements,{id:'axial-output-axle-spacer-2',part:'3713',position:[4,0,2],axis:[0,0,1],along:[1,0,0]}];
assert(R.review(extra).issues.some(x=>x.code==='BODY_OVERLAP'));assert.equal(R.review(extra).status,'review-needed');
assert.equal(S.generate().proposals[0].placements.length,9);assert.equal(G.generate().proposals[0].placements.length,6);
console.log('PASS optional axial stack: six original layouts, 13-bush compounds, conditional 0-stud travel/face overlap, clearance caveats, stock and footprint, displaced/missing/short/extra bush rejection, shaft-first exterior collars, replay, motion and legacy preservation.');
