'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),R=require('../cad-native-raster'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256'),root=P.resolve(__dirname,'..'),flags={physicalFitCertified:false,releaseEligible:false,sourceParityOnly:true};
const hash=x=>H.hash(JSON.stringify(x));
const expected={notchback:{parts:477,source:'0bef4af8fd48825dd9e4e636eca6395bb9c54c47319943a2cfaf91c1998533f8',parent:'3c7964f0af05e46ff1c4398b6cdc81d31abc5a876d6fcb3376402cf42d370ca6'},minivan:{parts:421,source:'fc0d55b182ed9f1c13a2eac875e198f09fd1579cea7044739c1786f432116887',parent:'6949f9a8c5e647934631c5fb5f750c3e2ac120d3a307111b76334b1ca92d8b6b'}};
const Stock=require('../car-selected-native-stock-contour'),frozen643Hash='5c9d1382ed50b9922a87de665242e6762716bea1362e1b832bd9580859537cbc';
(async()=>{
 const [name,dir,out,qualified]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(P.join(dir,'frozen-job.json'))),identity=JSON.parse(fs.readFileSync(P.join(dir,'frozen-identity.json'))),e=expected[name],original=job.incumbent;
 A(e);A.equal(identity.name,name);A.equal(identity.sourceHash,e.source);A.equal(hash({target:job.target,source:job.source}),e.source);A.equal(hash(original.placements),e.parent);A.equal(original.placements.length,e.parts);
 const l=qualified?JSON.parse(fs.readFileSync(P.join(qualified,'candidate.json'))):original;
 if(qualified){const report=JSON.parse(fs.readFileSync(P.join(qualified,'report.json')));A.equal(name,'minivan');A.equal(l.placements.length,643);A.equal(hash(l.placements),frozen643Hash);A.equal(report.placementHash,frozen643Hash);A.equal(report.accepted,true);A.equal(report.independentCADAccepted,true);A.equal(report.physicalFitCertified,false);}
 const mesh=await Assets.load(async p=>new Response(fs.readFileSync(P.join(root,p)))),prep=N.prepare(job.target,job.source),ground=l.mount.groundPlaneStuds,frames=prep.frames.filter((f,i)=>!f.pose.oblique&&prep.registered[i]&&!prep.registered[i].clipped&&prep.registered[i].mask.some(Boolean));A.equal(frames.length,4);
 const prior=C.validateAssembly(l.placements);A(prior.ok);const old=Exact.create(prep,mesh,ground),fast=Exact.create(prep,mesh,ground,{sparseRank:true}),combined=Exact.create(prep,mesh,ground,{deltaSource:true,sparseRank:true});
 A.deepEqual(old.score(l),fast.score(l));A.deepEqual(old.score(l),combined.score(l));
 // Actual stock-seat proposals, plus overlapping, clipped and deliberately
 // invalid diagnostic additions to test exact rank, not model acceptance.
 let groups=Stock.groups(l,0),portfolio='fully-seated-native-stock',initialStockGroups=groups.length;
 if(!groups.length){portfolio='expanded-native-pin-carriers';groups=require('../car-expanded-native-portfolio').proposals(l,'sparse-rank-expanded').groups;}
 if(!groups.length){portfolio='cross-span-native-carriers';groups=require('../car-cross-span-deck').proposals(l,'sparse-rank-deck').groups;}
 const stride=Math.max(1,Math.ceil(groups.length/160)),probes=groups.filter((_,i)=>i%stride===0).map(g=>({name:(g.part??portfolio)+':'+g.added[0].id,added:g.added,stock:true,benchmark:true}));
 const p=l.placements.find(x=>x.part==='2780');A(p);
 // Bare frame reference can have no eligible stock-seat groups yet.
 // Diagnostic native pose probes are explicitly not claimed as viable panels.
 if(!probes.length){portfolio='diagnostic-native-poses-only';const pins=l.placements.filter(x=>x.part==='2780');A(pins.length);for(let i=0;i<100;i++){const q=pins[i%pins.length];probes.push({name:'diagnostic-native-pose-'+i,added:[{...q,id:'rank-bare-probe-'+i,position:q.position.map((x,j)=>x+(j===i%3?1+Math.floor(i/pins.length):0))}],stock:false,benchmark:true});}}
 const copy=(row,id,dx=0)=>({...row,id,position:row.position.map((n,j)=>n+(j===0?dx:0))}),near=copy(p,'rank-probe-pin-near',1),samePose=copy(near,'rank-probe-pin-near-twin'),clip=copy(p,'rank-probe-clip',120);
 probes.push({name:'retained pose',added:[copy(p,'rank-probe-existing-pose')]},{name:'overlapping added poses',added:[near,samePose]},{name:'single clipping',added:[clip]},{name:'two clipping geometry',added:[clip,copy(clip,'rank-probe-clip-2')]},{name:'clipping plus valid addition',added:[near,clip]});
 const run=(engine,rows)=>rows.map(q=>engine.rankAdditions(l,q.added));let t=performance.now(),legacy=run(old,probes),coldLegacy=performance.now()-t;t=performance.now();const sparse=run(fast,probes),coldSparse=performance.now()-t;
 A.deepEqual(sparse,legacy);A.deepEqual(run(combined,probes),legacy,'Sparse additive and indexed full cache composition');
 const controls=probes.filter((q,i)=>!q.benchmark||i%17===0);
 for(const q of controls){const a=old.rankAdditions(l,q.added),whole={...l,placements:l.placements.concat(q.added)};A.deepEqual(a.after,old.score(whole).views);A.deepEqual(fast.rankAdditions(l,q.added),a);}
 for(const bad of [[{...near,part:'invalid-stock'}],[{...near,colour_key:'invalid-stock-colour'}],[{...near,axis:[1,1,0]}],[near,near],[]]){A.throws(()=>old.rankAdditions(l,bad));A.throws(()=>fast.rankAdditions(l,bad));}
 let changed=copy(p,'rank-probe-mutated',1);A.deepEqual(old.rankAdditions(l,[changed]),fast.rankAdditions(l,[changed]));changed.position[0]+=1;A.deepEqual(old.rankAdditions(l,[changed]),fast.rankAdditions(l,[changed]));
 const clipParent={...l,placements:l.placements.concat(clip)};A.deepEqual(old.rankAdditions(clipParent,[near]),fast.rankAdditions(clipParent,[near]));
 const short=prep.registered.findIndex((r,i)=>r&&!r.clipped&&!prep.frames[i].pose.oblique),preShort={...prep,registered:prep.registered.map((r,i)=>i===short?{...r,mask:r.mask.slice(0,r.mask.length-1)}:r)};
 const oldShort=Exact.create(preShort,mesh,ground),fastShort=Exact.create(preShort,mesh,ground,{sparseRank:true});A.deepEqual(oldShort.rankAdditions(l,[near]),fastShort.rankAdditions(l,[near]));A.equal(fastShort.stats().sparseRank,null);
 A.deepEqual(old.score(l),fast.score(l));const rounds=[],before=fast.stats().sparseRank,stock=probes.filter(q=>q.benchmark);for(let i=0;i<3;i++){
  let a,b,legacyMs,sparseMs;
  if(i%2){t=performance.now();b=run(fast,stock);sparseMs=performance.now()-t;t=performance.now();a=run(old,stock);legacyMs=performance.now()-t;}
  else{t=performance.now();a=run(old,stock);legacyMs=performance.now()-t;t=performance.now();b=run(fast,stock);sparseMs=performance.now()-t;}
  A.deepEqual(a,b);rounds.push({legacyMs,sparseMs,speedup:legacyMs/sparseMs});
 }
 const after=fast.stats().sparseRank,visited=after.visitedPixels-before.visitedPixels,legacyLower=3*stock.length*frames.length*N.WIDTH*N.HEIGHT;A.equal(after.calls-before.calls,3*stock.length);A(visited<legacyLower,'Sparse ranking did not reduce full-mask scan work on actual local candidates');
 const report={name,parts:l.placements.length,sourceHash:e.source,placementHash:hash(l.placements),groups:groups.length,initialStockGroups,portfolio,benchmarkedStock:stock.filter(q=>q.stock).length,benchmarkedProbes:stock.length,controls:controls.length,invalidControls:5,allRankAndGuardParity:true,fullUnionOracleParity:true,indexedCompositionParity:true,clippedParity:true,mutationParity:true,malformedFallbackParity:true,cold:{legacyMs:coldLegacy,sparseMs:coldSparse,speedup:coldLegacy/coldSparse},rounds,visited,legacyLower,scanReduction:legacyLower/Math.max(1,visited),sparseStats:after,legacyStats:old.stats(),...flags,scope:'Exact native additive candidate-ranking performance only; neither model selection nor physical construction accepted.'};fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report,null,2));console.log('SPARSE_ADDITIVE_RANK_PARITY '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
