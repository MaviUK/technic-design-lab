'use strict';
// Fixed-order directions only. The source report remains an immutable nominal
// witness; no alternate is accepted as a physically buildable instruction.
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]),flip=a=>a.map(v=>-v||0);
function choices(step,prefix,graph,assembly){
 const groups=new Map(graph.groups.map(g=>[g.id,g])),ids=new Set(step.placementIds),moving=new Set(step.placementIds.map(id=>graph.byGroup.get(id))),fixed=new Set([...prefix].map(id=>graph.byGroup.get(id)));
 if(moving.has(undefined)||fixed.has(undefined)||[...moving].some(id=>fixed.has(id)||!groups.get(id)?.ids.every(p=>ids.has(p)))||[...fixed].some(id=>!groups.get(id)?.ids.every(p=>prefix.has(p))))throw Error('Fixed/moving native group membership changed.');
 const movingIds=[...moving],first=groups.get(movingIds[0]),all=graph.paths.get(first.id),out=[];
 for(const option of all){
  const direction=option.direction;
  if(movingIds.length===1&&!assembly.singleDirections(first).some(a=>same(a,direction)))continue;
  const paths=movingIds.map(id=>graph.paths.get(id).find(q=>same(q.direction,direction)));
  if(paths.some(q=>!q||q.blockers.some(b=>fixed.has(b.groupId))))continue;
  const travel=Math.max(...paths.map(q=>q.travelStuds));
  if(!Number.isFinite(travel)||travel<0)throw Error('Invalid nominal travel.');
  out.push({direction:flip(direction),removalLabel:option.directionLabel,travelStuds:travel});
 }
 // Exact predecessor sequence must be a member of the regenerated nominal
 // directions. We never introduce paths not offered by the same blocker model.
 if(!out.some(q=>same(q.direction,step.insertionDirection)&&Math.abs(q.travelStuds-step.travelStuds)<1e-9))throw Error('Original nominal insertion direction is no longer admissible.');
 return out.filter(q=>!same(q.direction,step.insertionDirection)).sort((a,b)=>a.travelStuds-b.travelStuds||a.removalLabel.localeCompare(b.removalLabel));
}
function search(steps,baseline,graph,assembly,path,{progress=()=>{},maxAlternatives=2000}={}){
 const known=new Map(baseline.rows.map(r=>[r.key,r])),results=[],counts={};let audited=0,attempted=0,improved=0;
 function walk(list,scope=[]){
  const prefix=new Set();
  for(const [i,step] of list.entries()){
   const key=scope.concat(i+1).join('.'),base=known.get(key);
   if(step.internalSteps)walk(step.internalSteps,scope.concat(i+1));
   if(!base||base.added!==step.placementIds.length||base.prior!==prefix.size||!same(base.direction,step.insertionDirection)||base.travelStuds!==step.travelStuds)throw Error('Original path identity changed at '+key);
   audited++;
   if(base.status==='nonmating-boundaries-withheld'){
    const alternatives=choices(step,prefix,graph,assembly),trials=[];let selected=null;
    for(const alt of alternatives){
     if(attempted>=maxAlternatives){trials.push({status:'withheld-alternative-budget'});break;}
     attempted++;
     const v=alt.direction.map(x=>x*alt.travelStuds),seen={};let failure=null;
     outer:for(const moving of step.placementIds)for(const fixed of prefix){
      const t=path.pair(moving,fixed,v);seen[t.status]=(seen[t.status]??0)+1;
      if(t.status.startsWith('withheld-')){failure={moving,fixed,status:t.status,interval:t.interval};break outer;}
     }
     const trial={...alt,pairs:seen,status:failure?'withheld':'nonmating-boundaries-separated',...(failure?{failure}:{})};trials.push(trial);
     if(!failure){selected=trial;improved++;break;}
    }
    const status=selected?'alternative-nonmating-boundaries-separated':!alternatives.length?'no-other-nominal-direction':trials.some(t=>t.status==='withheld-alternative-budget'||t.failure?.status==='withheld-budget')?'withheld-budget':'all-tested-directions-withheld';
    counts[status]=(counts[status]??0)+1;results.push({key,originalDirection:step.insertionDirection,originalTravel:step.travelStuds,parts:step.placementIds.slice(),nominalAlternatives:alternatives.length,selected,trials,status,physicalFitCertified:false});
    if(results.length%40===0)progress('Alternate fixed-order paths · '+results.length+' withheld operations; '+improved+' alternatives separated…');
   }
   for(const id of step.placementIds)prefix.add(id);
  }
 }
 walk(steps);
 if(audited!==baseline.operations||results.length!==baseline.rows.filter(r=>r.status==='nonmating-boundaries-withheld').length)throw Error('Original guide operation coverage changed.');
 return {schema:'technic-fixed-order-native-path-alternative-study-v1',audited,attempted,improved,counts,results,sourceOrderUnchanged:true,matingSurfaceClearanceCertified:false,solidContainmentCertified:false,physicalFitCertified:false,sourceContinuousMotionAccepted:false,releaseEligible:false};
}
module.exports={choices,search};
