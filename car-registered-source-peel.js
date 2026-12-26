/* Monotone restricted source removal investigation. The final source
 * transforms are retained until a record leaves; a contact-free straight
 * cardinal translation cannot create a new obstruction for the survivors.
 * This is a surface-only diagnostic, not an instruction or solid-fit proof. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-source-translation'):root.TechnicSourceTranslation,l?require('./car-registered-body-local-source'):root.TechnicRegisteredBodyLocalSource,l?require('./car-source-pin-release'):root.TechnicSourcePinRelease,l?require('./car-source-axle-release'):root.TechnicSourceAxleRelease,l?require('./car-source-wheel-groups'):root.TechnicSourceWheelGroups);if(l)module.exports=p;else root.TechnicRegisteredSourcePeel=p;})(typeof globalThis!=='undefined'?globalThis:this,function(T,L,Pin,Ax,W){'use strict';
const schema='technic-registered-source-peel-v1',flags=Object.freeze({...T.flags,buildingInstructionsAccepted:false,purchaseInventoryAccepted:false,ordinaryAssemblyAccepted:false}),policy=Object.freeze({maxRecords:300,maxSourceTriangles:800000,maxCachedTriangles:120000,maxTrianglePairs:2000000,maxSweepQueries:1200000,maxPairAudits:8000,maxPathAudits:4500,maxPairTriangleTests:100000}),scope='Restricted single-record source translation investigation: all remaining exact source records stay at their neutral transforms. A record is removed only if a straight cardinal path beyond the remaining assembly has no observed continuous nondegenerate triangle surface contact. No mating exemptions, rigid group or rotating removal, handling clearance, closed-solid containment, force or physical fit established.',dirs=[[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]],margin=1e-6,contact='source-surface-contact',clear='no-continuous-source-surface-contact-observed',withheld='budget-withheld',conditional='conditional-source-surface-contact-only',conditionalSchema='technic-registered-pin-aware-source-peel-v1',conditionalScope='Restricted cardinal source removal study using only exact source-corresponding 2780 / round bore outward relative pair paths with fully classified source contacts. Initial boundary departures require exact cardinal triangle bound separation for every observed contact; all other contacts remain strict. Conditional paths are not verified pin deformation, actual insertion, rigid group access, solid containment, load or physical fit.';
const mechanicalSchema='technic-registered-mechanical-source-peel-v1',mechanicalScope='Restricted cardinal source removal study with exact outward 2780 pin interfaces, exact plain cross-axle/round or keyed through-port relative axial interfaces, and exact separating initial triangle boundaries. Each accepted classification is conditional source surface evidence; stopped and adjusted axles, gearing, tyre seating, source-only mates, solid containment, force, rigid groups, actual insertion and physical assembly remain unaccepted.';
const wheelSchema='technic-registered-wheel-group-source-peel-v1',wheelScope='Bounded continuation after the replayed individual mechanical source study. Exact one-to-one source-corresponding nominal wheel rim and tyre pairs may translate together at their unchanged relative transforms. Every external retained source pair is continuously checked under the same mechanical and separating-boundary rules, then any newly exposed records may be investigated individually. Internal wheel seating, deformation, attachment, tool access, force, solid containment, physical group handling and assembly remain unaccepted.',wheelFlags=Object.freeze({...flags,connectorMotionAccepted:false,internalWheelSeatAccepted:false,rigidGroupAssemblyAccepted:false});
const separate=(a,b)=>a.min.some((x,i)=>x>b.max[i]+margin||b.min[i]>a.max[i]+margin);
function inventory(records,unresolved,meshes){
 if(!Array.isArray(records)||!records.length||records.length>policy.maxRecords||new Set(records.map(r=>r.id)).size!==records.length||records.some(r=>typeof r.id!=='string'||!r.id)||!Array.isArray(unresolved)||new Set(unresolved).size!==unresolved.length||unresolved.some(id=>!records.some(r=>r.id===id))||typeof meshes?.get!=='function')throw Error('Bounded exact source records, unresolved identities and checked meshes required.');
 const shapes=records.map(r=>{const mesh=meshes.get(r.modelId),b=L.bounds(mesh,r);return {r,mesh,b,n:mesh.faces.length/12};});
 for(const q of shapes){const v=q.mesh.faces,a=q.r.matrix;const rows=[a.slice(0,3),a.slice(3,6),a.slice(6,9)],dot=(u,w)=>u.reduce((n,x,i)=>n+x*w[i],0);if(a.length!==9||rows.some((r,i)=>rows.some((w,j)=>Math.abs(dot(r,w)-(i===j?1:0))>1e-3)))throw Error('Invalid source transform.');let valid=false;for(let i=0;i<v.length;i+=12){const u=[v[i+3]-v[i],v[i+4]-v[i+1],v[i+5]-v[i+2]],w=[v[i+6]-v[i],v[i+7]-v[i+1],v[i+8]-v[i+2]];if(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-8){valid=true;break;}}if(!valid)throw Error('No nondegenerate checked source mesh: '+q.r.id);}
 if(shapes.reduce((s,q)=>s+q.n,0)>policy.maxSourceTriangles)throw Error('Source peel triangle budget exceeded.');
 return shapes;
}
// Every allowed initial contact has an exact coordinate separating plane
// at the initial pose, and the translation increases that gap thereafter.
// A positive initial overlap or later encounter cannot satisfy this test.
function separatingBoundary(a,b,d,t){const j=d.findIndex(x=>x!==0);return j>=0&&d.every((v,i)=>i===j||v===0)&&t.entryT===0&&(d[j]>0?b.min[j]>=a.max[j]:b.max[j]<=a.min[j]);}
function engine(limits,mateContext=null){
 const cache=new Map(),memo=new Map();let cached=0,pairs=0,trianglePairs=0,sweepQueries=0,paths=0,hits=0,broadphase=0,pinAudits=0,pinCacheHits=0,conditionalContacts=0,boundaryContactPairs=0,boundaryPairAudits=0,axleAudits=0,axleCacheHits=0,axleContactPairs=0;const pinMemo=new Map(),axleMemo=new Map();let limited=false;
 function index(q){if(cache.has(q.r.id)){const v=cache.get(q.r.id);cache.delete(q.r.id);cache.set(q.r.id,v);return v.index;}while(cache.size&&cached+q.n>policy.maxCachedTriangles){const id=cache.keys().next().value;cached-=cache.get(id).n;cache.delete(id);}const idx=T.prepare(L.triangles(q.mesh,q.r).t);cache.set(q.r.id,{index:idx,n:q.n});cached+=q.n;return idx;}
 const limit=()=>{limited=true;return {status:withheld};};
 function pair(m,f,k,triangles){
  const key=JSON.stringify([m.r.id,f.r.id,k]);if(memo.has(key)){hits++;return memo.get(key);}
  const d=dirs[k],ax=d.findIndex(n=>n!==0),plus=d[ax]>0,needed=plus?f.b.max[ax]-m.b.min[ax]+1:m.b.max[ax]-f.b.min[ax]+1,delta=d.map(n=>n*Math.max(1,needed));
  if(separate(T.sweptBox(m.b,delta),f.b)){broadphase++;return {status:clear};}
  const remaining=Math.min(limits.maxPairTriangleTests,limits.maxTrianglePairs-trianglePairs);
  const queryRemaining=limits.maxSweepQueries-sweepQueries;if(pairs>=limits.maxPairAudits||remaining<1||queryRemaining<1)return limit();
  const mate=mateContext?.byPair.get([m.r.id,f.r.id].sort().join('|'));let v=null;
  if(mate&&mate.length===1&&mate[0].pin){const c=mate[0],relative=m.r.id===c.pin.id?d:d.map(x=>-x),j=c.port.axis.findIndex(x=>Math.abs(x)===1),centre=[20*c.port.center[0],-20*c.port.center[1],-20*c.port.center[2]],side=Math.sign(c.pin.position[j]-centre[j]),pinKey=JSON.stringify([c.pin.id,c.host.id,c.port.index]);
   if(j===ax&&relative[j]===side){if(pinMemo.has(pinKey)){pinCacheHits++;v=pinMemo.get(pinKey);}else{pairs++;pinAudits++;v=Pin.auditPair(c,mateContext.meshes,{maxPairTests:remaining,maxMovingTriangles:Math.min(queryRemaining,T.policy.maxTriangles)});trianglePairs+=v.testedPairs;sweepQueries+=v.movingTriangles;conditionalContacts+=v.conditionalContacts; if(v.status!==withheld)pinMemo.set(pinKey,v);}
    if(v.status===withheld)return limit();if(v.status!=='profile-withheld'){const r={status:v.status,conditionalMate:v.status===conditional?f.r.id:null,boundaryDeparture:null};memo.set(key,r);return r;}
   }
  }
  if(mateContext?.mechanical&&mate?.length===1&&mate[0].shaft){const c=mate[0],relative=m.r.id===c.shaft.id?d:d.map(x=>-x),j=c.port.axis.findIndex(x=>Math.abs(x)===1),direction=relative[j],axleKey=JSON.stringify([c.shaft.id,c.host.id,c.port.index,direction]);
   if(j===ax&&[-1,1].includes(direction)){if(axleMemo.has(axleKey)){axleCacheHits++;v=axleMemo.get(axleKey);}else{pairs++;axleAudits++;v=Ax.auditPair(c,mateContext.meshes,{direction,maxPairTests:remaining,maxMovingTriangles:Math.min(queryRemaining,T.policy.maxTriangles)});trianglePairs+=v.testedPairs;sweepQueries+=v.movingTriangles;axleContactPairs+=v.conditionalContacts;if(v.status!==withheld)axleMemo.set(axleKey,v);}
    if(v.status===withheld)return limit();if(v.status!=='profile-withheld'){const r={status:v.status,conditionalAxle:v.status===conditional?f.r.id:null,conditionalMate:null,boundaryDeparture:null};memo.set(key,r);return r;}
   }
  }
  const nonMateRemaining=Math.min(limits.maxPairTriangleTests,limits.maxTrianglePairs-trianglePairs),nonMateQueries=limits.maxSweepQueries-sweepQueries;if(pairs>=limits.maxPairAudits||nonMateRemaining<1||nonMateQueries<1)return limit();
  pairs++;
  v=T.examine(index(f),triangles(),delta,{maxPairTests:nonMateRemaining,maxMovingTriangles:Math.min(nonMateQueries,T.policy.maxTriangles),...(mateContext?{classifyContact:separatingBoundary}: {})});trianglePairs+=v.testedPairs;sweepQueries+=v.movingTriangles;
  if(mateContext){boundaryPairAudits++;boundaryContactPairs+=v.conditionalContacts;}
  if(v.status===withheld)return limit();
  const r={status:v.status,contact:v.contact,...(mateContext?{conditionalMate:null,boundaryDeparture:v.status===conditional?f.r.id:null}:{})};memo.set(key,r);return r;
 }
 function path(m,k,remaining){
  if(paths>=limits.maxPathAudits)return limit();paths++;
  let t=null;const triangles=()=>t??(t=L.triangles(m.mesh,m.r).t),conditionalMateIds=[],conditionalAxleIds=[],boundaryIds=[];
  for(const f of remaining){if(f===m)continue;const r=pair(m,f,k,triangles);if(r.status===conditional){if(r.conditionalMate)conditionalMateIds.push(f.r.id);else if(r.conditionalAxle)conditionalAxleIds.push(f.r.id);else if(r.boundaryDeparture)boundaryIds.push(f.r.id);else throw Error('Missing conditional source classification.');continue;}if(r.status!==clear)return {status:r.status,blockerId:r.status===contact?f.r.id:null};}
  return {status:clear,blockerId:null,conditionalMateIds,boundaryIds,...(mateContext?.mechanical?{conditionalAxleIds}:{})};
 }
 return {path,stats:()=>({pairAudits:pairs,trianglePairTests:trianglePairs,sweepQueries,pathAudits:paths,pairCacheHits:hits,broadphaseSeparatedPairs:broadphase,searchLimited:limited,...(mateContext?{pinAudits,pinCacheHits,conditionalContactPairs:conditionalContacts,boundaryPairAudits,boundaryContactPairs,...(mateContext.mechanical?{axleAudits,axleCacheHits,axleContactPairs}:{})}: {})})};
}
function run(records,unresolved,meshes,progress=()=>{},overrides={},mateContext=null){
 const limits={...policy};for(const k of ['maxTrianglePairs','maxSweepQueries','maxPairAudits','maxPathAudits','maxPairTriangleTests'])if(Object.hasOwn(overrides,k)){const v=overrides[k];if(!Number.isInteger(v)||v<1||v>policy[k])throw Error('Invalid source peel budget: '+k);limits[k]=v;}
 const shapes=inventory(records,unresolved,meshes),ids=new Set(unresolved),remaining=new Set(shapes),r=engine(limits,mateContext),witnesses=new Map(),removals=[];let firstPass=true,initiallyRemovable=0,blockedPaths=[];
 // The first pass measures every source record in the full model. Subsequent
 // passes reuse a positive witness only while its blocker is still present.
 while(remaining.size){
  const list=[...remaining],activeIds=new Set(list.map(q=>q.r.id)),ready=[];blockedPaths=[];
  progress('Investigating restricted source access with '+list.length+' records retained…');
  for(const [i,m] of list.entries()){
   if(i&&i%24===0)progress('Restricted source access checked '+i+' of '+list.length+' retained records…');
   let selected=null,selectedMates=[],selectedAxles=[],selectedBoundaries=[];
   for(let k=0;k<dirs.length;k++){
    const key=JSON.stringify([m.r.id,k]),cached=witnesses.get(key);let q;
    if(cached?.status===contact&&activeIds.has(cached.blockerId))q=cached;
    else if(cached?.status===clear)q=cached; // Removing other records is monotone.
    else {q=r.path(m,k,list);if(q.status!==withheld)witnesses.set(key,q);}
    if(q.status===clear){selected=k;selectedMates=q.conditionalMateIds??[];selectedAxles=q.conditionalAxleIds??[];selectedBoundaries=q.boundaryIds??[];break;}blockedPaths.push({id:m.r.id,directionIndex:k,status:q.status,blockerId:q.blockerId??null});
   }
   if(selected!==null)ready.push({shape:m,directionIndex:selected,conditionalMateIds:selectedMates,conditionalAxleIds:selectedAxles,boundaryIds:selectedBoundaries});
  }
  if(firstPass){initiallyRemovable=ready.length;firstPass=false;}
  if(!ready.length)break;
  // Every ready witness was verified against the entire pass-start inventory.
  // These records may be removed serially in deterministic order.
  for(const x of ready){const id=x.shape.r.id;if(!remaining.delete(x.shape))throw Error('Source peel duplicate removal.');const retainedIds=new Set([...remaining].map(q=>q.r.id));removals.push({id,directionIndex:x.directionIndex,retainedRecords:remaining.size,...(mateContext?{conditionalMateIds:x.conditionalMateIds.filter(id=>retainedIds.has(id)),boundaryIds:x.boundaryIds.filter(id=>retainedIds.has(id)),...(mateContext.mechanical?{conditionalAxleIds:x.conditionalAxleIds.filter(id=>retainedIds.has(id))}:{})}:{})});}
 }
 const residualIds=[...remaining].map(q=>q.r.id),residualSet=new Set(residualIds),residualPaths=blockedPaths.filter(q=>residualSet.has(q.id)),s=r.stats(),removedUnresolved=unresolved.filter(id=>!residualSet.has(id)),residualUnresolved=unresolved.filter(id=>residualSet.has(id));
 if(removals.length+residualIds.length!==records.length||residualPaths.length!==residualIds.length*6||residualPaths.some(p=>p.status===contact&&!residualSet.has(p.blockerId)))throw Error('Source peel accounting failure.');
 const counts={contact:residualPaths.filter(x=>x.status===contact).length,withheld:residualPaths.filter(x=>x.status===withheld).length};
 return {schema:mateContext?.mechanical?mechanicalSchema:mateContext?conditionalSchema:schema,scope:mateContext?.mechanical?mechanicalScope:mateContext?conditionalScope:scope,sourceRecords:records.length,unresolvedRecords:ids.size,initiallyRemovable,removedRecords:removals.length,residualRecords:residualIds.length,removedUnresolvedRecords:removedUnresolved.length,residualUnresolvedRecords:residualUnresolved.length,residualContactPaths:counts.contact,residualWithheldPaths:counts.withheld,status:residualIds.length===0?'surface-peel-complete':counts.withheld?'surface-peel-budget-withheld':'surface-peel-contact-core',stats:s,residualUnresolvedIds:residualUnresolved,residualIds,removals,residualPaths,...(mateContext?{eligiblePinInterfaces:mateContext.eligible,conditionalRemovalRecords:removals.filter(x=>x.conditionalMateIds.length||x.conditionalAxleIds?.length).length,boundaryOnlyRemovalRecords:removals.filter(x=>!x.conditionalMateIds.length&&!x.conditionalAxleIds?.length&&x.boundaryIds.length).length,strictRemovalRecords:removals.filter(x=>!x.conditionalMateIds.length&&!x.conditionalAxleIds?.length&&!x.boundaryIds.length).length,...(mateContext.mechanical?{eligibleAxleInterfaces:mateContext.eligibleAxle,axleDependentRemovalRecords:removals.filter(x=>x.conditionalAxleIds.length).length,pinDependentRemovalRecords:removals.filter(x=>x.conditionalMateIds.length).length}:{}),connectorMotionAccepted:false}:{}),...flags};
}
function analyse(records,unresolved,meshes,progress=()=>{},overrides={}){return run(records,unresolved,meshes,progress,overrides);}
function mateContext(raw,records,meshes,mechanical=false){const pins=Pin.exactMates(raw,records),axles=mechanical?Ax.exactMates(raw,records):[],byPair=new Map();for(const c of [...pins,...axles]){const key=[(c.pin??c.shaft).id,c.host.id].sort().join('|');if(!byPair.has(key))byPair.set(key,[]);byPair.get(key).push(c);}return {byPair,meshes,eligible:pins.length,eligibleAxle:axles.length,mechanical};}
function analyseConditional(raw,records,unresolved,meshes,progress=()=>{},overrides={}){return run(records,unresolved,meshes,progress,overrides,mateContext(raw,records,meshes));}
function analyseMechanical(raw,records,unresolved,meshes,progress=()=>{},overrides={}){return run(records,unresolved,meshes,progress,overrides,mateContext(raw,records,meshes,true));}
function replayConditional(raw,records,unresolved,meshes,report,progress=()=>{}){return replay(raw,records,unresolved,meshes,report,progress,false);}
function replayMechanical(raw,records,unresolved,meshes,report,progress=()=>{}){return replay(raw,records,unresolved,meshes,report,progress,true);}
function replay(raw,records,unresolved,meshes,report,progress,mechanical){
 if(report?.schema!==(mechanical?mechanicalSchema:conditionalSchema)||report.sourceRecords!==records.length||report.unresolvedRecords!==unresolved.length||!Array.isArray(report.removals)||!Array.isArray(report.residualIds)||!Array.isArray(report.residualUnresolvedIds)||report.removals.length!==report.removedRecords||Object.keys(flags).some(k=>report[k]!==false)||report.connectorMotionAccepted!==false)throw Error('Exact conditional source research report required.');
 const shapes=inventory(records,unresolved,meshes),context=mateContext(raw,records,meshes,mechanical),r=engine(policy,context),remaining=new Set(shapes),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let conditionalRemovalRecords=0,boundaryOnlyRemovalRecords=0,strictRemovalRecords=0,axleDependentRemovalRecords=0,pinDependentRemovalRecords=0;
 if(report.eligiblePinInterfaces!==context.eligible||mechanical&&report.eligibleAxleInterfaces!==context.eligibleAxle)throw Error('Conditional source mate inventory changed.');
 for(const [i,move] of report.removals.entries()){if(i%12===0)progress('Replaying conditional source removal '+(i+1)+' of '+report.removals.length+'…');const m=[...remaining].find(q=>q.r.id===move.id);if(!m||!Number.isInteger(move.directionIndex)||move.directionIndex<0||move.directionIndex>=6)throw Error('Conditional source removal identity changed.');const q=r.path(m,move.directionIndex,[...remaining]);
  if(q.status!==clear||!same(q.conditionalMateIds,move.conditionalMateIds)||!same(q.boundaryIds,move.boundaryIds)||mechanical&&!same(q.conditionalAxleIds,move.conditionalAxleIds))throw Error('Conditional source removal replay withheld: '+move.id);
  if(q.conditionalMateIds.length)pinDependentRemovalRecords++;if(q.conditionalAxleIds?.length)axleDependentRemovalRecords++;if(q.conditionalMateIds.length||q.conditionalAxleIds?.length)conditionalRemovalRecords++;else if(q.boundaryIds.length)boundaryOnlyRemovalRecords++;else strictRemovalRecords++;
  remaining.delete(m);if(move.retainedRecords!==remaining.size)throw Error('Conditional source removal count changed.');
 }
 const ids=[...remaining].map(q=>q.r.id),set=new Set(ids);if(!same(ids,report.residualIds)||!same(unresolved.filter(id=>set.has(id)),report.residualUnresolvedIds)||report.residualRecords!==ids.length||report.conditionalRemovalRecords!==conditionalRemovalRecords||report.boundaryOnlyRemovalRecords!==boundaryOnlyRemovalRecords||report.strictRemovalRecords!==strictRemovalRecords||mechanical&&(report.axleDependentRemovalRecords!==axleDependentRemovalRecords||report.pinDependentRemovalRecords!==pinDependentRemovalRecords))throw Error('Conditional source removal inventory changed.');
 return {verified:true,removedRecords:report.removals.length,conditionalRemovalRecords,boundaryOnlyRemovalRecords,strictRemovalRecords,...(mechanical?{axleDependentRemovalRecords,pinDependentRemovalRecords}:{}),...flags,connectorMotionAccepted:false};
}
// Each member uses the same cardinal direction. Pair tests extend past the
// fixed part's far bound; extending to the common maximum group translation
// cannot create a new encounter with an already separated fixed part.
function groupPath(r,members,k,remaining){const set=new Set(members),external=remaining.filter(f=>!set.has(f)),memberPaths=[];
 for(const m of members){const q=r.path(m,k,[m,...external]);if(q.status!==clear)return {status:q.status,blockerId:q.blockerId??null,blockedMemberId:m.r.id};memberPaths.push({id:m.r.id,conditionalMateIds:q.conditionalMateIds,conditionalAxleIds:q.conditionalAxleIds,boundaryIds:q.boundaryIds});}
 return {status:clear,memberPaths};
}
function baseInventory(records,base){if(base?.schema!==mechanicalSchema||base.sourceRecords!==records.length||!Array.isArray(base.removals)||!Array.isArray(base.residualIds)||base.removals.length!==base.removedRecords||Object.keys(flags).some(k=>base[k]!==false)||base.connectorMotionAccepted!==false)throw Error('Exact mechanical base report required.');
 const removed=new Set(base.removals.map(m=>m.id)),all=new Set(records.map(r=>r.id)),retained=records.filter(r=>!removed.has(r.id)).map(r=>r.id);
 if(removed.size!==base.removals.length||[...removed].some(id=>!all.has(id))||JSON.stringify(retained)!==JSON.stringify(base.residualIds)||retained.length!==base.residualRecords)throw Error('Mechanical base inventory changed.');return new Set(retained);
}
function groupInfo(groups,initialIds,remainingIds,operations){const initial=groups.filter(g=>g.ids.every(id=>initialIds.has(id))),residual=initial.filter(g=>g.ids.every(id=>remainingIds.has(id))),removed=operations.filter(o=>o.kind==='wheel-pair'),singleAffected=initial.length-residual.length-removed.length;
 if(singleAffected<0)throw Error('Wheel group inventory accounting failure.');return {eligibleWheelGroups:groups.length,retainedWheelGroups:initial.length,residualWheelGroups:residual.length,wheelGroupsRemoved:removed.length,singleAffectedWheelGroups:singleAffected};
}
function wheelLimits(overrides){const limits={...policy};for(const k of ['maxTrianglePairs','maxSweepQueries','maxPairAudits','maxPathAudits','maxPairTriangleTests'])if(Object.hasOwn(overrides,k)){const v=overrides[k];if(!Number.isInteger(v)||v<1||v>policy[k])throw Error('Invalid wheel group budget: '+k);limits[k]=v;}return limits;}
function analyseWheelGroups(raw,records,unresolved,meshes,base,progress=()=>{},overrides={}){
 const initialIds=baseInventory(records,base),shapes=inventory(records,unresolved,meshes),remaining=new Set(shapes.filter(q=>initialIds.has(q.r.id))),groups=W.exactGroups(raw,records),r=engine(wheelLimits(overrides),mateContext(raw,records,meshes,true)),ops=[],witness=new Map(),groupWitness=new Map();let groupPathAudits=0,groupWitnessHits=0,singleWitnessHits=0,residualPaths=[],residualGroupPaths=[];
 while(remaining.size){let changed=false;residualPaths=[];residualGroupPaths=[];progress('Investigating fixed wheel pairs and exposed records with '+remaining.size+' records retained…');
  for(const g of groups){const list=[...remaining],byId=new Map(list.map(s=>[s.r.id,s])),members=g.ids.map(id=>byId.get(id));if(members.some(m=>!m))continue;
   for(let k=0;k<dirs.length;k++){const key=JSON.stringify([g.ids,k]),cached=groupWitness.get(key);let q;if(cached?.status===contact&&byId.has(cached.blockerId)){groupWitnessHits++;q=cached;}else{groupPathAudits++;q=groupPath(r,members,k,list);if(q.status===contact)groupWitness.set(key,q);}
    if(q.status===clear){for(const m of members)if(!remaining.delete(m))throw Error('Duplicate grouped source record.');ops.push({kind:'wheel-pair',ids:g.ids.slice(),directionIndex:k,retainedRecords:remaining.size,memberPaths:q.memberPaths});changed=true;break;}
    residualGroupPaths.push({ids:g.ids.slice(),directionIndex:k,status:q.status,blockerId:q.blockerId??null,blockedMemberId:q.blockedMemberId??null});
   }
  }
  // The fresh continuation budget can also expose individual paths. These are
  // reported separately rather than attributed to the wheel group rule.
  for(const m of [...remaining]){const list=[...remaining],active=new Set(list.map(q=>q.r.id));for(let k=0;k<dirs.length;k++){const key=JSON.stringify([m.r.id,k]),cached=witness.get(key);let q;if(cached?.status===contact&&active.has(cached.blockerId)){singleWitnessHits++;q=cached;}else{q=r.path(m,k,list);if(q.status===contact)witness.set(key,q);}
    if(q.status===clear){remaining.delete(m);ops.push({kind:'single',ids:[m.r.id],directionIndex:k,retainedRecords:remaining.size,memberPaths:[{id:m.r.id,conditionalMateIds:q.conditionalMateIds,conditionalAxleIds:q.conditionalAxleIds,boundaryIds:q.boundaryIds}]});changed=true;break;}
    residualPaths.push({id:m.r.id,directionIndex:k,status:q.status,blockerId:q.blockerId??null});
   }
  }
  if(!changed)break;
 }
 const residualIds=[...remaining].map(s=>s.r.id),set=new Set(residualIds),info=groupInfo(groups,initialIds,set,ops),residualUnresolvedIds=unresolved.filter(id=>set.has(id)),single=ops.filter(o=>o.kind==='single').length,groupRecords=2*info.wheelGroupsRemoved,additional=single+groupRecords;
 residualPaths=residualPaths.filter(p=>set.has(p.id));residualGroupPaths=residualGroupPaths.filter(p=>p.ids.every(id=>set.has(id)));
 if(initialIds.size!==additional+residualIds.length||residualPaths.length!==residualIds.length*6||residualGroupPaths.length!==info.residualWheelGroups*6||residualPaths.some(p=>p.status===contact&&!set.has(p.blockerId))||residualGroupPaths.some(p=>p.status===contact&&(!set.has(p.blockerId)||p.ids.includes(p.blockerId))))throw Error('Wheel group continuation path accounting failure.');
 const residualContactPaths=residualPaths.filter(p=>p.status===contact).length,residualWithheldPaths=residualPaths.filter(p=>p.status===withheld).length,residualGroupContactPaths=residualGroupPaths.filter(p=>p.status===contact).length,residualGroupWithheldPaths=residualGroupPaths.filter(p=>p.status===withheld).length;
 return {schema:wheelSchema,scope:wheelScope,sourceRecords:records.length,unresolvedRecords:unresolved.length,baseRemovedRecords:base.removedRecords,baseResidualRecords:initialIds.size,additionalSingleRecords:single,wheelGroupRecords:groupRecords,additionalRecords:additional,removedRecords:base.removedRecords+additional,residualRecords:residualIds.length,removedUnresolvedRecords:unresolved.length-residualUnresolvedIds.length,residualUnresolvedRecords:residualUnresolvedIds.length,residualUnresolvedIds,residualContactPaths,residualWithheldPaths,residualGroupContactPaths,residualGroupWithheldPaths,...info,status:residualIds.length===0?'wheel-group-peel-complete':residualWithheldPaths+residualGroupWithheldPaths?'wheel-group-peel-budget-withheld':'wheel-group-peel-contact-core',stats:{...r.stats(),groupPathAudits,groupWitnessHits,singleWitnessHits},operations:ops,residualIds,residualPaths,residualGroupPaths,...wheelFlags};
}
function replayWheelGroups(raw,records,unresolved,meshes,base,report,progress=()=>{}){
 if(report?.schema!==wheelSchema||Object.keys(wheelFlags).some(k=>report[k]!==false)||!Array.isArray(report.operations)||!Array.isArray(report.residualIds)||!Array.isArray(report.residualUnresolvedIds)||report.sourceRecords!==records.length||report.unresolvedRecords!==unresolved.length||report.baseRemovedRecords!==base.removedRecords||report.baseResidualRecords!==base.residualRecords)throw Error('Exact wheel group research report required.');
 const baseReplay=replayMechanical(raw,records,unresolved,meshes,base,progress),initialIds=baseInventory(records,base),shapes=inventory(records,unresolved,meshes),remaining=new Set(shapes.filter(s=>initialIds.has(s.r.id))),groups=W.exactGroups(raw,records),r=engine(policy,mateContext(raw,records,meshes,true)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let single=0,groupCount=0;
 for(const [i,o] of report.operations.entries()){if(i%8===0)progress('Replaying wheel group continuation '+(i+1)+' of '+report.operations.length+'…');const list=[...remaining],byId=new Map(list.map(m=>[m.r.id,m]));if(!Array.isArray(o.ids)||!Number.isInteger(o.directionIndex)||!dirs[o.directionIndex]||o.ids.some(id=>!byId.has(id)))throw Error('Wheel group operation identity changed.');
  let q;if(o.kind==='wheel-pair'&&groups.some(g=>same(g.ids,o.ids))){q=groupPath(r,o.ids.map(id=>byId.get(id)),o.directionIndex,list);groupCount++;}else if(o.kind==='single'&&o.ids.length===1){q=groupPath(r,[byId.get(o.ids[0])],o.directionIndex,list);single++;}else throw Error('Wheel group candidate identity changed.');
  if(q.status!==clear||!same(q.memberPaths,o.memberPaths))throw Error('Wheel group removal replay withheld: '+o.ids.join(', '));
  for(const id of o.ids)remaining.delete(byId.get(id));if(o.retainedRecords!==remaining.size)throw Error('Wheel group retained inventory changed.');
 }
 const ids=[...remaining].map(s=>s.r.id),set=new Set(ids),info=groupInfo(groups,initialIds,set,report.operations),residualUnresolved=unresolved.filter(id=>set.has(id)),additional=single+2*groupCount;
 if(!same(ids,report.residualIds)||!same(residualUnresolved,report.residualUnresolvedIds)||Object.keys(info).some(k=>info[k]!==report[k])||report.additionalSingleRecords!==single||report.wheelGroupRecords!==2*groupCount||report.additionalRecords!==additional||report.removedRecords!==base.removedRecords+additional||report.residualRecords!==ids.length||report.residualUnresolvedRecords!==residualUnresolved.length||report.removedUnresolvedRecords!==unresolved.length-residualUnresolved.length)throw Error('Wheel group replay inventory changed.');
 return {verified:true,baseReplayVerified:baseReplay.verified,additionalSingleRecords:single,wheelGroupRecords:2*groupCount,additionalRecords:additional,removedRecords:base.removedRecords+additional,wheelGroupsRemoved:groupCount,...wheelFlags};
}
function wheelSummary(q){const {operations,residualIds,residualPaths,residualGroupPaths,...s}=q;return s;}
function summary(q){const {residualIds,removals,residualPaths,...s}=q;return s;}
return Object.freeze({schema,conditionalSchema,mechanicalSchema,flags,scope,conditionalScope,mechanicalScope,policy,analyse,analyseConditional,replayConditional,analyseMechanical,replayMechanical,wheelSchema,wheelScope,wheelFlags,analyseWheelGroups,replayWheelGroups,wheelSummary,separatingBoundary,summary});
});
