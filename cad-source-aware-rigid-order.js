'use strict';
// Bounded source-aware rearrangement of the original rigid-operation
// partition. Does not change any part, alter the canonical guide, certify
// mating surfaces, or treat a withheld interval as a source collision.
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]),flip=a=>a.map(v=>-v||0),flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,matingSurfaceClearanceCertified:false,solidContainmentCertified:false,releaseEligible:false};
function createNominal(graph,assembly){
 const groups=new Map(graph.groups.map(g=>[g.id,g]));
 return function options(step,fixed){
  const ids=new Set(step.placementIds),moving=new Set(step.placementIds.map(id=>graph.byGroup.get(id))),rest=new Set([...fixed].map(id=>graph.byGroup.get(id)));
  if(moving.has(undefined)||rest.has(undefined)||[...moving].some(id=>rest.has(id)||!groups.get(id)?.ids.every(x=>ids.has(x)))||[...rest].some(id=>!groups.get(id)?.ids.every(x=>fixed.has(x))))throw Error('Rigid operation membership changed.');
  const first=groups.get([...moving][0]),out=[];
  for(const r of graph.paths.get(first.id)){
   if(moving.size===1&&!assembly.singleDirections(first).some(a=>same(a,r.direction)))continue;
   const paths=[...moving].map(id=>graph.paths.get(id).find(q=>same(q.direction,r.direction)));
   if(paths.some(q=>!q||q.blockers.some(b=>rest.has(b.groupId))))continue;
   const travelStuds=Math.max(...paths.map(q=>q.travelStuds));if(!Number.isFinite(travelStuds)||travelStuds<0)throw Error('Invalid rigid travel.');
   out.push({direction:flip(r.direction),travelStuds,removalLabel:r.directionLabel});
  }
  return out.sort((a,b)=>Number(same(b.direction,step.insertionDirection))-Number(same(a.direction,step.insertionDirection))||a.travelStuds-b.travelStuds||a.removalLabel.localeCompare(b.removalLabel));
 };
}
const originalMotion=(step,q)=>same(q.direction,step.insertionDirection)&&q.travelStuds===step.travelStuds;
function optimise(steps,baseline,graph,assembly,path,{lookahead=16,maxTrials=2200,maxMoves=160,progress=()=>{}}={}){
 const options=createNominal(graph,assembly),known=new Map(baseline.rows.map(r=>[r.key,r])),records=[],safe=new Set(['no-prior-parts','no-nonmating-pairs','nonmating-boundaries-separated']);let trials=0,moved=0,processed=0,withheld=0,changedDirections=0;
 function test(step,fixed,q){
   if(trials>=maxTrials)return null;trials++;const v=q.direction.map(x=>x*q.travelStuds),counts={};
   for(const a of step.placementIds)for(const b of fixed){const t=path.pair(a,b,v);counts[t.status]=(counts[t.status]??0)+1;if(t.status.startsWith('withheld-'))return null;}
   return {motion:q,counts};
 }
 function family(list,scope=[]){
  const queue=list.map((step,i)=>{const key=scope.concat(i+1).join('.'),base=known.get(key);if(!base||base.added!==step.placementIds.length||!same(base.direction,step.insertionDirection)||base.travelStuds!==step.travelStuds)throw Error('Original operation identity changed '+key);
   const nested=step.internalSteps?family(step.internalSteps,scope.concat(i+1)):null;return {step,key,base,nested};}).reverse();
  const remaining=new Set(queue.flatMap(x=>x.step.placementIds)),removed=[];
  // No operation can split a native rigid group. Each recursive family is
  // reordered independently, then the entire candidate is audited anew.
  if(remaining.size!==queue.reduce((n,x)=>n+x.step.placementIds.length,0))throw Error('Duplicate operation membership');
  while(queue.length){
   const fixedFor=row=>{const q=new Set(remaining);for(const id of row.step.placementIds)q.delete(id);return q;},first=queue[0],fixed=fixedFor(first),directions=options(first.step,fixed),original=directions.find(q=>originalMotion(first.step,q));
   if(!original)throw Error('Original earliest remaining removal became invalid '+first.key);
   let ix=0,res=null,status='withheld';
   // The earliest not removed member of the original reverse removal order
   // has only a subset of its original predecessors remaining. A proven
   // source-clear pair against the original superset stays clear.
   if(safe.has(first.base.status)){res={motion:original,counts:null};status='original-proof-subset';}
   else{
    for(const q of directions){res=test(first.step,fixed,q);if(res){status='rechecked-source-separated';break;}}
    if(!res&&moved<maxMoves&&trials<maxTrials)for(let i=1;i<Math.min(queue.length,lookahead+1);i++){
      const row=queue[i],other=fixedFor(row),dir=options(row.step,other);
      if(!dir.length)continue;
      for(const q of dir){res=test(row.step,other,q);if(res)break;}
      if(res){ix=i;status='reordered-source-separated';moved++;break;}if(trials>=maxTrials)break;
    }
   }
   const row=queue.splice(ix,1)[0],chosen=res?.motion??original;
   if(!res)withheld++;if(!originalMotion(row.step,chosen))changedDirections++;
   for(const id of row.step.placementIds)remaining.delete(id);
   removed.push({row,motion:chosen,status});processed++;if(processed%80===0)progress('Source-aware rigid-order study · '+processed+' operations, '+moved+' reordered, '+withheld+' unresolved…');
  }
  if(remaining.size)throw Error('Incomplete original family coverage.');
  return removed.reverse().map((x,i)=>{const {row,motion,status}=x;records.push({originalKey:row.key,newLocalNumber:i+1,parts:row.step.placementIds.slice(),motion,status,...flags});
   return {number:i+1,originalKey:row.key,placementIds:row.step.placementIds.slice(),insertionDirection:motion.direction,travelStuds:motion.travelStuds,...(row.nested?{internalSteps:row.nested}:{}),...flags};});
 }
 const schedule=family(steps);
 if(processed!==baseline.operations||records.length!==processed||new Set(records.map(r=>r.originalKey)).size!==processed)throw Error('Original operation identity was lost.');
 return {schema:'technic-source-aware-fixed-partition-order-research-v1',schedule,records,processed,trials,moved,withheld,changedDirections,lookahead,maxTrials,maxMoves,...flags};
}
function validate(schedule,original,graph,assembly){
 const options=createNominal(graph,assembly),by=new Map();let count=0;
 function index(list,scope=[]){for(const [i,s] of list.entries()){const key=scope.concat(i+1).join('.');by.set(key,s);if(s.internalSteps)index(s.internalSteps,scope.concat(i+1));}}
 index(original);const seen=new Set();
 function walk(list,expected,parentOriginal=''){const prefix=new Set();for(const [i,s] of list.entries()){
  const o=by.get(s.originalKey);if(!o||s.originalKey.split('.').slice(0,-1).join('.')!==parentOriginal||seen.has(s.originalKey)||s.number!==i+1||!same(s.placementIds,o.placementIds)||s.placementIds.some(id=>!expected.has(id)||prefix.has(id))||!!s.internalSteps!==!!o.internalSteps||s.physicalFitCertified!==false)throw Error('Research order changed rigid membership.');
  seen.add(s.originalKey);if(s.internalSteps)walk(s.internalSteps,new Set(o.placementIds),s.originalKey);if(!options(s,prefix).some(q=>originalMotion(s,q)))throw Error('Research order has an invalid nominal motion.');
  for(const id of s.placementIds)prefix.add(id);count++;
 }if(prefix.size!==expected.size)throw Error('Research order omitted a rigid member.');}
 walk(schedule,new Set(original.flatMap(s=>s.placementIds)));if(count!==by.size)throw Error('Research order omitted a canonical operation.');return {count,nominalWitnessCoverage:true,originalPartitionUnchanged:true,...flags};
}
module.exports={createNominal,optimise,validate};
