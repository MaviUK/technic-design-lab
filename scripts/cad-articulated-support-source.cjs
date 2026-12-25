// Finite complete-source checks for proposed unsupported bearing and collar stations.
// Any intended round/shaft or keyed collar contact remains visible.
const fs=require('node:fs'),assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),A=require('../car-articulated-support-stations'),R=require('./cad-articulated-route-source.cjs');
const fixtures=[{id:'wide-utility-synthetic',wheelDiameterMm:56,trackStuds:25},{id:'broad-premium-synthetic',wheelDiameterMm:81.6,trackStuds:26}],newPart=id=>/-(?:bearing|collar)$/.test(id);
function classify(a,b,family){
 if(!newPart(a)&&!newPart(b))return R.classify(a,b,family);
 for(const side of ['negative','positive'])for(const end of ['inner','outer']){
   const prefix=side+'-'+end+'-',axle=side+'-'+(end==='inner'?'input':'wheel')+'-axle',ids=[a,b].sort();
   if(ids.includes(axle)&&ids.some(id=>id.startsWith(prefix)&&newPart(id)))return ids.some(id=>id.endsWith('-bearing'))?'proposed-round-bearing-interface':'proposed-keyed-collar-interface';
 }
 return 'new-non-mating';
}
function analyse(d,mesh){
 const parts=d.records.map(p=>{const triangles=S.triangles(mesh(p.modelId),p);return {id:p.id,triangles,bounds:S.bounds(triangles),index:M.index(triangles)};}),counts={},intersections=[],E=2e-6;
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
   const a=parts[i],b=parts[j],kind=classify(a.id,b.id,d.family),q=counts[kind]??={pairs:0,overlappingBoundsPairs:0,intersectingSourcePairs:0,intersectingTrianglePairs:0};q.pairs++;
   if(a.bounds.min.some((n,k)=>n>b.bounds.max[k]+E||b.bounds.min[k]>a.bounds.max[k]+E))continue;
   q.overlappingBoundsPairs++;const hits=M.examine(a.index,b.triangles,{gap:0}).intersectingPairs;
   if(hits){q.intersectingSourcePairs++;q.intersectingTrianglePairs+=hits;intersections.push({pair:[a.id,b.id],kind,trianglePairs:hits});}
 }
 return {pose:d.pose,config:d.report.selected.config.id,route:d.report.selected.selected.id,componentCount:parts.length,allPairs:parts.length*(parts.length-1)/2,counts,intersections,physicalFitCertified:false,retentionAccepted:false,vehicleInstalled:false};
}
function generate(folder){const loaded=new Map(),mesh=id=>{if(!loaded.has(id))loaded.set(id,L.parse(S.bundle(folder,id)));return loaded.get(id);},cases=[];for(const f of fixtures)for(const pose of ['neutral','bump'])cases.push({...f,...analyse(A.diagnostic(f,pose),mesh)});return {schema:'technic-articulated-bearing-station-source-observations-v1',cases,scope:'Four finite source snapshots of unmounted bearing/collar station diagnostics. New non-mating pairs kept distinct from existing route observations, bearing/shaft and collar/shaft contacts. No running, axial-retention or structural acceptance.',physicalFitCertified:false};}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-articulated-support-source-profile'));console.log('Verified four complete bearing station source observations. No physical acceptance.');}else{fs.writeFileSync(mode,'/* Generated finite bearing station source observations. */\n(function(r,f){const p=f();if(typeof module==="object"&&module.exports)module.exports=p;else r.TechnicArticulatedSupportSourceProfile=p;})(typeof globalThis!=="undefined"?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify(p.cases.map(q=>({id:q.id,pose:q.pose,config:q.config,route:q.route,componentCount:q.componentCount,newNonMating:q.counts['new-non-mating'],sourceNonMating:q.counts['non-mating'],newIntersections:q.intersections.filter(x=>x.kind==='new-non-mating'),bearing:q.counts['proposed-round-bearing-interface']})),null,2));}}
module.exports={generate,analyse,classify,fixtures};
