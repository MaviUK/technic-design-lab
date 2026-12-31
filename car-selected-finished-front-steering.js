/* Bounded, source-only complete-body front steering research. No physical
 * or loaded running fit is inferred. Existing neutral body choices remain
 * available if the transformed alternative cannot pass every gate. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-nine-view-evaluation','car-exact-source-evaluator','car-nominal-support-paths','car-registered-front-steering','car-steering-motion','car-source-invariant-boundary','car-articulated-joint-source-profile','car-fascia-visibility','cad-graft-source-clash','car-candidate-access','car-accuracy','car-exterior-skin','car-shape-review','car-front-mount-frame-clearance','car-steering-proven-hull-motion','car-steered-retained-socket-relays','car-access-sha256','car-direct-instruction-evidence','cad-native-raster','car-fixed-view-visuals','car-steering-instruction-checkpoints','car-finished-front-steering-contract','parts','cad-native-parts','car-retired-wheel-tip-coverage','car-braced-thin-native-bearing'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicNominalSupportPaths,root.TechnicRegisteredFrontSteering,root.TechnicSteeringMotion,root.TechnicSourceInvariantBoundary,root.TechnicArticulatedJointSourceProfile,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicFrontMountFrameClearance,root.TechnicSteeringProvenHullNominalMotion,root.TechnicSteeredRetainedSocketRelays,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicCADNativeRaster,root.TechnicFixedViewVisuals,root.TechnicSteeringInstructionCheckpoints,root.TechnicFinishedFrontSteeringContract,root.TechnicParts,root.TechnicCadNativeParts,root.TechnicRetiredWheelTipCoverage,root.TechnicBracedThinNativeBearing]));if(local)module.exports=api;else root.TechnicSelectedFinishedFrontSteering=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,S,Steer,Motion,Boundary,J,FV,Clash,Access,Accuracy,Skin,Shape,Frame,Refined,Relays,H,I,R,Visuals,Checkpoint,Contract,Parts,Native,Tip,Brace){'use strict';
const schema='technic-selected-finished-front-steering-v1',flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,transparentGlassVerified:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(x,m)=>{if(!x)throw Error(m);};
const E=1e-7,beam={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},eq=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<E),part=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),mateKey=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),has=(v,x)=>v.mates.some(m=>Object.entries(x).every(([k,p])=>typeof p==='object'&&p!==null?same(m[k],p):m[k]===p));
function candidates(retained,v,fx,y,{flexibleRoots=false}={}){
 const occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),ports=retained.filter(p=>p.id.startsWith('mount-frame-')||p.id.startsWith('wheelbase-')).flatMap(p=>C.place(p).ports.filter(t=>t.type==='round'&&Math.abs(t.axis[1])===1&&Math.abs(t.depth-1)<E&&Math.abs(Math.abs(t.center[0]-fx)-1)<E&&Math.abs(t.center[1]-y)<=2&&Math.abs(t.center[2])>=1&&!occupied.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center}))),out=[],seen=new Set(),issues={};let variants=0;
 const keep=new Set(v.mates.map(mateKey)),pin=(id,pos)=>part(id,'2780',pos),m=(shaft,host,port)=>({shaft,host,port,type:'pin-joint',friction:true});
 for(const a of ports.filter(q=>q.center[2]<0))for(const b of ports.filter(q=>q.center[2]>0&&eq(q.center,[a.center[0],a.center[1],-a.center[2]]))){
  const [px,py,z]=b.center;if(flexibleRoots?(Math.abs(py-y)>1+E||z>7):Math.abs(py-y)>E||z!==3)continue;
  for(const dy of [-1,1])for(const outer of [8,9,10])for(const style of ['inward-ended','outward-overhang'])for(const anchorZ of style==='inward-ended'?[outer-4]:[5,6])for(const spliceSide of [-1,1]){
   const cy=py+dy,by=py+2*dy,crossHalf=style==='inward-ended'?outer-3:7;if(flexibleRoots&&(cy===y||by===y||Math.max(y,cy,by)-Math.min(y,cy,by)>3||z>crossHalf||z===anchorZ||z===anchorZ+1))continue;const cross=part('front-support-crossmember',beam[2*crossHalf+1],[px,cy,-crossHalf],[0,1,0],[0,0,1]),extra=[cross],expected=[],support={a:null,b:null,a2:null,b2:null,extended:true,secondBearingY:by,spliceSide,settings:{px,cy,by,outer,anchorZ,spliceSide,style,...(flexibleRoots?{rootY:py,rootZ:z}:{})}};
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
/* Native local bearing support, separate left and right. Require two distinct
 * direct frame anchor locations per side and either two direct roots on
 * each bearing or a two-pin splice across both bearings. No inferred
 * stiffness, loaded motion or physical fit. Use source-independent stock
 * template routing; all original source and motion gates run unchanged. */
