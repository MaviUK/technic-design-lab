/* Original synthetic four-view classes, identical underlying reference pixels.
 * Audit existing candidates only; no reconstructed camera, widened masks or
 * manufactured missing views. Legacy profiles additionally get exact raw-run
 * evidence from their unchanged original generated images. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),Core=require('../car-photo-model'),F=require('./original-four-view-fixtures'),Gap=require('../car-fixed-source-gap-study'),E=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),C=require('../connections'),B=require('../cad-bridge');
const f=(p)=>JSON.parse(fs.readFileSync(p));
(async()=>{
 const [out,...args]=process.argv.slice(2);A(args.length&&args.length%3===0);const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),rows=[];
 for(let i=0;i<args.length;i+=3){
  const [name,jobFile,candidateFile]=args.slice(i,i+3),j=f(jobFile),r=f(candidateFile),start=j.incumbent,candidate=r.candidate;A(start&&candidate&&C.validateAssembly(start.placements).ok&&C.validateAssembly(candidate.placements).ok&&B.audit(candidate.placements).complete);
  const s=structuredClone(j.source),orig=F.create(name),old=N.prepare(j.target,s);
  for(const [k,view,img] of [['side','side',orig.sidePixels],['front','front',orig.endPixels.front],['oppositeEnd','front',orig.endPixels.rear],['top','top',orig.topPixels]]){
   const p=Core.analyse(img,{view,includeMask:true}),runs=Core.foregroundRuns.encode(p);A.deepEqual(s[k].profile.bounds,p.bounds);if(s[k].profile.foregroundRuns)A.deepEqual(s[k].profile.foregroundRuns,runs);s[k].profile.foregroundRuns=runs;
  }
  const prepared=N.prepare(j.target,s);A.deepEqual(prepared.frames,old.frames);A.deepEqual(prepared.registered,old.registered);A.equal(prepared.foregroundRegistered.filter(Boolean).length,4);
  const ground=start.mount.groundPlaneStuds??0;A.equal(candidate.mount.groundPlaneStuds,ground);const gap=Gap.create(prepared,meshes,ground),e=E.create(prepared,meshes,ground),g=gap.compare(start,candidate),source=e.compare(start,candidate);
  rows.push({name,start:start.placements.length,end:candidate.placements.length,sourceViews:4,source,gap:g,rawEvidenceAlreadyPresent:!!old.foregroundRegistered,physicalFitCertified:false});
  console.log('GAP_PORTFOLIO '+JSON.stringify({name,start:start.placements.length,end:candidate.placements.length,sourceEligible:source.eligible,gapEligible:g.eligible,deepRecovered:g.deepRecovered,weightedRecovered:g.weightedRecovered,views:g.rows.map(r=>[r.id,r.before.deep,r.after.deep,r.before.largest,r.after.largest])}));
 }
 fs.writeFileSync(out,JSON.stringify({schema:'technic-fixed-gap-original-synthetic-portfolio-v1',rows,releaseEligible:false,independentCADAccepted:false,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
