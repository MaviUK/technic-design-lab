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
function prepare(out){
 fs.mkdirSync(out,{recursive:true});
 for(const [type,frontEnd] of [['van','left'],['hatchback','right']]){
  const {plan,pack}=fixture({type,frontEnd}),target=pack.target,study=ME.generate(pack,plan),candidate=study.candidates.find(c=>c.mountedPlacements?.length&&B.audit(c.mountedPlacements).complete);
  assert(candidate,'No mapped mounted-body candidate for '+type);
  const mapped=id=>!!require('../cad-native-parts').parts[id],newIds=new Set(require('./ldraw-cad-body.json').models);
  const legacy=ME.cadTrials(study,candidate.id,id=>mapped(id)&&!newIds.has(id));
  const expanded=ME.cadTrials(study,candidate.id,mapped,true);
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
  const results=designs.map(d=>{
   const file=path.join(dest,d.id+'.json'),dir=path.join(dest,d.id);fs.writeFileSync(file,JSON.stringify(d));W.run(file,dir);
   return F.evaluate(ref,d,F.loadVerified(d,dir));
  });
  const result=F.choose(ref,designs,results);
  fs.writeFileSync(path.join(dest,'feedback.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({type,preferredId:result.preferredId,improved:result.improved,candidates:result.candidates.map(c=>({id:c.id,parts:c.parts,status:c.status,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,scoredViews:c.actual.scoredViews,reason:c.reason}))}));
  assert(results.every(r=>r.actual.valid&&r.actual.scoredViews===9),'All synthetic target angles must register');
  // The benchmark should find at least one real-geometry improvement, not force selection.
  assert(result.improved,'Expected a connected improvement on synthetic '+type);
 }
}
if(require.main===module){const [mode,input,out]=process.argv.slice(2);if(mode==='prepare'&&input)prepare(input);else if(mode==='run'&&input&&out)run(input,out);else throw Error('Usage: cad-feedback-benchmark.cjs prepare <inputs> | run <inputs> <evidence>');}
module.exports={syntheticPrepared,prepare,run};
