/* Hierarchical extension of v1.30 conservative, fixed-orientation access.
 * Does not invent connectors, loosen collisions or assume a whole blocked
 * component is buildable merely because it can be translated as a unit. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-assembly-access'):root.TechnicCadAssemblyAccess);
 if(local)module.exports=api;else root.TechnicCadRigidAccess=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Assembly){
 'use strict';
 function create(hash){
 if(typeof hash!=='function')throw Error('A bound SHA-256 fingerprint provider is required.');
 const A=Assembly.create(hash);
const schema='technic-cad-rigid-sequence-v1',policy=Object.freeze({maxClusterParts:24,maxClusterGroups:24,maxDepth:3,maxStates:24,maxInnerStates:8,maxClosuresPerState:36,maxChildren:6,maxEvaluatedClusters:180,chapterMaxParts:24});
const scope='Bounded hierarchical construction using the v1.30 nominal paired blocker model. Connected rigid groups may translate together in cardinal directions only; each must have a separately replayable internal assembly sequence and documented exposed seats. Preassembled rim/tyre fit and pin release remain conditional. No flexible motion, rotation, actual rigidity, hand/tool access, clutch, strength or physical buildability verified.';
const directions=['+X','-X','+Y','-Y','+Z','-Z'],key=ids=>[...ids].sort().join('\0'),flip=a=>a.map(v=>-v||0),label=a=>(a.find(v=>v)>0?'+':'-')+'XYZ'[a.findIndex(v=>v)],same=(a,b)=>String(a)===String(b);
function setup(raw){
 const graph=A.rigidGraph(raw);
 if(graph.issues)return {graph};
 const groups=new Map(graph.groups.map(g=>[g.id,g])),partGroup=graph.byGroup,rawFor=ids=>raw.filter(p=>ids.has(partGroup.get(p.id))),parts=ids=>[...ids].reduce((n,id)=>n+groups.get(id).ids.length,0),all=new Set(groups.keys()),
  path=(id,dir)=>graph.paths.get(id).find(q=>q.directionLabel===dir),
  inside=(m,set)=>set.has(partGroup.get(m.shaft))&&set.has(partGroup.get(m.host)),
  outsideMate=(m,set)=>set.has(partGroup.get(m.shaft))!==set.has(partGroup.get(m.host));
 const cache=new Map();
 function clusterCheck(set){
   const k=key(set);if(cache.has(k))return cache.get(k);
   let result=null;
   if(set.size>=2&&set.size<=policy.maxClusterGroups&&parts(set)<=policy.maxClusterParts&&A.connectedGroups(set,graph.supportEdges).length===1){
    const subset=rawFor(set),validation=C.validateAssembly(subset),exposed=graph.mates.filter(m=>outsideMate(m,set)),partial=[];
    const valid=validation.issues.every(issue=>{
     if(issue.code!=='PIN_NOT_SEATED'||issue.parts.length!==1)return false;
     const id=issue.parts[0],mates=graph.mates.filter(m=>m.shaft===id&&m.type==='pin-joint'),local=mates.filter(m=>inside(m,set));
     if(mates.length!==2||local.length!==1||!set.has(partGroup.get(id)))return false;
     partial.push({pinId:id,internalSeat:local[0],externalSeat:mates.find(m=>!inside(m,set))});return true;
    });
    // No loose rods, disconnected groups, preview parts, or static overlap.
    // A partly seated 2L pin is permitted only with one genuine seated host
    // in the group and the other exact host outside it in the final model.
    if(valid)result={parts:subset.map(r=>r.id),exposedMates:exposed,partialPins:partial,conditionalRigidity:true,physicalFitCertified:false};
   }
   cache.set(k,result);return result;
 }
 function move(set,remaining,dir,internal=null,check=null){
   const ids=[...set].sort(),paths=ids.map(id=>path(id,dir)),boundaryMates=graph.mates.filter(m=>outsideMate(m,set)&&remaining.has(partGroup.get(m.shaft))&&remaining.has(partGroup.get(m.host)));
   if(paths.some(q=>!q||q.blockers.some(b=>remaining.has(b.groupId)&&!set.has(b.groupId))))throw Error('Rigid translation has external blockers.');
   const direction=paths[0].direction,travelStuds=Math.max(...paths.map(q=>q.travelStuds)),placementIds=ids.flatMap(id=>groups.get(id).ids);
   return {kind:ids.length===1?'single-group':'rigid-subassembly',groupIds:ids,placementIds,fromDirection:direction,fromDirectionLabel:dir,insertionDirection:flip(direction),insertionDirectionLabel:label(flip(direction)),travelStuds,boundaryMates,conditional:ids.length===1?groups.get(ids[0]).conditional:'unmeasured-rigid-subassembly',...(internal?{internalRemoval:internal,internalEvidence:check}:{}),physicalFitCertified:false};
 }
 function rank(id){const g=groups.get(id),k=g.parts[0].def.kind;return g.conditional?0:['pin','stud-pin'].includes(k)?1:['axle','bush'].includes(k)?2:['panel','curved-panel','connector'].includes(k)?3:4;}
 function peel(initial){
   const remaining=new Set(initial),removed=[];
   while(remaining.size){
    const ready=[],counts=A.removalComponentCounts(remaining,graph.supportEdges);
    for(const id of remaining){
     const g=groups.get(id),opts=graph.paths.get(id).filter(q=>A.singleDirections(g).some(a=>same(a,q.direction))&&q.blockers.every(b=>!remaining.has(b.groupId)));
     if(!opts.length)continue;
     ready.push({id,opts,components:counts.get(id)});
    }
    if(!ready.length)break;
    ready.sort((a,b)=>a.components-b.components||rank(a.id)-rank(b.id)||a.id.localeCompare(b.id));
    const q=ready[0],dir=q.opts.slice().sort((a,b)=>a.travelStuds-b.travelStuds||a.directionLabel.localeCompare(b.directionLabel))[0].directionLabel;
    removed.push(move(new Set([q.id]),remaining,dir));remaining.delete(q.id);
   }
   return {remaining,removed};
 }
 function closures(remaining,stats){
   const unique=new Map();
   for(const seed of [...remaining].sort())for(const dir of directions){
    const set=new Set([seed]),queue=[seed];let maxed=false;
    while(queue.length){
     const id=queue.pop(),q=path(id,dir);
     for(const b of q.blockers)if(remaining.has(b.groupId)&&!set.has(b.groupId)){set.add(b.groupId);queue.push(b.groupId);}
     if(set.size>policy.maxClusterGroups||parts(set)>policy.maxClusterParts){maxed=true;break;}
    }
    stats.closureHypotheses++;
    if(maxed){stats.clusterSizeWithheld++;continue;}
    if(set.size<=1||set.size>=remaining.size||A.connectedGroups(set,graph.supportEdges).length!==1)continue;
    const k=key(set),old=unique.get(k),entry={set,dir,parts:parts(set),key:k};
    if(!old||dir.localeCompare(old.dir)<0)unique.set(k,entry);
   }
   // Preserve both compact and larger alternatives; no claim of exhaustive
   // partition search. Identical member sets have the same internal problem.
   const rows=[...unique.values()],order=[],seen=new Set(),add=q=>{if(q&&!seen.has(q.key)&&order.length<policy.maxClosuresPerState){seen.add(q.key);order.push(q);}};
   const small=rows.slice().sort((a,b)=>a.parts-b.parts||a.key.localeCompare(b.key)),large=rows.slice().sort((a,b)=>b.parts-a.parts||a.key.localeCompare(b.key));
   for(let i=0;i<rows.length&&order.length<policy.maxClosuresPerState;i++){add(small[i]);add(large[i]);}
   stats.uniqueClosures+=rows.length;if(rows.length>order.length)stats.shortlistWithheld+=rows.length-order.length;
   return order;
 }
 return {graph,groups,all,parts,rawFor,clusterCheck,move,peel,closures,path,partGroup};
}
function solve(ctx,initial,stats,depth=0,cache=new Map()){
 const start=ctx.peel(initial),priority=(a,b)=>ctx.parts(a.remaining)-ctx.parts(b.remaining)||a.removed.length-b.removed.length||key(a.remaining).localeCompare(key(b.remaining));
 let best=start;if(!start.remaining.size)return start;if(depth>=policy.maxDepth){stats.depthLimitWithheld++;return start;}
 const queue=[start],seen=new Set([key(start.remaining)]),stateBudget=depth?policy.maxInnerStates:policy.maxStates;let count=0;
 while(queue.length&&count<stateBudget&&stats.evaluatedClusters<policy.maxEvaluatedClusters){
  queue.sort(priority);const state=queue.shift();count++;stats.states++;if(depth)stats.innerStates++;
  if(!state.remaining.size)return state;
  const children=[];
  for(const q of ctx.closures(state.remaining,stats)){
   if(stats.evaluatedClusters>=policy.maxEvaluatedClusters){stats.budgetLimited=true;break;}
   const check=ctx.clusterCheck(q.set);if(!check){stats.staticClusterRejected++;continue;}
   const cacheKey=(policy.maxDepth-depth)+'|'+q.key;let inner=cache.get(cacheKey);
   if(!inner){stats.evaluatedClusters++;inner=solve(ctx,q.set,stats,depth+1,cache);cache.set(cacheKey,inner);}
   if(inner.remaining.size){stats.internalBlocked++;continue;}
   stats.constructibleClusters++;
   const rest=new Set(state.remaining);for(const id of q.set)rest.delete(id);
   const step=ctx.move(q.set,state.remaining,q.dir,inner.removed,check),tail=ctx.peel(rest),child={remaining:tail.remaining,removed:[...state.removed,step,...tail.removed]};
   if(priority(child,best)<0)best=child;
   if(!child.remaining.size)return child;
   const k=key(child.remaining);if(!seen.has(k)){seen.add(k);children.push(child);}
  }
  children.sort(priority);if(children.length>policy.maxChildren)stats.branchWithheld+=children.length-policy.maxChildren;
  queue.push(...children.slice(0,policy.maxChildren));
 }
 if(queue.length||stats.evaluatedClusters>=policy.maxEvaluatedClusters)stats.budgetLimited=true;
 return best;
}
function buildSteps(ctx,removals){
 const prefix=new Set(),shaftMates=ctx.graph.mates.filter(m=>['pin-joint','stud-pin-joint','free-rotation','keyed'].includes(m.type)),shaftIds=[...new Set(shaftMates.map(m=>m.shaft))];
 return removals.slice().reverse().map((r,i)=>{
  for(const id of r.groupIds)prefix.add(id);
  const incompleteShaftSeats=[];
  for(const id of shaftIds){
   if(!prefix.has(ctx.partGroup.get(id)))continue;
   const final=shaftMates.filter(m=>m.shaft===id),present=final.filter(m=>prefix.has(ctx.partGroup.get(m.host)));
   if(present.length<final.length)incompleteShaftSeats.push({shaftId:id,seated:present.length,finalSeats:final.length,missingHosts:final.filter(m=>!prefix.has(ctx.partGroup.get(m.host))).map(m=>m.host)});
  }
  const supportGroups=A.connectedGroups(prefix,ctx.graph.supportEdges).length;
  return {number:i+1,kind:r.kind,placementIds:r.placementIds,insertionDirection:r.insertionDirection,insertionDirectionLabel:r.insertionDirectionLabel,travelStuds:r.travelStuds,finalBoundaryMates:r.boundaryMates,conditional:r.conditional,supportGroups,incompleteShaftSeats,temporarySupportMayBeRequired:supportGroups>1||incompleteShaftSeats.some(q=>!q.seated)||!!r.internalRemoval,...(r.internalRemoval?{internalSteps:buildSteps(ctx,r.internalRemoval),internalEvidence:r.internalEvidence}:{}),physicalFitCertified:false};
 });
}
function replay(ctx,initial,removals){
 const active=new Set(initial);
 for(const r of removals){
   const set=new Set(r.groupIds);
   if(!set.size||set.size!==r.groupIds.length||[...set].some(id=>!active.has(id)))throw Error('Sequence operation repeats or changes group membership.');
   if(set.size===1){
    const id=r.groupIds[0];if(!A.singleDirections(ctx.groups.get(id)).some(a=>same(a,r.fromDirection))||r.internalRemoval)throw Error('Single operation uses unsupported path.');
   }else{
    const check=ctx.clusterCheck(set);
    if(!check||!Array.isArray(r.internalRemoval)||!r.internalRemoval.length||replay(ctx,set,r.internalRemoval).size)throw Error('Subassembly lacks complete independent internal construction.');
    if(JSON.stringify(check)!==JSON.stringify(r.internalEvidence))throw Error('Subassembly final seat evidence changed.');
   }
   const expected=ctx.move(set,active,r.fromDirectionLabel,r.internalRemoval??null,r.internalEvidence??null);
   if(JSON.stringify(expected)!==JSON.stringify(r))throw Error('Rigid translation or boundary mate evidence changed.');
   for(const id of set)active.delete(id);
 }
 return active;
}
function analyse(raw){
 const ctx=setup(raw),base=ctx.graph.base,report={schema,scope,policy,designHash:base.designHash,partCount:base.partCount,staticValid:base.staticValid,nativeMapped:base.nativeMapped,bom:base.bom,nativeInventory:base.nativeInventory,physicalFitCertified:false,issues:ctx.graph.issues??[],status:'review-needed',steps:[],chapters:[],removals:[],blockedCore:[]};
 if(ctx.graph.issues){report.status='static-or-native-rejected';return report;}
 const initial=ctx.peel(ctx.all),stats={closureHypotheses:0,clusterSizeWithheld:0,uniqueClosures:0,shortlistWithheld:0,staticClusterRejected:0,evaluatedClusters:0,internalBlocked:0,constructibleClusters:0,states:0,innerStates:0,branchWithheld:0,depthLimitWithheld:0,budgetLimited:false};
 const solved=initial.remaining.size?solve(ctx,ctx.all,stats):initial,active=replay(ctx,ctx.all,solved.removed);
 if(key(active)!==key(solved.remaining))throw Error('Internal replay residual differs.');
 const counts=moves=>moves.reduce((n,m)=>n+(m.internalRemoval?1+counts(m.internalRemoval):0),0);
 report.stats={...stats,scopeLimitsApplied:stats.budgetLimited||stats.clusterSizeWithheld>0||stats.shortlistWithheld>0||stats.branchWithheld>0||stats.depthLimitWithheld>0,singletonResidualParts:ctx.parts(initial.remaining),residualParts:ctx.parts(active),removedParts:raw.length-ctx.parts(active),rigidOperations:counts(solved.removed),topLevelOperations:solved.removed.length};
 report.removals=solved.removed;
 report.subassemblyWitnesses=solved.removed.filter(m=>m.internalRemoval).map(m=>({placementIds:m.placementIds,insertionDirection:m.insertionDirection,travelStuds:m.travelStuds,boundaryMates:m.boundaryMates,internalEvidence:m.internalEvidence,internalSteps:buildSteps(ctx,m.internalRemoval),physicalFitCertified:false}));
 if(active.size){
   report.status='nominal-rigid-sequence-incomplete';
   report.blockedCore=[...active].sort().map(id=>{const g=ctx.groups.get(id);return {groupId:id,partIds:g.ids,parts:g.parts.map(p=>p.part),paths:ctx.graph.paths.get(id).filter(q=>A.singleDirections(g).some(a=>same(a,q.direction))).map(q=>({...q,blockers:q.blockers.filter(b=>active.has(b.groupId))}))};});
   return report;
 }
 report.steps=buildSteps(ctx,solved.removed);
 let chapter=[];for(const s of report.steps){
  // Keep every rigid operation whole; at most 24 pieces per attachment
  // chapter. Internal operations are separately present in hierarchical JSON.
  if(chapter.length+s.placementIds.length>policy.chapterMaxParts){report.chapters.push(chapter);chapter=[];}
  chapter.push(...s.placementIds);
 }
 if(chapter.length)report.chapters.push(chapter);
 report.status='conditional-nominal-rigid-sequence-found';
 return report;
}
function verify(raw,report){
 const actual=analyse(raw);if(JSON.stringify(actual)!==JSON.stringify(report))throw Error('Rigid sequence evidence differs from regenerated exact assembly.');
 if(actual.status!=='conditional-nominal-rigid-sequence-found')return actual;
 const ids=actual.chapters.flat(),native=B.exportModel(raw,{steps:actual.chapters}),parsed=B.parseLdr(native.ldr),expected=new Map(native.records.map(r=>[r.id,r]));
 if(ids.length!==raw.length||new Set(ids).size!==raw.length||raw.some(p=>!ids.includes(p.id))||parsed.steps!==actual.chapters.length||JSON.stringify(parsed.inventory)!==JSON.stringify(native.inventory)||JSON.stringify(parsed.records.map(r=>r.id))!==JSON.stringify(ids)||parsed.records.some(r=>{const p=expected.get(r.id);return !p||r.modelId!==p.modelId||r.colour!==p.colour||JSON.stringify(r.position)!==JSON.stringify(p.position)||JSON.stringify(r.matrix)!==JSON.stringify(p.matrix);})||!B.verifyRoundTrip(raw).unchanged)throw Error('Rigid chapter membership, native inventory or transforms changed.');
 return actual;
}
/* Research-only alternate ordering: retain the exact certified operation
 * membership and internal witnesses, vary only externally replayed rigid
 * translations and their order. Each result is regenerated from replay;
 * never changes nominal collision or pin-seat conditions. */
