'use strict';
/* Isolate exact original pickup source clashes and rigid extraction core.
 * No changes to the original or accepted models. A bounded deletion study
 * may identify invisible incidental supports but does not promote a model. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),FV=require('../car-fascia-visibility'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review');
const flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
(async()=>{
 const [file,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(file)),p=job.incumbent,base=job.base.placements,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));fs.mkdirSync(out,{recursive:true});A.equal(p.placements.length,457);A.equal(mesh.size,103);A(C.validateAssembly(p.placements).ok&&C.validateAssembly(base).ok);
 const raw=p.placements,by=new Map(raw.map(x=>[x.id,x])),old=C.validateAssembly(raw),clash=Clash.create(mesh),source=clash.screen(base,raw),access=await Access.review({id:'original-pickup-blocked-core',placements:raw},console.log),groups=access.report.blockedCore??[],blocked=new Set(groups.flatMap(g=>g.partIds));
 const protectedIds=new Set(base.map(x=>x.id));for(const q of [p.featureBodywork,p.fascia,p.cabinGlazing,p.endGlazing]){for(const id of Object.keys(q?.appearance??{}))protectedIds.add(id);for(const g of q?.groups??[])for(const id of g.partIds??[])protectedIds.add(id);}
 const pairs=source.nonMatingPositiveSurfaceIntersections.map(r=>({...r,ids:r.pair.split('/')}));A(pairs.every(r=>r.ids.length===2&&r.ids.every(id=>by.has(id))));const suspects=[...new Set(pairs.flatMap(r=>r.ids))],atlas=[...new Set(suspects.concat([...blocked]))].map(id=>({placement:by.get(id),protected:protectedIds.has(id),trapped:blocked.has(id),sourceClash:suspects.includes(id),mates:old.mates.filter(m=>m.host===id||m.shaft===id)}));
 const diag={parts:raw.length,sourceClashes:pairs,residual:access.report.stats.residualParts,blockedCore:groups,atlas,protectedIds:[...protectedIds],...flags};fs.writeFileSync(P.join(out,'original-diagnostics.json'),JSON.stringify(diag));console.log('PICKUP_SOURCE_CLASH_CORE '+JSON.stringify({parts:raw.length,residual:diag.residual,clashes:pairs.map(r=>({...r,placements:r.ids.map(id=>by.get(id)),protected:r.ids.map(id=>protectedIds.has(id)),trapped:r.ids.map(id=>blocked.has(id))})),blockedGroups:groups.map(g=>({ids:g.partIds,paths:g.paths?.map(q=>({direction:q.direction,blockers:q.blockers?.map(b=>b.groupId)}))})),...flags}));
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,p.mount.groundPlaneStuds),guard=FV.create(p,prep,mesh,{protectEstimated:true}),tests=[],removedSets=new Map();const allowed=suspects.filter(id=>!protectedIds.has(id));
 // Enumerate bounded source-clash hitting sets, plus all single suspects,
 // without ever removing a mounted base or original feature package.
 const covers=[],visit=(set,rest)=>{if(covers.length>=80||set.size>6)return;if(!rest.length){covers.push([...set]);return;}const r=rest[0];for(const id of r.ids.filter(id=>!protectedIds.has(id))){const n=new Set(set);n.add(id);visit(n,rest.filter(q=>!q.ids.includes(id)));}};visit(new Set(),pairs);for(const ids of allowed.map(id=>[id]).concat(covers)){const k=ids.slice().sort().join('|');if(ids.length)removedSets.set(k,ids);}
 for(const ids of [...removedSets.values()].slice(0,100)){
  let removed=new Set(ids),v,q;for(let n=0;n<3;n++){q=raw.filter(x=>!removed.has(x.id));v=C.validateAssembly(q);if(v.ok)break;
   // Only orphaned incidental pin/axle pieces and isolated non-protected
   // components are considered, never silently delete protected source detail.
   const next=new Set(removed);for(const c of v.components.slice().sort((a,b)=>b.length-a.length).slice(1))if(c.every(id=>!protectedIds.has(id))&&c.length<=8)for(const id of c)next.add(id);
   for(const m of q){const kind=C.place(m).def.kind;if(!protectedIds.has(m.id)&&['pin','stud-pin','axle','bush'].includes(kind)&&!v.mates.some(t=>t.host===m.id||t.shaft===m.id))next.add(m.id);}
   if(n===2||next.size===removed.size||next.size>10)break;removed=next;
  }
  const row={requested:ids,removed:[...removed],valid:!!v?.ok,issues:v?.issues?.slice(0,4)};tests.push(row);if(!v?.ok||[...removed].some(id=>protectedIds.has(id)))continue;
  const candidate={...p,placements:q,validation:v,bom:C.billOfMaterials(q)},src=exact.compare(p,candidate),retained=guard.compare(candidate),cl=clash.screen(base,q);row.source=src.foreground?.views;row.roles=retained.eligible;row.clashes=cl.nonMatingPositiveSurfaceIntersections.length;row.regions=Shape.preservesRegions(Shape.regionalReview(p).regions,Shape.regionalReview(candidate).regions);row.exterior=Accuracy.protectExterior(p,candidate,Skin);
  if(!src.eligible||!src.foreground?.eligible||!retained.eligible||!row.regions||!row.exterior||!cl.eligible)continue;
  const a=await Access.review({id:'pickup-local-removal-'+tests.length,placements:q},()=>{});row.residual=a.report.stats.residualParts;row.complete=a.report.status===Access.complete&&row.residual===0;console.log('PICKUP_INCIDENTAL_TEST '+JSON.stringify(row));if(row.complete){fs.writeFileSync(P.join(out,'research-candidate.json'),JSON.stringify({candidate,access:a,source:src,removed:[...removed],...flags}));break;}
 }
 fs.writeFileSync(P.join(out,'local-removal-tests.json'),JSON.stringify({tests,...flags}));console.log('PICKUP_LOCAL_REMOVAL_STUDY '+JSON.stringify({tests:tests.length,valid:tests.filter(r=>r.valid).length,sourceClean:tests.filter(r=>r.clashes===0).length,complete:tests.filter(r=>r.complete).length,examples:tests.filter(r=>r.valid).slice(0,10),...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
