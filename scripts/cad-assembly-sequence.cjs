/* Full-vehicle nominal access study. The monotone blocker graph is exact
 * for the deliberately restricted, conservative translation rules below,
 * not for LEGO mould solids, fingers/tools, flexibility or actual assembly. */
const C=require('../connections'),B=require('../cad-bridge'),F=require('./cad-fixed-frame.cjs'),V=require('../car-visual-feedback');
const schema='technic-cad-vehicle-sequence-v1',EPS=1e-8,policy=Object.freeze({maxParts:500,chapterMaxParts:8,maxHotspots:24});
const scope='Fixed-orientation cardinal translations of nominal envelopes (gear pitch is not a supporting attachment), fixed final mate geometry and conditional preassembled concentric rim/tyre pairs. No real pin deformation, clutch force, interference fit, protrusion, tooth phase, tool/finger access, gravity, flexible/rotating or multi-module insertion, mechanical function or physical assembly validation.';
const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),same=(a,b)=>Math.abs(dot(a,b))>1-EPS,sub=(a,b)=>a.map((v,i)=>v-b[i]),reverse=a=>a.map(v=>-v||0),label=a=>(a.find(v=>v)!==1?'-':'+')+'XYZ'[a.findIndex(v=>v)],axisIndex=a=>a.findIndex(v=>v),near=(a,b)=>Math.abs(a-b)<EPS,
 cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
 bounds=cs=>({min:[0,1,2].map(i=>Math.min(...cs.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...cs.map(c=>c.box.max[i])))}),
 overlap=(a,b)=>a.min.every((n,i)=>Math.min(a.max[i],b.max[i])-Math.max(n,b.min[i])>EPS),
 fingerprint=raw=>F.hash(JSON.stringify(raw));
function compatible(rod,port){
 return !!port&&same(rod.axis,port.axis)&&rod.center.every((x,i)=>i===axisIndex(rod.axis)||near(x,port.center[i]))&&(rod.kind==='axle'?['round','cross'].includes(port.type):port.type==='round');
}
function swept(c,a,d){
 const box={min:c.box.min.slice(),max:c.box.max.slice()},j=axisIndex(a);
 if(a[j]>0)box.max[j]+=d;else box.min[j]-=d;
 // A transverse circular sweep is conservatively bounded by a rectangular
 // box. Retaining its original radial centre would undercount intersections.
 if(c.radial&&!same(c.radial.axis,a))return {box,port:c.port};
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
function prepare(raw,allDirections=false){
 if(!Array.isArray(raw)||!raw.length||raw.length>policy.maxParts)throw Error('Review 1–'+policy.maxParts+' mapped placements.');
 const audit=B.audit(raw),validation=C.validateAssembly(raw),base={schema,scope,policy,designHash:fingerprint(raw),physicalFitCertified:false,partCount:raw.length,bom:C.billOfMaterials(raw),nativeInventory:audit.inventory,nativeMapped:audit.complete,staticValid:validation.ok};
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
  const ready=[];
  for(const g of groups){if(!remaining.has(g.id))continue;
   const open=paths.get(g.id).filter(q=>q.blockers.every(b=>!remaining.has(b.groupId)));
   if(!open.length)continue;
   const next=new Set(remaining);next.delete(g.id);
   ready.push({g,open,componentCount:components(next,supportEdges).length});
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
function select(reference,parent,parentEvidence,designs,choice){
 const ids=designs.map(d=>d.id),validEvidence=(d,e)=>e?.id===d.id&&e.geometryBasis==='leocad-worker-verified'&&e.referenceHash===fingerprint(reference)&&e.designHash===fingerprint(d)&&typeof e.objHash==='string'&&!!e.objHash&&e.parts===d.placements.length&&Number.isFinite(e.actual?.weightedIoUPercent)&&Number.isFinite(e.nominal?.weightedIoUPercent)&&d.physicalFitCertified===false;
 if(!validEvidence(parent,parentEvidence)||choice?.schema!=='technic-cad-continuity-choice-v1'||choice.parentId!==parent.id||!Array.isArray(choice.candidates)||choice.candidates.length!==ids.length||new Set(ids).size!==ids.length||new Set(choice.candidates.map(c=>c.id)).size!==ids.length||!(choice.preferredId===parent.id||choice.candidates.some(c=>c.id===choice.preferredId&&c.status==='external-cad-continuity-improved-revision'))||designs.some(d=>d.parentId!==parent.id||d.familyId!==parent.familyId||d.revisionKind!=='portfolio-continuity'))throw Error('Mismatched independent access selection.');
 const before=analyse(parent.placements),candidates=designs.map(d=>{
  const e=choice.candidates.find(c=>c.id===d.id);if(!validEvidence(d,e))throw Error('Mismatched independent access candidate.');
  const report=analyse(d.placements),access=compareReports(parent.placements,d.placements,before,report),visualAccepted=e.status==='external-cad-continuity-improved-revision'&&V.decision(parentEvidence.actual,e.actual).ok&&V.decision(parentEvidence.nominal,e.nominal).ok,eligible=visualAccepted&&access.ok;
  return {id:d.id,designHash:e.designHash,objHash:e.objHash,visualAccepted,score:e.actual.weightedIoUPercent,access,eligible,report,reason:eligible?null:!visualAccepted?'Independent visual acceptance withheld.':access.reason,physicalFitCertified:false};
 }),winner=candidates.filter(c=>c.eligible).sort((a,b)=>a.access.afterResidualParts-b.access.afterResidualParts||b.score-a.score||a.id.localeCompare(b.id))[0];
 return {schema:'technic-cad-access-aware-choice-v1',basis:'verified-leocad-visual-choice-and-recomputed-nominal-access',parentId:parent.id,visualPreferredId:choice.preferredId,preferredId:winner?.id??parent.id,improved:!!winner,score:winner?.score??parentEvidence.actual.weightedIoUPercent,before,candidates,selectedReport:winner?.report??before,physicalFitCertified:false};
}
function compare(parent,after){return compareReports(parent,after,analyse(parent),analyse(after));}
module.exports={schema,policy,scope,analyse,verify,compare,select,rigidGraph:raw=>prepare(raw,true),singleDirections:g=>groupDirections(g),connectedGroups:components};