function alternateMetrics(steps,rootIds){
 const roots=new Set(rootIds),first=steps.findIndex(s=>s.placementIds.some(id=>roots.has(id))),one=steps.filter(s=>s.temporarySupportMayBeRequired).length,detached=steps.filter(s=>s.supportGroups>1).length,empty=steps.filter(s=>s.incompleteShaftSeats.some(q=>!q.seated)).length;
 return {operations:steps.length,supportFlags:one,disconnectedSteps:detached,emptySeatSteps:empty,maxComponents:Math.max(...steps.map(s=>s.supportGroups)),firstRootOperation:first<0?null:first+1,sumComponents:steps.reduce((n,s)=>n+s.supportGroups,0)};
}
function checkedAlternate(raw,ctx,base,removals,rootIds,method){
 if(replay(ctx,ctx.all,removals).size)throw Error('Alternate order retains unresolved parts.');
 const steps=buildSteps(ctx,removals),ids=steps.flatMap(s=>s.placementIds),chapters=[];let chapter=[];
 for(const s of steps){if(chapter.length+s.placementIds.length>policy.chapterMaxParts){chapters.push(chapter);chapter=[];}chapter.push(...s.placementIds);}if(chapter.length)chapters.push(chapter);
 const native=B.exportModel(raw,{steps:steps.map(s=>s.placementIds)}),parsed=B.parseLdr(native.ldr),expected=new Map(native.records.map(r=>[r.id,r]));
 if(ids.length!==raw.length||new Set(ids).size!==raw.length||raw.some(p=>!ids.includes(p.id))||parsed.steps!==steps.length||JSON.stringify(parsed.inventory)!==JSON.stringify(native.inventory)||JSON.stringify(parsed.records.map(r=>r.id))!==JSON.stringify(ids)||parsed.records.some(r=>{const p=expected.get(r.id);return !p||r.modelId!==p.modelId||r.colour!==p.colour||JSON.stringify(r.position)!==JSON.stringify(p.position)||JSON.stringify(r.matrix)!==JSON.stringify(p.matrix);})||!B.verifyRoundTrip(raw).unchanged)throw Error('Alternate operation inventory or pose differs.');
 return {status:'research-replayed-fixed-rigid-operation-order',designHash:base.designHash,method,steps,chapters,removals,partCount:raw.length,metrics:alternateMetrics(steps,rootIds),rootIds:rootIds.slice(),physicalFitCertified:false};
}
function alternativeOrders(raw,ordinary,rootIds,progress=()=>{}){
 const base=verify(raw,ordinary);if(base.status!=='conditional-nominal-rigid-sequence-found'||base.stats.residualParts||!Array.isArray(rootIds)||!rootIds.length||new Set(rootIds).size!==rootIds.length)throw Error('Complete ordinary sequence and reliable chassis roots required.');
 const ctx=setup(raw),rootGroups=new Set(rootIds.map(id=>ctx.partGroup.get(id)));if(rootGroups.has(undefined))throw Error('Missing declared root');
 const modes=['components','root-connected','root-late','seats','balanced','longest-first','shortest-first'],baseline=checkedAlternate(raw,ctx,base,base.removals,rootIds,'ordinary'),results=[baseline];
 const nodes=base.removals.map((r,i)=>({r,i,ids:new Set(r.groupIds),root:r.groupIds.filter(id=>rootGroups.has(id)).length})),shaft=ctx.graph.mates.filter(m=>['pin-joint','stud-pin-joint','free-rotation','keyed'].includes(m.type)),seatMap=new Map();
 for(const m of shaft){const id=ctx.partGroup.get(m.shaft),set=seatMap.get(id)||new Set();set.add(ctx.partGroup.get(m.host));seatMap.set(id,set);}
 for(const method of modes){
  const active=new Set(ctx.all),pending=nodes.slice(),out=[];
  while(pending.length){
   const ready=[];
   for(const n of pending){const options=[];
    for(const dir of directions){const paths=n.r.groupIds.map(id=>ctx.path(id,dir));if(paths.some(q=>!q||q.blockers.some(b=>active.has(b.groupId)&&!n.ids.has(b.groupId))))continue;if(n.r.groupIds.length===1&&!A.singleDirections(ctx.groups.get(n.r.groupIds[0])).some(a=>same(a,paths[0].direction)))continue;options.push({dir,travel:Math.max(...paths.map(q=>q.travelStuds))});}
    if(!options.length)continue;options.sort((a,b)=>a.travel-b.travel||a.dir.localeCompare(b.dir));const rest=new Set([...active].filter(id=>!n.ids.has(id))),components=A.connectedGroups(rest,ctx.graph.supportEdges),c=components.length;
    const empty=[...seatMap].filter(([id,hosts])=>rest.has(id)&&![...hosts].some(h=>rest.has(h))).length,unrooted=components.filter(g=>!g.some(id=>rootGroups.has(id))).length,largestRoot=components.reduce((a,g)=>Math.max(a,g.filter(id=>rootGroups.has(id)).length),0),r=n.root,k=n.r.groupIds.length,travel=options[0].travel;
    const m={components:[c,empty,r,unrooted,-largestRoot,k,travel,n.i],'root-connected':[c,unrooted,-largestRoot,empty,r,k,travel,n.i],'root-late':[c,r,-largestRoot,empty,unrooted,k,travel,n.i],seats:[empty,c,r,unrooted,-largestRoot,k,travel,n.i],balanced:[c*6+empty*4+unrooted*2+r,c,empty,-largestRoot,k,travel,n.i],'longest-first':[c,empty,r,-k,unrooted,travel,n.i],'shortest-first':[c,empty,r,k,unrooted,travel,-n.i]}[method];
    ready.push({n,dir:options[0].dir,m});
   }
   if(!ready.length)throw Error('Alternate operation graph unexpectedly blocked');
   ready.sort((a,b)=>{for(let i=0;i<a.m.length;i++)if(a.m[i]!==b.m[i])return a.m[i]-b.m[i];return a.n.i-b.n.i;});
   const q=ready[0];out.push(ctx.move(q.n.ids,active,q.dir,q.n.r.internalRemoval??null,q.n.r.internalEvidence??null));for(const id of q.n.ids)active.delete(id);pending.splice(pending.indexOf(q.n),1);
  }
  const r=checkedAlternate(raw,ctx,base,out,rootIds,method);results.push(r);progress({method,metrics:r.metrics});
 }
 const score=x=>[x.metrics.supportFlags,x.metrics.disconnectedSteps,x.metrics.emptySeatSteps,x.metrics.maxComponents,x.metrics.sumComponents,x.metrics.firstRootOperation??Infinity];
 results.sort((a,b)=>{const x=score(a),y=score(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i];return a.method==='ordinary'?-1:b.method==='ordinary'?1:a.method.localeCompare(b.method);});
 const safe=results.filter(x=>['supportFlags','disconnectedSteps','emptySeatSteps','maxComponents','sumComponents'].every(k=>x.metrics[k]<=baseline.metrics[k]));return {best:safe[0],baseline,alternatives:results.map(r=>({method:r.method,metrics:r.metrics,nonRegression:safe.includes(r)})),physicalFitCertified:false};
}
function verifyAlternate(raw,ordinary,report){
 const base=verify(raw,ordinary),ctx=setup(raw),expected=checkedAlternate(raw,ctx,base,report.removals,report.rootIds,report.method);
 if(JSON.stringify(expected)!==JSON.stringify(report))throw Error('Alternate report differs from exact replay');
 const a=base.removals.map(r=>key(r.groupIds)).sort(),b=report.removals.map(r=>key(r.groupIds)).sort();if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Alternate changed certified rigid operation partition');
 return expected;
}
function compareReports(parent,after,before,report){
 if(before.designHash!==hash(JSON.stringify(parent))||report.designHash!==hash(JSON.stringify(after))||!before.staticValid||!report.staticValid||!before.nativeMapped||!report.nativeMapped)throw Error('Rigid access comparison identity or geometry changed.');
 const oldIds=new Set(before.blockedCore.flatMap(g=>g.partIds)),newIds=new Set(report.blockedCore.flatMap(g=>g.partIds)),from=new Map(B.audit(parent).records.map(p=>[p.id,p])),retained=new Set(B.audit(after).records.filter(p=>JSON.stringify(from.get(p.id))===JSON.stringify(p)).map(p=>p.id)),stranded=[...newIds].filter(id=>retained.has(id)&&!oldIds.has(id)).sort(),released=[...oldIds].filter(id=>retained.has(id)&&!newIds.has(id)).sort(),newTrapped=[...newIds].filter(id=>!retained.has(id)).sort(),change=newIds.size-oldIds.size,ok=change<=0&&!stranded.length;
 return {ok,beforeResidualParts:oldIds.size,afterResidualParts:newIds.size,residualChange:change,newlyTrappedRetainedIds:stranded,releasedRetainedIds:released,newTrappedIds:newTrapped,reason:ok?null:change>0?'Bounded hierarchical residual grew.':'Previously removable retained placement became unresolved.',physicalFitCertified:false};
}
function compare(parent,after){return compareReports(parent,after,analyse(parent),analyse(after));}
return Object.freeze({schema,scope,policy,analyse,verify,compare,compareReports,alternativeOrders,verifyAlternate});
 }
 return Object.freeze({create});
});