function localBearingCandidates(retained,v,fx,y){
 const occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),fixed=retained.map(C.place),hostCells=fixed.filter(p=>p.def.kind!=='ldraw').flatMap(p=>p.cells),rootKey=r=>r.host+':'+r.port,keyXZ=p=>p[0]+'/'+p[2],near=(a,b)=>Math.abs(a-b)<E,
 roots=fixed.filter(p=>/^(mount-frame-|wheelbase-|frame-)/.test(p.id)).flatMap(p=>p.ports.filter(t=>['round','cross'].includes(t.type)&&Math.abs(t.axis[1])===1&&near(t.depth,1)&&Math.abs(t.center[0]-fx)<=5&&Math.abs(t.center[1]-y)<=3&&Math.abs(t.center[2])>=1&&!occupied.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center,type:t.type,depth:t.depth}))),
 dirs=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],templates=[],stats={templates:0,poses:0,envelopeRejected:0,rootSeatPairs:0,shaftRejected:0,individualValidated:0,individualAccepted:0,pairedValidated:0,pairedAccepted:0,noncollinearPairs:0,coaxialUnusedPairs:0,spacerChoices:0,triangleChoices:0,duplicateRoots:0,tooFewAnchors:0},issues={},localStats=[],out=[],rejectedSamples=[],seen=new Set();let variants=0;
 // Exact catalogue half-depth geometry only: no fictional half-depth pin.
 for(const id of ['32065','11478','6632'].filter(id=>Native.parts[id]&&Parts.byId[id]?.thinArm))for(const along of dirs){
   const raw=part('thin-template',id,[0,0,0],[0,1,0],along),ports=C.place(raw).ports.filter(t=>['round','cross'].includes(t.type)&&Math.abs(t.axis[1])===1&&near(t.depth,.5));if(ports.length>=3&&ports.some(t=>t.type==='round'))templates.push({part:id,along,ports});
 }stats.templates=templates.length;
 const sameMate=(shaft,host,port,type)=>({shaft,host,port,type});
 // Full key span through both *actual* bores and two native keyed half
 // bushes. The small exterior margin is explicit; no physical retention,
 // preload, clutch, material strength or loaded fit is asserted.
 function clamp(label,a,b){
   if(keyXZ(a.center)!==keyXZ(b.center)||!near(Math.abs(a.center[1]-b.center[1]),(a.depth+b.depth)/2))return null;
   const lo=Math.min(a.center[1]-a.depth/2,b.center[1]-b.depth/2),hi=Math.max(a.center[1]+a.depth/2,b.center[1]+b.depth/2),shaft=Steer.bestShaft((lo-.525)*20,(hi+.525)*20);if(!shaft){stats.shaftRejected++;return null;}
   const [x,,z]=a.center,ax=part(label+'-axle',shaft.part,[x,shaft.centerLdu/20,z]),low=part(label+'-low','4265c',[x,lo-.275,z]),high=part(label+'-high','4265c',[x,hi+.275,z]),added=[ax,low,high],expected=[sameMate(ax.id,a.host,a.port,a.type==='cross'?'keyed':'free-rotation'),sameMate(ax.id,b.host,b.port,b.type==='cross'?'keyed':'free-rotation'),sameMate(ax.id,low.id,0,'keyed'),sameMate(ax.id,high.id,0,'keyed')];
   try{added.forEach(C.place);}catch{stats.shaftRejected++;return null;}return {added,expected,rootSpan:[lo,hi],minimumKeyMarginLdu:shaft.minimumKeyMarginLdu};
 }
 function validate(added,expected){
   let q;try{q=C.validateAssembly(retained.concat(added));}catch(e){issues.grid=(issues.grid??0)+1;return false;}
   if(!q.ok||q.components.length!==1){for(const e of q.issues.slice(0,3)){issues[e.code]=(issues[e.code]??0)+1;if(rejectedSamples.length<24)rejectedSamples.push(e);}return false;}
   if(!v.mates.every(m=>has(q,m))||!expected.every(m=>has(q,m))||q.mates.length!==v.mates.length+expected.length){issues.graph=(issues.graph??0)+1;return false;}return B.audit(added).complete&&B.verifyRoundTrip(retained.concat(added)).unchanged;
 }
 function individually(sg,px,by,outer,label){
   const center=[px,by,sg*outer],rootSet=roots.filter(r=>sg*r.center[2]>=1),rows=[],seenPose=new Set();
   for(const t of templates)for(const pivot of t.ports.filter(t=>t.type==='round')){
    const position=center.map((x,i)=>x-pivot.center[i]),p=part(label,t.part,position,[0,1,0],t.along),k=JSON.stringify([p.part,p.position,p.along,pivot.index]);if(seenPose.has(k))continue;seenPose.add(k);stats.poses++;
    let q;try{q=C.place(p);}catch{continue;}
    if(!q.ports.every(u=>sg*u.center[2]>=1&&sg*u.center[2]<=outer+1&&Math.abs(u.center[0]-fx)<=5&&near(u.center[1],by)))continue;
    if(q.cells.some(c=>hostCells.some(h=>C.cellOverlap(c,h)))){stats.envelopeRejected++;continue;}
    const bearing=q.ports.find(u=>u.index===pivot.index&&u.type==='round'&&eq(u.center,center));if(!bearing)continue;
    const local=q.ports.filter(u=>u.index!==bearing.index),anchors=local.flatMap(u=>rootSet.filter(r=>keyXZ(r.center)===keyXZ(u.center)&&near(Math.abs(r.center[1]-by),.75)).map(r=>({u:{host:p.id,port:u.index,center:u.center,type:u.type,depth:u.depth},r})));
    if(!anchors.length)continue;stats.rootSeatPairs+=anchors.length;
    const sets=[];for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++)if(anchors[i].u.port!==anchors[j].u.port&&rootKey(anchors[i].r)!==rootKey(anchors[j].r)&&keyXZ(anchors[i].r.center)!==keyXZ(anchors[j].r.center))sets.push([anchors[i],anchors[j]]);sets.push(...anchors.map(r=>[r]));
    for(const set of sets.slice(0,9)){
     const clamps=set.map(({u,r},i)=>clamp(p.id+'-root-'+i,u,r));if(clamps.some(x=>!x))continue;const extra=[p,...clamps.flatMap(x=>x.added)],expected=clamps.flatMap(x=>x.expected);variants++;stats.individualValidated++;
     if(!validate(extra,expected))continue;stats.individualAccepted++;
     rows.push({p,bearing,ports:q.ports,anchorPorts:set.map(r=>r.u.port),rootIds:set.map(r=>rootKey(r.r)),rootXZ:set.map(r=>keyXZ(r.r.center)),extra,expected,key:k});
    }
   }
   return rows.sort((a,b)=>b.rootIds.length-a.rootIds.length||a.ports.length-b.ports.length||a.key.localeCompare(b.key)).slice(0,20);
 }
 const cache=new Map();function get(sg,px,by,outer,label){const k=[sg,px,by,outer,label].join('/');if(!cache.has(k))cache.set(k,individually(sg,px,by,outer,label));return cache.get(k);}
 function forSide(sg,px,outer,by,cy){
  const side=sg<0?'left':'right',pfx='thin-front-bearing-'+side+'-',a=get(sg,px,by,outer,pfx+'one'),b=get(sg,px,cy,outer,pfx+'two'),valid=[];let tested=0,possible=0;
  outerLoop:for(const x of a)for(const z of b){
   const roots=x.rootIds.concat(z.rootIds),xz=x.rootXZ.concat(z.rootXZ);if(new Set(roots).size!==roots.length){stats.duplicateRoots++;continue;}if(new Set(xz).size<2){stats.tooFewAnchors++;continue;}
   const connections=[],triangles=[],distance=Math.abs(by-cy);
   // Native 1L / 0.5L axle bush fills the entire gap between thin members,
   // or face-contacting thin bores require no spacer. A single common
   // splice is accepted only with separate fixed anchors and an explicitly
   // non-collinear triangle (ideal in-plane constraint).
   if([.5,1,1.5].some(g=>near(g,distance)))for(const u of x.ports.filter(t=>t.index!==x.bearing.index&&!x.anchorPorts.includes(t.index)))for(const w of z.ports.filter(t=>t.index!==z.bearing.index&&!z.anchorPorts.includes(t.index)&&keyXZ(t.center)===keyXZ(u.center))){
     const pair={u:{host:x.p.id,port:u.index,center:u.center,type:u.type,depth:u.depth},w:{host:z.p.id,port:w.index,center:w.center,type:w.type,depth:w.depth}};connections.push(pair);stats.coaxialUnusedPairs++;
     const c=[u.center[0],u.center[2]];for(const ra of x.rootXZ)for(const rb of z.rootXZ){const proof=Brace.triangle(ra.split('/').map(Number),rb.split('/').map(Number),c);if(proof){triangles.push({pair,proof});stats.noncollinearPairs++;}}
   }
   const choices=[];if(x.rootIds.length>=2&&z.rootIds.length>=2)choices.push({splices:[],proof:{kind:'two-direct-fixed-roots-per-bearing'}});
   for(let i=0;i<connections.length;i++)for(let j=i+1;j<connections.length;j++)if(connections[i].u.port!==connections[j].u.port&&connections[i].w.port!==connections[j].w.port&&keyXZ(connections[i].u.center)!==keyXZ(connections[j].u.center)){choices.push({splices:[connections[i],connections[j]],proof:{kind:'two-separated-native-splices'}});stats.spacerChoices++;}
   for(const t of triangles){choices.push({splices:[t.pair],proof:{kind:'noncollinear-two-fixed-roots-plus-native-splice',...t.proof}});stats.triangleChoices++;}
   for(const choice of choices.slice(0,8)){
    const splices=choice.splices;possible++;const clamps=splices.map(({u,w},i)=>Brace.span(pfx+'splice-'+i,u,w));if(clamps.some(c=>!c))continue;const extra=x.extra.concat(z.extra,clamps.flatMap(c=>c.added)),expected=x.expected.concat(z.expected,clamps.flatMap(c=>c.expected)),sig=JSON.stringify(extra);if(seen.has(sig))continue;seen.add(sig);tested++;variants++;stats.pairedValidated++;
    if(validate(extra,expected)){stats.pairedAccepted++;valid.push({extra,expected,one:{host:x.p.id,port:x.bearing.index,center:x.bearing.center},two:{host:z.p.id,port:z.bearing.index,center:z.bearing.center},roots,splice:splices.length,constraint:choice.proof,nativeSpacerDepths:clamps.map(c=>c.nativeSpacerDepth)});}
    if(tested>=30||valid.length>=3)break outerLoop;
   }
  }
  localStats.push({side,px,outer,firstY:by,secondY:cy,firstTemplates:a.length,secondTemplates:b.length,possible,tested,accepted:valid.length});return valid;
 }
 const levels=[...new Set(roots.flatMap(r=>[r.center[1]-.75,r.center[1]+.75]))].filter(t=>Math.abs(t-y)<=2.25&&!near(t,y)).sort((a,b)=>a-b);
 for(const px of [fx-1,fx+1])for(const outer of [8,9,10])for(const by of levels)for(const cy of levels){
  if(by>=cy||Math.max(y,cy,by)-Math.min(y,cy,by)>3)continue;
  const aa=forSide(-1,px,outer,by,cy),bb=forSide(1,px,outer,by,cy);
  for(const l of aa)for(const r of bb){const extra=l.extra.concat(r.extra),expected=l.expected.concat(r.expected);variants++;if(!validate(extra,expected))continue;out.push({a:l.one,b:r.one,a2:l.two,b2:r.two,extended:true,secondBearingY:cy,settings:{kind:'independent-braced-thin-native-bearing-pair',px,outer,firstY:by,secondY:cy,rootPorts:[l.roots,r.roots],spliceAxles:[l.splice,r.splice],planarConstraints:[l.constraint,r.constraint],nativeSpacerDepths:[l.nativeSpacerDepths,r.nativeSpacerDepths]},extra,expected,spliceSide:1});}
  if(out.length>=24)break;
 }
 return {supports:out.slice(0,24),ports:roots,variants,issues,localStats,rejectedSamples,thinBearingStats:stats};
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
async function runStandard(job,mesh,progress=()=>{},{relayFrames=null,acceptCandidate=null,acceptResult=null}={}){
 const parent=job.parent??job.incumbent,ids=identity(job,parent),diag={frame:null,frames:[],nominal:0,motionTested:0,sourceAccepted:0,relayTested:0,motionBlockers:[],rejected:{},boundary:0},reject=k=>diag.rejected[k]=(diag.rejected[k]??0)+1,withheld=reason=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:parent.placements.length,reason,diag,...flags},...flags});
 if(!canAttempt(job,parent))return withheld('Four assigned original source views, an exact mounted body and room for a steering alternative are required.');
 const full=parent.placements,v0=C.validateAssembly(full),by=new Map(full.map(p=>[p.id,p])),records=new Map(B.exportModel(full).records.map(r=>[r.id,r]));if(!v0.ok||v0.components.length!==1||!B.audit(full).complete||!B.verifyRoundTrip(full).unchanged)return withheld('Original native body is not exactly connected.');
 const fx=parent.source.frontEnd==='left'?Math.min(...parent.mount.mounts.map(m=>m.centre[0])):Math.max(...parent.mount.mounts.map(m=>m.centre[0])),front=parent.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]);if(front.length!==2)return withheld('Expected two exact front mount centres.');
 const y=front[0].centre[1],centre=front[1].centre[2];if(!front.every((m,i)=>eq(m.centre,[fx,y,i?centre:-centre])))return withheld('Front wheel centres are not an exact mirrored pair.');
 const w=Object.values(J.wheelProfiles).find(q=>front.every(m=>by.get(m.rimId)?.part===q.rim&&by.get(m.tyreId)?.part===q.tyre));if(!w)return withheld('Exact supported source wheel pair is not available.');
 const firstRemoved=new Set(front.flatMap(m=>[m.axleId,m.rimId,m.tyreId,'mount-inboard-stop-'+m.id,'mount-outboard-stop-'+m.id,...full.filter(p=>p.id.startsWith('mount-spacer-'+m.id+'-')).map(p=>p.id)]));if(![...firstRemoved].every(id=>by.has(id)))return withheld('Original front wheel stack identity is incomplete.');
 const plain=full.filter(p=>!firstRemoved.has(p.id)),vp=C.validateAssembly(plain);if(!vp.ok||vp.components.length!==1)return withheld('Removing only the front wheel stack did not preserve the retained body.');
 const frame=relayFrames?Frame.verifiedRelayFrames(plain,front,mesh,relayFrames):Frame.replace(plain,front,mesh,{asymmetricFallback:true});diag.frame=frame.diag;if(!frame.options.length)return withheld(frame.reason??'No exact retained front-frame seats.');
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),guard=FV.create(parent,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),oldRegion=Shape.regionalReview(parent).regions;
 for(const replacement of frame.options.slice(0,4)){
  const retained=replacement.placements,v=replacement.validation,removed=new Set([...firstRemoved,...replacement.removed]),roots=job.base.placements.filter(p=>!removed.has(p.id)).map(p=>p.id),targets=S.graph(full,roots).targets.filter(id=>!removed.has(id)),baseline=S.graph(full,roots,targets),lost=v0.mates.filter(m=>!removed.has(m.shaft)&&!removed.has(m.host)&&!has(v,m));if(lost.length){reject('retained exact original mates');continue;}
  let atlas=relayFrames?localBearingCandidates(retained,v,fx,y):candidates(retained,v,fx,y);if(relayFrames&&!atlas.supports.length){const backing=require('./car-native-bearing-backing-course').candidates(retained,v,fx,y,2),backAtlas=[];atlas.backing={diag:backing.diag,variants:[]};for(const b of backing.options){progress('Testing separate native backing-course bearing seats…');const q=localBearingCandidates(retained.concat(b.added),b.validation,fx,y);atlas.backing.variants.push({proof:b.proof,options:q.supports.length,thinBearingStats:q.thinBearingStats,issues:q.issues});backAtlas.push(...q.supports.map(x=>({...x,extra:b.added.concat(x.extra),expected:b.expected.concat(x.expected),settings:{...x.settings,backingCourse:b.proof}})));if(backAtlas.length)break;}atlas.supports=backAtlas;}
  const keepers=new Set(v.mates.map(mateKey)),rows=[],d={settings:replacement.settings,options:atlas.supports.length,variants:atlas.variants,issues:atlas.issues,...(relayFrames?{ports:atlas.ports,localStats:atlas.localStats,rejectedSamples:atlas.rejectedSamples,thinBearingStats:atlas.thinBearingStats,backing:atlas.backing}:{})};diag.frames.push(d);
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
    if(acceptCandidate&&!acceptCandidate(n)){reject('caller candidate gate');continue;}
    progress('Replaying exact source-surface motion and complete provisional assembly…');
    const source=Boundary.review({records:B.exportModel(n.placements).records,kinematics:k,motion,mates:n.validation.mates,meshes:mesh});diag.boundary++;if(source.remainingUnclassifiedPairs!==0){reject('continuous nonmating source surfaces');continue;}
    const access=await Access.review({id:'finished-front-steering-'+ids.parentHash.slice(0,16),placements:n.placements},progress);if(access.report.status!==Access.complete||access.report.stats.residualParts||access.report.stats.removedParts!==n.placements.length||!access.chaptersLdr||!same(access.placements,n.placements)||access.placementHash!==hash(n.placements)||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){reject('complete provisional assembly');continue;}
    const result={...n,researchSteering:{...start.researchSteering,kinematics:k,motion,relay:more?option.relays:[],...flags}},summary={...ids,starting:full.length,ending:n.placements.length,removed:[...removed],frameSettings:replacement.settings,settings:c.settings,bearings,relays:option.relays,neutral,source:checked.source,visibility:vis,risk:option.risk,motion,boundary:{strict:source.strictSourceSurfacePairs,exactPlane:source.exactSharedInvariantPlanePairs,remaining:source.remainingUnclassifiedPairs,conditionalFacePatches:source.sampledCoplanarFacePatchPairs,exactMates:source.exactMatingPairs},access:{status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length},diag,...flags};
    const proposal={schema,candidate:result,access,summary,instructionEvidence:I.build(result,access,prep,mesh),parentSourceViews:Visuals.packViews(prep.frames,R.createRasters(prep,mesh,parent.mount.groundPlaneStuds).raster(parent.placements)),checkpoints:Checkpoint.build(result,access),...flags};if(acceptResult&&!await acceptResult(proposal)){reject('complete caller candidate gate');continue;}return proposal;
   }
  }
 }
 return withheld('No exact connected steering alternative preserved every retained body, source and support gate.');
}
/* Retained frame variant: exact pinned stopped-wheel source stock and
 * one bounded native stationary cladding repair. No holdout or physical claims.
 * All selection uses the four uploaded reference views and nominal geometry. */
