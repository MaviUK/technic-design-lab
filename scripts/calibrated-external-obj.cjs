/* Independent calibrated source/holdout silhouette validation of the exact
 * LeoCAD-exported native candidate. The seven camera frames are frozen;
 * every OBJ piece is independently matched and the exact OBJ hashes rechecked. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),Camera=require('../car-calibrated-holdout-projection'),S=require('./cad-streamed-obj-pieces.cjs'),F=require('./cad-fixed-frame.cjs'),Q=require('./cad-independent-role-depth.cjs'),W=require('./leocad-worker.cjs'),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function compareMask(reference,native,external){
 const a=Camera.compare({mask:reference},{mask:native,clipped:false}),b=Camera.compare({mask:reference},external);
 A.equal(native.length,external.mask.length);let mismatch=0,union=0;for(let i=0;i<native.length;i++){mismatch+=native[i]!==external.mask[i]?1:0;union+=native[i]||external.mask[i]?1:0;}
 A(union>0);const mismatchPercent=100*mismatch/union,iouDifference=Math.abs(a.iouPercent-b.iouPercent);
 return {native:a,independent:b,mismatch,union,mismatchPercent,iouDifference,parity:!b.clipped&&mismatchPercent<=.5&&iouDifference<=.3};
}
function project(file,index,ground,cameras,length,scale){
 const transform=v=>[(v[0]-length/2)*scale,v[2]*scale,v[1]*scale],renderers=cameras.map(c=>Camera.create(c.camera,c.width,c.height));
 S.visit(file,ground,index,m=>{for(const r of renderers)r.draw(m,transform);});return renderers.map(r=>r.result());
}
function run(dir,out){
 const mechanical=process.argv.includes('--mechanical-nonregression'),read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),baseline=read('model'),candidate=read('large-study').candidate,manifest=read('mesh-source-report').manifest,local=read('calibrated-holdout-report'),length=baseline.plan.dimensions.lengthStuds,scale=baseline.plan.scale.requestedRatio*.008;
 if(mechanical){const g=read('calibrated-mechanical-gate');A(g.schema==='technic-independent-calibrated-mechanical-gate-v1'&&g.eligible&&g.nominalWheelCoupledPairsBefore===0&&g.nominalWheelCoupledPairsAfter===1);A.equal(g.holdoutSha256,hash(fs.readFileSync(P.join(dir,'calibrated-holdout-report.json'))));A.equal(g.selectionSha256,hash(fs.readFileSync(P.join(dir,'large-study.json'))));}
 A(candidate&&(mechanical||local.candidateEligible)&&local.heldOutViews.length===3&&manifest.length===7);A.equal(scale,.064);A.deepEqual(local.registration,{metresPerStud:scale,originAtFixedRequestedLengthCentre:length/2,axisMap:'native x-length and z-lateral, y-height relative to mounted ground',cameraFit:false,scaleFit:false,candidateFit:false});
 A.deepEqual(manifest.filter(m=>!m.usedForBuild).map(m=>m.view),local.heldOutViews);
 const refs=manifest.map(m=>{const v=fs.readFileSync(P.join(dir,m.view+'.mask'));A.equal(hash(v),m.foregroundSha256);A.equal(v.length,m.width*m.height);return v;});
 const prior=fs.existsSync(P.join(dir,'calibrated-prior-selection.json'))?read('calibrated-prior-selection').candidate:null;const rows=[];
 for(const [id,l] of [['baseline',baseline.result],...(prior?[['prior',prior]]:[]),['refined',candidate]]){
  const ground=l.mount.groundPlaneStuds??0,d=P.join(out,id),cad=P.join(d,'cad'),design=JSON.parse(fs.readFileSync(P.join(d,'design.json'))),verified=F.loadVerified(design,cad),obj=P.join(cad,'model.obj');
  A.deepEqual(design.placements,l.placements);A.equal(design.ground,ground);A.equal(l.dimensions.lengthStuds,length);
  const index=S.inspect(obj,ground);A.equal(index.sha256,verified.objHash);A.equal(index.groups.length,l.placements.length);
  const matched=Q.match(index.groups,W.expectedBounds(l.placements),{});A.equal(matched.length,l.placements.length);A.equal(new Set(matched.map(m=>m.id)).size,l.placements.length);
  const rasters=project(obj,index,ground,manifest,length,scale),localRow=local.results.find(r=>r.id===id);
  A.equal(localRow.parts,l.placements.length);
  const views=manifest.map((m,i)=>{
   const native=fs.readFileSync(P.join(dir,'calibrated-'+id+'-'+m.view+'.mask')),v=compareMask(refs[i],native,rasters[i]),q=localRow.views.find(r=>r.view===m.view);
   for(const k of ['target','model','hit','missed','extra','iouPercent','clipped'])A.equal(v.native[k],q[k]);
   fs.writeFileSync(P.join(dir,'external-calibrated-'+id+'-'+m.view+'.mask'),rasters[i].mask);
   return {view:m.view,usedForBuild:m.usedForBuild,...v};});
  const row={id,parts:l.placements.length,matchedPieces:matched.length,maxErrorLdu:Math.max(...matched.map(m=>m.error)),objHash:index.sha256,objBytes:index.bytes,objTriangles:index.triangles,views};
  rows.push(row);console.log('EXTERNAL_CALIBRATED '+JSON.stringify(row));
 }
 const change=(x,y)=>x.views.map((v,i)=>{const q=y.views[i],a=v.independent,b=q.independent;return {view:v.view,usedForBuild:v.usedForBuild,before:a.iouPercent,after:b.iouPercent,nonRegression:!b.clipped&&b.hit*(a.target+a.extra)>=a.hit*(b.target+b.extra)};}),accept=a=>a.every(v=>v.nonRegression)&&(mechanical||a.some(v=>v.after>v.before)),refined=rows.find(r=>r.id==='refined'),changes=change(rows[0],refined),incrementalChanges=prior?change(rows.find(r=>r.id==='prior'),refined):[];
 const eligible=rows.every(r=>r.views.every(v=>v.parity))&&accept(changes)&&(!prior||accept(incrementalChanges));
 const report={schema:'technic-independent-calibrated-source-v1',...(mechanical?{selectionMode:'mechanical-nonregression'}:{}),profile:baseline.profile,registration:local.registration,heldOutViews:local.heldOutViews,rows,changes,incrementalChanges,eligible,physicalFitCertified:false,realCameraCalibrated:false,releaseEligible:false};
 fs.writeFileSync(P.join(dir,'external-calibrated-report.json'),JSON.stringify(report,null,2));console.log('EXTERNAL_CALIBRATED_SUMMARY '+JSON.stringify({...report,rows:undefined}));A(eligible,'Independent CAD calibrated source/holdout regression or parity failure');
}
if(require.main===module){try{run(process.argv[2],process.argv[3]);}catch(e){console.error(e);process.exitCode=1;}}
module.exports=Object.freeze({compareMask,project});
