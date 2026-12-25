#!/usr/bin/env node
// Synthetic target and original mounted-body searches only on public CI.
// Run on a local trusted CAD host; do not transmit user photos to CI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),F=require('./cad-fixed-frame.cjs'),ME=require('../car-mechanical-integration'),W=require('./leocad-worker.cjs'),fixture=require('../car-mechanical-fixture.cjs'),B=require('../cad-bridge');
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
 return {target,study,id:candidate.id};
}
function prepare(out){
 fs.mkdirSync(out,{recursive:true});
 for(const [type,frontEnd] of [['van','left'],['hatchback','right']]){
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
function run(input,out){
 fs.mkdirSync(out,{recursive:true});
 for(const type of ['van','hatchback']){
  const folder=path.join(input,type),ref=JSON.parse(fs.readFileSync(path.join(folder,'reference.json'))),designs=JSON.parse(fs.readFileSync(path.join(folder,'designs.json'))),dest=path.join(out,type);
  fs.mkdirSync(dest,{recursive:true});fs.copyFileSync(path.join(folder,'reference.json'),path.join(dest,'reference.json'));fs.copyFileSync(path.join(folder,'designs.json'),path.join(dest,'designs.json'));
  function render(d){
   const file=path.join(dest,d.id+'.json'),dir=path.join(dest,d.id);fs.writeFileSync(file,JSON.stringify(d));W.run(file,dir);
   return F.evaluate(ref,d,F.loadVerified(d,dir));
  }
  const results=designs.map(render);
  const result=F.choose(ref,designs,results);
  fs.writeFileSync(path.join(dest,'feedback.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({type,preferredId:result.preferredId,improved:result.improved,candidates:result.candidates.map(c=>({id:c.id,parts:c.parts,status:c.status,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,scoredViews:c.actual.scoredViews,reason:c.reason}))}));
  assert(results.every(r=>r.actual.valid&&r.actual.scoredViews===9),'All synthetic target angles must register');
  // The benchmark should find at least one real-geometry improvement, not force selection.
  assert(result.improved,'Expected a connected improvement on synthetic '+type);
  // The independent CAD-selected winner, not the nominal favourite, drives
  // each subsequent search. Every proposed revision receives fresh evidence.
  const {target,study,id}=context(type,ref.frontEnd);
  assert.deepEqual(F.pack(syntheticPrepared(target)),ref);
  let parent=designs.find(d=>d.id===result.preferredId),parentResult=results.find(r=>r.id===parent.id);
  const initialId=parent.id,initialScore=parentResult.actual.weightedIoUPercent,rounds=[];
  for(let i=1;i<=2;i++){
   const advisor=F.verifiedGuide(ref,parent,path.join(dest,parent.id));
   assert.equal(advisor.designHash,F.hash(JSON.stringify(parent)));assert.equal(advisor.basis,'leocad-worker-verified');assert.deepEqual(advisor.summary,parentResult.actual);
   const {designs:trials,stats}=ME.cadRevisions(study,id,parent,advisor,i,part=>!!require('../cad-native-parts').parts[part]);
   assert(trials.every(t=>B.audit(t.placements).complete));
   const verified=trials.map(render),selection=F.chooseRevision(ref,designs[0],parent,parentResult,trials,verified);
   rounds.push({...selection,guidance:advisor.guidance,search:stats,proposals:trials.map(t=>({id:t.id,kind:t.revisionKind,removedModules:t.removedModules,replacementModules:t.replacementModules,predictedIoUPercent:t.predictedIoUPercent,parts:t.placements.length}))});
   console.log(JSON.stringify({type,round:i,parent:parent.id,preferredId:selection.preferredId,improved:selection.improved,proposals:rounds.at(-1).proposals,candidates:selection.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,status:c.status,reason:c.reason}))}));
   if(!selection.improved)break;
   parent=trials.find(t=>t.id===selection.preferredId);parentResult=verified.find(r=>r.id===parent.id);
  }
  const report={schema:'technic-cad-revision-loop-v1',initialId,initialScore,preferredId:parent.id,finalScore:parentResult.actual.weightedIoUPercent,rounds,physicalFitCertified:false};
  assert(report.finalScore>=report.initialScore);fs.writeFileSync(path.join(dest,'repair-loop.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({type,initialScore,finalScore:report.finalScore,preferredId:parent.id,rounds:rounds.length}));

 }
}
if(require.main===module){const [mode,input,out]=process.argv.slice(2);if(mode==='prepare'&&input)prepare(input);else if(mode==='run'&&input&&out)run(input,out);else throw Error('Usage: cad-feedback-benchmark.cjs prepare <inputs> | run <inputs> <evidence>');}
module.exports={syntheticPrepared,context,prepare,run};
