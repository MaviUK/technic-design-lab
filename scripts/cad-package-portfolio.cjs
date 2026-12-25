#!/usr/bin/env node
// Synthetic-only multi-package comparison. Every family is regenerated and
// audited against its own complete package before any external CAD scoring.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ME=require('../car-mechanical-integration'),F=require('./cad-fixed-frame.cjs'),Features=require('./cad-feature-feedback.cjs'),V=require('../car-visual-feedback'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),W=require('./leocad-worker.cjs'),fixture=require('./cad-portfolio-fixture.cjs'),{syntheticPrepared}=require('./cad-feedback-benchmark.cjs');
const types=['coupe','pickup','estate'],mapped=id=>!!require('../cad-native-parts').parts[id],signature=(p)=>F.hash(JSON.stringify(p));
function context(type){
 if(!types.includes(type))throw Error('Unknown synthetic portfolio family.');
 const {pack,plan,target}=fixture(type),study=ME.generate(pack,plan),portfolio=ME.cadPackagePortfolio(study,mapped),reference=F.pack(syntheticPrepared(target)),features=Features.prepare(F.unpack(reference),plan);
 return {reference,portfolio,features,originalPackageId:study.candidates.find(c=>c.id===study.summary.preferredId)?.pkg.id??null};
}
function comparableMechanical(a,b){
 const aSpent=new Set(a.mechanical.consumedBays.map(z=>z.id)),bSpent=new Set(b.mechanical.consumedBays.map(z=>z.id)),corridor=f=>f.mechanical.remainingZones.find(z=>z.id==='transmission'),length=f=>{const c=corridor(f);return c?c.box.max[0]-c.box.min[0]:0;};
 const offsets=f=>f.mechanical.mounts.map(m=>Math.max(...m.offsetFromReferenceStuds.map(Math.abs))),as=offsets(a),bs=offsets(b);
 return b.mechanical.bearingContacts>=a.mechanical.bearingContacts&&[...bSpent].every(id=>aSpent.has(id))&&length(b)+1e-7>=length(a)&&bs.every((x,i)=>x<=as[i]+1e-7);
}
function crossGate(parent,next,features){
 const {family:a,design:d,result:b}=parent,{family:c,design:e,result:r}=next;
 if(!comparableMechanical(a,c)||e.hullScore+1e-7<d.hullScore)return 'Mechanical reservations, wheel contacts, offsets or hull regressed.';
 const va=V.decision(b.actual,r.actual),vn=V.decision(b.nominal,r.nominal);
 if(!va.ok||!vn.ok)return va.reason??('Nominal: '+vn.reason);
 if(!b.actual.views.filter(v=>v.weight===1).every(v=>Number.isFinite(v.rawIoUPercent)&&Number.isFinite(r.actual.views.find(q=>q.id===v.id)?.rawIoUPercent)&&r.actual.views.find(q=>q.id===v.id).rawIoUPercent+V.policy.maxTrustedViewLoss+1e-6>=v.rawIoUPercent))return 'Reviewed raw silhouette regressed.';
 if(b.features?.actual?.specHash!==features.specHash||r.features?.actual?.specHash!==features.specHash||b.features?.nominal?.specHash!==features.specHash||r.features?.nominal?.specHash!==features.specHash)throw Error('Portfolio feature reference changed.');
 const ids=Features.focus(b.features.actual).map(q=>q.id),fa=Features.decision(b.features.actual,r.features.actual,ids),fn=Features.decision(b.features.nominal,r.features.nominal,ids);
 return !fa.ok?fa.reason:!fn.ok?'Nominal feature: '+fn.reason:null;
}
function select(reference,portfolio,results,features,originalPackageId){
 const designs=portfolio.families.flatMap(f=>f.designs),ids=new Set(designs.map(d=>d.id));
 if(portfolio.physicalFitCertified!==false||ids.size!==designs.length||results.length!==designs.length||new Set(results.map(x=>x.id)).size!==results.length||results.some(x=>!ids.has(x.id)))throw Error('Invalid package evidence family.');
 const rows=[],eligible=[];
 for(const family of portfolio.families){
   if(!family.designs.length||family.designs.some(d=>d.familyId!==family.id||d.physicalFitCertified!==false)||family.mechanical.mounts.length!==4||family.zones.some(z=>z.status!=='reserved'))throw Error('Incomplete portfolio family.');
   const rs=family.designs.map(d=>results.find(x=>x.id===d.id));
   if(rs.some(r=>!r?.actual.valid||!r.nominal.valid||r.actual.scoredViews!==9||r.features?.actual?.specHash!==features.specHash||r.features?.nominal?.specHash!==features.specHash))throw Error('Missing independent nine-view evidence.');
   const choice=F.choose(reference,family.designs,rs),design=family.designs.find(d=>d.id===choice.preferredId),result=rs.find(r=>r.id===design.id);
   rows.push({id:family.id,kind:family.kind,packageId:family.packageId,config:family.config,changes:family.changes,choice,bodyStudy:choice.improved,physicalFitCertified:false});
   if(choice.improved)eligible.push({family,design,result});
 }
 const incumbent=eligible.find(x=>x.family.kind==='original'&&x.family.packageId===originalPackageId),rank=(a,b)=>b.result.actual.weightedIoUPercent-a.result.actual.weightedIoUPercent||b.result.nominal.weightedIoUPercent-a.result.nominal.weightedIoUPercent||a.design.placements.length-b.design.placements.length||a.design.id.localeCompare(b.design.id),
   comparisons=eligible.filter(x=>x!==incumbent).map(x=>({id:x.design.id,reason:incumbent?crossGate(incumbent,x,features):'No previously verified original body incumbent for this fixture.'})),
   improved=incumbent?eligible.filter(x=>comparisons.some(c=>c.id===x.design.id&&c.reason===null)).sort(rank)[0]:null;
 // New cases with no original body are exploratory verified alternatives,
 // not evidence that an existing design was improved or a physical build.
 const best=improved??incumbent??eligible.slice().sort(rank)[0];
 return {schema:'technic-cad-package-portfolio-review-v1',referenceHash:signature(reference),originalId:incumbent?.design.id??null,preferredId:best?.design.id??null,status:improved?'verified-cross-package-improvement':incumbent?'verified-original-retained':best?'verified-exploratory-body-study':'withheld',families:rows,comparisons,physicalFitCertified:false,completedVehicle:false};
}
function prepare(out){
 fs.mkdirSync(out,{recursive:true});
 for(const type of types){
  const {reference,portfolio,originalPackageId}=context(type),dir=path.join(out,type);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'portfolio.json'),JSON.stringify({reference,portfolio,originalPackageId}));
  console.log(type,JSON.stringify({originalPackageId,families:portfolio.families.map(f=>({id:f.id,config:f.config,changes:f.changes,designs:f.designs.map(d=>[d.id,d.placements.length,d.moduleCount])})),diagnostics:portfolio.diagnostics}));
 }
}
function run(input,out){
 for(const type of types){
  const data=JSON.parse(fs.readFileSync(path.join(input,type,'portfolio.json'),'utf8')),fresh=context(type),dir=path.join(out,type);fs.mkdirSync(dir,{recursive:true});
  assert.equal(signature(data),signature({reference:fresh.reference,portfolio:fresh.portfolio,originalPackageId:fresh.originalPackageId}),'Saved package, chassis, bay or body differs from regenerated audited search.');
  const {reference,portfolio,originalPackageId}=data,results=[],seen=new Map();
  fs.copyFileSync(path.join(input,type,'portfolio.json'),path.join(dir,'portfolio.json'));
  for(const d of portfolio.families.flatMap(f=>f.designs)){
   const file=path.join(dir,d.id+'.json'),folder=path.join(dir,d.id),key=signature(B.exportModel(d.placements).ldr);
   fs.writeFileSync(file,JSON.stringify(d));
   if(seen.has(key))fs.cpSync(seen.get(key),folder,{recursive:true});else{W.run(file,folder);seen.set(key,folder);}
   results.push(F.evaluate(reference,d,F.loadVerified(d,folder),fresh.features));
  }
  const result=select(reference,portfolio,results,fresh.features,originalPackageId);
  fs.writeFileSync(path.join(dir,'review.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({type,status:result.status,preferredId:result.preferredId,originalId:result.originalId,comparisons:result.comparisons,candidates:result.families.map(f=>({id:f.id,preferredId:f.choice.preferredId,choices:f.choice.candidates.map(c=>({id:c.id,status:c.status,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,reason:c.reason}))}))}));
 }
}
if(require.main===module){const [mode,input,out]=process.argv.slice(2);if(mode==='prepare'&&input)prepare(input);else if(mode==='run'&&input&&out)run(input,out);else throw Error('Usage: cad-package-portfolio.cjs prepare <inputs> | run <inputs> <evidence>');}
module.exports={types,context,select,crossGate,comparableMechanical,prepare,run};
