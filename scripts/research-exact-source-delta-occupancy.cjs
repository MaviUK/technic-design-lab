'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),R=require('../cad-native-raster'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256'),root=P.resolve(__dirname,'..'),flags={physicalFitCertified:false,releaseEligible:false,sourceParityOnly:true};
const hash=x=>H.hash(JSON.stringify(x));
const expected={notchback:{parts:477,source:'0bef4af8fd48825dd9e4e636eca6395bb9c54c47319943a2cfaf91c1998533f8',parent:'3c7964f0af05e46ff1c4398b6cdc81d31abc5a876d6fcb3376402cf42d370ca6'},minivan:{parts:421,source:'fc0d55b182ed9f1c13a2eac875e198f09fd1579cea7044739c1786f432116887',parent:'6949f9a8c5e647934631c5fb5f750c3e2ac120d3a307111b76334b1ca92d8b6b'}};
const equal=(a,b)=>{A.equal(a.length,b.length);for(let i=0;i<a.length;i++){A.equal(a[i].clipped,b[i].clipped);A.deepEqual(a[i].mask,b[i].mask);}};
(async()=>{const [name,dir,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(P.join(dir,'frozen-job.json'))),identity=JSON.parse(fs.readFileSync(P.join(dir,'frozen-identity.json'))),l=job.incumbent,e=expected[name];A(e);A.equal(identity.name,name);A.equal(identity.sourceHash,e.source);A.equal(hash({target:job.target,source:job.source}),e.source,'Source identity changed');A.equal(hash(l.placements),e.parent);A.equal(l.placements.length,e.parts);
 const mesh=await Assets.load(async p=>new Response(fs.readFileSync(P.join(root,p)))),prep=N.prepare(job.target,job.source),ground=l.mount.groundPlaneStuds,frames=prep.frames.filter((f,i)=>!f.pose.oblique&&prep.registered[i]&&!prep.registered[i].clipped&&prep.registered[i].mask.some(Boolean));A.equal(frames.length,4);const fixed={frames},raw=l.placements;
 const recordIndex=B.createRecordIndex(raw);A.deepEqual(recordIndex.base(),B.exportModel(raw).records);
 const full=R.createRasters(fixed,mesh,ground),accelerated=R.createRasters(fixed,mesh,ground),index=accelerated.createDelta(raw),scoreFull=Exact.create(prep,mesh,ground),scoreFast=Exact.create(prep,mesh,ground,{deltaSource:true});
 equal(index.base(),full.raster(raw));A.deepEqual(scoreFast.score(l),scoreFull.score(l));const probes=[],local=[],pins=raw.filter(p=>p.part==='2780'&&p.position.every(Number.isFinite));A(pins.length>=4);
 function probe(label,p,isLocal=true){B.exportModel(p);const v={label,placements:p};probes.push(v);if(isLocal)local.push(v);}
 for(let i=0;i<20;i++){const at=(i*97)%raw.length,p=raw[at],copy=raw.slice();copy.splice(at,1);probe('delete:'+p.id,copy);
  const pin=pins[i%pins.length],moved=raw.map(q=>q.id===pin.id?{...q,position:q.position.map((x,j)=>x+(j===i%3?1:0))}:q);probe('move:'+pin.id+':'+i,moved);
  if(i%4===0)probe('duplicate-pose:'+p.id,raw.concat({...p,id:'delta-probe-'+i}));
 }
 probe('reordered',raw.slice().reverse());
 probe('rename',raw.map((p,i)=>i===0?{...p,id:'delta-probe-rename'}:p));
 const clip1={...pins[0],position:pins[0].position.map((x,j)=>x+(j===0?120:0))},clip2={...clip1,id:'delta-extra-clip'};
 probe('one-clipping-source',raw.map(p=>p.id===clip1.id?clip1:p));
 probe('two-clipping-sources',raw.map(p=>p.id===clip1.id?clip1:p).concat(clip2));
 const cl=[...raw,clip2];probe('new-clipped-only',cl);probe('large-fallback',raw.slice(0,Math.max(1,Math.floor(raw.length/3))),false);
 for(const p of probes){A.deepEqual(recordIndex.records(p.placements),B.exportModel(p.placements).records,'Native record identity '+p.label);const n={...l,placements:p.placements};equal(index.raster(p.placements),full.raster(p.placements));A.deepEqual(scoreFast.score(n),scoreFull.score(n),'Source score parity '+p.label);A.deepEqual(scoreFast.compare(l,n),scoreFull.compare(l,n),'Source guard parity '+p.label);}
 // Independent clipped-pixel tests verify restoration of the isolated baseline.
 equal(index.base(),full.raster(raw));A.equal(index.stats().underflows,0);
 A.throws(()=>index.raster([raw[0],raw[0]]));A.throws(()=>full.raster([raw[0],raw[0]]));
 for(const p of [{...pins[0],part:'not-a-stock-part'},{...pins[0],colour_key:'invented-stock-colour'},{...pins[0],position:[.123,.234,.345]},{...pins[0],axis:[1,1,0]},{...pins[0],sourceAxialWheelResearch:true},{...pins[0],sourceObliquePanelResearch:true}]){
   const invalid=raw.map(q=>q.id===p.id?p:q);A.throws(()=>recordIndex.records(invalid));A.throws(()=>B.exportModel(invalid));A.throws(()=>index.raster(invalid));A.throws(()=>full.raster(invalid));
 }
 const mutable=raw.map(p=>({...p,position:p.position.slice(),...(p.axis?{axis:p.axis.slice()}:{}),...(p.along?{along:p.along.slice()}:{})})),mutableIndex=B.createRecordIndex(mutable),mutPin=mutable.find(p=>p.id===pins[0].id);mutPin.position[0]+=1;A.deepEqual(mutableIndex.records(mutable),B.exportModel(mutable).records,'Deep mutable pose invalidation');

 const sameArray=raw.slice(),mut={...l,placements:sameArray};A.deepEqual(scoreFast.score(mut),scoreFull.score(mut));sameArray.pop();A.deepEqual(scoreFast.score(mut),scoreFull.score(mut),'Mutated placement identity cache parity');
 const rounds=[],before=index.stats();for(let i=0;i<3;i++){let t=performance.now();for(const p of local)index.raster(p.placements);let delta=performance.now()-t;t=performance.now();for(const p of local)full.raster(p.placements);let legacy=performance.now()-t;rounds.push({deltaMs:delta,legacyMs:legacy,speedup:legacy/delta});}
 const after=index.stats(),estimatedFullApplications=3*local.reduce((n,p)=>n+p.placements.length,0),actualDeltaApplications=after.partMaskApplications-before.partMaskApplications;A(actualDeltaApplications<estimatedFullApplications/4,'Local source delta work not reduced');A.equal(after.underflows,0);
 const report={name,originalParts:raw.length,sourceHash:e.source,placementHash:e.parent,probes:probes.length,local:local.length,frames:frames.length,exactMaskPixelAndClipParity:true,exactSourceScoreAndGuardParity:true,exactNativeRecordParity:true,invalidMappingParity:true,deepMutablePoseParity:true,duplicateRejected:true,mutationCacheParity:true,rounds,estimatedFullApplications,actualDeltaApplications,deltaStats:after,legacyStats:full.stats(),acceleratedStats:accelerated.stats(),...flags,scope:'All probes are diagnostic pose/part edits of checked original reference geometry, not proposed connected vehicles or physical models. No release or build-quality claim.'};fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report,null,2));console.log('EXACT_SOURCE_DELTA_PARITY '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
