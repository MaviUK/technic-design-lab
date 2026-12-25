const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),fixture=require('./car-mechanical-fixture.cjs'),ME=require('./car-mechanical-integration'),MB=require('./car-motion-body'),SU=require('./car-suspension-integration'),B=require('./cad-bridge');
const {plan,pack}=fixture({type:'van',widthStuds:15.5}),whole=ME.generate(pack,plan),source=whole.candidates[0],mechanical={...whole,candidates:[source]},snapshot=JSON.stringify(mechanical.candidates);
assert.equal(source.config.width,7);
const original=SU.generate(mechanical);assert.equal(original.candidates[0].summary.status,'withheld');assert(original.candidates[0].summary.failures['Insufficient independent wheel-arm and collar clearance']>0);
assert.throws(()=>MB.alternate(mechanical,source,7),/Invalid/);assert.throws(()=>MB.alternate(mechanical,source,3),/Invalid/);assert.throws(()=>MB.alternate(mechanical,{...source},5),/Invalid/);
const trial=MB.alternate(mechanical,source,5);assert(trial);const alt=trial.candidates[0],exact=ME.exportStudy(trial,alt.id);
assert(exact.validation.ok&&exact.placements.length===alt.mountedPlacements.length);
assert.deepEqual(alt.config,{...source.config,width:5,kind:'stacked',bridgeSign:0});assert.strictEqual(alt.pkg,source.pkg);assert.equal(alt.summary.installedWheels,4);
assert.deepEqual(exact.mounts.map(m=>m.centre),source.summary.mounts.map(m=>m.centre));
const result=MB.generate(mechanical,console.log);
assert.equal(JSON.stringify(mechanical.candidates),snapshot);
assert.equal(result.frameTrials.length,1);assert.equal(result.frameTrials[0].status,'nominal-reframed-motion-body');
assert(result.candidates.length>=1&&result.candidates.length<=2,JSON.stringify(result.frameTrials));
const d=result.candidates.find(c=>c.design.id==='motion-body-front-engine-reframed-5').design,m=d.motionEvidence;
assert.equal(d.id,'motion-body-front-engine-reframed-5');assert(B.verifyRoundTrip(d.placements).unchanged);
assert.deepEqual(m.frameReplan,alt.frameReplan);assert(m.frameReplan.originalWheelTargetsRetained&&m.frameReplan.originalPackageRetained&&m.frameReplan.originalBaysNotReduced&&!m.frameReplan.physicalFitCertified);
assert(m.addedModules>0&&m.hullAfter>m.hullBefore&&m.after.front.minDegrees<=-8&&m.after.front.maxDegrees>=8);
for(const side of Object.values(m.after.rear.sides))assert(side.bumpStuds>=.25&&side.droopStuds<=-.25);
assert(!m.physicalFitCertified&&!m.independentCADAccepted);
const preserved=MB.replan(mechanical,result);assert.deepEqual(preserved.candidates,result.candidates);assert.equal(preserved.frameTrials.length,0);
if(process.argv[2]){
 const F=require('./scripts/cad-fixed-frame.cjs'),{syntheticPrepared}=require('./scripts/cad-feedback-benchmark.cjs');
 const dir=process.argv[2];fs.mkdirSync(dir,{recursive:true});const reference=F.pack(syntheticPrepared(pack.target));
 fs.writeFileSync(path.join(dir,'motion.json'),JSON.stringify({reference,designs:result.candidates.map(c=>c.design)}));for(const c of result.candidates)fs.writeFileSync(path.join(dir,c.design.id+'.json'),JSON.stringify(c.design));
}
console.log('PASS protected motion chassis replan: original 7L withheld → exact 5L and',m.parts,'parts, steering',m.after.front.minDegrees,m.after.front.maxDegrees,'rear travel',m.after.rear.sides.left.droopStuds,m.after.rear.sides.left.bumpStuds,'hull',m.hullBefore,'→',m.hullAfter);