const round=x=>Math.round(x*1e6)/1e6||0,dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),partPose=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function projected(p){const q=C.place(p);return q.rod?[{box:q.rod.box}]:q.cells;}
function covers(c,x,y,k,j){return x>=c.box.min[0]&&x<=c.box.max[0]&&y>=c.box.min[k]&&y<=c.box.max[k]&&(!c.radial||Math.abs(c.radial.axis[j])!==1||Math.hypot(x-c.radial.center[0],y-c.radial.center[k])<=c.radial.radius);}
function lostSamples(old,n){
 const a=old.placements.flatMap(projected),b=n.placements.flatMap(projected),s=old.target.stations,g=old.mount.groundPlaneStuds,L=old.dimensions.lengthStuds,oldR=Shape.regionalReview(old).regions,newR=Shape.regionalReview(n).regions,loss=[];
 for(const [i,r] of oldR.entries()){if(Shape.preservesRegions([r],[newR[i]]))continue;const k=r.plane==='side'?1:2,j=r.plane==='side'?2:1,min=Math.floor(Math.min(...a.map(c=>c.box.min[k]))*2),max=Math.ceil(Math.max(...a.map(c=>c.box.max[k]))*2);
  for(let xi=Math.floor(r.start*2);(xi+.5)/2<r.end;xi++){const x=(xi+.5)/2,lo=Math.floor(x),hi=Math.min(L,lo+1),t=x-lo,lerp=key=>s[lo][key]+t*(s[hi][key]-s[lo][key]);for(let ti=min;ti<max;ti++){const y=(ti+.5)/2,target=r.plane==='side'?y>=lerp('bottom')+g&&y<=lerp('top')+g:Math.abs(y)<=lerp('planWidth')/2;if(target&&a.some(c=>covers(c,x,y,k,j))&&!b.some(c=>covers(c,x,y,k,j)))loss.push({plane:r.plane,x,y,k,j});}}
 }return loss;
}
function enumerate(layout,kinematics,lost){
 const v=C.validateAssembly(layout.placements),fixed=layout.placements.filter(p=>!kinematics.groups[p.id]||kinematics.groups[p.id]==='fixed'),studs=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),sockets=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.socket)),near=pos=>lost.some(q=>Math.abs(q.x-pos[0])<=4&&Math.abs(q.y-pos[q.k])<=4),interfaces=fixed.flatMap(p=>{const d=C.place(p);return [...d.studs.filter(s=>!studs.has(s.id)).map(s=>({s,side:'sockets',owner:p.id})),...d.sockets.filter(s=>!sockets.has(s.id)).map(s=>({s,side:'studs',owner:p.id}))]}).filter(q=>near(q.s.center));
 const stock=['3024','3023','3070b','3069b','3710','3020','3021','11212','3031','3666','3034','2445','4477'].filter(id=>Native.parts[id]&&['plate','tile'].includes(Parts.byId[id]?.kind)),poses=new Map();
 for(const part of new Set(stock))for(const axis of axes)for(const along of axes.filter(a=>dot(a,axis)===0)){
  const tmpl=partPose('front-cladding-recovery-0',part,[0,0,0],axis,along),d=C.place(tmpl);for(const {s,side,owner} of interfaces)for(const slot of d[side]){if(dot(s.normal,slot.normal)!==1)continue;const pos=s.center.map((x,i)=>round(x-slot.center[i])),p={...tmpl,position:pos},sig=JSON.stringify([part,pos,axis,along]);if(poses.has(sig))continue;const cells=projected(p),mask=lost.map(q=>cells.some(c=>covers(c,q.x,q.y,q.k,q.j)));if(!mask.some(Boolean))continue;const n=mask.filter(Boolean).length;poses.set(sig,{p,mask,n,owner,size:cells.length,sig});}
 }
 const rows=[...poses.values()].sort((a,b)=>b.n-a.n||a.size-b.size||a.sig.localeCompare(b.sig));return {interfaces:interfaces.length,total:rows.length,rows};
}

