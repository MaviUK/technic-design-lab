'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),A=require('node:assert/strict'),
 S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),K=require('../car-differential-kinematics'),P=require('../car-differential-source-profile'),Old=require('../car-differential-internal-motion-profile'),Q=require('../cad-exact-triangle-source-contact');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),dir=path.join(__dirname,'../cad-native-bundles'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'differential-manifest.json'))),bytes=fs.readFileSync(path.join(dir,manifest.file));
A.equal(bytes.length,manifest.compressedBytes);A.equal(hash(bytes),manifest.sha256);const bundles=JSON.parse(z.gunzipSync(bytes)),b=bundles['6589'],source=P.parts['6589'],mesh=L.parse(b);
A.equal(hash(b.files[b.root]),source.rootSha256);A.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),source.bundleSha256);A.equal(mesh.faces.length/12,source.triangles);
const pairs=K.planetIds.flatMap(p=>['side-negative','side-positive'].map(s=>[s,p])),ids=[...new Set(pairs.flat())],statuses=['strict-exact-separation','exact-support-touch','coplanar-unresolved','both-plane-straddling-unresolved','other-unresolved','degenerate-unresolved'],
 empty=()=>Object.fromEntries(statuses.map(s=>[s,0])),totals=Object.fromEntries(pairs.map(p=>[p.join('/'),{pair:p,raw:0,oldIntersectionPoses:0,unresolvedPoses:0,classification:empty(),first:{}}])),poses=[];
const bbox=(a,b)=>a.min.reduce((n,x,i)=>n+Math.max(0,x-b.max[i],b.min[i]-a.max[i])**2,0);
for(let angle=0;angle<360;angle+=2.5){
 const records=Object.fromEntries(K.records({negativeOutputDeg:angle,positiveOutputDeg:-angle}).filter(r=>ids.includes(r.id)).map(r=>[r.id,r])),
  tris=Object.fromEntries(ids.map(id=>[id,S.triangles(mesh,records[id])])),indexes=Object.fromEntries(ids.map(id=>[id,M.index(tris[id])])),
  lookup=Object.fromEntries(ids.map(id=>[id,new Map(tris[id].map((t,i)=>[t,i]))])),exact=Object.fromEntries(ids.map(id=>[id,Q.fromRecord(records[id],mesh)]));
 const row={angle,raw:0,classification:empty(),pairs:[]};
 for(const [a,b] of pairs){
  const summary=totals[a+'/'+b],pair={pair:[a,b],raw:0,classification:empty()};
  for(const bt of indexes[b].triangles)for(const at of indexes[a].query(bt,1.5)){
   if(bbox(at,bt)>1e-8||!M.intersects(at,bt))continue;
   const ai=lookup[a].get(at.v),bi=lookup[b].get(bt.v);A(Number.isInteger(ai)&&Number.isInteger(bi));const result=Q.classify(exact[a](ai),exact[b](bi));
   A(statuses.includes(result.status));pair.raw++;pair.classification[result.status]++;
   summary.first[result.status]??={angle,sourceTriangleIndices:[ai,bi],result,records:[records[a],records[b]]};
  }
  // Keep the historical counts, independently comparing every pose and pair
  // to the unmodified tolerant algorithm.
  const old=M.examine(indexes[a],tris[b],{gap:1.5});A.equal(pair.raw,old.intersectingPairs);A.notEqual(old.nearWitnessLdu,null);
  summary.raw+=pair.raw;summary.oldIntersectionPoses+=Number(pair.raw>0);summary.unresolvedPoses+=Number(pair.raw>pair.classification['strict-exact-separation']+pair.classification['exact-support-touch']);
  row.raw+=pair.raw;for(const s of statuses){summary.classification[s]+=pair.classification[s];row.classification[s]+=pair.classification[s];}
  if(pair.raw)row.pairs.push(pair);
 }
 poses.push(row);
}
for(const s of Object.values(totals)){const old=Old.fullCycle.pairs.find(p=>p.pair.join('/')===s.pair.join('/'));A(old);A.equal(s.raw,old.intersectingTrianglePairs);A.equal(s.oldIntersectionPoses,old.intersectingSamples);A.equal(old.missingWitnessSamples,0);A.equal(s.raw,Object.values(s.classification).reduce((n,x)=>n+x,0));}
const hit=poses.filter(p=>p.raw).length;A.equal(hit,Old.fullCycle.failedToothPoses);A.equal(poses.length,144);
const classification=empty();for(const p of poses)for(const s of statuses)classification[s]+=p.classification[s];
const report={schema:'technic-exact-finite-differential-tooth-contact-diagnostic-v1',source:{root:b.root,rootSha256:source.rootSha256,bundleSha256:source.bundleSha256,triangles:source.triangles,archiveSha256:manifest.sha256},poseCount:poses.length,toothPairSamples:poses.length*pairs.length,originalFailedPoses:hit,originalTriangleIntersectionPairs:poses.reduce((n,p)=>n+p.raw,0),classification,posesWithUnresolved:poses.filter(p=>p.raw>p.classification['strict-exact-separation']+p.classification['exact-support-touch']).length,pairs:Object.values(totals),poses,sourceInternalMotionAccepted:false,continuousMeshAccepted:false,differentialDriveVerified:false,physicalFitCertified:false,scope:'Exact dyadic SAT on stored binary64 flattened source vertices and rounded sampled transforms, confined to historical tolerant-positive triangle pairs. Exact separated and support-touch triangle pairs remain reported as raw positives. No exhaustive exact negative check, solid containment, continuous motion, manufactured clearance or acceptance claim.'};
const out=process.argv[2];A(out);fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'exact-tooth-contact-study.json'),JSON.stringify(report,null,2)+'\n');console.log('EXACT_CONTACT_DIAGNOSTIC '+JSON.stringify({...report,poses:undefined,pairs:report.pairs.map(({first,...r})=>r)}));
