'use strict';
/* Original four-photo interior and combined mechanical candidate. Verify geometry and exact
 * provisional inventory independently. Not a loaded/simultaneous fit test. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),B=require('../cad-bridge'),C=require('../connections'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),Access=require('../car-candidate-access'),Native=require('../cad-native-parts'),F=require('./cad-fixed-frame.cjs'),Private=require('./cad-private-request.cjs'),W=require('./leocad-worker.cjs'),Archive=require('./cad-differential-source.cjs'),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p)),root=P.resolve(__dirname,'..');
const flags={physicalFitCertified:false,releaseEligible:false,heldOutUsedForSelection:false,sourceMatedContactMotionAccepted:false,sourceContinuousMotionAccepted:false,loadedMotionCertified:false,simultaneousMotionCertified:false,runningDriveAccepted:false,differentialMotionAccepted:false};
const expected={
  "roadster-deck": {
    "fixtureHash": "d0d5930b46bc58186d890111594dc6b8cb23ba196374fae623f73fe6fade1035",
    "referenceHash": "167ad5858802cdedc06bcd1bc703c468b8c3dbe206c0158b1731a3f82c91bc06",
    "hashes": [
      "2dbf70ef02a84f96321173aaf2b60eeaed0ef09dce8df8a5a8ee76c1d39152b5",
      "ab930912f37a5d5bede3fe874a24e6236405338f9f7a5b79d6f9d5c8a547fb19",
      "dafec197601693065512e73abdf5faf874c63fa9c675b9a8d4ae43e69bab0bec"
    ],
    "parts": [
      389,
      854,
      857
    ],
    "models": 46,
    "chapters": 37,
    "scores": [
      [
        60.5,
        48.51,
        60.5,
        61.73
      ],
      [
        73.74,
        77.81,
        73.74,
        86.84
      ],
      [
        73.74,
        77.81,
        73.74,
        86.94
      ]
    ]
  },
  "pickup-combined": {
    "fixtureHash": "7d4cd415b70fb2daed1acc56367a217f0b0b0be8554834f7fc72448a65b8d227",
    "referenceHash": "b3656aa4f351925e5b8fbd4fdbf518dce3a13f0fde709c120ef458c45419e4e6",
    "hashes": [
      "e7f9d8a0610f7496fe4417a23181a5854368b1a2f11c0a2be62534fb98dc27f5",
      "5a51a8b9dce55b627992644485bc034970aa782770eeedab0eee3c51074c27f2",
      "6ba2eb5b3269fa8957443f15bde8ba6b7758898cafc45309cbd267fa49fa5be3"
    ],
    "parts": [
      457,
      884,
      883
    ],
    "models": 53,
    "chapters": 40,
    "scores": [
      [
        51.55,
        51.44,
        51.55,
        54.86
      ],
      [
        64.42,
        67.04,
        64.42,
        74.61
      ],
      [
        64.47,
        67.04,
        64.47,
        74.64
      ]
    ]
  }
};
(async()=>{const [mode,profile,fixture,sourceDir,out]=process.argv.slice(2),e=expected[profile],raw=fs.readFileSync(fixture);A.equal(hash(raw),e.fixtureHash);const p=JSON.parse(z.gunzipSync(raw)),{reference,layouts,ground}=p,prepared=F.unpack(reference);A.equal(p.schema,'original-fixed-mechanics-cad-v1');A.equal(p.profile,profile);A.equal(hash(JSON.stringify(reference)),e.referenceHash);A.equal(p.chapters,e.chapters);A.equal(p.residual,0);A.equal(ground,-.1);A.deepEqual(layouts.map(q=>q.length),e.parts);A.deepEqual(layouts.map(q=>hash(JSON.stringify(q))),e.hashes);A.equal(layouts.length,3);
 const models=[...new Set(layouts.flatMap(q=>B.exportModel(q).records.map(x=>x.modelId)))].sort();A.deepEqual(models,p.models);A.equal(models.length,e.models);
 if(mode==='prepare'){const m=read(P.join(root,'scripts/ldraw-matched.json'));A.equal(m.release,Native.release);fs.writeFileSync(sourceDir,JSON.stringify({release:m.release,archive_sha256:m.archive_sha256,models}));return;}
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.join(root,n))));A.equal(mesh.size,105);const source=layouts.map(q=>{const raster=R.createRasters(prepared,mesh,ground).raster(q);A(raster.every(v=>!v.clipped));A(C.validateAssembly(q).ok&&B.audit(q).complete&&B.verifyRoundTrip(q).unchanged);return {parts:q.length,hash:hash(JSON.stringify(q)),views:prepared.frames.flatMap((f,i)=>prepared.registered[i]?[{id:f.pose.id,score:N.compare(prepared.registered[i].mask,raster[i].mask,f.rect).metrics.iouPercent}]:[])}});
 A.deepEqual(source,p.expected);A.deepEqual(source.map(s=>s.views.map(v=>v.score)),e.scores);const candidate=layouts[2];fs.mkdirSync(out,{recursive:true});
 if(mode==='source'){for(const id of models){const exact=await Assets.check(id,Archive.bundle(sourceDir,id));A.deepEqual(exact.faces,mesh.get(id).faces);}const access=await Access.review({id:'original-fixed-mechanism-'+profile,placements:candidate},console.log);A(access.report.status===Access.complete&&access.report.stats.residualParts===0&&access.report.stats.removedParts===candidate.length&&access.report.chapters.length===e.chapters&&access.chaptersLdr);A.equal(hash(JSON.stringify(access.placements)),e.hashes[2]);A.deepEqual(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory);A.deepEqual(B.parseLdr(B.exportModel(candidate).ldr).inventory,access.report.nativeInventory);fs.writeFileSync(P.join(out,'chapters.ldr'),access.chaptersLdr);fs.writeFileSync(P.join(out,'access.json'),JSON.stringify(access.report));const report={profile,fixtureHash:e.fixtureHash,candidateHash:e.hashes[2],source,models:models.length,sourceTriangleParity:true,chapters:e.chapters,residual:0,chapterInventoryHash:hash(JSON.stringify(access.report.nativeInventory)),independentCADAccepted:false,...flags};fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('FIXED_MECHANISM_EXACT_SOURCE '+JSON.stringify(report));return;}
 A.equal(mode,'external');const gate=read(P.join(sourceDir,'report.json'));A.equal(gate.fixtureHash,e.fixtureHash);A.equal(gate.candidateHash,e.hashes[2]);A(gate.sourceTriangleParity&&gate.chapters===e.chapters&&gate.residual===0&&!gate.physicalFitCertified);A.deepEqual(gate.source,source);const inv=B.parseLdr(fs.readFileSync(P.join(sourceDir,'chapters.ldr'),'utf8')).inventory;A.equal(hash(JSON.stringify(inv)),gate.chapterInventoryHash);A.deepEqual(inv,B.parseLdr(B.exportModel(candidate).ldr).inventory);
 const results=[];for(const [i,id] of ['original','prior','candidate'].entries()){const placements=layouts[i],dir=P.join(out,id);fs.mkdirSync(dir,{recursive:true});const d={id:profile+'-'+id,frontEnd:reference.frontEnd,ground,placements,physicalFitCertified:false};const req={schema:'technic-private-cad-request-v1',reference,design:d,nominal:Private.nominal(reference,d),independentCADAccepted:false,physicalFitCertified:false};A(Private.validate(req).staticReport.ok);fs.writeFileSync(P.join(dir,'design.json'),JSON.stringify(d));const v=W.run(P.join(dir,'design.json'),P.join(dir,'cad'));A.equal(v.status,'external-cad-evidence-verified');A.equal(v.artifactEvidence.geometry.matchedPieces,placements.length);A.equal(v.artifactEvidence.images.length,9);const ext=Private.reviewVerifiedArtifacts(req,P.join(dir,'cad'));A(ext.externalCADArtifactsVerified&&ext.comparison.actual.valid&&!ext.physicalFitCertified);const views=ext.comparison.diagnostics.filter(v=>v.reference).map(v=>{const local=source[i].views.find(s=>s.id===v.id).score;A(Math.abs(local-v.reference.iouPercent)<=.3);return {id:v.id,source:local,independent:v.reference.iouPercent};});A.equal(views.length,4);const s={id,parts:placements.length,hash:e.hashes[i],views,weightedCAD:ext.comparison.actual.weightedIoUPercent,externalCAD:v.status,nineViews:true,physicalFitCertified:false};results.push(s);console.log('FIXED_MECHANISM_INDEPENDENT_CAD '+JSON.stringify(s));}
 for(const a of results.slice(0,2)){const b=results[2];A(b.views.every(v=>v.independent+.03>=a.views.find(w=>w.id===v.id).independent));A(b.weightedCAD+.03>=a.weightedCAD);}
 const report={profile,results,referenceHash:e.referenceHash,chapters:e.chapters,residual:0,sourceTriangleParity:true,externalCADArtifactsVerified:true,independentCADNonRegression:true,...flags};fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('FIXED_MECHANISM_EXTERNAL_REPORT '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