function patchOptions(parent,n,k,arch){
 const proxy={...n,mount:{...n.mount,staticArchReservations:arch}},loss=lostSamples(parent,proxy);
 if(!loss.length||loss.length>32)return [];
 const atlas=enumerate(proxy,k,loss),groups=new Map();
 for(const r of atlas.rows){if(r.n!==loss.length)continue;const key=[r.p.part,r.mask.join(''),r.owner].join('|'),a=groups.get(key)??[];if(a.length<3){a.push(r);groups.set(key,a);}}
 return [...groups.values()].flat().sort((a,b)=>b.n-a.n||a.size-b.size||a.sig.localeCompare(b.sig)).slice(0,200);
}
async function runRetainedStopped(job,mesh,progress=()=>{},{acceptCandidate=null,acceptResult=null}={}){
 const parent=job.parent??job.incumbent,ids=identity(job,parent),diag={route:'retained-stopped-wheel',atlas:null,nominal:0,motionTested:0,trimmed:0,patchAttempts:0,sourceAccepted:0,boundary:0,rejected:{}},reject=k=>diag.rejected[k]=(diag.rejected[k]??0)+1,withheld=reason=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:parent.placements.length,reason,diag,...flags},...flags});
 if(!canAttempt(job,parent))return withheld('Four assigned original source views and an exact mounted body are required.');
 const full=parent.placements,v0=C.validateAssembly(full),by=new Map(full.map(p=>[p.id,p]));
 if(!v0.ok||v0.components.length!==1||!B.audit(full).complete||!B.verifyRoundTrip(full).unchanged)return withheld('Original native body is not exactly connected.');
 const fx=(parent.source.frontEnd==='left'?Math.min:Math.max)(...parent.mount.mounts.map(m=>m.centre[0])),front=parent.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]);
 if(front.length!==2)return withheld('Expected two exact front mount centres.');
 const y=front[0].centre[1],centre=front[1].centre[2],w=Object.values(J.wheelProfiles).find(q=>front.every(m=>by.get(m.rimId)?.part===q.rim&&by.get(m.tyreId)?.part===q.tyre));
 if(!front.every((m,i)=>eq(m.centre,[fx,y,i?centre:-centre]))||!w||!Steer.stoppedWheelStack('check-',1,fx,y,10,centre,w)&&!Steer.stoppedWheelStack('check-',1,fx,y,9,centre,w)&&!Steer.stoppedWheelStack('check-',1,fx,y,8,centre,w))return withheld('No exact compatible asymmetric stopped-wheel source stack.');
 const firstRemoved=front.flatMap(m=>[m.axleId,m.rimId,m.tyreId,'mount-inboard-stop-'+m.id,'mount-outboard-stop-'+m.id,...full.filter(p=>p.id.startsWith('mount-spacer-'+m.id+'-')).map(p=>p.id)]);
 if(new Set(firstRemoved).size!==firstRemoved.length||!firstRemoved.every(id=>by.has(id)))return withheld('Original front wheel stack identity is incomplete.');
 const baseIds=job.base.placements.map(p=>p.id),plain=full.filter(p=>!firstRemoved.includes(p.id)),vp=C.validateAssembly(plain);
 if(!vp.ok||vp.components.length!==1||!v0.mates.filter(m=>!firstRemoved.includes(m.shaft)&&!firstRemoved.includes(m.host)).every(m=>has(vp,m)))return withheld('Original retained native frame and body changed.');
 progress('Searching retained native frame bearings and source-compatible stopped wheel stacks…');
 const atlas=candidates(plain,vp,fx,y),supports=atlas.supports.filter(s=>Steer.stoppedWheelStack('check-',1,fx,y,s.b.center[2],centre,w)),keepers=new Set(vp.mates.map(mateKey)),rows=[],seen=new Set();
 diag.atlas={ports:atlas.ports.length,variants:atlas.variants,supports:atlas.supports.length,compatible:supports.length,issues:atlas.issues};
 for(const a of supports)for(const armY of [y+3,y+2,y+1,y-1,y-2,y-3])for(const lever of [-1,1])for(const tieSide of [-1,1])for(const tieCourse of [1,-1,0]){
  const support={...a,settings:{...a.settings,tieCourse},tieCourse,wheelStack:'stopped-flipped-rim'},c=Steer.constructSupported(fx,y,centre,w,support,armY,lever,tieSide);if(!c)continue;
  const placements=plain.concat(c.extra),sig=hash(c.extra);if(seen.has(sig)||placements.length>C.MAX)continue;seen.add(sig);
  const validation=C.validateAssembly(placements);if(!validation.ok||validation.components.length!==1||!vp.mates.every(m=>has(validation,m))||!c.expected.every(m=>has(validation,m))||c.wheels.some(q=>!validation.mates.some(m=>m.type==='rim-tyre'&&[m.shaft,m.host].includes(q.rim)&&[m.shaft,m.host].includes(q.tyre))))continue;
  const unlisted=validation.mates.filter(m=>!keepers.has(mateKey(m))&&m.type!=='rim-tyre'&&!c.expected.some(r=>Object.entries(r).every(([k,x])=>m[k]===x)));
  let unexpected=false;for(const m of unlisted){const p=placements.find(p=>p.id===m.host),q=p&&C.place(p).ports[m.port],axis=placements.find(p=>p.id===m.shaft);if(m.type!=='free-rotation'||!m.shaft.endsWith('-kingpin')||!q||Math.abs(q.axis[1])!==1||c.k.groups[m.host]&&c.k.groups[m.host]!=='fixed'||!axis||Math.abs(axis.axis[1])!==1){unexpected=true;break;}c.k.joints.push(m);c.expected.push(m);}
  if(unexpected||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)continue;
  const bearings=['left','right'].map(side=>new Set(c.k.joints.filter(m=>m.shaft==='front-'+side+'-kingpin'&&m.type==='free-rotation'&&(!c.k.groups[m.host]||c.k.groups[m.host]==='fixed')).map(m=>m.host)).size);
  if(Math.min(...bearings)>=2)rows.push({c,placements,validation,bearings});
 }
 diag.nominal=rows.length;
 // Prefer two separated bearings, elevated arms and the aligned tie course
 // away from the road. The original four-view gates decide every acceptance.
 const rank=q=>{const s=q.c.settings;return [Math.min(...q.bearings),s.armY-y,s.lever===Math.sign(fx-s.px)?1:0,s.tieSide===Math.sign(s.armY-y)?1:0,s.support.tieCourse===Math.sign(s.armY-y)?1:0,-q.placements.length];};
 rows.sort((a,b)=>{const x=rank(a),z=rank(b);for(let i=0;i<x.length;i++)if(x[i]!==z[i])return z[i]-x[i];return 0;});
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),guard=FV.create(parent,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),oldRegion=Shape.regionalReview(parent).regions;
 progress('Checking '+rows.length+' nominal retained-frame steering arrangements…');
 for(const row of rows.slice(0,48)){
  const {c,bearings}=row;diag.motionTested++;
  const trimmed=trimBlockedCladding(parent,plain,c.extra,c.k,baseIds,2);
  for(const t of trimmed){
   diag.trimmed++;const removed=firstRemoved.concat(t.trim),roots=baseIds.filter(id=>!removed.includes(id)),targets=S.graph(full,roots).targets.filter(id=>!removed.includes(id)),baseline=S.graph(full,roots,targets),mount=makeMount(parent,front,c);
   mount.architecture='Research-only retained native frame and stopped-wheel steering; rear unchanged';
   const arch=mount.staticArchReservations.map(r=>{const i=c.wheels.findIndex(w=>w.tyre===r.wheelId);return i<0?r:{...r,wheelId:front[i].tyreId};});if(!same(arch,parent.mount.staticArchReservations)){reject('arch');continue;}
   const initial={...parent,placements:t.placements,validation:t.validation,bom:C.billOfMaterials(t.placements),mount,...flags};
   const strictExterior=n=>{const proxy={...n,mount:{...n.mount,staticArchReservations:arch}};return Shape.preservesRegions(oldRegion,Shape.regionalReview(proxy).regions)&&Accuracy.protectExterior(parent,proxy,Skin);};
   const tipProof=n=>!t.trim.length?Tip.review(parent,{...n,mount:{...n.mount,staticArchReservations:arch}},front):null;
   const exterior=n=>strictExterior(n)||!!tipProof(n);
   const regionProxy={...initial,mount:{...initial.mount,staticArchReservations:arch}};
   if(!exterior(initial)){const lost=lostSamples(parent,regionProxy),newRegion=Shape.regionalReview(regionProxy).regions,differences=oldRegion.flatMap((r,i)=>Shape.preservesRegions([r],[newRegion[i]])?[]:[{region:r.region,plane:r.plane,before:[r.coveredSamples,r.protrudingSamples],after:[newRegion[i].coveredSamples,newRegion[i].protrudingSamples]}]);(diag.regionalLosses??=[]).push({settings:c.settings,trim:t.trim,motion:[t.motion.minDegrees,t.motion.maxDegrees],loss:lost,differences});}
   let patches=exterior(initial)?[{p:null}]:t.trim.length?patchOptions(parent,initial,c.k,arch):[];
   if(!patches.length){reject('protected body regions');continue;}
   if(patches[0].p)progress('Restoring any lost original body contour with bounded stationary native cladding…');
   const oldMates=new Set(t.validation.mates.map(mateKey));
   for(const patch of patches){
    const p=patch.p;if(p)diag.patchAttempts++;
    const placements=p?t.placements.concat(p):t.placements,validation=p?C.validateAssembly(placements):t.validation,k=p?{...c.k,groups:{...c.k.groups,[p.id]:'fixed'}}:c.k;
    if(!validation.ok||validation.components.length!==1||!t.validation.mates.every(m=>has(validation,m))){reject('patch nominal mates');continue;}
    const added=validation.mates.filter(m=>!oldMates.has(mateKey(m)));
    if(p&&(!added.length||added.some(m=>m.type!=='stud-clutch'||(m.host!==p.id&&m.shaft!==p.id)||[m.host,m.shaft].some(id=>k.groups[id]&&k.groups[id]!=='fixed')))){reject('patch fixed attachment');continue;}
    const n={...initial,placements,validation,bom:C.billOfMaterials(placements)};
    if(!exterior(n)){reject('patch contour');continue;}
    const motion=p?Motion.sweep(placements,k,[],12):t.motion;
    if(!motion.neutral||motion.minDegrees>-8||motion.maxDegrees<8){reject('patch motion');continue;}
    const source=exact.compare(parent,n),visibility=guard.compare(n,removed),vis=guard.compareExact?.(n)??visibility;
    if(!gated(source)||!visibility.eligible||!vis.eligible){reject('original source and protected roles');continue;}
    const risk=S.compare(baseline,S.graph(placements,roots,targets)),neutral=clash.screen(t.retained,placements);
    if(!risk.nonRegression||!neutral.eligible){reject('retained support or source overlap');continue;}
    if(acceptCandidate&&!acceptCandidate(n)){reject('caller candidate gate');continue;}
    diag.sourceAccepted++;progress('Replaying native source boundary and complete provisional assembly…');
    const b=Boundary.review({records:B.exportModel(placements).records,kinematics:k,motion,mates:validation.mates,meshes:mesh});diag.boundary++;
    if(b.remainingUnclassifiedPairs!==0){reject('nonmating source boundary');continue;}
    const access=await Access.review({id:'finished-front-steering-'+ids.parentHash.slice(0,16),placements},progress);
    if(access.report.status!==Access.complete||access.report.stats.residualParts||access.report.stats.removedParts!==placements.length||!access.chaptersLdr||!same(access.placements,placements)||access.placementHash!==hash(placements)||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){reject('complete provisional assembly');continue;}
    const retiredTipCoverage=strictExterior(n)?null:tipProof(n),recovery={route:'retained-stopped-wheel-v1',trimmed:t.trim,patch:p?.id??null,...(retiredTipCoverage?{retiredTipCoverage}:{})},result={...n,researchSteering:{settings:c.settings,kinematics:k,removed,bearings,motion,relay:[],recovery,...flags}},summary={...ids,starting:full.length,ending:placements.length,removed,frameSettings:['retained-native-frame'],settings:c.settings,bearings,relays:[],recovery,neutral,source,visibility:vis,risk,motion,boundary:{strict:b.strictSourceSurfacePairs,exactPlane:b.exactSharedInvariantPlanePairs,remaining:b.remainingUnclassifiedPairs,conditionalFacePatches:b.sampledCoplanarFacePatchPairs,exactMates:b.exactMatingPairs},access:{status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length},diag,...flags};
    const proposal={schema,candidate:result,access,summary,instructionEvidence:I.build(result,access,prep,mesh),parentSourceViews:Visuals.packViews(prep.frames,R.createRasters(prep,mesh,parent.mount.groundPlaneStuds).raster(full)),checkpoints:Checkpoint.build(result,access),...flags};if(acceptResult&&!await acceptResult(proposal)){reject('complete caller candidate gate');continue;}return proposal;
   }
  }
 }
 return withheld('No retained stopped-wheel arrangement passed every original body, source, support and access gate.');
}
/* Preserve the successful standard route and only try the narrow retained
 * alternative for compatible native wheel stock after a genuine withholding. */
