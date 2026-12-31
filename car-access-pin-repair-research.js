/* Research-only exact nominal fastener-removal search. A subset of existing
 * placements only. Predictions do not accept a design; replay complete
 * native geometry, retained feature roles, support and both access gates.
 * No strength, actual clutch, tool access or physical fit certification. */
'use strict';
const C=require('./connections'),Support=require('./car-nominal-support-paths'),Full=require('./cad-assembly-access'),H=require('./car-access-sha256');
const kinds=new Set(['beam','frame','technic-brick','plate','tile','slope','panel','curved-panel','connector']),types=new Set(['pin-joint','stud-pin-joint','stud-clutch','keyed','free-rotation']),stock=new Set(['2780','4274']),mechanism=/^(?:mount-|wheelbase-|steer|rack-|rear-axle|front-axle|gear-|coupling|suspension|drivetrain|hinge)/i;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),metrics=['partLossSum','mateLossSum','maxPartLoss','maxMateLoss'],sets=['vulnerablePartTargets','vulnerableMateTargets'];
function supportScreen(raw,roots,mates){
 const rootSet=new Set(roots),focus=raw.map(C.place).filter(p=>!rootSet.has(p.id)&&kinds.has(p.def.kind)).map(p=>p.id).sort(),focusSet=new Set(focus),nodes=raw.map(p=>p.id),links=new Map(),superId='@NOMINAL-ROOT@';
 if(nodes.includes(superId)||rootSet.size!==roots.length||roots.some(id=>!nodes.includes(id)))throw Error('Exact retained root identities required.');
 for(const m of mates){if(!types.has(m.type))continue;const k=JSON.stringify([m.host,m.shaft].sort()),a=links.get(k)??{u:m.host,v:m.shaft,count:0};a.count++;links.set(k,a);}
 function fast(remove=[]){
  const deleted=new Set(remove);if(deleted.size!==remove.length||remove.some(id=>rootSet.has(id)||focusSet.has(id)||!nodes.includes(id)))throw Error('Only non-target, non-root stock may be removed.');
  const adj=new Map(nodes.filter(n=>!deleted.has(n)).map(n=>[n,[]]));adj.set(superId,[]);
  const add=(u,v,c)=>{adj.get(u).push({v,c});adj.get(v).push({v:u,c});};for(const e of links.values())if(!deleted.has(e.u)&&!deleted.has(e.v))add(e.u,e.v,e.count);for(const r of roots)add(r,superId,2);
  const tin=new Map(),low=new Map(),tout=new Map(),order=[],partDiff=new Int32Array(nodes.length+2),mateDiff=new Int32Array(nodes.length+2),pLoss=[],mLoss=[];let tick=0;
  function dfs(u,parent){const start=tick++;tin.set(u,start);low.set(u,start);order.push(u);let count=focusSet.has(u)?1:0,total=0;for(const e of adj.get(u)){const v=e.v;if(v===parent)continue;if(tin.has(v)){low.set(u,Math.min(low.get(u),tin.get(v)));continue;}const sub=dfs(v,u);count+=sub;low.set(u,Math.min(low.get(u),low.get(v)));
   if(low.get(v)>=tin.get(u)&&u!==superId&&!rootSet.has(u)&&sub>0){total+=sub;partDiff[tin.get(v)]++;partDiff[tout.get(v)+1]--;}
   if(low.get(v)>tin.get(u)&&u!==superId&&e.c===1&&(!rootSet.has(u)||!rootSet.has(v))&&sub>0){mLoss.push(sub);mateDiff[tin.get(v)]++;mateDiff[tout.get(v)+1]--;}
  }tout.set(u,tick-1);if(total)pLoss.push(total);return count;}
  const found=dfs(superId,null);let pa=0,ma=0,pv=[],mv=[];for(let i=0;i<order.length;i++){pa+=partDiff[i];ma+=mateDiff[i];if(focusSet.has(order[i])){if(pa)pv.push(order[i]);if(ma)mv.push(order[i]);}}
  return {allFocus:found===focus.length,summary:{rootCount:roots.length,targetCount:focus.length,partCutCount:pLoss.length,mateCutCount:mLoss.length,partLossSum:pLoss.reduce((a,b)=>a+b,0),mateLossSum:mLoss.reduce((a,b)=>a+b,0),maxPartLoss:Math.max(0,...pLoss),maxMateLoss:Math.max(0,...mLoss),vulnerablePartTargets:pv.sort(),vulnerableMateTargets:mv.sort()}};
 }
 const baseline=fast(),full=Support.graph(raw,roots,focus);if(!baseline.allFocus||!Object.keys(baseline.summary).every(k=>eq(baseline.summary[k],full.summary[k])))throw Error('Fast support differential is not identical to full graph.');
 return {baseline:baseline.summary,focus,screen:remove=>{const next=fast(remove),a=baseline.summary,b=next.summary,eligible=next.allFocus&&sets.every(k=>b[k].every(id=>a[k].includes(id)))&&metrics.every(k=>b[k]<=a[k]);return {eligible,allFocus:next.allFocus,summary:b};}};
}
function create(raw,roots,report,{protectedIds=[]}={}){
 const access=Full.create(H.hash),verified=access.verify(raw,report);if(verified.status!=='nominal-cardinal-sequence-blocked')throw Error('Exact blocked original cardinal access report required.');
 const validation=C.validateAssembly(raw);if(!validation.ok||validation.components.length!==1)throw Error('Expected one nominal connected assembly.');
 const byId=new Map(raw.map(p=>[p.id,p])),protect=new Set([...roots,...protectedIds]),core=verified.blockedCore,idx=new Map(core.map((g,i)=>[g.groupId,i])),rows=core.flatMap((g,i)=>g.paths.map(p=>({i,blockers:p.blockers.map(b=>idx.get(b.groupId))}))),incoming=core.map(()=>[]);
 if(rows.some(p=>!p.blockers.length||p.blockers.some(i=>i===undefined)))throw Error('Invalid monotone blocked core.');
 rows.forEach((p,j)=>p.blockers.forEach(i=>incoming[i].push(j)));const counts=Int16Array.from(rows.map(p=>p.blockers.length)),allowed=core.filter(g=>g.partIds.length===1&&stock.has(byId.get(g.partIds[0])?.part)&&!protect.has(g.partIds[0])&&!mechanism.test(g.partIds[0])).map(g=>g.groupId),allow=new Set(allowed),support=supportScreen(raw,roots,validation.mates);
 function predict(remove){if(!Array.isArray(remove)||!remove.length||new Set(remove).size!==remove.length||remove.some(id=>!allow.has(id)))throw Error('Only approved blocked individual nominal pins admitted.');
  const left=counts.slice(),gone=new Uint8Array(core.length),queue=[],released=[];for(const id of remove){const i=idx.get(id);gone[i]=1;queue.push(i);}for(let j=0;j<queue.length;j++){for(const k of incoming[queue[j]])if(--left[k]===0){const i=rows[k].i;if(!gone[i]){gone[i]=1;queue.push(i);released.push(...core[i].partIds);}}}
  return {removed:remove.slice().sort(),released:released.sort(),releaseCount:released.length,remaining:verified.stats.residualParts-remove.length-released.length,physicalFitCertified:false};
 }
 function proposals({cap=32,beam=8,maxRemovals=10,seedCap=30,maxTrials=2500}={}){
  if(!Number.isInteger(cap)||cap<1||cap>200||!Number.isInteger(beam)||beam<1||beam>32||!Number.isInteger(maxRemovals)||maxRemovals<1||maxRemovals>16||!Number.isInteger(seedCap)||seedCap<1||seedCap>80||!Number.isInteger(maxTrials)||maxTrials<1||maxTrials>10000)throw Error('Bounded repair portfolio required.');
  const seen=new Set(),accepted=[],singles=[],stats={allowedPins:allowed.length,trials:0,positive:0,supportRejected:0,limited:false};const order=(a,b)=>b.releaseCount-a.releaseCount||a.removed.length-b.removed.length||a.removed.join('|').localeCompare(b.removed.join('|'));
  const test=ids=>{const arr=[...new Set(ids)].sort(),key=arr.join('|');if(!arr.length||arr.length>maxRemovals||seen.has(key))return null;if(stats.trials>=maxTrials){stats.limited=true;return null;}seen.add(key);stats.trials++;const p=predict(arr);if(!p.releaseCount)return null;stats.positive++;const g=support.screen(arr);if(!g.eligible){stats.supportRejected++;return null;}const r={...p,support:g.summary};accepted.push(r);return r;};
  for(const id of allowed){const r=test([id]);if(r)singles.push(r);}singles.sort(order);
  if(maxRemovals>=2){for(const p of rows)if(p.blockers.length===2){const ids=p.blockers.map(i=>core[i].groupId);if(ids.every(id=>allow.has(id)))test(ids);}const top=singles.slice(0,seedCap);for(let i=0;i<top.length;i++)for(let j=0;j<i;j++)test([...top[i].removed,...top[j].removed]);}
  const seeds=accepted.slice().sort(order).slice(0,seedCap);let frontier=seeds.slice(0,beam);for(let level=0;level<maxRemovals&&frontier.length&&!stats.limited;level++){const next=[];for(const f of frontier)for(const s of seeds){const r=test([...f.removed,...s.removed]);if(r)next.push(r);}frontier=next.sort(order).slice(0,beam);}
  return {candidates:accepted.sort(order).slice(0,cap),stats,baselineSupport:support.baseline,baselineResidual:verified.stats.residualParts,physicalFitCertified:false,releaseEligible:false};
 }
 return {predict,proposals,screenSupport:support.screen,supportBaseline:support.baseline,allowed:allowed.slice(),scope:'Hypothetical monotone residual peeling after removal of unchanged individual nominal pins; exact graph support parity is necessary, not sufficient. Complete original-source and access replay required.'};
}
module.exports=Object.freeze({create,supportScreen});
