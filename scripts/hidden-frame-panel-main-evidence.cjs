'use strict';
/* The accepted archived candidate and original source are authenticated by CI.
 * Verify the browser-compatible main evidence and deliberate tampering. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),V=require('../car-fixed-view-visuals'),Assets=require('../car-browser-native-assets'),Evidence=require('../car-frame-panel-source-finish-evidence'),H=require('../car-access-sha256'),root=P.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(p)),copy=x=>JSON.parse(JSON.stringify(x));
(async()=>{const [dir,expected,out]=process.argv.slice(2),job=read(P.join(dir,'frozen-job.json')),id=read(P.join(dir,'frozen-identity.json')),r=read(P.join(expected,'source-result.json')),proof=read(P.join(expected,'report.json'));
 A.equal(H.hash(JSON.stringify({target:job.target,source:job.source})),id.sourceHash);A.equal(id.sourceHash,'ff7169d0fc80028ace49dea6eacfc7014509fe0a961079f9b361fc4f95c98d36');A.equal(r.access.placementHash,'6006bf62c1d08567fdd61cf6b9cae9a4688cc956449b040cde7672adc7726cd3');A(proof.sourceAccepted&&proof.independentHoldoutAccepted);A(Evidence.canAttempt(job));
 const prep=N.prepare(job.target,job.source),mesh=await Assets.load(async f=>new Response(fs.readFileSync(P.join(root,f))));r.originalSourceViews=V.packViews(prep.frames,R.createRasters(prep,mesh,job.incumbent.mount.groundPlaneStuds).raster(job.incumbent.placements));
 A(Evidence.verify(job,r));
 const tests=[
 ['changed original source identity',x=>{x.summary.sourceHash='0'.repeat(64);}],
 ['changed hidden seed identity',x=>{x.summary.seed.hash='1'.repeat(64);}],
 ['changed accepted stage identity',x=>{x.summary.stages.find(s=>s.accepted).hash='2'.repeat(64);}],
 ['removed mounted base',x=>{x.candidate.placements[0].position[0]+=.5;}],
 ['concealed frame removal',x=>{x.candidate.researchStaticFrameCourseRepair.rows[0].removed[0]=job.base.placements[0].id;}],
 ['changed chapter transform',x=>{x.access.chaptersLdr=x.access.chaptersLdr.replace(/\n1 (\d+) (-?\d+(?:\.\d+)?)/,(m,c,p)=>'\n1 '+c+' '+(Number(p)+20));}],
 ['changed reported source score',x=>{x.summary.source[0].after+=.01;}],
 ['changed fixed original source mask',x=>{const row=x.originalSourceViews.find(v=>v.id==='left'),bits=V.unpackMask(row.bits);bits.fill(0);row.bits=V.packMask(bits);}],
 ['changed packed reference camera',x=>{x.instructionEvidence.reference.views[0].scale*=1.01;}],
 ['claim physical fit',x=>{x.physicalFitCertified=true;}]
 ];const rejected=[];for(const [name,change] of tests){const x=copy(r);change(x);A.throws(()=>Evidence.verify(job,x),undefined,name);rejected.push(name);}
 A(!Evidence.canAttempt({...job,source:{...job.source,top:null}}));
 const report={actualArchivedOriginal:true,parts:r.candidate.placements.length,hash:r.access.placementHash,chapters:r.access.report.chapters.length,mainThreadTransportAccepted:true,rejected,actualUserHistoryAccepted:false,actualChromiumAccepted:false,physicalFitCertified:false,independentCADAccepted:false,releaseEligible:false};fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('HIDDEN_MAIN_TRANSPORT '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
