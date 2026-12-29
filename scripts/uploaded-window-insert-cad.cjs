/* Independent exact CAD checks of each four-input baseline and any refinement.
   No physical build or mechanical actuation is claimed. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),B=require('../cad-bridge'),C=require('../connections'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),Access=require('../car-candidate-access'),F=require('./cad-fixed-frame.cjs'),Private=require('./cad-private-request.cjs'),W=require('./leocad-worker.cjs');
(async()=>{const dir=process.argv[2],out=process.argv[3],b=JSON.parse(fs.readFileSync(path.join(dir,'model.json'))),job=JSON.parse(fs.readFileSync(path.join(dir,'refinement-job.json'))),prepared=N.prepare(job.target,job.source),reference=F.pack(prepared),meshes=await Assets.load(async name=>new Response(fs.readFileSync(path.resolve(__dirname,'../cad-native-bundles',name.split('/').at(-1)))));
 const expectedBaseline=b.result.placements.length;
 const selected=fs.existsSync(path.join(dir,'large-study.json'))?JSON.parse(fs.readFileSync(path.join(dir,'large-study.json'))).candidate:null;
 const summaries=[];
 for(const [id,c] of [['baseline',b.result],...(selected?[['refined',selected]]:[])]){
   const d=path.join(out,id);fs.mkdirSync(d,{recursive:true});const design={id:'original-'+b.profile+'-'+id,frontEnd:'left',ground:c.mount.groundPlaneStuds??0,placements:c.placements,physicalFitCertified:false};A(C.validateAssembly(c.placements).ok&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged);
   const source=R.createRasters(prepared,meshes,design.ground).raster(design.placements);A.equal(source.length,9);A(source.every(v=>!v.clipped));
   const request={schema:'technic-private-cad-request-v1',reference,design,nominal:Private.nominal(reference,design),independentCADAccepted:false,physicalFitCertified:false};A(Private.validate(request).staticReport.ok);
   fs.writeFileSync(path.join(d,'design.json'),JSON.stringify(design));const evidence=W.run(path.join(d,'design.json'),path.join(d,'cad'));A.equal(evidence.status,'external-cad-evidence-verified');A.equal(evidence.artifactEvidence.geometry.matchedPieces,c.placements.length);A.equal(evidence.artifactEvidence.images.length,9);
   const ext=Private.reviewVerifiedArtifacts(request,path.join(d,'cad'));A(ext.externalCADArtifactsVerified&&ext.comparison.actual.valid&&!ext.physicalFitCertified);
   const views=ext.comparison.diagnostics.filter(v=>v.reference).map(v=>{const i=prepared.frames.findIndex(f=>f.pose.id===v.id),local=N.compare(prepared.registered[i].mask,source[i].mask,prepared.frames[i].rect).metrics.iouPercent;A(Math.abs(local-v.reference.iouPercent)<=.3);return {id:v.id,source:local,independent:v.reference.iouPercent};});A.equal(views.length,4);
   let access;try{const r=await Access.review(design,console.log);const complete=r.report.status===Access.complete&&r.report.stats.residualParts===0&&new Set(r.report.chapters.flat()).size===c.placements.length;access={complete,chapters:r.report.chapters.length,residual:r.report.stats.residualParts};if(complete){A.deepEqual(B.parseLdr(r.chaptersLdr).inventory,r.report.nativeInventory);fs.writeFileSync(path.join(out,id+'-steps.ldr'),r.chaptersLdr);}}catch(e){access={complete:false,reason:e.message};}
   const s={id,parts:c.placements.length,views,weightedCAD:ext.comparison.actual.weightedIoUPercent,externalCAD:evidence.status,nineViews:true,access,physicalFitCertified:false};summaries.push(s);console.log('ACTUAL_FOUR_CAD '+JSON.stringify(s));
 }
 if(selected){const [a,b]=summaries;A(b.access.complete,'Selected candidate must have a complete replayed provisional access sequence');A(b.views.every(v=>v.independent+.03>=a.views.find(w=>w.id===v.id).independent));A.equal(a.parts,expectedBaseline);A(b.parts>a.parts&&b.parts<=1000);A.equal(b.access.residual,0);}
 fs.writeFileSync(path.join(out,'actual-four-input-summary.json'),JSON.stringify({profile:b.profile,summaries,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
