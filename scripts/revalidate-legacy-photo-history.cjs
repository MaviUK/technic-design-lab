/* Test-only migration of pinned, previously accepted history artifacts
 * to the stricter current raw-photo evidence. Never patch a false score:
 * re-rasterize the exact archived placements, recheck roles, source clashes
 * and provisional instructions, then fail if ANY actual source regresses.
 * Production worker/UI guards remain unchanged. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),C=require('../connections'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),FR=require('../car-fascia-replacement'),FV=require('../car-fascia-visibility'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Access=require('../car-candidate-access'),Instructions=require('../car-direct-instruction-evidence');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ids=['front','left','rear','overhead'];
function four(g){return g?.eligible===true&&g.guardedViews===4&&g.unscoreableStraightOnViews===0&&ids.every(id=>g.views.some(r=>r.id===id&&r.basis==='uploaded-photo'&&!r.advisory&&r.nonRegression&&Number.isFinite(r.before)&&Number.isFinite(r.after)&&r.after>=r.before));}
function requireExact(g,label){A(four(g)&&four(g.foreground),label+' failed exact raw source gate: '+JSON.stringify(g.foreground??g));}
async function revalidate(job,history,{progress=console.log}={}){
 const original=job.incumbent,base=job.base,prepared=N.prepare(job.target,job.source),ground=original.mount.groundPlaneStuds??0;A(Accuracy.preservesSeed(base,original));A.equal(prepared.foregroundRegistered.filter(Boolean).length,4);
 const meshes=await Assets.load(async name=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',name.split('/').at(-1))))),exact=E.create(prepared,meshes,ground),clash=Clash.create(meshes),roles=FR.create(original,prepared,meshes),depth=Depth.ranker(prepared,meshes,ground),inputHash=H.hash(JSON.stringify({target:job.target,source:job.source})),archived=history.map(r=>({candidateId:r.access?.candidateId,placementHash:r.access?.placementHash,partCount:r.candidate?.placements.length,originalSource:r.summary?.exactSource}));
 requireExact(exact.compare(original,original),'Current original');
 let prior=null;const reports=[];
 for(const [i,r] of history.entries()){
  const c=r.candidate,s=r.summary,a0=r.access,start=prior?.candidate??original,stage=i===0?(s.recovery?'recovery':'larger'):i===1?'deeper':'end';
  A(c&&s&&a0&&r.physicalFitCertified===false&&r.independentCADAccepted===false&&s.physicalFitCertified===false,'Archived result lacks original checked model.');
  A.equal(s.original,original.placements.length);A.equal(s.final,c.placements.length);A(same(c.mount,original.mount)&&same(c.featureCues,original.featureCues)&&Accuracy.preservesSeed(base,c)&&C.validateAssembly(c.placements).ok&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged);
  A.equal(H.hash(JSON.stringify(c.placements)),a0.placementHash);A.equal(a0.report.designHash,a0.placementHash);A(same(a0.placements,c.placements)&&a0.report.stats.residualParts===0&&a0.chaptersLdr);
  if(prior){A.equal(s.starting,start.placements.length);A(same(c.placements.slice(0,start.placements.length),start.placements));A.deepEqual(s.priorIdentity,{candidateId:prior.access.candidateId,placementHash:prior.access.placementHash,parts:start.placements.length});}
  const source=exact.compare(original,c),increment=exact.compare(start,c);
  console.log('LEGACY_HISTORY_RAW_SCORE '+JSON.stringify({stage,parts:c.placements.length,source:source.foreground?.views,increment:increment.foreground?.views,eligible:source.foreground?.eligible&&increment.foreground?.eligible}));
  requireExact(source,stage+' original');requireExact(increment,stage+' previous');
  const compareNominal=(old,current)=>{A(old?.eligible&&old.guardedViews===4);A.deepEqual(old.views,current.views,'Archived nominal fixed-source score changed; cannot relabel a different design.');};
  compareNominal(s.exactSource,source);if(prior)compareNominal(s.increment,increment);
  const protect=Accuracy.protectExterior(original,c,Skin),regions=Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(c).regions),originalRole=roles.compare(c);A(protect&&regions&&originalRole.eligible,'Protected original regions or visible roles regressed.');
  const prefix=prior?start.placements:s.recovery?original.placements.slice(0,s.commonPrefix):original.placements;
  A(prefix.length>=base.placements.length&&same(c.placements.slice(0,prefix.length),prefix)&&C.validateAssembly(prefix).ok);
  const sourceClash=clash.screen(prefix,c.placements);A(sourceClash.eligible,'New positive non-mating source triangle clash.');
  if(prior){const priorRole=FV.create(start,prepared,meshes).compare(c),dp=depth.compare(start,c);A(priorRole.eligible&&dp.eligible&&dp.gain>0,'Retained role or estimated hull-depth gate regressed.');s.increment=increment;s.priorFeatures=priorRole;s.depth=dp;s.nominalExterior=protect;s.nominalRegions=regions;}
  if(s.recovery){s.nominalExterior=protect;s.nominalRegions=regions;}
  // Exact re-review of unchanged archived placements, not a fabricated
  // worker response. Existing candidateId and placementHash must match.
  const a=await Access.review({id:a0.candidateId,placements:c.placements},progress);A.equal(a.placementHash,a0.placementHash);A.equal(a.candidateId,a0.candidateId);A(a.report.status===Access.complete&&a.report.stats.residualParts===0&&a.report.stats.removedParts===c.placements.length&&a.chaptersLdr);A.deepEqual(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory);A.deepEqual(a.report.chapters,a0.report.chapters,'Archived provisional chapters changed.');
  s.exactSource=source;s.retainedFeatures=originalRole;s.sourceClash=sourceClash;s.access={status:a.report.status,chapters:a.report.chapters.length,residual:0,replayed:true};r.access=a;
  r.instructionEvidence=Instructions.build(c,a,prepared,meshes);r.rawHistoryRevalidation={schema:'technic-legacy-history-raw-revalidated-v1',inputHash,placementHash:a.placementHash,sourceRecomputed:true,physicalFitCertified:false,independentCADAccepted:false};
  reports.push({stage,parts:c.placements.length,chapters:a.report.chapters.length,exactSource:source,increment,oldPlacementHash:archived[i].placementHash,currentPlacementHash:a.placementHash});prior=r;
 }
 return {schema:'technic-pinned-history-source-revalidation-v1',inputHash,reports,physicalFitCertified:false,independentCADAccepted:false};
}
if(require.main===module){(async()=>{const [jobPath,...paths]=process.argv.slice(2);A(jobPath&&paths.length===3);const job=JSON.parse(fs.readFileSync(jobPath)),history=paths.map(path=>JSON.parse(fs.readFileSync(path))),r=await revalidate(job,history);for(const [i,path] of paths.entries())fs.writeFileSync(path,JSON.stringify(history[i]));fs.writeFileSync(P.join(P.dirname(jobPath),'history-raw-revalidation.json'),JSON.stringify(r));console.log('LEGACY_HISTORY_REVALIDATED '+JSON.stringify(r.reports.map(x=>({stage:x.stage,parts:x.parts,chapters:x.chapters,raw:x.exactSource.foreground.views}))));})().catch(e=>{console.error(e);process.exitCode=1});}
module.exports={revalidate,four};
