/* Full-vehicle nominal access study. The monotone blocker graph is exact
 * for the deliberately restricted, conservative translation rules below,
 * not for LEGO mould solids, fingers/tools, flexibility or actual assembly. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge);
 if(local)module.exports=api;else root.TechnicCadAssemblyAccess=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,B){
 'use strict';
 function create(hash){
 if(typeof hash!=='function')throw Error('A bound SHA-256 fingerprint provider is required.');
const schema='technic-cad-vehicle-sequence-v1',EPS=1e-8,policy=Object.freeze({maxParts:500,chapterMaxParts:8,maxHotspots:24}),largePolicy=Object.freeze({...policy,maxParts:C.MAX});
const scope='Fixed-orientation cardinal translations of nominal envelopes (gear pitch is not a supporting attachment), fixed final mate geometry and conditional preassembled concentric rim/tyre pairs. No real pin deformation, clutch force, interference fit, protrusion, tooth phase, tool/finger access, gravity, flexible/rotating or multi-module insertion, mechanical function or physical assembly validation.';
const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),same=(a,b)=>Math.abs(dot(a,b))>1-EPS,sub=(a,b)=>a.map((v,i)=>v-b[i]),reverse=a=>a.map(v=>-v||0),label=a=>(a.find(v=>v)!==1?'-':'+')+'XYZ'[a.findIndex(v=>v)],axisIndex=a=>a.findIndex(v=>v),near=(a,b)=>Math.abs(a-b)<EPS,
 cells=p=>p.rod?[{box:p.rod.box,obliqueRod:p.rod}]:p.cells,
 bounds=cs=>({min:[0,1,2].map(i=>Math.min(...cs.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...cs.map(c=>c.box.max[i])))}),
 overlap=(a,b)=>a.min.every((n,i)=>Math.min(a.max[i],b.max[i])-Math.max(n,b.min[i])>EPS),
 fingerprint=raw=>hash(JSON.stringify(raw));
function compatible(rod,port){
 return !!port&&same(rod.axis,port.axis)&&rod.center.every((x,i)=>i===axisIndex(rod.axis)||near(x,port.center[i]))&&(rod.kind==='axle'?['round','cross'].includes(port.type):port.type==='round');
}
function swept(c,a,d){
 const box={min:c.box.min.slice(),max:c.box.max.slice()},j=axisIndex(a);
 if(a[j]>0)box.max[j]+=d;else box.min[j]-=d;
 // A transverse circular sweep is conservatively bounded by a rectangular
 // box. Retaining its original radial centre would undercount intersections.
 if(c.radial&&!same(c.radial.axis,a))return {box,port:c.port};
 // An oblique static box is not its swept solid. A cardinal axial move
 // has an exact elongated oriented box; transverse moves use the entire
 // conservative swept global AABB, never the old unswept OBB.
 if(c.obb){if(Math.abs(dot(c.obb.basis[2],a))!==1)return {box,port:c.port};return {...c,box,obb:{...c.obb,center:c.obb.center.map((v,i)=>v+a[i]*d/2),half:[c.obb.half[0],c.obb.half[1],c.obb.half[2]+d/2]}};}
 if(c.obliqueRod){if(Math.abs(dot(c.obliqueRod.axis,a))!==1)return {box,port:c.port};return {...c,box,obliqueRod:{...c.obliqueRod,center:c.obliqueRod.center.map((v,i)=>v+a[i]*d/2),length:c.obliqueRod.length+d,box}};}
 return {...c,box};
}
function groupsFor(model,mates){
 const tyres=new Map(),used=new Set(),groups=[],byId=new Map(model.map(p=>[p.id,p]));
 for(const m of mates.filter(m=>m.type==='rim-tyre')){
   const a=byId.get(m.shaft),b=byId.get(m.host),rim=a.def.kind==='wheel'?a:b,tyre=a.def.kind==='tyre'?a:b;
   if(!C.tyreFit(rim,tyre)||tyres.has(rim.id)||used.has(tyre.id))throw Error('Ambiguous rim/tyre pairing.');
   tyres.set(rim.id,tyre.id);used.add(tyre.id);
 }
 for(const p of model){
  if(used.has(p.id))continue;
  const parts=tyres.has(p.id)?[p,byId.get(tyres.get(p.id))]:[p];
  if(parts.some(q=>!q||!cells(q).length))throw Error('Unmodelled assembly access envelope.');
  groups.push({id:p.id,parts,ids:parts.map(q=>q.id),conditional:parts.length>1?'preassembled-rim-tyre':null,bounds:bounds(parts.flatMap(cells))});
 }
 return groups;
}
function groupDirections(g){
 const forced=g.parts.filter(p=>p.rod||['gear','wheel','tyre','bush'].includes(p.def.kind)).map(p=>p.axis);
 if(forced.length&&!forced.every(a=>same(a,forced[0])))throw Error('Conflicting group axis.');
 return forced.length?axes.filter(a=>same(a,forced[0])):axes;
}
function pinSide(rod,port,direction,rodMoves){
 if(rod.kind==='axle')return true;
 if(rod.kind==='stud-pin')return dot(direction,rod.axis)===(rodMoves?1:-1);
 // Never push a modelled 2L pin's centre stop through a seated bore.
 // The seated half may withdraw to the vacant side or the host may move
 // away from the pin centre, conditional on unmeasured elastic release.
 const v=dot(direction,sub(port.center,rod.center));return rodMoves?v<-EPS:v>EPS;
}
function pairTest(p,h,a,sc,pairMates){
 for(const m of pairMates){
  if(m.type==='stud-clutch'){
   const lower=m.shaft===p.id?p:h,normal=lower.studs.find(s=>s.id===m.stud)?.normal;
   if(!normal||!near(dot(a,normal),p.id===m.host?1:-1))return 'stud-clutch-direction';
  }else if(['pin-joint','stud-pin-joint','free-rotation','keyed'].includes(m.type)){
   const moverRod=m.shaft===p.id,rod=moverRod?p.rod:h.rod,port=(moverRod?h:p).ports[m.port];
   if(!rod||!compatible(rod,port)||!same(a,rod.axis))return 'engaged-bore-axis';
   if(!pinSide(rod,port,a,moverRod))return 'pin-centre-stop';
  }else if(m.type==='gear-pitch'){
   if(!same(a,p.axis)||!same(a,h.axis))return 'gear-pitch-axis';
   // Same conditional phase-alignment exemption used by the original
   // mechanism reviewer; quantified tooth contact remains untested.
   return null;
  }
 }
 for(const s of sc)for(const f of cells(h)){
  if(!C.cellOverlap(s,f))continue;
  const rod=p.rod??h.rod,port=p.rod?f.port:s.port;
  if(rod&&compatible(rod,port)&&same(a,rod.axis)){
   // Axles can traverse a compatible open coaxial bore. Pins may pass
   // only through their exact seated half, and never through a new bore.
   if(rod.kind==='axle'||pairMates.some(m=>m.shaft===(p.rod?p.id:h.id)&&m.host===(p.rod?h.id:p.id)&&m.port===port.index)&&pinSide(rod,port,a,!!p.rod))continue;
  }
  return 'swept-nominal-envelope';
 }
 return null;
}

function fixedCoreAdditionScreen(raw,report){
 if(!Array.isArray(raw)||report.designHash!==fingerprint(raw)||report.status!=='nominal-cardinal-sequence-blocked'||!Array.isArray(report.blockedCore))throw Error('Exact baseline cardinal residual required.');
 const exact=verify(raw,report);if(exact.status!=='nominal-cardinal-sequence-blocked')throw Error('Unverified fixed core.');const prior=C.validateAssembly(raw);if(!prior.ok)throw Error('Connected nominal baseline required.');
 const original=raw.map(C.place),allGroups=groupsFor(original,prior.mates),existingIds=new Set(raw.map(x=>x.id)),coreSet=new Set(report.blockedCore.map(x=>x.groupId)),core=allGroups.filter(g=>coreSet.has(g.id)),coreIds=new Set(core.flatMap(g=>g.ids));
 if(core.length!==coreSet.size||coreIds.size!==report.stats.residualParts)throw Error('Baseline core identity mismatch.');
 const fixedBounds=bounds(original.flatMap(cells));
 return function screen(added,mates){
  if(!Array.isArray(added)||!added.length||new Set(added.map(x=>x.id)).size!==added.length||added.some(x=>existingIds.has(x.id))||!Array.isArray(mates))throw Error('Exact disjoint addition required.');
  const ids=new Set(added.map(x=>x.id)),placed=added.map(C.place);if(placed.some(x=>['wheel','tyre'].includes(x.def.kind)))throw Error('Additive-only independent-body stock required.');
  if(mates.some(m=>!ids.has(m.shaft)&&!ids.has(m.host)||!ids.has(m.shaft)&&!existingIds.has(m.shaft)||!ids.has(m.host)&&!existingIds.has(m.host)))throw Error('Only expected addition mates admitted.');
  const groups=groupsFor(placed,mates),all=core.concat(groups),paths=new Map(),whole={min:fixedBounds.min.map((v,i)=>Math.min(v,...groups.map(g=>g.bounds.min[i]))),max:fixedBounds.max.map((v,i)=>Math.max(v,...groups.map(g=>g.bounds.max[i])))},pairMap=new Map();
  for(const m of mates){const k=[m.shaft,m.host].sort().join('\0'),a=pairMap.get(k)??[];a.push(m);pairMap.set(k,a);}
  for(const g of groups){const options=[];for(const a of groupDirections(g)){const j=axisIndex(a),d=Math.ceil(10*(a[j]>0?whole.max[j]-g.bounds.min[j]+1:g.bounds.max[j]-whole.min[j]+1))/10,sweeps=g.parts.map(p=>({p,sc:cells(p).map(c=>swept(c,a,d))})),box=bounds(sweeps.flatMap(x=>x.sc)),blockers=[];
   for(const h of all){if(h===g)continue;let reason=null;outer:for(const {p,sc} of sweeps)for(const q of h.parts){const pair=pairMap.get([p.id,q.id].sort().join('\0'))??[];if(!overlap(box,h.bounds)&&!pair.length)continue;const r=pairTest(p,q,a,sc,pair);if(r){reason=r;break outer;}}if(reason)blockers.push(h.id);}
   options.push({direction:a,blockers});}paths.set(g.id,options);}
  const remaining=new Set(groups.map(g=>g.id)),removed=[];while(remaining.size){let change=false;for(const g of groups){if(!remaining.has(g.id))continue;const open=paths.get(g.id).find(q=>q.blockers.every(id=>!coreSet.has(id)&&!remaining.has(id)));if(open){remaining.delete(g.id);removed.push({groupId:g.id,direction:open.direction});change=true;}}if(!change)break;}
  return {eligible:remaining.size===0,removed,residual:[...remaining].sort(),coreParts:coreIds.size,scope:'Necessary additive cardinal access test: assumes all previously removable stock is absent and the exact monotone residual stays fixed. Only a complete candidate replay can accept. No physical fit certification.',physicalFitCertified:false};
 };
}


// Conservative exact blocker differential for additions contained within the
// prior whole-model access bounds. Under this restriction every old-old
// cardinal sweep has precisely its original travel and pair geometry; new
// interactions are evaluated both directions, then the full monotone core is
// peeled. If bounds grow, no inference is made: run the complete reviewer.
// Expected new mates must subsequently be validated by the full assembler.
function completeAdditionScreen(raw,report){
 if(!Array.isArray(raw)||report.designHash!==fingerprint(raw)||!report.staticValid||!report.nativeMapped||!Array.isArray(report.blockedCore))throw Error('Exact valid original cardinal report required.');
 const graph=prepare(raw),exact=planPrepared(graph);if(JSON.stringify(exact)!==JSON.stringify(report))throw Error('Differential access baseline replay differs.');
 const existing=new Set(raw.map(p=>p.id)),priorCore=new Set(report.blockedCore.flatMap(g=>g.partIds)),old=graph.groups,oldById=new Map(old.map(g=>[g.id,g])),whole=bounds(old.flatMap(g=>g.parts.flatMap(cells))),baseRows=[];
 function sweep(g,a,d){const ss=g.parts.map(p=>({p,sc:cells(p).map(c=>swept(c,a,d))}));return {ss,box:bounds(ss.flatMap(x=>x.sc))};}
 for(const g of old)for(const p of graph.paths.get(g.id)){const sw=sweep(g,p.direction,p.travelStuds);baseRows.push({id:g.id,a:p.direction,blockers:p.blockers.map(b=>b.groupId),...sw});}
 return function screen(added,mates){
  if(!Array.isArray(added)||!added.length||raw.length+added.length>largePolicy.maxParts||new Set(added.map(p=>p.id)).size!==added.length||added.some(p=>existing.has(p.id))||!Array.isArray(mates))throw Error('Unique bounded additive placement and expected new mates required.');
  const ids=new Set(added.map(p=>p.id)),placed=added.map(C.place);if(placed.some(p=>['wheel','tyre'].includes(p.def.kind)))throw Error('Rim and tyre grouping changes require complete access replay.');
  if(mates.some(m=>m.type==='rim-tyre'||!ids.has(m.shaft)&&!ids.has(m.host)||!ids.has(m.shaft)&&!existing.has(m.shaft)||!ids.has(m.host)&&!existing.has(m.host)))throw Error('Only admitted exact addition mate endpoints.');
  const newGroups=groupsFor(placed,mates),all=old.concat(newGroups),extraBounds=bounds(placed.flatMap(cells));
  if(extraBounds.min.some((v,i)=>v<whole.min[i]||extraBounds.max[i]>whole.max[i]))return {status:'requires-full-replay',eligible:null,reason:'Additions extend prior access bounds; exact differential not used.',physicalFitCertified:false};
  const groupOf=new Map(all.flatMap(g=>g.ids.map(id=>[id,g.id]))),pairMap=new Map(),linked=new Map(all.map(g=>[g.id,new Set()]));
  for(const m of mates){const k=[m.shaft,m.host].sort().join('\0'),a=pairMap.get(k)??[];a.push(m);pairMap.set(k,a);const u=groupOf.get(m.shaft),v=groupOf.get(m.host);if(!u||!v)throw Error('Unmapped addition mate.');if(u!==v){linked.get(u).add(v);linked.get(v).add(u);}}
  let pairChecks=0;
  function blocked(g,sw,a,h){if(h.id===g.id||!overlap(sw.box,h.bounds)&&!linked.get(g.id).has(h.id))return false;for(const {p,sc} of sw.ss)for(const q of h.parts){pairChecks++;if(pairTest(p,q,a,sc,pairMap.get([p.id,q.id].sort().join('\0'))??[]))return true;}return false;}
  const rows=baseRows.map(r=>({id:r.id,blockers:r.blockers.concat(newGroups.filter(h=>blocked(oldById.get(r.id),r,r.a,h)).map(h=>h.id))}));
  for(const g of newGroups)for(const a of groupDirections(g)){const j=axisIndex(a),d=Math.ceil(10*(a[j]>0?whole.max[j]-g.bounds.min[j]+1:g.bounds.max[j]-whole.min[j]+1))/10,sw=sweep(g,a,d);rows.push({id:g.id,blockers:all.filter(h=>blocked(g,sw,a,h)).map(h=>h.id)});}
  const idx=new Map(all.map((g,i)=>[g.id,i])),incoming=all.map(()=>[]),n=Int32Array.from(rows.map(r=>r.blockers.length)),gone=new Uint8Array(all.length),queue=[];
  rows.forEach((r,j)=>r.blockers.forEach(id=>incoming[idx.get(id)].push(j)));
  function remove(i){if(!gone[i]){gone[i]=1;queue.push(i);}}
  rows.forEach((r,j)=>{if(!n[j])remove(idx.get(r.id));});for(let j=0;j<queue.length;j++)for(const k of incoming[queue[j]])if(--n[k]===0)remove(idx.get(rows[k].id));
  const residual=all.flatMap((g,i)=>gone[i]?[]:g.ids).sort(),remain=new Set(residual),retainedTrapped=residual.filter(id=>existing.has(id)&&!priorCore.has(id)),addedTrapped=residual.filter(id=>!existing.has(id)),released=[...priorCore].filter(id=>!remain.has(id)).sort();
  if(released.length)throw Error('Pure additions cannot release the exact prior monotone blocker core.');
  return {status:'bounded-differential-core',eligible:residual.length<=priorCore.size&&!retainedTrapped.length,exactForAdmittedMatesAndBounds:true,beforeResidualParts:priorCore.size,afterResidualParts:residual.length,residualIds:residual,newlyTrappedRetainedIds:retainedTrapped,newTrappedIds:addedTrapped,releasedRetainedIds:released,pairChecks,scope:'Exact fixed-orientation nominal blocker graph for unchanged old-old sweeps and supplied new mates. Full geometry, mates, sequence and physical validation remain separate.',physicalFitCertified:false};
 };
}

function prepare(raw,allDirections=false){
 if(!Array.isArray(raw)||!raw.length||raw.length>largePolicy.maxParts)throw Error('Review 1–'+largePolicy.maxParts+' mapped placements.');
 const audit=B.audit(raw),validation=C.validateAssembly(raw),base={schema,scope,policy:raw.length<=policy.maxParts?policy:largePolicy,designHash:fingerprint(raw),physicalFitCertified:false,partCount:raw.length,bom:C.billOfMaterials(raw),nativeInventory:audit.inventory,nativeMapped:audit.complete,staticValid:validation.ok};
 if(!audit.complete||!validation.ok)return {base,issues:[...audit.issues,...validation.issues]};
 const model=raw.map(C.place),groups=groupsFor(model,validation.mates),byGroup=new Map(groups.flatMap(g=>g.ids.map(id=>[id,g.id]))),pairMap=new Map(),edges=new Map(groups.map(g=>[g.id,new Set()])),supportEdges=new Map(groups.map(g=>[g.id,new Set()]));
 for(const m of validation.mates){
  const k=[m.shaft,m.host].sort().join('\0');if(!pairMap.has(k))pairMap.set(k,[]);pairMap.get(k).push(m);
  const a=byGroup.get(m.shaft),b=byGroup.get(m.host);if(a!==b){edges.get(a).add(b);edges.get(b).add(a);if(m.type!=='gear-pitch'){supportEdges.get(a).add(b);supportEdges.get(b).add(a);}}
 }
 const whole=bounds(model.flatMap(cells)),paths=new Map(),stats={groups:groups.length,paths:0,pairChecks:0,blockedPairs:0};
 for(const g of groups){
   const options=[];for(const a of allDirections?axes:groupDirections(g)){
    const j=axisIndex(a),d=Math.ceil(10*(a[j]>0?whole.max[j]-g.bounds.min[j]+1:g.bounds.max[j]-whole.min[j]+1))/10,
     sweeps=g.parts.map(p=>({p,sc:cells(p).map(c=>swept(c,a,d))})),box=bounds(sweeps.flatMap(x=>x.sc)),blockers=[];
    stats.paths++;
    for(const h of groups){
     if(h===g||!overlap(box,h.bounds)&&!edges.get(g.id).has(h.id))continue;
     let reason=null,parts=null;
     outer:for(const {p,sc} of sweeps)for(const q of h.parts){
      stats.pairChecks++;
      const r=pairTest(p,q,a,sc,pairMap.get([p.id,q.id].sort().join('\0'))??[]);
      if(r){reason=r;parts=[p.id,q.id];break outer;}
     }
     if(reason){blockers.push({groupId:h.id,parts,reason});stats.blockedPairs++;}
    }
    options.push({direction:a,directionLabel:label(a),travelStuds:d,blockers});
   }
   paths.set(g.id,options);
 }
 return {base,groups,byGroup,edges,supportEdges,paths,mates:validation.mates,stats};
}
function components(remaining,edges){
 const seen=new Set(),out=[];
 for(const id of [...remaining].sort()){
  if(seen.has(id))continue;const component=[],pending=[id];seen.add(id);
  while(pending.length){const u=pending.pop();component.push(u);for(const v of edges.get(u))if(remaining.has(v)&&!seen.has(v)){seen.add(v);pending.push(v);}}
  out.push(component.sort());
 }
 return out;
}
// Exact number of residual connected components after removing each
// active group. A low-link DFS distinguishes articulation branches from
// subtrees that remain joined to an ancestor. Disconnected graphs are
// included; removing an isolated group decreases the count by one.
// This replaces a full graph traversal for every ready candidate.
function removalComponentCounts(remaining,edges){
 const discovered=new Map(),low=new Map(),splits=new Map(),result=new Map();let tick=0,roots=0;
 function visit(u,parent){
  const du=++tick;discovered.set(u,du);low.set(u,du);let children=0,cut=0;
  for(const v of edges.get(u)||[]){
   if(!remaining.has(v)||v===parent)continue;
   if(!discovered.has(v)){
    children++;visit(v,u);low.set(u,Math.min(low.get(u),low.get(v)));
    if(low.get(v)>=du)cut++;
   }else low.set(u,Math.min(low.get(u),discovered.get(v)));
  }
  splits.set(u,parent===null?children:cut+1);
 }
 for(const u of remaining)if(!discovered.has(u)){roots++;visit(u,null);}
 for(const [u,n] of splits)result.set(u,roots-1+n);
 return result;
}
function rank(g){
 if(g.conditional)return 0;
 const k=g.parts[0].def.kind;
 if(k==='pin'||k==='stud-pin')return 1;
 if(k==='axle'||k==='bush')return 2;
 if(['panel','curved-panel','connector'].includes(k))return 3;
 return 4;
}
function planPrepared(p){
 const {base}=p,report={...base,status:'review-needed',issues:p.issues??[],steps:[],chapters:[],partialRemovals:[],blockedCore:[],physicalFitCertified:false};
 if(p.issues){report.status='static-or-native-rejected';return report;}
 const {groups,supportEdges,paths,stats,byGroup,mates}=p,remaining=new Set(groups.map(g=>g.id)),removed=[];
 report.stats=stats;report.conditionalSubassemblies=groups.filter(g=>g.conditional).map(g=>({id:g.id,partIds:g.ids,condition:g.conditional,physicalFitCertified:false}));
 // Removing a clear group can only delete pairwise blockers. No backtracking
 // is necessary to determine existence in this finite monotone path model.
 // Prefer choices keeping the residual assembly in fewer connected groups.
 while(remaining.size){
  const ready=[],counts=removalComponentCounts(remaining,supportEdges);
  for(const g of groups){if(!remaining.has(g.id))continue;
   const open=paths.get(g.id).filter(q=>q.blockers.every(b=>!remaining.has(b.groupId)));
   if(!open.length)continue;
   ready.push({g,open,componentCount:counts.get(g.id)});
  }
  if(!ready.length)break;
  ready.sort((a,b)=>a.componentCount-b.componentCount||rank(a.g)-rank(b.g)||a.g.id.localeCompare(b.g.id));
  const {g,open}=ready[0],path=open.slice().sort((a,b)=>a.travelStuds-b.travelStuds||a.directionLabel.localeCompare(b.directionLabel))[0];
  removed.push({groupId:g.id,placementIds:g.ids,conditional:g.conditional,fromDirection:path.direction,fromDirectionLabel:path.directionLabel,insertionDirection:reverse(path.direction),insertionDirectionLabel:label(reverse(path.direction)),travelStuds:path.travelStuds});
  remaining.delete(g.id);
 }
 report.stats={...stats,removedGroups:removed.length,removedParts:removed.reduce((n,s)=>n+s.placementIds.length,0),residualGroups:remaining.size,residualParts:groups.filter(g=>remaining.has(g.id)).reduce((n,g)=>n+g.ids.length,0)};
 if(remaining.size){
  report.status='nominal-cardinal-sequence-blocked';
  report.partialRemovals=removed;
  report.blockedCore=groups.filter(g=>remaining.has(g.id)).map(g=>({groupId:g.id,partIds:g.ids,parts:g.parts.map(q=>q.part),paths:paths.get(g.id).map(q=>({...q,blockers:q.blockers.filter(b=>remaining.has(b.groupId))}))}));
  const hotspot=new Map();
  for(const g of report.blockedCore)for(const path of g.paths)for(const b of path.blockers){
   const r=hotspot.get(b.groupId)??{groupId:b.groupId,blockedGroups:new Set(),blockedPaths:0,mandatoryFor:new Set(),reasons:new Set()};
   r.blockedGroups.add(g.groupId);r.blockedPaths++;r.reasons.add(b.reason);
   if(g.paths.every(p=>p.blockers.some(x=>x.groupId===b.groupId)))r.mandatoryFor.add(g.groupId);
   hotspot.set(b.groupId,r);
  }
  report.accessHotspots=[...hotspot.values()].map(r=>({...r,blockedGroups:[...r.blockedGroups].sort(),mandatoryFor:[...r.mandatoryFor].sort(),reasons:[...r.reasons].sort()})).sort((a,b)=>b.mandatoryFor.length-a.mandatoryFor.length||b.blockedGroups.length-a.blockedGroups.length||b.blockedPaths-a.blockedPaths||a.groupId.localeCompare(b.groupId)).slice(0,policy.maxHotspots);
  return report;
 }
 const prefix=new Set(),rodIds=groups.flatMap(g=>g.parts.filter(p=>p.rod).map(p=>p.id)),rods=new Map(groups.flatMap(g=>g.parts.filter(p=>p.rod).map(p=>[p.id,p]))),shaftMates=new Map(rodIds.map(id=>[id,mates.filter(m=>m.shaft===id&&['pin-joint','stud-pin-joint','free-rotation','keyed'].includes(m.type))]));
 report.steps=removed.reverse().map((s,i)=>{
  prefix.add(s.groupId);
  const pending=[];
  for(const id of rodIds){if(!prefix.has(byGroup.get(id)))continue;const expected=shaftMates.get(id),seated=expected.filter(m=>prefix.has(byGroup.get(m.host))).length,rod=rods.get(id);
    if(seated<expected.length)pending.push({id,part:rod.part,seated,finalSeats:expected.length});
  }
  const groupCount=components(prefix,supportEdges).length;
  return {...s,number:i+1,groupCount,requiresTemporarySupport:groupCount>1||pending.some(q=>!q.seated),incompleteShaftSeats:pending};
 });
 // Small illustration chapters only, not individual physical instructions;
 // each recorded operation remains ordered and is never split.
 let chapter=[];
 for(const step of report.steps){
  if(chapter.length+step.placementIds.length>policy.chapterMaxParts){report.chapters.push(chapter);chapter=[];}
  chapter.push(...step.placementIds);
 }
 if(chapter.length)report.chapters.push(chapter);
 report.status='conditional-nominal-cardinal-sequence-found';
 report.temporarySupportSteps=report.steps.filter(s=>s.requiresTemporarySupport).length;
 report.physicalFitCertified=false;
 return report;
}
function analyse(raw){return planPrepared(prepare(raw));}
function verify(raw,report){
 const actual=analyse(raw);
 if(JSON.stringify(actual)!==JSON.stringify(report))throw Error('Assembly sequence evidence differs from regenerated exact input and access study.');
 if(actual.status==='conditional-nominal-cardinal-sequence-found'){
  const ids=actual.chapters.flat();if(ids.length!==raw.length||new Set(ids).size!==raw.length||raw.some(p=>!ids.includes(p.id)))throw Error('Incomplete sequence inventory.');
  const native=B.exportModel(raw,{steps:actual.chapters}),parsed=B.parseLdr(native.ldr);
  const expected=new Map(native.records.map(r=>[r.id,r]));
  if(parsed.records.some(r=>{const p=expected.get(r.id);return !p||r.modelId!==p.modelId||r.colour!==p.colour||JSON.stringify(r.position)!==JSON.stringify(p.position)||JSON.stringify(r.matrix)!==JSON.stringify(p.matrix);})||JSON.stringify(parsed.inventory)!==JSON.stringify(native.inventory)||JSON.stringify(parsed.records.map(r=>r.id))!==JSON.stringify(ids)||parsed.steps!==actual.chapters.length||!B.verifyRoundTrip(raw).unchanged)throw Error('Sequenced LDraw identity or inventory changed.');
 }
 return actual;
}

// Access is a separate conservative gate: never confuse a smaller residual
// with proven real buildability, and do not reward stranding a previously
// removable retained part even when the overall residual count decreases.
function compareReports(parent,after,oldReport,newReport){
 if(oldReport.designHash!==fingerprint(parent)||newReport.designHash!==fingerprint(after)||!oldReport.staticValid||!newReport.staticValid||!oldReport.nativeMapped||!newReport.nativeMapped)throw Error('Invalid access comparison identity or static input.');
 const beforeCore=new Set(oldReport.blockedCore.flatMap(g=>g.partIds)),afterCore=new Set(newReport.blockedCore.flatMap(g=>g.partIds)),beforeById=new Map(B.audit(parent).records.map(p=>[p.id,p])),retained=B.audit(after).records.filter(p=>beforeById.has(p.id)&&JSON.stringify(p)===JSON.stringify(beforeById.get(p.id))).map(p=>p.id),retainedSet=new Set(retained),stranded=[...afterCore].filter(id=>retainedSet.has(id)&&!beforeCore.has(id)).sort(),newTrapped=[...afterCore].filter(id=>!retainedSet.has(id)).sort(),released=[...beforeCore].filter(id=>retainedSet.has(id)&&!afterCore.has(id)).sort(),loss=afterCore.size-beforeCore.size;
 const ok=loss<=0&&!stranded.length;
 return {ok,beforeResidualParts:beforeCore.size,afterResidualParts:afterCore.size,residualChange:loss,newlyTrappedRetainedIds:stranded,newTrappedIds:newTrapped,releasedRetainedIds:released,reason:ok?null:loss>0?'Restricted assembly residual grew.':'Previously removable retained placement became trapped.',physicalFitCertified:false};
}
function compare(parent,after){return compareReports(parent,after,analyse(parent),analyse(after));}
return Object.freeze({schema,policy,largePolicy,scope,analyse,verify,compare,compareReports,fixedCoreAdditionScreen,completeAdditionScreen,rigidGraph:raw=>prepare(raw,true),singleDirections:g=>groupDirections(g),connectedGroups:components,removalComponentCounts});
 }
 return Object.freeze({create});
});
