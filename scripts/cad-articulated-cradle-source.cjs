// Source observations on the original stationary keyed cradle. Each intended
// structural mate and face pair is explicitly identified, never excluded by
// broad component type. No contact is promoted to a verified physical mate.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),C=require('../car-articulated-stationary-cradle'),N=require('../cad-native-parts'),R=require('./cad-articulated-support-source.cjs');
const E=2e-6,r=x=>Math.round(x*1e6)/1e6||0,hash=x=>crypto.createHash('sha256').update(x).digest('hex'),pair=(a,b)=>[a,b].sort().join('/'),
 fixtures=[{id:'broad-premium-synthetic',wheelDiameterMm:81.6,trackStuds:26},{id:'extra-wide-utility-synthetic',wheelDiameterMm:56,trackStuds:28}];
function crossing(t,x,y){const [a,b,c]=t,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;if(Math.abs(det)<1e-9)return null;const dx=x-a[0],dy=y-a[1],u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det;return u>=-E&&v>=-E&&u+v<=1+E?a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]):null;}
function rays(){const a=[];for(const x of [-5.6,-3,0,3,5.6])for(const y of [-1.9,0,1.9])a.push([x,y],[y,x]);return [...new Map(a.map(q=>[q.join(','),q])).values()];}
function keyedPorts(folder,mesh){
 return [['6632',[0,40]],['11478',[0,80]]].map(([id,ports])=>{
   const n=N.parts[id],b=S.bundle(folder,n.modelId),rootSha256=hash(b.files[b.root]),bundleSha256=hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))]));assert.equal(rootSha256,n.sourceRootSha256);assert.equal(bundleSha256,n.sourceBundleSha256);
   const t=S.triangles(mesh(n.modelId),{matrix:n.matrix,position:n.offset}),hit=(x,y)=>[...new Set(t.map(q=>crossing(q,x,y)).filter(z=>z!==null).map(r))].sort((a,b)=>a-b),rows=ports.map(x=>{
     const inside=rays().map(q=>hit(x+q[0],q[1])),off=[[-3.5,-3.5],[-3.5,3.5],[3.5,-3.5],[3.5,3.5]].map(q=>hit(x+q[0],q[1]));
     return {centreLdu:[x,0,0],axis:[0,0,1],insideRays:inside.length,clearThroughRays:inside.filter(q=>!q.length).length,offKeyFaceRays:off.filter(q=>q.includes(-5)&&q.includes(5)).length,offKeyHits:off,physicalKeyFitAccepted:false};
   });
   return {id,rootSha256,bundleSha256,ports:rows};
 });
}
function classify(a,b,d){
 const key=pair(a,b),q=d.candidate;
 if(q.mates.some(m=>pair(m.shaft,m.host)===key))return 'proposed-cradle-keyed-interface';
 if(q.facePairs.some(p=>p.join('/')===key))return 'proposed-cradle-plate-face';
 if(q.newParts.includes(a)||q.newParts.includes(b))return 'new-cradle-non-mating';
 return R.classify(a,b,d.family);
}
function analyse(d,mesh){
 const records=d.records.map(p=>{const triangles=S.triangles(mesh(p.modelId),p),bounds=S.bounds(triangles),expected=d.candidate.sourceBounds.rows.find(q=>q.id===p.id)?.sourceBox;
   if(expected)assert(bounds.min.every((v,i)=>v>=expected.min[i]-1e-4&&bounds.max[i]<=expected.max[i]+1e-4),'Source envelope excludes actual '+p.id);
   return {id:p.id,triangles,bounds,index:M.index(triangles)};
 }),counts={},nonMatingIntersections=[],witness={};
 for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++){
   const a=records[i],b=records[j],kind=classify(a.id,b.id,d),q=counts[kind]??={pairs:0,overlappingBoundsPairs:0,intersectingSourcePairs:0,intersectingTrianglePairs:0};q.pairs++;
   if(a.bounds.min.some((n,k)=>n>b.bounds.max[k]+E||b.bounds.min[k]>a.bounds.max[k]+E))continue;
   q.overlappingBoundsPairs++;const n=M.examine(a.index,b.triangles,{gap:0}).intersectingPairs;if(n){q.intersectingSourcePairs++;q.intersectingTrianglePairs+=n;const row={pair:[a.id,b.id],kind,trianglePairs:n};witness[kind]??=row;if(kind.includes('non-mating'))nonMatingIntersections.push(row);}
 }
 return {pose:d.pose,candidate:d.candidate.id,stationRoute:d.candidate.layout.selected.id,componentCount:records.length,allPairs:records.length*(records.length-1)/2,counts,witness,nonMatingIntersections,physicalFitCertified:false,vehicleInstalled:false};
}
function candidates(f){const a=C.assess(f);assert(a.selected);const alt=a.alternatives.find(q=>q.layout.config.id===a.selected.layout.config.id&&q.direction===-a.selected.direction);assert(alt);return [a.selected,alt];}
function generate(folder){
 const loaded=new Map(),mesh=id=>{if(!loaded.has(id))loaded.set(id,L.parse(S.bundle(folder,id)));return loaded.get(id);},ports=keyedPorts(folder,mesh),cases=[];
 for(const f of fixtures)for(const c of candidates(f))for(const pose of ['neutral','bump','droop'])cases.push({...f,...analyse(C.diagnostic(f,pose,c.id),mesh)});
 return {schema:'technic-stationary-cradle-source-observations-v1',ports,cases,scope:'Twelve finite full-source snapshots, both offset directions and three poses at two synthetic tracks. Each intended key and contacting face pair is explicitly classified; observed intersections may represent touching source facets. No continuous source clearance, physical key fit or structural retention accepted.',physicalFitCertified:false};
}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-articulated-cradle-source-profile'));console.log('Verified actual keyed port observations and twelve complete cradle source snapshots. No physical acceptance.');}else{fs.writeFileSync(mode,'/* Generated finite keyed cradle source observations. */\n(function(r,f){const p=f();if(typeof module==="object"&&module.exports)module.exports=p;else r.TechnicArticulatedCradleSourceProfile=p;})(typeof globalThis!=="undefined"?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify({ports:p.ports,cases:p.cases.map(q=>({id:q.id,pose:q.pose,candidate:q.candidate,parts:q.componentCount,newNonMating:q.counts['new-cradle-non-mating'],nonMating:q.nonMatingIntersections,keyed:q.counts['proposed-cradle-keyed-interface'],face:q.counts['proposed-cradle-plate-face']}))},null,2));}}
module.exports={generate,analyse,classify,keyedPorts,candidates,fixtures};