async function run(job,mesh,progress=()=>{},{acceptCandidate=null,acceptResult=null}={}){
 const standard=await runStandard(job,mesh,progress,{acceptCandidate,acceptResult});if(standard.candidate)return standard;
 const p=job.parent??job.incumbent;if(!canAttempt(job,p))return standard;
 const by=new Map(p.placements.map(x=>[x.id,x])),fx=(p.source.frontEnd==='left'?Math.min:Math.max)(...p.mount.mounts.map(m=>m.centre[0])),front=p.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]),w=Object.values(J.wheelProfiles).find(q=>front.every(m=>by.get(m.rimId)?.part===q.rim&&by.get(m.tyreId)?.part===q.tyre));
 if(front.length!==2||![8,9,10].some(o=>Steer.stoppedWheelStack('check-',1,fx,front[0].centre[1],o,front[1].centre[2],w)))return standard;
 progress('Standard steering was withheld; checking the original retained frame with compatible stopped wheel stock…');
 const alternative=await runRetainedStopped(job,mesh,progress,{acceptCandidate,acceptResult});
 if(!alternative.candidate){return {...standard,summary:{...standard.summary,retainedStoppedDiagnostic:alternative.summary}};}
 return alternative;
}
/* A second source replay can run in a fresh worker against the pinned assets.
 * This uses actual exported triangles, not the transported source-mask bytes.
 * It is not an independent CAD program or a physical-fit certificate. */
