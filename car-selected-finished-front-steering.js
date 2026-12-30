/* Bounded, source-only complete-body front steering research. No physical
 * or loaded running fit is inferred. Existing neutral body choices remain
 * available if the transformed alternative cannot pass every gate. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-nine-view-evaluation','car-exact-source-evaluator','car-nominal-support-paths','car-registered-front-steering','car-steering-motion','car-source-invariant-boundary','car-articulated-joint-source-profile','car-fascia-visibility','cad-graft-source-clash','car-candidate-access','car-accuracy','car-exterior-skin','car-shape-review','car-front-mount-frame-clearance','car-steering-proven-hull-motion','car-steered-retained-socket-relays','car-access-sha256','car-direct-instruction-evidence','cad-native-raster','car-fixed-view-visuals','car-steering-instruction-checkpoints','car-finished-front-steering-contract'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicNominalSupportPaths,root.TechnicRegisteredFrontSteering,root.TechnicSteeringMotion,root.TechnicSourceInvariantBoundary,root.TechnicArticulatedJointSourceProfile,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicFrontMountFrameClearance,root.TechnicSteeringProvenHullNominalMotion,root.TechnicSteeredRetainedSocketRelays,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicCADNativeRaster,root.TechnicFixedViewVisuals,root.TechnicSteeringInstructionCheckpoints,root.TechnicFinishedFrontSteeringContract]));if(local)module.exports=api;else root.TechnicSelectedFinishedFrontSteering=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,S,Steer,Motion,Boundary,J,FV,Clash,Access,Accuracy,Skin,Shape,Frame,Refined,Relays,H,I,R,Visuals,Checkpoint,Contract){'use strict';
const schema='technic-selected-finished-front-steering-v1',flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,transparentGlassVerified:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(x,m)=>{if(!x)throw Error(m);};
const E=1e-7,beam={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},eq=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<E),part=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),mateKey=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),has=(v,x)=>v.mates.some(m=>Object.entries(x).every(([k,p])=>typeof p==='object'&&p!==null?same(m[k],p):m[k]===p));
function candidates(retained,v,fx,y){
 const occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),ports=retained.filter(p=>p.id.startsWith('mount-frame-')||p.id.startsWith('wheelbase-')).flatMap(p=>C.place(p).ports.filter(t=>t.type==='round'&&Math.abs(t.axis[1])===1&&Math.abs(t.depth-1)<E&&Math.abs(Math.abs(t.center[0]-fx)-1)<E&&Math.abs(t.center[1]-y)<=2&&Math.abs(t.center[2])>=1&&!occupied.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center}))),out=[],seen=new Set(),issues={};let variants=0;
 const keep=new Set(v.mates.map(mateKey)),pin=(id,pos)=>part(id,'2780',pos),m=(shaft,host,port)=>({shaft,host,port,type:'pin-joint',friction:true});
 for(const a of ports.filter(q=>q.center[2]<0))for(const b of ports.filter(q=>q.center[2]>0&&eq(q.center,[a.center[0],a.center[1],-a.center[2]]))){
  const [px,py,z]=b.center;if(Math.abs(py-y)>E||z!==3)continue;
  for(const dy of [-1,1])for(const outer of [8,9,10])for(const style of ['inward-ended','outward-overhang'])for(const anchorZ of style==='inward-ended'?[outer-4]:[5,6])for(const spliceSide of [-1,1]){
   const cy=py+dy,by=py+2*dy,crossHalf=style==='inward-ended'?outer-3:7,cross=part('front-support-crossmember',beam[2*crossHalf+1],[px,cy,-crossHalf],[0,1,0],[0,0,1]),extra=[cross],expected=[],support={a:null,b:null,a2:null,b2:null,extended:true,secondBearingY:by,spliceSide,settings:{px,cy,by,outer,anchorZ,spliceSide,style}};
   for(const [sg,p,name] of [[-1,a,'left'],[1,b,'right']]){
    const n='front-support-'+name,root=pin(n+'-root-pin',[px,py+dy*.5,sg*z]),outerSpan=style==='inward-ended'?5:outer===10?9:7,longStart=style==='inward-ended'?outer-4:4,long=part(n+'-long',beam[outerSpan],[px,by,sg*longStart],[0,1,0],[0,0,sg]),shortStart=style==='inward-ended'?outer-2:outer===10?9:8,short=part(n+'-short','32523',[px,cy,sg*shortStart],[0,1,0],[0,0,sg]);
    extra.push(root,long,short);expected.push(m(root.id,p.host,p.port),m(root.id,cross.id,crossHalf+sg*z));
    for(const [i,k] of [anchorZ,anchorZ+1].entries()){
     const q=pin(n+'-long-pin-'+i,[px,cy+dy*.5,sg*k]);extra.push(q);expected.push(m(q.id,cross.id,crossHalf+sg*k),m(q.id,long.id,k-longStart));
    }
    for(const [i,k] of [shortStart,shortStart+1,shortStart+2].filter(k=>k!==outer).entries()){
     const q=pin(n+'-short-pin-'+i,[px,cy+dy*.5,sg*k]);extra.push(q);expected.push(m(q.id,short.id,k-shortStart),m(q.id,long.id,k-longStart));
    }
    support[sg<0?'a':'b']={host:short.id,port:outer-shortStart,center:[px,cy,sg*outer]};support[sg<0?'a2':'b2']={host:long.id,port:outer-longStart,center:[px,by,sg*outer]};
   }
   const k=JSON.stringify([extra,spliceSide]);if(seen.has(k))continue;seen.add(k);variants++;
   let vv;try{vv=C.validateAssembly(retained.concat(extra));}catch(e){issues.grid=(issues.grid??0)+1;continue;}
   if(!vv.ok||vv.components.length!==1){for(const q of vv.issues.slice(0,2))issues[q.code]=(issues[q.code]??0)+1;continue;}
   if(!v.mates.every(m=>has(vv,m))||!expected.every(m=>has(vv,m))||vv.mates.length!==v.mates.length+expected.length){issues.graph=(issues.graph??0)+1;continue;}
   if(!B.audit(extra).complete)continue;
   out.push({...support,extra,expected});
  }
 }
 return {supports:out.slice(0,96),ports,variants,issues};
}
/* Narrow, bounded repair of only unlabelled socket-attached cladding.
 * The blocker pair must be reported by the nominal motion sweep, not by
 * benchmark-specific placement names. No base part, functional role, rod,
 * beam, or plate with children may be removed. Complete source, exact
 * support, exterior, role, and access gates are still required downstream. */
