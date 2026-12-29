/* Re-evaluate the exact previously independently checked estate candidate,
 * not a generated or edited replacement. Verify every new main-thread gate. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),B=require('../cad-bridge'),C=require('../connections'),N=require('../car-nine-view-evaluation'),V=require('../car-fixed-view-visuals'),R=require('../cad-native-raster'),H=require('../car-access-sha256'),Access=require('../car-candidate-access'),Instruction=require('../car-direct-instruction-evidence'),Assets=require('../car-browser-native-assets'),Window=require('../car-registered-window-colour'),Insert=require('../car-source-window-insert-research'),Evidence=require('../car-window-insert-evidence'),Route=require('../car-uploaded-window-insert');
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),job0=read('refinement-job'),old=read('worker-result'),p=job0.incumbent,q=old.candidate,job={incumbent:p,target:job0.target,source:job0.source,observedWindows:job0.observedWindows};
 A.equal(p.placements.length,499);A.equal(q.placements.length,509);A.equal(old.access.report.chapters.length,22);A.deepEqual(q.placements.slice(0,p.placements.length),p.placements);A.equal(old.access.placementHash,H.hash(JSON.stringify(q.placements)));
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),prep=N.prepare(job.target,job.source),obs=Window.fromIntake(job.source,job.observedWindows,prep),proof=Insert.selectedProof(p,q,prep,obs,meshes,old.summary.sourceColour.primary),{proofs,...baseScore}=proof.sourceColour;
 A.deepEqual(baseScore,old.summary.sourceColour);A.deepEqual(proof.source,old.summary.source);
 const access=await Access.review({id:old.access.candidateId,placements:q.placements});A.equal(JSON.stringify(access),JSON.stringify(old.access),'exact serialized access replay changed');const instructionEvidence=Instruction.build(q,access,prep,meshes);A.equal(JSON.stringify(instructionEvidence),JSON.stringify(old.instructionEvidence),'exact serialized instruction evidence changed');
 const parentSourceViews=V.packViews(prep.frames,R.createRasters(prep,meshes,p.mount.groundPlaneStuds??0).raster(p.placements)),r={...old,access,instructionEvidence,parentSourceViews,summary:{...old.summary,...proof,inputHash:Evidence.inputHash(job)}};
 A.equal(Evidence.inputHash(job),Route.inputHash(job));A(Evidence.verify(job,r));
 const invalid=(mutate,pattern)=>{const t=structuredClone(r);mutate(t);A.throws(()=>Evidence.verify(job,t),pattern);};
 invalid(t=>t.summary.inputHash='0'.repeat(64),/identity changed/);
 invalid(t=>t.candidate.researchWindowInsert.roots[0].host='forged',/nominal mate|attachment/);
 invalid(t=>t.summary.sourceColour.rows.find(v=>v.id===t.summary.sourceColour.primary).match++,/pixel count/);
 invalid(t=>{const x=t.summary.sourceColour.proofs.find(v=>v.id===t.summary.sourceColour.primary);x.match=V.packMask(new Uint8Array(N.WIDTH*N.HEIGHT));},/pixel count/);
 invalid(t=>{const p=t.summary.source.foreground.views[0];p.after+=1;},/score arithmetic/);
 invalid(t=>t.access.chaptersLdr=t.access.chaptersLdr.replace(/^\d+ .*$/m,'0 modified'),/chapter inventory|design|transform/i);
 invalid(t=>t.candidate.placements[0].position[0]++,/placement prefix/);
 invalid(t=>t.summary.sourceClash.nonMatingPositiveSurfaceIntersections.push({pair:'fake'}),/source clash/);
 invalid(t=>t.physicalFitCertified=true,/identity changed/);
 const bad=structuredClone(job),row=bad.observedWindows.views[0],interval=row.rows.find(x=>x.length&&x[1]>x[0]);interval[0]++;row.count--;A.throws(()=>Evidence.verify(bad,r),/content changed/);
 const withheld={...r,candidate:null,access:null,instructionEvidence:null,parentSourceViews:undefined,summary:{starting:p.placements.length,parentHash:r.summary.parentHash,inputHash:r.summary.inputHash,observationIdentity:r.summary.observationIdentity,sourceViews:r.summary.sourceViews,reason:'No accepted construction.'}};A(Evidence.withheld(job,withheld));A.throws(()=>Evidence.withheld(job,{...withheld,candidate:q}),/exposed candidate/);
 fs.writeFileSync(P.join(dir,'window-evidence-revalidated.json'),JSON.stringify(r));
 console.log('WINDOW_MAIN_THREAD_EVIDENCE '+JSON.stringify({original:p.placements.length,selected:q.placements.length,chapters:access.report.chapters.length,match:proof.sourceColour.match,rows:proof.sourceColour.rows,source:r.summary.source.foreground.views,sourceClash:proof.sourceClash.eligible,verified:true,physicalFitCertified:false,independentCADAccepted:false,semanticRecognitionCertified:false,transparentGlassVerified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
