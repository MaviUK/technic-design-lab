/* Regression: a silhouette/cue match must not paint horizontal roof plates
 * or crossmembers as window glass. This is nominal orientation, not transparent material. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),M=require('../car-reviewed-role-projection'),Assets=require('../car-browser-native-assets');
(async()=>{const dir=process.argv[2],x=JSON.parse(fs.readFileSync(P.join(dir,'real-source-only-refinement.json'))),annotations=JSON.parse(fs.readFileSync(P.join(dir,'real-role-annotations.json'))),prepared=N.prepare(x.target,x.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=x.original.mount.groundPlaneStuds??0,legacy=M.create(prepared,x.source,annotations,mesh,ground),strict=M.create(prepared,x.source,annotations,mesh,ground,{orientationStrict:true}),rows=[];
 A.notEqual(legacy.fixedHash,strict.fixedHash);
 for(const [name,l] of [['baseline',x.original],['silhouette-only',x.result]]){
  const a=legacy.choose(l),b=strict.choose(l),bad=a.accepted.filter(r=>r.role==='glass'&&!['left','front','rear'].some(v=>strict.orientation(l.placements.find(p=>p.id===r.id),v,'glass')));
  A(bad.length>5);A.throws(()=>strict.score(l,a.roleMap),/Horizontal or non-glazing/);A.throws(()=>strict.compare(a.result,b.result),/Fixed role evidence changed/);A(b.accepted.filter(r=>r.role==='glass').every(r=>['left','front','rear'].some(v=>strict.orientation(l.placements.find(p=>p.id===r.id),v,'glass'))));
  const row={name,parts:l.placements.length,legacyGlassLabels:a.accepted.filter(r=>r.role==='glass').length,withheldOrientationLabels:bad.map(r=>({id:r.id,part:r.part})),strictGlassLabels:b.accepted.filter(r=>r.role==='glass').length,legacyGlassPixels:a.result.views.filter(r=>r.role==='glass').reduce((n,r)=>n+r.matchedPixels,0),strictGlassPixels:b.result.views.filter(r=>r.role==='glass').reduce((n,r)=>n+r.matchedPixels,0),crossModeScoreRejected:true,physicalFitCertified:false};rows.push(row);console.log('STRICT_GLAZING_ORIENTATION '+JSON.stringify(row));
 }
 const supported={part:'3034',id:'probe-vertical',position:[15,15,2.9],axis:[0,-1,0],along:[1,0,0],colour_key:'unspecified'},horizontal={...supported,id:'probe-horizontal',position:[15,15,0],axis:[0,0,1],along:[1,0,0]};
 A(strict.orientation(supported,'left','glass'));A(!strict.orientation(supported,'front','glass'));A(!['left','front','rear'].some(v=>strict.orientation(horizontal,v,'glass')));
 fs.writeFileSync(P.join(dir,'strict-glazing-orientation-report.json'),JSON.stringify({schema:'technic-strict-glazing-orientation-study-v1',rows,verticalSideFaceAccepted:true,horizontalFaceWithheld:true,releaseEligible:false,physicalFitCertified:false,transparentGlassVerified:false,calibrated:false,overheadMissing:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
