#!/usr/bin/env node
// Synthetic target and original mounted-body searches only on public CI.
// Run on a local trusted CAD host; do not transmit user photos to CI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),F=require('./cad-fixed-frame.cjs'),ME=require('../car-mechanical-integration'),W=require('./leocad-worker.cjs'),fixture=require('../car-mechanical-fixture.cjs'),B=require('../cad-bridge'),Features=require('./cad-feature-feedback.cjs');
function syntheticPrepared(target){
 // Reference is a projection of the independently specified synthetic hull,
 // NOT a reference generated from any of the competing LEGO assemblies.
 const prepared=N.prepare(target,{}),g=target.grid,solids=[];
 for(let x=0;x<g.n[0];x++)for(let y=0;y<g.n[1];y++){
  let start=-1;
  for(let z=0;z<=g.n[2];z++){
   const hit=z<g.n[2]&&g.cells[(x*g.n[1]+y)*g.n[2]+z];
   if(hit&&start<0)start=z;
   if(!hit&&start>=0){solids.push({box:{min:[(x+g.lo[0])*.5,(y+g.lo[1])*.5,(start+g.lo[2])*.5],max:[(x+g.lo[0]+1)*.5,(y+g.lo[1]+1)*.5,(z+g.lo[2])*.5]},radial:null,colour:[0,0,0]});start=-1;}
  }
 }
 prepared.registered=prepared.frames.map(f=>N.raster(solids,f,true));
 prepared.refs=prepared.frames.map(()=>({basis:'synthetic-target-projection'}));
 return prepared;
}
function context(type,frontEnd){
 const {plan,pack}=fixture({type,frontEnd}),target=pack.target,study=ME.generate(pack,plan),candidate=study.candidates.find(c=>c.mountedPlacements?.length&&B.audit(c.mountedPlacements).complete);
 assert(candidate,'No mapped mounted-body candidate for '+type);
 return {target,plan,study,id:candidate.id};
}
const feedbackTypes=Object.freeze([Object.freeze(['van','left']),Object.freeze(['hatchback','right'])]);
function selectedTypes(vehicle=null){if(vehicle==null)return feedbackTypes;const rows=feedbackTypes.filter(x=>x[0]===vehicle);assert.equal(rows.length,1,'Unsupported synthetic feedback shard: '+vehicle);return rows;}
function prepare(out,vehicle=null){
 fs.mkdirSync(out,{recursive:true});
 for(const [type,frontEnd] of selectedTypes(vehicle)){
  const {target,study,id}=context(type,frontEnd);
  const mapped=id=>!!require('../cad-native-parts').parts[id],newIds=new Set(require('./ldraw-cad-body.json').models);
  const legacy=ME.cadTrials(study,id,id=>mapped(id)&&!newIds.has(id));
  const expanded=ME.cadTrials(study,id,mapped,true);
  assert(legacy.length>=2&&expanded.length>=2);assert.deepEqual(legacy[0].placements,expanded[0].placements);
  // Retain every old alternative so an enlarged part palette cannot replace
  // an existing better result through nominal score alone.
  const designs=[legacy[0],...legacy.slice(1).map(d=>({...d,id:'legacy-'+d.id})),...expanded.slice(1).map(d=>({...d,id:'expanded-'+d.id}))];
  assert(designs.length<=5&&designs.every(d=>B.audit(d.placements).complete&&d.hullScore>=designs[0].hullScore));
  assert(legacy.every(d=>d.placements.every(p=>!newIds.has(p.part))));
  const ref=F.pack(syntheticPrepared(target)),folder=path.join(out,type);fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,'reference.json'),JSON.stringify(ref));fs.writeFileSync(path.join(folder,'designs.json'),JSON.stringify(designs));
  console.log(type,designs.map(d=>[d.id,d.placements.length,d.moduleCount,d.hullScore]));
 }
}
function run(input,out,sourceDir=null,vehicle=null){
 const Source=require('./cad-source-guide.cjs'),meshes=sourceDir?Source.load(sourceDir):null;
 fs.mkdirSync(out,{recursive:true});
 for(const [type] of selectedTypes(vehicle)){
  const folder=path.join(input,type),ref=JSON.parse(fs.readFileSync(path.join(folder,'reference.json'))),designs=JSON.parse(fs.readFileSync(path.join(folder,'designs.json'))),dest=path.join(out,type);
  fs.mkdirSync(dest,{recursive:true});fs.copyFileSync(path.join(folder,'reference.json'),path.join(dest,'reference.json'));fs.copyFileSync(path.join(folder,'designs.json'),path.join(dest,'designs.json'));
  function render(d,features=null){
   const file=path.join(dest,d.id+'.json'),dir=path.join(dest,d.id);fs.writeFileSync(file,JSON.stringify(d));W.run(file,dir);
   return F.evaluate(ref,d,F.loadVerified(d,dir),features);
  }
  const results=designs.map(d=>render(d));
  const result=F.choose(ref,designs,results);
  fs.writeFileSync(path.join(dest,'feedback.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({type,preferredId:result.preferredId,improved:result.improved,candidates:result.candidates.map(c=>({id:c.id,parts:c.parts,status:c.status,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,scoredViews:c.actual.scoredViews,reason:c.reason}))}));
  assert(results.every(r=>r.actual.valid&&r.actual.scoredViews===9),'All synthetic target angles must register');
  // The benchmark should find at least one real-geometry improvement, not force selection.
  assert(result.improved,'Expected a connected improvement on synthetic '+type);
  // The independent CAD-selected winner, not the nominal favourite, drives
  // each subsequent search. Every proposed revision receives fresh evidence.
  const {target,plan,study,id}=context(type,ref.frontEnd);
  // Reference packs are persisted as JSON; signed zero is canonicalized.
  // Still require byte-identical serialized masks, scales and camera data.
  assert.equal(F.hash(JSON.stringify(F.pack(syntheticPrepared(target)))),F.hash(JSON.stringify(ref)),'Reconstructed reference pack changed.');
  let parent=designs.find(d=>d.id===result.preferredId),parentResult=results.find(r=>r.id===parent.id);
  const initialId=parent.id,initialScore=parentResult.actual.weightedIoUPercent,rounds=[];
  for(let i=1;i<=2;i++){
   const advisor=F.verifiedGuide(ref,parent,path.join(dest,parent.id));
   assert.equal(advisor.designHash,F.hash(JSON.stringify(parent)));assert.equal(advisor.basis,'leocad-worker-verified');assert.deepEqual(advisor.summary,parentResult.actual);
   const {designs:trials,stats}=ME.cadRevisions(study,id,parent,advisor,i,part=>!!require('../cad-native-parts').parts[part]);
   assert(trials.every(t=>B.audit(t.placements).complete));
   const verified=trials.map(d=>render(d)),selection=F.chooseRevision(ref,designs[0],parent,parentResult,trials,verified);
   rounds.push({...selection,guidance:advisor.guidance,search:stats,proposals:trials.map(t=>({id:t.id,kind:t.revisionKind,removedModules:t.removedModules,replacementModules:t.replacementModules,predictedIoUPercent:t.predictedIoUPercent,parts:t.placements.length}))});
   console.log(JSON.stringify({type,round:i,parent:parent.id,preferredId:selection.preferredId,improved:selection.improved,proposals:rounds.at(-1).proposals,candidates:selection.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,status:c.status,reason:c.reason}))}));
   if(!selection.improved)break;
   parent=trials.find(t=>t.id===selection.preferredId);parentResult=verified.find(r=>r.id===parent.id);
  }
  const report={schema:'technic-cad-revision-loop-v1',initialId,initialScore,preferredId:parent.id,finalScore:parentResult.actual.weightedIoUPercent,rounds,physicalFitCertified:false};
  assert(report.finalScore>=report.initialScore);fs.writeFileSync(path.join(dest,'repair-loop.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({type,initialScore,finalScore:report.finalScore,preferredId:parent.id,rounds:rounds.length}));
  // The preceding v1.09 winner is retained independently. One further
  // round focuses on only the measured outline landmarks, not glass/material.
  const features=Features.prepare(F.unpack(ref),plan),parentFeatures=F.evaluate(ref,parent,F.loadVerified(parent,path.join(dest,parent.id)),features);
  const featureGuide=F.verifiedGuide(ref,parent,path.join(dest,parent.id),features);
  assert.deepEqual(parentFeatures.actual,parentResult.actual);
  assert.deepEqual(featureGuide.featureSummary,parentFeatures.features.actual);
  assert(featureGuide.focus?.length,'Synthetic targets must expose feature landmarks');
  const revised=ME.cadRevisions(study,id,parent,featureGuide,3,part=>!!require('../cad-native-parts').parts[part]);
  assert(revised.designs.every(d=>B.audit(d.placements).complete));
  const featureResults=revised.designs.map(d=>render(d,features)),featureChoice=F.chooseFeatureRevision(ref,designs[0],parent,parentFeatures,revised.designs,featureResults,features);
  const final=featureChoice.improved?featureResults.find(r=>r.id===featureChoice.preferredId):parentFeatures;
  const reportFeatures={schema:'technic-cad-feature-repair-report-v1',features:{landmarks:features.landmarks,manifest:features.manifest,specHash:features.specHash},comparison:featureChoice,search:revised.stats,initial:parentFeatures.features,final:final.features,initialIoUPercent:parentFeatures.actual.weightedIoUPercent,finalIoUPercent:final.actual.weightedIoUPercent,physicalFitCertified:false};
  assert(reportFeatures.finalIoUPercent>=reportFeatures.initialIoUPercent);
  fs.writeFileSync(path.join(dest,'feature-repair.json'),JSON.stringify(reportFeatures,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'feature-repair',selected:featureChoice.preferredId,improved:featureChoice.improved,focus:featureChoice.focus,measured:features.manifest.filter(m=>m.status==='measurable-outline-region').length,withheld:features.manifest.filter(m=>m.status==='withheld').map(m=>m.id),initialIoUPercent:reportFeatures.initialIoUPercent,finalIoUPercent:reportFeatures.finalIoUPercent,candidates:featureChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,featureGain:c.featureGain,nominalFeatureGain:c.nominalFeatureGain,status:c.status,reason:c.reason}))}));

  // Preserve the v1.10 feature winner before broadening the feasible
  // attachment graph. Every new structure gets fresh external evidence.
  if(featureChoice.improved)parent=revised.designs.find(d=>d.id===featureChoice.preferredId);
  const topologyGuide=F.verifiedGuide(ref,parent,path.join(dest,parent.id),features);
  assert.deepEqual(topologyGuide.featureSummary,final.features.actual);
  const topology=ME.cadRevisions(study,id,parent,topologyGuide,4,part=>!!require('../cad-native-parts').parts[part]);
  assert(topology.designs.every(d=>B.audit(d.placements).complete&&d.bodyModules.some(m=>d.replacementModules.includes(m.id)&&['carrier','offset-mirror'].includes(m.kind))));
  const topologyResults=topology.designs.map(d=>render(d,features)),topologyChoice=F.chooseFeatureRevision(ref,designs[0],parent,final,topology.designs,topologyResults,features),
    winner=topologyChoice.improved?topologyResults.find(r=>r.id===topologyChoice.preferredId):final;
  const topologyReport={schema:'technic-cad-topology-repair-v1',parentId:parent.id,search:topology.stats,comparison:topologyChoice,proposals:topology.designs.map(d=>({id:d.id,parts:d.placements.length,modules:d.bodyModules.filter(m=>d.replacementModules.includes(m.id)).map(m=>({kind:m.kind,family:m.family,parts:m.added.length,attachments:m.expected.length}))})),initialIoUPercent:final.actual.weightedIoUPercent,finalIoUPercent:winner.actual.weightedIoUPercent,physicalFitCertified:false};
  assert(topologyReport.finalIoUPercent>=topologyReport.initialIoUPercent);
  fs.writeFileSync(path.join(dest,'topology-repair.json'),JSON.stringify(topologyReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'topology-repair',preferredId:topologyChoice.preferredId,improved:topologyChoice.improved,search:topology.stats.topologies,proposals:topologyReport.proposals,initialIoUPercent:topologyReport.initialIoUPercent,finalIoUPercent:topologyReport.finalIoUPercent,candidates:topologyChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,featureGain:c.featureGain,nominalFeatureGain:c.nominalFeatureGain,status:c.status,reason:c.reason}))}));

  // Independent support-first designs. Rebuild the high-level body support
  // graph from the same original wheel package before selecting any skins.
  if(topologyChoice.improved)parent=topology.designs.find(d=>d.id===topologyChoice.preferredId);
  const supportGuide=F.verifiedGuide(ref,parent,path.join(dest,parent.id),features),planned=ME.cadRevisions(study,id,parent,supportGuide,5,part=>!!require('../cad-native-parts').parts[part]);
  assert.deepEqual(supportGuide.featureSummary,winner.features.actual);
  assert(planned.designs.length<=planned.policy.maxDesigns&&planned.designs.every(d=>B.audit(d.placements).complete&&d.revisionKind.startsWith('support-first-')));
  const P=require('../parts'),isSkin=id=>['panel','curved-panel'].includes(P.byId[id]?.kind);
  for(const attempt of planned.stats.attempts){
   assert(attempt.supportSteps.every(s=>s.after>s.before));
   assert(attempt.skeleton.allocatedNearby<=attempt.skeleton.near&&attempt.skeleton.near<=attempt.skeleton.eligible);
   const contacts=attempt.skeleton.allocations.flatMap(a=>a.hosts);assert.equal(new Set(contacts).size,contacts.length);
  }
  for(const d of planned.designs){
   const a=planned.stats.attempts.find(x=>'support-first-'+x.variant===d.revisionKind),n=a.skeletonModules.length;
   assert.deepEqual(d.bodyModules.slice(0,n).map(m=>m.id),a.skeletonModules);
   assert(d.bodyModules.slice(0,n).every(m=>m.added.every(p=>!isSkin(p.part))));
   assert(d.bodyModules.slice(n).every(m=>m.added.every(p=>p.part==='2780'||isSkin(p.part))));
  }
  const supportResults=planned.designs.map(d=>render(d,features)),supportChoice=F.chooseFeatureRevision(ref,designs[0],parent,winner,planned.designs,supportResults,features),supportWinner=supportChoice.improved?supportResults.find(r=>r.id===supportChoice.preferredId):winner;
  const supportReport={schema:'technic-cad-support-skeleton-v1',parentId:parent.id,planner:planned.stats,comparison:supportChoice,initialIoUPercent:winner.actual.weightedIoUPercent,finalIoUPercent:supportWinner.actual.weightedIoUPercent,physicalFitCertified:false};
  assert(supportReport.finalIoUPercent>=supportReport.initialIoUPercent);
  fs.writeFileSync(path.join(dest,'support-skeleton.json'),JSON.stringify(supportReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'support-skeleton',preferredId:supportChoice.preferredId,improved:supportChoice.improved,bare:planned.stats.bare,incumbent:planned.stats.incumbent,attempts:planned.stats.attempts.map(a=>({variant:a.variant,start:a.start.score,skeleton:a.skeleton.score,near:a.skeleton.near,supportSteps:a.supportSteps.length,panelSteps:a.panelSteps.length,predicted:a.predictedIoUPercent,reason:a.reason})),initialIoUPercent:supportReport.initialIoUPercent,finalIoUPercent:supportReport.finalIoUPercent,candidates:supportChoice.candidates.map(c=>({id:c.id,parts:c.parts,actual:c.actual.weightedIoUPercent,featureGain:c.featureGain,status:c.status,reason:c.reason}))}));
  // A rendered diagnostic seed can guide search without becoming the
  // incumbent. All independent acceptance gates still use the incumbent.
  if(supportChoice.improved)parent=planned.designs.find(d=>d.id===supportChoice.preferredId);
  const eligible=planned.designs.filter(d=>supportResults.some(r=>r.id===d.id&&r.actual.valid&&r.nominal.valid)).sort((a,b)=>supportResults.find(r=>r.id===b.id).actual.weightedIoUPercent-supportResults.find(r=>r.id===a.id).actual.weightedIoUPercent||a.id.localeCompare(b.id));
  const seed=eligible[0];
  let panelReport={schema:'technic-cad-panel-frontier-v1',parentId:parent.id,seedId:seed?.id??null,initialIoUPercent:supportWinner.actual.weightedIoUPercent,finalIoUPercent:supportWinner.actual.weightedIoUPercent,physicalFitCertified:false};
  let panelDesigns=[],panelResults=[];
  if(seed){
   const parentGuide=F.verifiedGuide(ref,parent,path.join(dest,parent.id),features),seedGuide=F.verifiedGuide(ref,seed,path.join(dest,seed.id),features,parentGuide.focus),prefix=planned.stats.attempts.find(a=>'support-first-'+a.variant===seed.revisionKind).skeletonModules;
   const trial=ME.cadPanelSearch(study,id,parent,seed,prefix,parentGuide,seedGuide,part=>!!require('../cad-native-parts').parts[part]);
   assert(trial.designs.length<=trial.policy.maxDesigns&&trial.designs.every(d=>B.audit(d.placements).complete&&d.parentId===parent.id&&d.seedId===seed.id&&d.bodyModules.slice(prefix.length).every(m=>m.added.every(p=>p.part==='2780'||isSkin(p.part)))));
   for(const d of trial.designs)assert.deepEqual(d.bodyModules.slice(0,prefix.length),seed.bodyModules.slice(0,prefix.length));
   panelDesigns=trial.designs;panelResults=trial.designs.map(d=>render(d,features));
   const results=panelResults,choice=F.chooseFeatureRevision(ref,designs[0],parent,supportWinner,trial.designs,results,features),best=choice.improved?results.find(r=>r.id===choice.preferredId):supportWinner;
   panelReport={...panelReport,search:trial.stats,comparison:choice,finalIoUPercent:best.actual.weightedIoUPercent};
   assert(panelReport.finalIoUPercent>=panelReport.initialIoUPercent);
  }else panelReport.reason='No valid independently rendered support skeleton seed.';
  fs.writeFileSync(path.join(dest,'panel-frontier.json'),JSON.stringify(panelReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'panel-frontier',seedId:panelReport.seedId,preferredId:panelReport.comparison?.preferredId??parent.id,improved:panelReport.comparison?.improved??false,proposals:panelReport.search?.proposals??0,frontiers:panelReport.search?.frontiers.map(f=>({kind:f.kind,depth:f.depth,generated:f.generated,survivors:f.survivors.map(s=>({parts:s.parts,worst:s.deficit.worst,globalGain:s.deficit.globalGain,focusGain:s.deficit.focusGain}))})),initialIoUPercent:panelReport.initialIoUPercent,finalIoUPercent:panelReport.finalIoUPercent,candidates:panelReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,featureGain:c.featureGain,status:c.status,reason:c.reason})),reason:panelReport.reason}));

  // A seventh bounded search evaluates source triangles directly for each
  // proposal; no nominal-delta substitution. The previous independent CAD
  // winner is still the incumbent and final acceptance is unchanged.
  let incumbent=supportWinner;
  if(panelReport.comparison?.improved){parent=panelDesigns.find(d=>d.id===panelReport.comparison.preferredId);incumbent=panelResults.find(d=>d.id===parent.id);}
  const ranked=[...planned.designs,...panelDesigns].filter(d=>[...supportResults,...panelResults].some(r=>r.id===d.id&&r.actual.valid&&r.nominal.valid)).sort((a,b)=>{
   const value=d=>[...supportResults,...panelResults].find(r=>r.id===d.id).actual.weightedIoUPercent;
   return value(b)-value(a)||a.id.localeCompare(b.id);
  }),sourceSeed=ranked[0],sourceReport={schema:'technic-cad-source-frontier-v1',parentId:parent.id,seedId:sourceSeed?.id??null,initialIoUPercent:incumbent.actual.weightedIoUPercent,finalIoUPercent:incumbent.actual.weightedIoUPercent,physicalFitCertified:false};
  let sourceDesigns=[],sourceResults=[];
  if(meshes&&sourceSeed){
   const fixedFocus=Features.focus(incumbent.features.actual),sourceParent=Source.guide(ref,parent,meshes,features,fixedFocus),guide=Source.guide(ref,sourceSeed,meshes,features,fixedFocus);
   const baseSeed=sourceSeed.seedId?planned.designs.find(d=>d.id===sourceSeed.seedId):sourceSeed,prefix=planned.stats.attempts.find(a=>'support-first-'+a.variant===baseSeed.revisionKind).skeletonModules;
   const sourceTrial=ME.cadPanelSearch(study,id,parent,sourceSeed,prefix,sourceParent,guide,part=>!!require('../cad-native-parts').parts[part]);
   assert(sourceTrial.designs.length<=sourceTrial.policy.maxDesigns&&sourceTrial.designs.every(d=>B.audit(d.placements).complete&&d.parentId===parent.id&&d.seedId===sourceSeed.id&&d.hullScore+1e-7>=parent.hullScore));
   for(const d of sourceTrial.designs)assert.deepEqual(d.bodyModules.slice(0,prefix.length),sourceSeed.bodyModules.slice(0,prefix.length));
   sourceDesigns=sourceTrial.designs;sourceResults=sourceDesigns.map(d=>render(d,features));
   const verified=sourceResults,choice=F.chooseFeatureRevision(ref,designs[0],parent,incumbent,sourceTrial.designs,verified,features),best=choice.improved?verified.find(r=>r.id===choice.preferredId):incumbent;
   // Quantify source vs LeoCAD discrepancy at identical transforms. The
   // unverified source result must never be fed into chooseFeatureRevision.
   const sourceComparison=(d,r)=>{
    const prediction=guide.assess(d.placements),whole=F.evaluate(ref,d,require('./cad-private-reference.cjs').sourceMesh(d.placements,meshes,d.ground),features);
    assert.deepEqual(prediction.summary,whole.actual);assert.deepEqual(prediction.features,whole.features.actual);assert.deepEqual(prediction.nominalSummary,r.nominal);assert.deepEqual(prediction.nominalFeatures,r.features.nominal);
    const diff=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?Math.round((a-b)*1e4)/1e4:null;
    return {id:d.id,sourceBasis:Source.BASIS,sourceIoUPercent:prediction.summary.weightedIoUPercent,verifiedIoUPercent:r.actual.weightedIoUPercent,sourceMinusVerified:diff(prediction.summary.weightedIoUPercent,r.actual.weightedIoUPercent),views:prediction.summary.views.map(v=>({id:v.id,source:v.iouPercent,verified:r.actual.views.find(q=>q.id===v.id).iouPercent,difference:diff(v.iouPercent,r.actual.views.find(q=>q.id===v.id).iouPercent)})),features:prediction.features.regions.map(v=>({id:v.id,difference:diff(v.iouPercent,r.features.actual.regions.find(q=>q.id===v.id)?.iouPercent)}))};
   };
   sourceReport.search=sourceTrial.stats;sourceReport.comparison=choice;sourceReport.finalIoUPercent=best.actual.weightedIoUPercent;
   sourceReport.calibration=[sourceComparison(parent,incumbent),...sourceTrial.designs.map((d,i)=>sourceComparison(d,verified[i]))];
   assert(sourceReport.finalIoUPercent>=sourceReport.initialIoUPercent);
  }else sourceReport.reason=meshes?'No independently rendered support/panel seed.':'Pinned source bundles not supplied; source search withheld.';
  fs.writeFileSync(path.join(dest,'source-frontier.json'),JSON.stringify(sourceReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'source-frontier',seedId:sourceReport.seedId,preferredId:sourceReport.comparison?.preferredId??parent.id,improved:sourceReport.comparison?.improved??false,initialIoUPercent:sourceReport.initialIoUPercent,finalIoUPercent:sourceReport.finalIoUPercent,search:sourceReport.search?{proposals:sourceReport.search.proposals,sourceTrials:sourceReport.search.proxyTrials,hullFiltered:sourceReport.search.hullFiltered,cache:sourceReport.search.sourceRasterCache}:null,candidates:sourceReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,featureGain:c.featureGain,status:c.status,reason:c.reason})),calibration:sourceReport.calibration?.map(c=>({id:c.id,source:c.sourceIoUPercent,verified:c.verifiedIoUPercent,error:c.sourceMinusVerified})),reason:sourceReport.reason}));

  // Eighth stage: remove only a bounded dependency closure near a residual
  // station and add support then skin. All earlier winners remain eligible.
  if(sourceReport.comparison?.improved){parent=sourceDesigns.find(d=>d.id===sourceReport.comparison.preferredId);incumbent=sourceResults.find(r=>r.id===parent.id);}
  const localRows=[...planned.designs,...panelDesigns,...sourceDesigns].map(d=>({d,r:[...supportResults,...panelResults,...sourceResults].find(r=>r.id===d.id)})).filter(x=>x.r?.actual.valid&&x.r?.nominal.valid).sort((a,b)=>b.r.actual.weightedIoUPercent-a.r.actual.weightedIoUPercent||a.d.id.localeCompare(b.d.id)),
   seedRow=localRows[0],localReport={schema:'technic-cad-local-support-correction-v1',parentId:parent.id,seedId:seedRow?.d.id??null,initialIoUPercent:incumbent.actual.weightedIoUPercent,finalIoUPercent:incumbent.actual.weightedIoUPercent,physicalFitCertified:false};
  let coordinatedReport={schema:'technic-cad-coordinated-local-repair-v1',parentId:parent.id,seedId:seedRow?.d.id??null,initialIoUPercent:incumbent.actual.weightedIoUPercent,finalIoUPercent:incumbent.actual.weightedIoUPercent,physicalFitCertified:false};
  let compensationParent=parent,compensationIncumbent=incumbent,compensationRows=localRows.slice();
  let replanReport={schema:'technic-cad-conflict-replan-v1',parentId:parent.id,seedId:seedRow?.d.id??null,initialIoUPercent:incumbent.actual.weightedIoUPercent,finalIoUPercent:incumbent.actual.weightedIoUPercent,physicalFitCertified:false};
  if(meshes&&seedRow){
   const LD=require('./cad-local-demand.cjs'),fixedFocus=Features.focus(incumbent.features.actual),pg=Source.guide(ref,parent,meshes,features,fixedFocus),sg=Source.guide(ref,seedRow.d,meshes,features,fixedFocus),
    trial=ME.cadLocalRepair(study,id,parent,seedRow.d,pg,sg,part=>!!require('../cad-native-parts').parts[part]),prepared=F.unpack(ref),demand=sg.localDemand(target,pg.assess(parent.placements),sg.assess(seedRow.d.placements));
   assert.deepEqual(trial.stats.demand,demand.report);assert(trial.designs.length<=trial.policy.maxDesigns);
   for(const d of trial.designs){
    assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=parent.hullScore&&d.localRepair.newSupport.length>0&&d.localRepair.newSkin.length>0);
    assert.deepEqual(d.bodyModules.slice(0,d.localRepair.retained.length),seedRow.d.bodyModules.filter(m=>d.localRepair.retained.includes(m.id)));
    assert(d.localRepair.removed.every(id=>!d.bodyModules.some(m=>m.id===id)));
   }
   const verified=trial.designs.map(d=>render(d,features)),globalChoice=F.chooseFeatureRevision(ref,designs[0],parent,incumbent,trial.designs,verified,features);
   function actualVisual(d){
     const mesh=F.loadVerified(d,path.join(dest,d.id)),nominal=N.geometry({placements:d.placements,ground:d.ground});
     return {sourceMasks:prepared.frames.map(f=>F.project(mesh,f)),nominalMasks:prepared.frames.map(f=>N.raster(nominal,f,true))};
   }
   const baseline=trial.designs.length?actualVisual(seedRow.d):null,measurements=trial.designs.map(d=>{
     const measure=demand.window(d.localRepair.stations),a=measure(baseline),b=measure(actualVisual(d)),
      gain=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?Math.round((y-x)*1e4)/1e4:null;
     return {id:d.id,stations:d.localRepair.stations,before:a,after:b,sourceGain:gain(a.source,b.source),nominalGain:gain(a.nominal,b.nominal),basis:'verified-leocad-local-mask-and-nominal'};
   }),choice=LD.selectLocal(globalChoice,measurements,trial.policy.minimumLocalGain),best=choice.improved?verified.find(r=>r.id===choice.preferredId):incumbent;
   localReport.search=trial.stats;localReport.comparison=choice;localReport.finalIoUPercent=best.actual.weightedIoUPercent;assert(localReport.finalIoUPercent>=localReport.initialIoUPercent);
   // Compose independently rendered, valid local patches from the SAME
   // diagnostic seed. Even if a single repair won, keep the original windows
   // and test the combined assembly against the newly accepted incumbent.
   const coordParent=choice.improved?trial.designs.find(d=>d.id===choice.preferredId):parent,coordIncumbent=best,
    coordFocus=Features.focus(coordIncumbent.features.actual),cp=Source.guide(ref,coordParent,meshes,features,coordFocus),cs=Source.guide(ref,seedRow.d,meshes,features,coordFocus),
    patches=trial.designs.filter((d,i)=>verified[i].actual.valid&&verified[i].nominal.valid),
    coordinated=ME.cadCoordinatedRepair(study,id,coordParent,seedRow.d,patches,cp,cs,demand,part=>!!require('../cad-native-parts').parts[part]);
   assert(coordinated.designs.length<=coordinated.policy.maxDesigns);
   for(const d of coordinated.designs){
    assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=coordParent.hullScore&&d.coordinatedRepairs.length>=2);
    const removed=new Set(d.coordinatedRepairs.flatMap(r=>r.removed)),retained=seedRow.d.bodyModules.filter(m=>!removed.has(m.id));
    assert.deepEqual(d.bodyModules.slice(0,retained.length),retained);
   }
   const independent=coordinated.designs.map(d=>render(d,features)),globalCombined=F.chooseFeatureRevision(ref,designs[0],coordParent,coordIncumbent,coordinated.designs,independent,features),
    combinedMeasurements=coordinated.designs.map(d=>{
      const v=actualVisual(d),windows=d.coordinatedRepairs.map(r=>{
        const measure=demand.window(r.stations),a=measure(baseline),b=measure(v),gain=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?Math.round((y-x)*1e4)/1e4:null;
        return {patchId:r.patchId,region:r.region,stations:r.stations,before:a,after:b,sourceGain:gain(a.source,b.source),nominalGain:gain(a.nominal,b.nominal)};
      });
      return {id:d.id,windows,basis:'verified-leocad-local-mask-and-nominal'};
    }),combinedChoice=LD.selectCoordinated(globalCombined,coordinated.designs,combinedMeasurements,coordinated.policy.minimumLocalGain),combinedBest=combinedChoice.improved?independent.find(r=>r.id===combinedChoice.preferredId):coordIncumbent;
   coordinatedReport={...coordinatedReport,parentId:coordParent.id,initialIoUPercent:coordIncumbent.actual.weightedIoUPercent,finalIoUPercent:combinedBest.actual.weightedIoUPercent,search:coordinated.stats,comparison:combinedChoice};
   if(patches.length<2)coordinatedReport.reason='Fewer than two independently rendered valid seed-relative patches.';
   assert(coordinatedReport.finalIoUPercent>=coordinatedReport.initialIoUPercent);
   // Tenth stage: reconstruct the exact failed compositions and cut only
   // attributed fresh modules. Never promote an invalid aggregate or refit
   // the original local windows to a new candidate.
   const repairParent=combinedChoice.improved?coordinated.designs.find(d=>d.id===combinedChoice.preferredId):coordParent,repairIncumbent=combinedBest,
    repairFocus=Features.focus(repairIncumbent.features.actual),rp=Source.guide(ref,repairParent,meshes,features,repairFocus),rs=Source.guide(ref,seedRow.d,meshes,features,repairFocus),
    replanned=ME.cadConflictReplan(study,id,repairParent,seedRow.d,patches,rp,rs,demand,part=>!!require('../cad-native-parts').parts[part]);
   assert(replanned.designs.length<=replanned.policy.maxDesigns);
   for(const d of replanned.designs){
     assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=repairParent.hullScore&&d.coordinatedRepairs.length>=2&&d.moduleCount<=replanned.policy.maxModules);
     assert(d.replan.removed.every(id=>!d.bodyModules.some(m=>m.id===id)));
     const original=[...seedRow.d.bodyModules,...patches.flatMap(q=>q.bodyModules.filter(m=>q.localRepair.newSupport.includes(m.id)||q.localRepair.newSkin.includes(m.id)))];
     for(const id of [...d.replan.retained,...d.replan.restored])assert.deepEqual(d.bodyModules.find(m=>m.id===id),original.find(m=>m.id===id));
   }
   const repairedEvidence=replanned.designs.map(d=>render(d,features)),globalReplan=F.chooseFeatureRevision(ref,designs[0],repairParent,repairIncumbent,replanned.designs,repairedEvidence,features),
    repairedMeasurements=replanned.designs.map(d=>{
     const v=actualVisual(d),windows=d.coordinatedRepairs.map(r=>{
       const measure=demand.window(r.stations),a=measure(baseline),b=measure(v),gain=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?Math.round((y-x)*1e4)/1e4:null;
       return {patchId:r.patchId,region:r.region,stations:r.stations,before:a,after:b,sourceGain:gain(a.source,b.source),nominalGain:gain(a.nominal,b.nominal)};
     });return {id:d.id,windows,basis:'verified-leocad-local-mask-and-nominal'};
    }),repairChoice=LD.selectCoordinated(globalReplan,replanned.designs,repairedMeasurements,replanned.policy.minimumLocalGain),repairBest=repairChoice.improved?repairedEvidence.find(r=>r.id===repairChoice.preferredId):repairIncumbent;
   replanReport={...replanReport,parentId:repairParent.id,initialIoUPercent:repairIncumbent.actual.weightedIoUPercent,finalIoUPercent:repairBest.actual.weightedIoUPercent,search:replanned.stats,comparison:repairChoice};
   if(patches.length<2)replanReport.reason='Fewer than two independently rendered valid seed-relative patches.';
   assert(replanReport.finalIoUPercent>=replanReport.initialIoUPercent);
   compensationParent=repairChoice.improved?replanned.designs.find(d=>d.id===repairChoice.preferredId):repairParent;
   compensationIncumbent=repairBest;
   compensationRows.push(...trial.designs.map((d,i)=>({d,r:verified[i]})),...coordinated.designs.map((d,i)=>({d,r:independent[i]})),...replanned.designs.map((d,i)=>({d,r:repairedEvidence[i]})));



  }else localReport.reason=meshes?'No independently rendered local seed.':'Pinned source bundles not supplied.';
  fs.writeFileSync(path.join(dest,'local-correction.json'),JSON.stringify(localReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'local-correction',seedId:localReport.seedId,preferredId:localReport.comparison?.preferredId??parent.id,improved:localReport.comparison?.improved??false,initialIoUPercent:localReport.initialIoUPercent,finalIoUPercent:localReport.finalIoUPercent,proposals:localReport.search?.proposals??0,branches:localReport.search?.branches.map(b=>({region:b.region,root:b.root,removed:b.removed,supportSteps:b.supportSteps.length,panelSteps:b.panelSteps.length,reason:b.reason})),candidates:localReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,localGain:c.localEvidence,status:c.status,reason:c.reason})),reason:localReport.reason}));

  if(!coordinatedReport.search)coordinatedReport.reason=localReport.reason;
  fs.writeFileSync(path.join(dest,'coordinated-repair.json'),JSON.stringify(coordinatedReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'coordinated-repair',parentId:coordinatedReport.parentId,seedId:coordinatedReport.seedId,preferredId:coordinatedReport.comparison?.preferredId??coordinatedReport.parentId,improved:coordinatedReport.comparison?.improved??false,initialIoUPercent:coordinatedReport.initialIoUPercent,finalIoUPercent:coordinatedReport.finalIoUPercent,attempts:coordinatedReport.search?.attempts,candidates:coordinatedReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,regions:c.coordinatedEvidence,status:c.status,reason:c.reason})),reason:coordinatedReport.reason}));

  if(!replanReport.search)replanReport.reason=localReport.reason;
  fs.writeFileSync(path.join(dest,'conflict-replan.json'),JSON.stringify(replanReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'conflict-replan',parentId:replanReport.parentId,seedId:replanReport.seedId,preferredId:replanReport.comparison?.preferredId??replanReport.parentId,improved:replanReport.comparison?.improved??false,initialIoUPercent:replanReport.initialIoUPercent,finalIoUPercent:replanReport.finalIoUPercent,search:replanReport.search?{proposals:replanReport.search.proposals,sourceTrials:replanReport.search.sourceTrials,fullAudits:replanReport.search.fullAudits,groups:replanReport.search.groups}:null,candidates:replanReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,regions:c.coordinatedEvidence,status:c.status,reason:c.reason})),reason:replanReport.reason}));

  // Eleventh stage does not require a qualifying local patch or combined
  // design. Both the independently accepted incumbent and a valid,
  // stronger diagnostic candidate can seed direct feature repair.
  const compensationReport={schema:'technic-cad-feature-compensation-report-v1',parentId:compensationParent.id,initialIoUPercent:compensationIncumbent.actual.weightedIoUPercent,finalIoUPercent:compensationIncumbent.actual.weightedIoUPercent,physicalFitCertified:false,seeds:[]};
  let jointReport={schema:'technic-cad-joint-feature-compensation-report-v1',parentId:compensationParent.id,initialIoUPercent:compensationIncumbent.actual.weightedIoUPercent,finalIoUPercent:compensationIncumbent.actual.weightedIoUPercent,physicalFitCertified:false,seeds:[]};
  if(meshes){
   const prepared=F.unpack(ref),actualVisual=d=>{
    const mesh=F.loadVerified(d,path.join(dest,d.id)),nominal=N.geometry({placements:d.placements,ground:d.ground});
    return {sourceMasks:prepared.frames.map(f=>F.project(mesh,f)),nominalMasks:prepared.frames.map(f=>N.raster(nominal,f,true))};
   },key=d=>d.placements.map(p=>[p.part,p.position,p.axis,p.along].join('/')).sort().join(';'),
    byScore=compensationRows.filter(x=>x.r?.actual.valid&&x.r?.nominal.valid&&x.d.id!==compensationParent.id&&key(x.d)!==key(compensationParent)).sort((a,b)=>b.r.actual.weightedIoUPercent-a.r.actual.weightedIoUPercent||a.d.id.localeCompare(b.d.id)),
    seeds=[{d:compensationParent,r:compensationIncumbent},...byScore.slice(0,1)],fixedFocus=Features.focus(compensationIncumbent.features.actual),
    incumbentVisual=actualVisual(compensationParent),pg=Source.guide(ref,compensationParent,meshes,features,fixedFocus),plans=new Map(),lanes=[];
   for(const [i,row] of seeds.entries()){
    const sv=actualVisual(row.d),focusPlan=features.compensation(target,incumbentVisual,sv),guide=Source.guide(ref,row.d,meshes,features,fixedFocus);
    const trial=ME.cadFeatureCompensation(study,id,compensationParent,row.d,pg,guide,focusPlan,i,part=>!!require('../cad-native-parts').parts[part]);
    assert(trial.designs.length<=trial.policy.maxDesigns);
    for(const d of trial.designs){
     assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=compensationParent.hullScore&&d.moduleCount<=trial.policy.maxModules&&d.seedId===row.d.id&&d.compensation.repairHash===focusPlan.report.repairHash);
     for(const id of d.compensation.retained)assert.deepEqual(d.bodyModules.find(m=>m.id===id),row.d.bodyModules.find(m=>m.id===id));
    }
    plans.set(row.d.id,{focusPlan,sv});lanes.push(trial.designs);
    compensationReport.seeds.push({id:row.d.id,actual:row.r.actual.weightedIoUPercent,plan:focusPlan.report,search:trial.stats,candidateIds:trial.designs.map(d=>d.id)});
   }
   const safe=(a,b)=>a.predictedDeficits.worst-b.predictedDeficits.worst||a.predictedDeficits.total-b.predictedDeficits.total||b.predictedIoUPercent-a.predictedIoUPercent||a.id.localeCompare(b.id),
    short=[],seen=new Set([key(compensationParent)]);
   // Preserve a render slot for each seed lane, then compete the remaining
   // candidates against the common incumbent. No duplicate physical pose.
   for(const list of [...lanes,lanes.flat()])for(const d of list.slice().sort(safe)){if(seen.has(key(d)))continue;short.push(d);seen.add(key(d));break;}
   const finalists=short.slice(0,3),evidence=finalists.map(d=>render(d,features)),choice=F.chooseFeatureRevision(ref,designs[0],compensationParent,compensationIncumbent,finalists,evidence,features),measurements=finalists.map(d=>{
    const {focusPlan,sv}=plans.get(d.seedId),targetId=d.compensation.id;
    return {id:d.id,seedId:d.seedId,targetId,repairHash:focusPlan.report.repairHash,before:focusPlan.measure(targetId,sv),after:focusPlan.measure(targetId,actualVisual(d)),basis:'verified-leocad-fixed-feature-and-nominal'};
   }),selected=Features.selectCompensation(choice,finalists,measurements),best=selected.improved?evidence.find(r=>r.id===selected.preferredId):compensationIncumbent;
   compensationReport.comparison=selected;compensationReport.finalIoUPercent=best.actual.weightedIoUPercent;
   assert(compensationReport.finalIoUPercent>=compensationReport.initialIoUPercent);
   // Stage twelve coordinates both frozen targets on the same original seed.
   // The previous single-feature winner, if any, is now the incumbent.
   const jointParent=selected.improved?finalists.find(d=>d.id===selected.preferredId):compensationParent,
    jointIncumbent=best,jointFocus=Features.focus(jointIncumbent.features.actual),jp=Source.guide(ref,jointParent,meshes,features,jointFocus),jointLanes=[];
   jointReport={...jointReport,parentId:jointParent.id,initialIoUPercent:jointIncumbent.actual.weightedIoUPercent,finalIoUPercent:jointIncumbent.actual.weightedIoUPercent};
   for(const [i,row] of seeds.entries()){
     const {focusPlan}=plans.get(row.d.id),guide=Source.guide(ref,row.d,meshes,features,jointFocus);
     const proposed=ME.cadJointFeatureCompensation(study,id,jointParent,row.d,lanes[i],jp,guide,focusPlan,i,part=>!!require('../cad-native-parts').parts[part]);
     assert(proposed.designs.length<=proposed.policy.maxDesigns);
     for(const d of proposed.designs){
       assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=jointParent.hullScore&&d.moduleCount<=proposed.policy.maxModules&&d.seedId===row.d.id&&d.joint.repairHash===focusPlan.report.repairHash);
       for(const id of d.joint.retained)assert.deepEqual(d.bodyModules.find(m=>m.id===id),row.d.bodyModules.find(m=>m.id===id));
     }
     jointLanes.push(proposed.designs);jointReport.seeds.push({id:row.d.id,actual:row.r.actual.weightedIoUPercent,targets:focusPlan.report.targets.map(t=>t.id),search:proposed.stats,candidateIds:proposed.designs.map(d=>d.id)});
   }
   const jointShort=[],jointSeen=new Set([key(jointParent),...lanes.flat().map(key)]),jointRank=(a,b)=>a.predictedJointQuality.worst-b.predictedJointQuality.worst||a.predictedJointQuality.total-b.predictedJointQuality.total||safe(a,b);
   for(const list of [...jointLanes,jointLanes.flat()])for(const d of list.slice().sort(jointRank)){if(jointSeen.has(key(d)))continue;jointShort.push(d);jointSeen.add(key(d));break;}
   const jointFinalists=jointShort.slice(0,3),jointEvidence=jointFinalists.map(d=>render(d,features)),jointChoice=F.chooseFeatureRevision(ref,designs[0],jointParent,jointIncumbent,jointFinalists,jointEvidence,features),jointMeasurements=jointFinalists.map(d=>{
     const {focusPlan,sv}=plans.get(d.seedId),v=actualVisual(d);
     return {id:d.id,seedId:d.seedId,repairHash:focusPlan.report.repairHash,windows:d.joint.targetIds.map(id=>({id,before:focusPlan.measure(id,sv),after:focusPlan.measure(id,v)})),basis:'verified-leocad-joint-fixed-feature-and-nominal'};
   }),jointSelected=Features.selectJointCompensation(jointChoice,jointFinalists,jointMeasurements),jointBest=jointSelected.improved?jointEvidence.find(r=>r.id===jointSelected.preferredId):jointIncumbent;
   jointReport.comparison=jointSelected;jointReport.finalIoUPercent=jointBest.actual.weightedIoUPercent;
   assert(jointReport.finalIoUPercent>=jointReport.initialIoUPercent);

  }else compensationReport.reason='Pinned source bundles not supplied.';
  fs.writeFileSync(path.join(dest,'feature-compensation.json'),JSON.stringify(compensationReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'feature-compensation',parentId:compensationReport.parentId,seeds:compensationReport.seeds.map(s=>({id:s.id,actual:s.actual,targets:s.plan.targets.map(t=>({id:t.id,loss:t.loss,residual:t.residual,stations:t.stations.length})),search:{proposals:s.search.proposals,fullAudits:s.search.fullAudits,sourceTrials:s.search.sourceTrials,targets:s.search.targets},candidates:s.candidateIds})),preferredId:compensationReport.comparison?.preferredId??compensationReport.parentId,improved:compensationReport.comparison?.improved??false,initialIoUPercent:compensationReport.initialIoUPercent,finalIoUPercent:compensationReport.finalIoUPercent,candidates:compensationReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,target:c.compensationEvidence,status:c.status,reason:c.reason})),reason:compensationReport.reason}));
  if(!meshes)jointReport.reason='Pinned source bundles not supplied.';
  fs.writeFileSync(path.join(dest,'joint-feature-compensation.json'),JSON.stringify(jointReport,null,2)+'\n');
  console.log(JSON.stringify({type,phase:'joint-feature-compensation',parentId:jointReport.parentId,seeds:jointReport.seeds,preferredId:jointReport.comparison?.preferredId??jointReport.parentId,improved:jointReport.comparison?.improved??false,initialIoUPercent:jointReport.initialIoUPercent,finalIoUPercent:jointReport.finalIoUPercent,candidates:jointReport.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,targets:c.jointFeatureEvidence,status:c.status,reason:c.reason})),reason:jointReport.reason}));

 }
}
if(require.main===module){const [mode,input,out,sourceDir,vehicle]=process.argv.slice(2);if(mode==='prepare'&&input)prepare(input,out);else if(mode==='run'&&input&&out)run(input,out,sourceDir,vehicle);else throw Error('Usage: cad-feedback-benchmark.cjs prepare <inputs> [van|hatchback] | run <inputs> <evidence> [pinned-source-dir] [van|hatchback]');}
module.exports={syntheticPrepared,context,prepare,run,selectedTypes};
