// Original direct rigid axle: exact neutral source identities and all six
// cardinal translations of each unresolved source record. No mating surface
// exclusions. This checks source triangle contacts, not actual LEGO assembly.
const fs=require('node:fs'),assert=require('node:assert/strict'),D=require('../car-direct-rear-axle'),Scope=require('../car-registered-assembly-scope'),T=require('../cad-source-translation'),Finite=require('./cad-direct-axle-hard-stops.cjs'),G=require('./cad-differential-source.cjs');
const fixture={wheelDiameterMm:56,trackStuds:14},dir=[[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]],E=1e-8,overlap=(a,b)=>a.min.every((x,i)=>x<=b.max[i]+E&&b.min[i]<=a.max[i]+E);
function prepare(folder){
 const q=D.assess(fixture).alternatives[0],relation=Scope.reconcile(q.raw,q.records),ids=[...relation.sourceOnlyIds,...relation.sourceTransformOrColourChangedIds].sort(),mesh=Finite.meshLoader(folder),rs=q.records.map(r=>{const triangles=G.triangles(mesh(r),r);return {...r,triangles,box:G.bounds(triangles)};});assert.equal(rs.length,48);assert.equal(ids.length,12);
 return {rs,relation,ids};
}
function trace(rs,id,d,cache,maxPairTests=T.policy.maxPairTests){
 const moving=rs.find(r=>r.id===id),rest=rs.filter(r=>r.id!==id),axis=d.findIndex(x=>x!==0),sign=d[axis],extreme=sign===1?Math.max(...rest.map(r=>r.box.max[axis])):Math.min(...rest.map(r=>r.box.min[axis])),travel=sign===1?Math.max(1,extreme-moving.box.min[axis]+1):Math.max(1,moving.box.max[axis]-extreme+1),translation=d.map(n=>n*travel),sweep=T.sweptBox(moving.box,translation),blockers=rest.filter(r=>overlap(sweep,r.box));let testedPairs=0,checked=0;
 for(const r of blockers){
  const remaining=maxPairTests-testedPairs;if(remaining<1)return {id,d,translation,status:'budget-withheld',testedPairs,checked,broadphaseRecords:blockers.length};
  if(!cache.has(r.id))cache.set(r.id,T.prepare(r.triangles));
  const p=T.examine(cache.get(r.id),moving.triangles,translation,{maxPairTests:remaining});testedPairs+=p.testedPairs;checked++;
  if(p.status!=='no-continuous-source-surface-contact-observed')return {id,d,translation,status:p.status,blocker:r.id,contact:p.contact,testedPairs,checked,broadphaseRecords:blockers.length};
 }
 return {id,d,translation,status:'no-continuous-source-surface-contact-observed',testedPairs,checked,broadphaseRecords:blockers.length};
}
function run(folder,out){
 const {rs,relation,ids}=prepare(folder),cache=new Map(),traces=[];
 for(const id of ids){const rows=dir.map(d=>trace(rs,id,d,cache));traces.push(...rows);console.log('SOURCE_EXTRACTION '+JSON.stringify({id,rows:rows.map(x=>({d:x.d,status:x.status,blocker:x.blocker,entryT:x.contact?.entryT,tests:x.testedPairs}))}));}
 const q=D.assess(fixture).alternatives[0],mesh=Finite.meshLoader(folder),assets=new Map(q.records.map(r=>[r.modelId,mesh(r)])),E=require('../car-registered-source-extraction'),browser=E.inspect(q.records,ids,assets);
 assert.deepEqual(browser.rows.map(r=>[r.id,r.direction,r.status,r.blocker]),traces.map(r=>[r.id,r.d,r.status,r.blocker??null]),'Browser source extraction and separately transformed pinned source path results differ.');
 const result={browserParity:true,schema:'technic-original-axle-source-translation-study-v1',fixture,relation,poses:traces.length,contactPaths:traces.filter(x=>x.status==='source-surface-contact').length,clearSurfacePaths:traces.filter(x=>x.status==='no-continuous-source-surface-contact-observed').length,budgetWithheldPaths:traces.filter(x=>x.status==='budget-withheld').length,testedPairs:traces.reduce((n,x)=>n+x.testedPairs,0),traces,...T.flags,buildingInstructionsAccepted:false,ordinaryAssemblyAccepted:false};
 assert.equal(result.poses,72);assert.equal(result.contactPaths,72);assert.equal(result.clearSurfacePaths,0);assert.equal(result.budgetWithheldPaths,0);assert.equal(result.poses,result.contactPaths+result.clearSurfacePaths+result.budgetWithheldPaths);if(out)fs.writeFileSync(out,JSON.stringify(result,null,2));console.log('SOURCE_TRANSLATION_SUMMARY '+JSON.stringify({poses:result.poses,contactPaths:result.contactPaths,clearSurfacePaths:result.clearSurfacePaths,budgetWithheldPaths:result.budgetWithheldPaths,testedPairs:result.testedPairs}));return result;
}
if(require.main===module){const [folder,out]=process.argv.slice(2);assert(folder);run(folder,out);}
module.exports={prepare,trace,run};