function trimBlockedCladding(parent,retained,extra,k,baseIds,maxRemoved=2){
 const roots=new Set(baseIds),protectedIds=new Set(Object.keys({...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance})),retainedIds=new Set(retained.map(p=>p.id)),originalValidation=C.validateAssembly(retained),all0=retained.concat(extra),expected=C.validateAssembly(all0);
 if(!originalValidation.ok||!expected.ok||!Number.isInteger(maxRemoved)||maxRemoved<0||maxRemoved>2)return [];
 const by=new Map(retained.map(p=>[p.id,p])),canTrim=(id,removed)=>{
   if(!retainedIds.has(id)||roots.has(id)||protectedIds.has(id)||k.groups[id]&&k.groups[id]!=='fixed'||removed.has(id))return false;
   const p=by.get(id);if(C.place(p).def.kind!=='plate')return false;
   const mates=originalValidation.mates.filter(m=>m.host===id||m.shaft===id);
   return mates.length>=1&&mates.every(m=>m.type==='stud-clutch'&&m.host===id&&retainedIds.has(m.shaft)&&!removed.has(m.shaft)&&(!k.groups[m.shaft]||k.groups[m.shaft]==='fixed'));
 };
 const queue=[[]],seen=new Set(),out=[];
 while(queue.length){const trim=queue.shift(),removed=new Set(trim),key=trim.slice().sort().join('|');if(seen.has(key))continue;seen.add(key);
   const fixed=retained.filter(p=>!removed.has(p.id)),placements=fixed.concat(extra),validation=C.validateAssembly(placements);
   if(!validation.ok||validation.components.length!==1||expected.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)).some(m=>!has(validation,m))||validation.mates.length!==expected.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)).length)continue;
   const motion=Motion.sweep(placements,k,[],12);if(motion.neutral&&Math.min(-motion.minDegrees,motion.maxDegrees)>=8){out.push({trim,retained:fixed,placements,validation,motion});continue;}
   if(!motion.neutral||trim.length>=maxRemoved)continue;
   const blockers=[motion.negativeBlocker,motion.positiveBlocker].flatMap(b=>{if(!b||b.status!=='envelope-overlap'||b.parts?.length!==2)return [];const [a,d]=b.parts,moving=id=>k.groups[id]&&k.groups[id]!=='fixed';return moving(a)&&!moving(d)?[d]:moving(d)&&!moving(a)?[a]:[]});
   for(const id of [...new Set(blockers)].sort())if(canTrim(id,removed))queue.push(trim.concat(id));
 }
 return out;
}
function transformKey(r){return JSON.stringify([r.modelId,r.position,r.matrix]);}
function makeMount(parent,front,c){
 const mount=JSON.parse(JSON.stringify(parent.mount)),newFront=front.map((q,i)=>{const w=c.wheels[i],old=q,shaft=C.place(c.extra.find(p=>p.id===w.axle));return {...old,axleId:w.axle,rimId:w.rim,tyreId:w.tyre,shaftPart:shaft.part,shaftLengthStuds:shaft.rod.length,roundBearingCount:1,bearingCentresStuds:[Math.sign(q.centre[2])*c.settings.outer],centre:q.centre,nominalUnfilledAxialSpaceStuds:null,nominalShaftEndProtrusionStuds:null,researchSteering:true};});
 mount.mounts=mount.mounts.map(m=>newFront.find(q=>q.id===m.id)??m);mount.staticArchReservations=mount.staticArchReservations.map(r=>{const i=front.findIndex(m=>m.tyreId===r.wheelId);return i<0?r:{...r,wheelId:newFront[i].tyreId};});mount.architecture='Research-only registered parallel front steering; rear and body unchanged';mount.researchOnly=true;mount.staticOnly=true;mount.physicalFitCertified=false;mount.axialRetentionCertified=false;return mount;
}
const hash=v=>H.hash(JSON.stringify(v)),four=['front','left','rear','overhead'];
const {identity,canAttempt,gated}=Contract;
function motionReview(placements,k,mesh,deep=false){let m=Motion.sweep(placements,k,[],12);if(m.neutral&&(deep||Math.min(-m.minDegrees,m.maxDegrees)>=4)&&Math.min(-m.minDegrees,m.maxDegrees)<8)m=Refined.sweep(placements,k,mesh,8);return m;}
async function run(job,mesh,progress=()=>{}){
 const parent=job.parent??job.incumbent,ids=identity(job,parent),diag={frame:null,frames:[],nominal:0,motionTested:0,sourceAccepted:0,relayTested:0,motionBlockers:[],rejected:{},boundary:0},reject=k=>diag.rejected[k]=(diag.rejected[k]??0)+1,withheld=reason=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:parent.placements.length,reason,diag,...flags},...flags});
 if(!canAttempt(job,parent))return withheld('Four assigned original source views, an exact mounted body and room for a steering alternative are required.');
 const full=parent.placements,v0=C.validateAssembly(full),by=new Map(full.map(p=>[p.id,p])),records=new Map(B.exportModel(full).records.map(r=>[r.id,r]));if(!v0.ok||v0.components.length!==1||!B.audit(full).complete||!B.verifyRoundTrip(full).unchanged)return withheld('Original native body is not exactly connected.');
 const fx=parent.source.frontEnd==='left'?Math.min(...parent.mount.mounts.map(m=>m.centre[0])):Math.max(...parent.mount.mounts.map(m=>m.centre[0])),front=parent.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]);if(front.length!==2)return withheld('Expected two exact front mount centres.');
 const y=front[0].centre[1],centre=front[1].centre[2];if(!front.every((m,i)=>eq(m.centre,[fx,y,i?centre:-centre])))return withheld('Front wheel centres are not an exact mirrored pair.');
 const w=Object.values(J.wheelProfiles).find(q=>front.every(m=>by.get(m.rimId)?.part===q.rim&&by.get(m.tyreId)?.part===q.tyre));if(!w)return withheld('Exact supported source wheel pair is not available.');
 const firstRemoved=new Set(front.flatMap(m=>[m.axleId,m.rimId,m.tyreId,'mount-inboard-stop-'+m.id,'mount-outboard-stop-'+m.id,...full.filter(p=>p.id.startsWith('mount-spacer-'+m.id+'-')).map(p=>p.id)]));if(![...firstRemoved].every(id=>by.has(id)))return withheld('Original front wheel stack identity is incomplete.');
 const plain=full.filter(p=>!firstRemoved.has(p.id)),vp=C.validateAssembly(plain);if(!vp.ok||vp.components.length!==1)return withheld('Removing only the front wheel stack did not preserve the retained body.');
 const frame=Frame.replace(plain,front,mesh);diag.frame=frame.diag;if(!frame.options.length)return withheld(frame.reason??'No exact retained front-frame seats.');
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),guard=FV.create(parent,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),oldRegion=Shape.regionalReview(parent).regions;
 for(const replacement of frame.options.slice(0,4)){
  const retained=replacement.placements,v=replacement.validation,removed=new Set([...firstRemoved,...replacement.removed]),roots=job.base.placements.filter(p=>!removed.has(p.id)).map(p=>p.id),targets=S.graph(full,roots).targets.filter(id=>!removed.has(id)),baseline=S.graph(full,roots,targets),lost=v0.mates.filter(m=>!removed.has(m.shaft)&&!removed.has(m.host)&&!has(v,m));if(lost.length){reject('retained exact original mates');continue;}
  const atlas=candidates(retained,v,fx,y),keepers=new Set(v.mates.map(mateKey)),rows=[],d={settings:replacement.settings,options:atlas.supports.length,variants:atlas.variants,issues:atlas.issues};diag.frames.push(d);
  progress('Checking '+atlas.supports.length+' original front bearing and tie-link options…');
  for(const originalSupport of atlas.supports)for(const tieCourse of [-1,1,0])for(const armY of [y+3,y+2,y+1,y-1,y-2,y-3])for(const lever of [-1,1])for(const tieSide of [-1,1]){
   const support={...originalSupport,tieCourse,settings:{...originalSupport.settings,tieCourse}},c=Steer.constructSupported(fx,y,centre,w,support,armY,lever,tieSide);if(!c)continue;
   const placements=retained.concat(c.extra);if(placements.length>C.MAX)continue;let validation;try{validation=C.validateAssembly(placements);}catch{continue;}
   if(!validation.ok||validation.components.length!==1||!v.mates.every(m=>has(validation,m))||!c.expected.every(m=>has(validation,m))||c.wheels.some(q=>!validation.mates.some(m=>m.type==='rim-tyre'&&[m.shaft,m.host].includes(q.rim)&&[m.shaft,m.host].includes(q.tyre))))continue;
   const unlisted=validation.mates.filter(m=>!keepers.has(mateKey(m))&&m.type!=='rim-tyre'&&!c.expected.some(r=>Object.entries(r).every(([k,x])=>m[k]===x)));let unexpected=false;
   for(const m of unlisted){const p=placements.find(p=>p.id===m.host),q=p&&C.place(p).ports[m.port],axis=placements.find(p=>p.id===m.shaft);if(m.type!=='free-rotation'||!m.shaft.endsWith('-kingpin')||!q||Math.abs(q.axis[1])!==1||c.k.groups[m.host]&&c.k.groups[m.host]!=='fixed'||!axis||Math.abs(axis.axis[1])!==1){unexpected=true;break;}c.k.joints.push(m);c.expected.push(m);}
   if(unexpected||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)continue;
   const map=new Map(B.exportModel(placements).records.map(r=>[r.id,r]));if(front.some((m,i)=>transformKey(records.get(m.rimId))!==transformKey(map.get(c.wheels[i].rim))||transformKey(records.get(m.tyreId))!==transformKey(map.get(c.wheels[i].tyre))))continue;
   const bearings=['left','right'].map(side=>validation.mates.filter(m=>m.shaft==='front-'+side+'-kingpin'&&m.type==='free-rotation'&&(!c.k.groups[m.host]||c.k.groups[m.host]==='fixed')).length);
   if(Math.min(...bearings)>=2){diag.nominal++;rows.push({c,placements,validation,bearings});}
  }
  rows.sort((a,b)=>Math.min(...b.bearings)-Math.min(...a.bearings)||b.bearings.reduce((n,x)=>n+x,0)-a.bearings.reduce((n,x)=>n+x,0)||b.c.settings.armY-a.c.settings.armY||a.placements.length-b.placements.length);
  for(const q of rows.slice(0,64)){
   const {c,placements,validation,bearings}=q,neutral=clash.screen(retained,placements);if(!neutral.eligible){reject('neutral nonmating actual source intersections');continue;}
   const deep=String(replacement.settings?.[0]??'').startsWith('staggered-native-');let motion=motionReview(placements,c.k,mesh,deep);diag.motionTested++;if(!motion.neutral||Math.min(-motion.minDegrees,motion.maxDegrees)<8){if(diag.motionBlockers.length<100)diag.motionBlockers.push({settings:replacement.settings??null,kinematics:{pivots:c.k.pivots,lever:c.k.lever},neutral:motion.neutral,range:[motion.minDegrees,motion.maxDegrees],negative:motion.negativeBlocker,positive:motion.positiveBlocker,initial:motion.initialNominal?{negative:motion.initialNominal.negativeBlocker,positive:motion.initialNominal.positiveBlocker,range:[motion.initialNominal.minDegrees,motion.initialNominal.maxDegrees]}:null,refined:(motion.sourceHullProofs??[]).map(x=>({pair:x.pair,minimumCertifiedMarginLdu:x.minimumCertifiedMarginLdu})),withheld:(motion.withheldSourceProofs??[]).map(x=>({pair:x.pair,reason:x.reason??x.status??null,range:x.rangeDegrees??null}))});reject('nominal bounded movement');continue;}
   const start={...parent,placements,validation,bom:C.billOfMaterials(placements),mount:makeMount(parent,front,c),researchSteering:{settings:c.settings,kinematics:c.k,removed:[...removed],bearings,motion,physicalFitCertified:false,releaseEligible:false},...flags};
   const arch=start.mount.staticArchReservations.map(r=>{const i=c.wheels.findIndex(w=>w.tyre===r.wheelId);return i<0?r:{...r,wheelId:front[i].tyreId};});assert(same(arch,parent.mount.staticArchReservations),'Exact neutral arch reservations changed');
   const compare=n=>{const source=exact.compare(parent,n),visibility=guard.compare(n,[...removed]),proxy={...n,mount:{...n.mount,staticArchReservations:arch}},regions=Shape.preservesRegions(oldRegion,Shape.regionalReview(proxy).regions),exterior=Accuracy.protectExterior(parent,proxy,Skin);return {source,visibility,regions,exterior,eligible:gated(source)&&visibility.eligible&&regions&&exterior};};
   const initial=compare(start);if(!initial.eligible){reject('retained original exterior and source roles');continue;}diag.sourceAccepted++;
   const risk=S.compare(baseline,S.graph(placements,roots,targets));let options=[{candidate:start,kinematics:c.k,risk,relays:[]}];if(!risk.nonRegression){const relay=Relays.search({original:parent,candidate:start,rootIds:job.base.placements.map(p=>p.id),removedIds:[...removed],kinematics:c.k,meshes:mesh,maxCandidates:16});options=relay.candidates;d.relay=relay.stats;if(!options.length){reject('retained nominal support paths');continue;}}
   for(const option of options){
    const n=option.candidate,k=option.kinematics,more=option.relays.length>0;if(more){diag.relayTested++;motion=motionReview(n.placements,k,mesh,deep);if(!motion.neutral||Math.min(-motion.minDegrees,motion.maxDegrees)<8){reject('relay motion');continue;}}
    const checked=compare(n),vis=guard.compareExact?.(n)??checked.visibility;if(!checked.eligible||!vis.eligible||!option.risk.nonRegression){reject('relay source/role/support');continue;}
    progress('Replaying exact source-surface motion and complete provisional assembly…');
    const source=Boundary.review({records:B.exportModel(n.placements).records,kinematics:k,motion,mates:n.validation.mates,meshes:mesh});diag.boundary++;if(source.remainingUnclassifiedPairs!==0){reject('continuous nonmating source surfaces');continue;}
    const access=await Access.review({id:'finished-front-steering-'+ids.parentHash.slice(0,16),placements:n.placements},progress);if(access.report.status!==Access.complete||access.report.stats.residualParts||access.report.stats.removedParts!==n.placements.length||!access.chaptersLdr||!same(access.placements,n.placements)||access.placementHash!==hash(n.placements)||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){reject('complete provisional assembly');continue;}
    const result={...n,researchSteering:{...start.researchSteering,kinematics:k,motion,relay:more?option.relays:[],...flags}},summary={...ids,starting:full.length,ending:n.placements.length,removed:[...removed],frameSettings:replacement.settings,settings:c.settings,bearings,relays:option.relays,neutral,source:checked.source,visibility:vis,risk:option.risk,motion,boundary:{strict:source.strictSourceSurfacePairs,exactPlane:source.exactSharedInvariantPlanePairs,remaining:source.remainingUnclassifiedPairs,conditionalFacePatches:source.sampledCoplanarFacePatchPairs,exactMates:source.exactMatingPairs},access:{status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length},diag,...flags};
    return {schema,candidate:result,access,summary,instructionEvidence:I.build(result,access,prep,mesh),parentSourceViews:Visuals.packViews(prep.frames,R.createRasters(prep,mesh,parent.mount.groundPlaneStuds).raster(parent.placements)),checkpoints:Checkpoint.build(result,access),...flags};
   }
  }
 }
 return withheld('No exact connected steering alternative preserved every retained body, source and support gate.');
}
return Object.freeze({schema,flags,identity,canAttempt,run,gated,trimBlockedCladding,retainedFrameSupportOptions:candidates});
});