function recheckRetainedSource(job,r,mesh){
 const p=job.parent??job.incumbent,q=r.candidate,s=r.summary,k=q.researchSteering.kinematics,ids=identity(job,p);
 assert(s.recovery?.route==='retained-stopped-wheel-v1'&&Object.entries(ids).every(([n,v])=>s[n]===v)&&r.access.placementHash===hash(q.placements),'Retained source replay identity changed');
 const removed=s.removed,retained=p.placements.filter(x=>!removed.includes(x.id)),prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,p.mount.groundPlaneStuds),guard=FV.create(p,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),source=exact.compare(p,q),visibility=guard.compare(q,removed),vis=guard.compareExact?.(q)??visibility,neutral=clash.screen(retained,q.placements),motion=Motion.sweep(q.placements,k,[],12);
 assert(gated(source)&&same(source,s.source)&&visibility.eligible&&vis.eligible&&same(vis,s.visibility)&&neutral.eligible&&same(neutral,s.neutral)&&same(motion,s.motion),'Retained pinned source, role, neutral or motion proof changed');
 const raster=R.createRasters(prep,mesh,p.mount.groundPlaneStuds),a=Visuals.packViews(prep.frames,raster.raster(p.placements)),z=Visuals.packViews(prep.frames,raster.raster(q.placements));
 assert(same(a,r.parentSourceViews)&&same(z,r.instructionEvidence.visuals.source),'Exact native triangle source masks changed');
 const b=Boundary.review({records:B.exportModel(q.placements).records,kinematics:k,motion,mates:C.validateAssembly(q.placements).mates,meshes:mesh}),boundary={strict:b.strictSourceSurfacePairs,exactPlane:b.exactSharedInvariantPlanePairs,remaining:b.remainingUnclassifiedPairs,conditionalFacePatches:b.sampledCoplanarFacePatchPairs,exactMates:b.exactMatingPairs};
 assert(boundary.remaining===0&&same(boundary,s.boundary),'Retained source motion boundary changed');
 return {schema:'technic-retained-stopped-source-replay-v1',...ids,placementHash:r.access.placementHash,sourceHash:hash(source),visibilityHash:hash(vis),neutralHash:hash(neutral),boundaryHash:hash(boundary),parentSourceViewsHash:hash(a),candidateSourceViewsHash:hash(z),...flags};
}
return Object.freeze({schema,flags,identity,canAttempt,run,runStandard,runRetainedStopped,recheckRetainedSource,gated,trimBlockedCladding,retainedFrameSupportOptions:candidates});
});
