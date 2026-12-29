/* Exact neutral provisional instruction annotations for the retained
 * whole-body front steering alternative. Never a physical assembly,
 * operating-range, mechanical-load, or running-fit certificate. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-access-sha256'):root.TechnicAccessSHA256);if(local)module.exports=api;else root.TechnicSteeringInstructionCheckpoints=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,H){'use strict';
const schema='technic-steering-instruction-checkpoints-v1',flags={physicalFitCertified:false,loadedMotionCertified:false,sourceRunningFitCertified:false,actualPhysicalSequenceVerified:false,independentCADAccepted:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),ensure=(x,m)=>{if(!x)throw Error('Steering checkpoints withheld: '+m);},mate=(m,r)=>Object.entries(r).every(([k,v])=>same(m[k],v));
function build(layout,access){
 const raw=layout?.placements,steering=layout?.researchSteering,k=steering?.kinematics,report=access?.report;ensure(Array.isArray(raw)&&k?.groups&&Array.isArray(k.joints)&&k.joints.length>=6&&steering.physicalFitCertified===false,'no selected exact steering layout');
 ensure(report?.status==='conditional-nominal-rigid-sequence-found'&&report.stats.residualParts===0&&report.stats.removedParts===raw.length&&same(access.placements,raw)&&access.placementHash===hash(raw)&&typeof access.chaptersLdr==='string','complete exact neutral sequence missing');
 ensure(same(B.parseLdr(access.chaptersLdr).inventory,report.nativeInventory)&&B.audit(raw).complete&&B.verifyRoundTrip(raw).unchanged,'native chapter inventory mismatch');
 const v=C.validateAssembly(raw),by=new Map(raw.map(p=>[p.id,p]));ensure(v.ok&&v.components.length===1,'nominal assembly invalid');
 const steps=new Map(),chapter=new Map(),all=[];ensure(Array.isArray(report.steps)&&Array.isArray(report.chapters),'step or chapter missing');
 for(const [i,s] of report.steps.entries()){ensure(s.number===i+1&&Array.isArray(s.placementIds)&&s.placementIds.length>0,'invalid step numbering');for(const id of s.placementIds){ensure(by.has(id)&&!steps.has(id),'missing or repeated step placement');steps.set(id,s);}}
 for(const [i,ids] of report.chapters.entries())for(const id of ids){ensure(by.has(id)&&!chapter.has(id),'missing or repeated chapter placement');chapter.set(id,i+1);all.push(id);}
 ensure(steps.size===raw.length&&chapter.size===raw.length&&same(all,report.steps.flatMap(s=>s.placementIds)),'step/chapter order differs');
 const groupIds=Object.keys(k.groups);ensure(groupIds.every(id=>by.has(id)&&['fixed','left','right','tie'].includes(k.groups[id])),'unknown moving group');
 const partInfo=id=>({id,part:by.get(id).part,name:C.place(by.get(id)).def.name,step:steps.get(id).number,chapter:chapter.get(id)});
 const jointRows=k.joints.map(j=>{
  ensure(by.has(j.shaft)&&by.has(j.host)&&v.mates.some(m=>mate(m,j)),'steering mate not in exact native assembly');
  const s=steps.get(j.shaft),h=steps.get(j.host),n=Math.max(s.number,h.number),step=report.steps[n-1];let witness='exact final-boundary mate';
  if(!step.finalBoundaryMates?.some(m=>mate(m,j))){
   ensure(s.number===h.number,'required interface not shown by insertion step');
   const sub=report.subassemblyWitnesses?.find(w=>w.placementIds.includes(j.shaft)&&w.placementIds.includes(j.host)&&w.internalSteps?.some(t=>t.finalBoundaryMates?.some(m=>mate(m,j))));ensure(sub,'no internal exact mate witness');witness='bounded internal subassembly mate';
  }
  return {mate:j,witness,shaft:partInfo(j.shaft),host:partInfo(j.host),introducedAtStep:n,introducedAtChapter:Math.max(chapter.get(j.shaft),chapter.get(j.host))};
 });
 const bearingRows=jointRows.filter(r=>r.mate.type==='free-rotation'&&r.mate.shaft.endsWith('-kingpin')&&(!k.groups[r.mate.host]||k.groups[r.mate.host]==='fixed'));
 for(const side of ['left','right'])ensure(new Set(bearingRows.filter(r=>r.mate.shaft==='front-'+side+'-kingpin').map(r=>r.mate.host)).size>=2,'two independent stationary bearing seats not visible in sequence');
 const tieRows=jointRows.filter(r=>r.mate.type==='pin-joint'&&r.mate.friction===false&&k.groups[r.mate.shaft]==='tie'&&['left','right'].includes(k.groups[r.mate.host]));ensure(new Set(tieRows.map(r=>k.groups[r.mate.host])).size===2,'both moving tie-end interfaces required');
 function checkpoint(id,title,partIds,requiredMates,action){const ids=[...new Set(partIds)];ensure(ids.length&&ids.every(x=>steps.has(x)),'checkpoint missing exact part');const afterStep=Math.max(...ids.map(x=>steps.get(x).number),...requiredMates.map(x=>x.introducedAtStep)),afterChapter=Math.max(...ids.map(x=>chapter.get(x)),...requiredMates.map(x=>x.introducedAtChapter));return {id,title,afterStep,afterChapter,parts:ids.map(partInfo),requiredMates:requiredMates.map(x=>x.mate),action,physicalFitCertified:false};}
 const fixed=groupIds.filter(id=>k.groups[id]==='fixed'),moving=groupIds.filter(id=>k.groups[id]!=='fixed'),checkpoints=[
   checkpoint('both-bearing-seats','Both front kingpin bearings installed',bearingRows.flatMap(r=>[r.mate.shaft,r.mate.host]),bearingRows,'Inspect the two separate stationary bearing seats on each side.'),
   checkpoint('two-tie-ends','Both steering tie ends connected',groupIds.filter(id=>k.groups[id]==='tie').concat(tieRows.flatMap(r=>[r.mate.shaft,r.mate.host])),tieRows,'Identify both free tie pivots; do not force a constrained linkage.'),
   checkpoint('front-assembly-complete','Front steering assembly complete',fixed.concat(moving),jointRows,'Physical fit has not been checked. Once actually built, test movement gently by hand without load, and stop if anything binds.')
 ].sort((a,b)=>a.afterStep-b.afterStep);
 const perChapter=report.chapters.map((ids,i)=>({chapter:i+1,movingPartCount:ids.filter(id=>moving.includes(id)).length,stationarySteeringPartCount:ids.filter(id=>fixed.includes(id)).length,exactInterfaces:jointRows.filter(r=>r.introducedAtChapter===i+1),checkpoints:checkpoints.filter(r=>r.afterChapter===i+1).map(r=>r.id)})).filter(r=>r.movingPartCount||r.stationarySteeringPartCount||r.exactInterfaces.length||r.checkpoints.length);
 return {schema,placementHash:access.placementHash,chapterHash:hash(report.chapters),stepHash:hash(report.steps),parts:raw.length,totalChapters:report.chapters.length,nominalNeutralAccess:true,calculatedMotion:{minDegrees:steering.motion.minDegrees,maxDegrees:steering.motion.maxDegrees,scope:'Calculated nominal and nonmating source range only. Not a measured operating range.'},jointRows,checkpoints,perChapter,...flags};
}
function difference(a,b,path='checkpoint'){
 if(same(a,b))return null;
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return {path,expected:a??null,actual:b??null};
 const x=Object.keys(a),y=Object.keys(b);if(x.length!==y.length||x.some(k=>!Object.hasOwn(b,k)))return {path,expectedKeys:x,actualKeys:y};
 for(const k of x){const d=difference(a[k],b[k],path+'.'+k);if(d)return d;}
 return {path,objectKeyOrder:true,expectedKeys:x,actualKeys:y};
}
function verify(layout,access,evidence){const expected=build(layout,access),d=difference(expected,evidence);ensure(!d,'derived checkpoint identity changed: '+JSON.stringify(d));return true;}
return Object.freeze({schema,flags,build,verify});
});
