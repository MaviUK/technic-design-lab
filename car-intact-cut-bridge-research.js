/* Hypothetical support-cut projection. Never remove original stock just
 * to free a bore or make space: every proposal is enumerated against the
 * intact connected model, and full originals/mates must be preserved. */
'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),S=require('./car-nominal-support-paths'),D=require('./car-replacement-original-debt-research'),Bridge=require('./car-component-bridge-research'),Mixed=require('./car-mixed-seat-component-bridge-research'),H=require('./car-access-sha256');
const hash=x=>H.hash(JSON.stringify(x)),flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false},sum=a=>a.reduce((n,x)=>n+x,0),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pair=(a,b)=>JSON.stringify([a,b].sort());
function projection(g,cut){
 A(g.validation.ok&&g.validation.components.length===1);const checked=g.cuts.find(x=>x.type===cut.type&&x.id===cut.id);
 A(checked&&same(checked,cut),'Projection must match a freshly derived original fastening cut');
 const excluded=new Set(cut.skipPart?[cut.skipPart]:[]),placed=new Set(g.placed.map(p=>p.id)),separated=new Set(cut.separated),out=new Map();
 A(separated.size&&[...separated].every(x=>placed.has(x)&&!excluded.has(x)&&!g.roots.has(x)));
 // Ignore mechanically unrelated targets (rim/tyre-only edges). Verify that
 // all other nominal fastening edges genuinely lie within their projected side.
 for(const id of placed)if(!excluded.has(id))out.set(id,separated.has(id)?1:0);
 for(const [k,r] of g.links){if(k===cut.skipLink||excluded.has(r.a)||excluded.has(r.b))continue;
 if(out.get(r.a)!==out.get(r.b))A.fail('Projection crosses an intact structural fastening pair');}
 A(new Set(out.values()).size===2);return out;
}
function crosses(o,partition){
 const ids=new Set(o.added.map(p=>p.id)),adj=new Map(),edge=(a,b)=>{if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a);};
 for(const r of o.roots){if(!ids.has(r.shaft)&&!ids.has(r.host))return false; if(!ids.has(r.shaft)&&!partition.has(r.shaft)||!ids.has(r.host)&&!partition.has(r.host))continue;edge(r.shaft,r.host);}
 const seen=new Set();
 for(const x of ids){if(seen.has(x))continue;const q=[x],sides=new Set();while(q.length){const y=q.pop();if(ids.has(y)){if(seen.has(y))continue;seen.add(y);for(const z of adj.get(y)??[])q.push(z);}else if(partition.has(y))sides.add(partition.get(y));}if(sides.size===2)return true;}
 return false;
}
function exactCandidate(seed,o,projected=null){
 const old=C.validateAssembly(seed.placements),ids=new Set(o.added.map(p=>p.id));if(!old.ok||ids.size!==o.added.length||seed.placements.some(p=>ids.has(p.id))||seed.placements.length+o.added.length>C.MAX)return null;
 const placements=seed.placements.concat(o.added),validation=C.validateAssembly(placements);if(!validation.ok||validation.components.length!==1)return null;
 const prior=new Set(validation.mates.map(m=>JSON.stringify(m)));if(!old.mates.every(m=>prior.has(JSON.stringify(m))))return null;
 const actual=validation.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft));if(actual.length!==o.roots.length||!o.roots.every(r=>actual.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 if(projected&&!crosses({added:o.added,roots:actual},projected))return null;
 if(!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return null;
 return {...seed,placements,validation,bom:C.billOfMaterials(placements),researchCutBridges:{groups:[...(seed.researchCutBridges?.groups??[]),{added:o.added.map(p=>p.id),oldRoots:o.roots,physicalFitCertified:false}]},physicalFitCertified:false,buildabilityPromoted:false};
}
function cutFocus(original,current){
 const old=new Map(original.cuts.map(c=>[c.type+'/'+c.id,c])),vulnerable={part:new Set(original.summary.vulnerablePartTargets),mate:new Set(original.summary.vulnerableMateTargets)};
 return current.cuts.map(c=>{const excess=c.lost.filter(id=>!old.get(c.type+'/'+c.id)?.lost.includes(id)),newTargets=c.lost.filter(id=>!vulnerable[c.type].has(id));return {c,weight:Math.max(0,c.count-original.summary[c.type==='part'?'maxPartLoss':'maxMateLoss'])+3*excess.length+8*newTargets.length,excess,newTargets};}).filter(x=>x.weight>0).sort((a,b)=>b.weight-a.weight||a.c.id.localeCompare(b.c.id));
}
function enumerate(seed,g,cut,tag,{maxPoses=200000,maxMixedPoses=100000,maxOptions=18000,maxMixedOptions=8000}={}){
 const partition=projection(g,cut),used=new Set(g.validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),free=g.placed.filter(p=>partition.has(p.id)).flatMap(p=>p.ports.filter(q=>q.type==='round'&&q.depth===1&&!used.has(q.id))),outside=free.filter(q=>partition.get(q.owner)===0),inside=free.filter(q=>partition.get(q.owner)===1),distance=(a,b)=>a.center.reduce((n,x,i)=>n+(x-b.center[i])**2,0),required=inside.filter(a=>outside.some(b=>distance(a,b)<=256)).map(p=>p.id);
 const beam=required.length?Bridge.enumerate(seed.placements,{cutPartition:partition,requiredHosts:required,tag:tag+'-beam',maxPoses,maxOptions}):{options:[],groups:[],stats:{required:0}};
 const mixes=['mixed','plate'].map(mode=>Mixed.enumerate(seed.placements,{cutPartition:partition,mode,tag:tag+'-'+mode,maxPoses:maxMixedPoses,maxOptions:maxMixedOptions}));
 const all=[...beam.options.map(o=>({...o,family:'beam'})),...beam.groups.map(o=>({...o,family:'beam-mirror'})),...mixes.flatMap(mix=>[...mix.options.map(o=>({...o,family:o.kind})),...mix.groups.map(o=>({...o,family:o.kind+'-mirror'}))])],seen=new Set(),options=[];
 for(const o of all){if(!crosses(o,partition))continue;const sig=hash(o.added.map(p=>[p.part,p.position,p.axis,p.along]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));if(seen.has(sig))continue;seen.add(sig);options.push({...o,sig,cutId:cut.id,partition});}
 return {options,stats:{cut:cut.id,beam:beam.stats,mixed:mixes.map(mix=>mix.stats),insideBores:inside.length,outsideBores:outside.length,required:required.length,stock:options.length}};
}
function supportOnly(metric){return Object.fromEntries(Object.entries(metric).filter(([k])=>k.startsWith('support/')));}
async function run(seed,ctx){
 let current=seed,metric=ctx.debt.evaluate(seed),diagnostics=[],accepted=[],old=ctx.debt.originalSupport;
 for(let step=0;step<5;step++){
  if(metric.eligible){const selected=await ctx.finish(current,metric);if(selected)return {selected,metric,diagnostics,accepted,...flags};}
  if(step===4)break;
  const g=S.graph(current.placements,ctx.roots,ctx.targets),focus=cutFocus(old,g).slice(0,5),row={step,focus:focus.map(x=>({id:x.c.id,weight:x.weight,excess:x.excess,newTargets:x.newTargets})),enumeration:[],tried:0,nominalImproved:0,accepted:0,roleRejected:0,nativeRejected:0};diagnostics.push(row);const all=[],projections=new Map(focus.map(x=>[x.c.id,projection(g,x.c)]));
  for(const [i,x] of focus.entries()){let e;try{e=enumerate(current,g,x.c,'cut-bridge-'+step+'-'+i);}catch(err){row.enumeration.push({cut:x.c.id,error:String(err)});continue;}row.enumeration.push(e.stats);for(const o of e.options){const benefit=sum(focus.map(y=>crosses(o,projections.get(y.c.id))?y.weight:0));all.push({...o,benefit});}}
  ctx.progress('MINIVAN_INTACT_CUT_ENUMERATION '+JSON.stringify(row),row);
  all.sort((a,b)=>b.benefit-a.benefit||a.added.length-b.added.length||a.sig.localeCompare(b.sig));
  const seen=new Set(),chosen=[],groups=new Map();for(const o of all){const k=o.family+'|'+o.cutId+'|'+o.added[0].part;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);}
  const push=o=>{if(chosen.length>=384||seen.has(o.sig))return;chosen.push(o);seen.add(o.sig);};for(const o of all.slice(0,192))push(o);
  for(let i=0;chosen.length<384;i++){let any=false;for(const a of groups.values())if(a[i]){any=true;push(a[i]);}if(!any)break;}
  const proposals=[];for(const o of chosen){row.tried++;const next=exactCandidate(current,o,o.partition);if(!next)continue;const s=S.compare(old,S.graph(next.placements,ctx.roots,ctx.targets)),v={};D.supportVector(s,v);if(!D.improved(supportOnly(metric.v),v))continue;row.nominalImproved++;proposals.push({next,o,gain:sum(Object.values(supportOnly(metric.v)))-sum(Object.values(v))});}
  proposals.sort((a,b)=>b.gain-a.gain||a.next.placements.length-b.next.placements.length||a.o.sig.localeCompare(b.o.sig));
  let winner=null;for(const p of proposals){const next=ctx.debt.evaluate(p.next);if(!D.improved(metric.v,next.v))continue;if(!ctx.checkRoles(p.next).eligible){row.roleRejected++;continue;}if(!ctx.checkNative(p.next).eligible){row.nativeRejected++;continue;}winner={...p,metric:next};break;}
  if(!winner){ctx.progress('MINIVAN_INTACT_CUT_WITHHELD '+JSON.stringify(row),row);break;}
  current=winner.next;metric=winner.metric;row.accepted=1;accepted.push({cut:winner.o.cutId,family:winner.o.family,groupParts:winner.o.added.length,hash:hash(current.placements),debt:metric.totals});ctx.progress('MINIVAN_INTACT_CUT_ACCEPTED '+JSON.stringify(accepted.at(-1)),row);
 }
 return {selected:null,candidate:current,metric,diagnostics,accepted,...flags};
}
module.exports=Object.freeze({projection,crosses,exactCandidate,cutFocus,enumerate,run});
