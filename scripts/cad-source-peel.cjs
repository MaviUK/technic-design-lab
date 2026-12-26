// Public original axle: complete strict individual cardinal source contact
// core, compared with separately transformed pinned LDraw mesh paths.
const fs=require('node:fs'),assert=require('node:assert/strict'),D=require('../car-direct-rear-axle'),Scope=require('../car-registered-assembly-scope'),P=require('../car-registered-source-peel'),F=require('./cad-direct-axle-hard-stops.cjs'),Trace=require('./cad-source-assembly-translation.cjs');
const fixture={wheelDiameterMm:56,trackStuds:14},dirs=[[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]];
function run(folder,out){
 const q=D.assess(fixture).alternatives[0],relation=Scope.reconcile(q.raw,q.records),ids=[...relation.sourceOnlyIds,...relation.sourceTransformOrColourChangedIds].sort(),mesh=F.meshLoader(folder),assets=new Map(q.records.map(r=>[r.modelId,mesh(r)])),v=P.analyse(q.records,ids,assets);
 assert.equal(v.sourceRecords,48);assert.equal(v.unresolvedRecords,12);assert.equal(v.initiallyRemovable,0);assert.equal(v.removedRecords,0);assert.equal(v.residualContactPaths,288);assert.equal(v.residualWithheldPaths,0);assert(!v.stats.searchLimited);
 const {rs}=Trace.prepare(folder),cache=new Map();for(const p of v.residualPaths){const x=Trace.trace(rs,p.id,dirs[p.directionIndex],cache);assert.equal(p.status,x.status,'Separately transformed source contact classification changed: '+p.id);assert.equal(p.blockerId,x.blocker,'Pinned source first observed contact part changed: '+p.id);}
 const result={...P.summary(v),separateTransformParity:true};if(out)fs.writeFileSync(out,JSON.stringify(result,null,2));console.log('SOURCE_PEEL '+JSON.stringify(result));return result;
}
if(require.main===module){const [folder,out]=process.argv.slice(2);assert(folder);run(folder,out);}module.exports={run};
