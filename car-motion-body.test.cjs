const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),fixture=require('./car-mechanical-fixture.cjs'),ME=require('./car-mechanical-integration'),MB=require('./car-motion-body'),C=require('./connections'),B=require('./cad-bridge'),M=require('./editor-model');
const shards=require('./scripts/cad-package-portfolio.cjs');assert.deepEqual(shards.selectedTypes(),['coupe','pickup','estate']);for(const type of shards.types)assert.deepEqual(shards.selectedTypes(type),[type]);assert.throws(()=>shards.selectedTypes('unknown'),/Unknown/);
const {plan,pack}=fixture({type:'van'}),study=MB.prepare(ME.generate(pack,plan)),before=JSON.stringify(study.candidates),result=MB.generateFromStudy(study,console.log);
assert.equal(JSON.stringify(study.candidates),before,'Parent candidates unchanged.');
assert.equal(result.physicalFitCertified,false);
assert(result.candidates.length>0&&result.candidates.length<=MB.policy.maxLanes,JSON.stringify(result.diagnostics));
for(const row of result.candidates){
 const d=row.design,m=d.motionEvidence,ctx=MB.context(study,d.motionParentId),r=MB.verifyDesign(ctx,d);
 assert.deepEqual(r.evidence,m);assert.deepEqual(r.bom,M.bom(d.placements));assert(B.verifyRoundTrip(d.placements).unchanged);
 assert.deepEqual(d.placements.slice(0,m.baseParts),ctx.original.placements);assert(m.parts>m.baseParts&&m.addedModules>0&&m.hullAfter>m.hullBefore);
 assert(m.after.front.minDegrees<=m.before.front.minDegrees+1e-7&&m.after.front.maxDegrees>=m.before.front.maxDegrees-1e-7);
 for(const g of Object.keys(m.before.rear.sides)){const a=m.after.rear.sides[g],b=m.before.rear.sides[g];assert(a.minDegrees<=b.minDegrees+1e-7&&a.maxDegrees>=b.maxDegrees-1e-7);assert(a.bumpStuds>=b.bumpStuds-1e-7&&a.droopStuds<=b.droopStuds+1e-7);}
 const moving=new Set(ctx.base.metricExcludedIds);for(const p of d.placements.slice(m.baseParts).map(C.place))assert((p.rod?[{box:p.rod.box}]:p.cells).every(c=>!ctx.swept.some(w=>C.cellOverlap(c,w))));
 assert(d.bodyModules.every(mod=>mod.expected.every(e=>!moving.has(e.host))));
 assert(m.continuousSeparation.ok&&!m.independentCADAccepted&&!m.physicalFitCertified);
 assert.throws(()=>MB.verifyDesign(ctx,{...d,motionEvidence:{...m,sweptCells:m.sweptCells+1}}),/evidence changed/);
 const altered=JSON.parse(JSON.stringify(d));altered.placements[0].position[0]+=1;assert.throws(()=>MB.verifyDesign(ctx,altered));
 console.log('Motion body',d.id,m.baseParts,'→',m.parts,'parts;',m.addedModules,'added modules;',m.before.front.minDegrees,m.before.front.maxDegrees,'steering;',m.hullBefore,'→',m.hullAfter,'hull;',m.sweptCells,'swept cells');
}
if(process.argv[2]){
 const F=require('./scripts/cad-fixed-frame.cjs'),{syntheticPrepared}=require('./scripts/cad-feedback-benchmark.cjs');
 const root=process.argv[2];fs.mkdirSync(root,{recursive:true});const reference=F.pack(syntheticPrepared(pack.target));
 fs.writeFileSync(path.join(root,'motion.json'),JSON.stringify({reference,designs:result.candidates.map(c=>c.design)}));
 for(const c of result.candidates)fs.writeFileSync(path.join(root,c.design.id+'.json'),JSON.stringify(c.design));
}
console.log('PASS actual mapped protected motion body: immutable original base and joints, full motion re-audit, independent front and rear sweep clearance, exact module identity and native round trip.');
