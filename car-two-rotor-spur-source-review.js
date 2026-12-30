/* Exact continuous swept-radius review for the source-corrected native
 * rear-wheel research. Contact permission is localized to each individually
 * verified nominal round bore; no blanket mating-part exemption. */
'use strict';
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./connections'):root.TechnicConnections,l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./car-nominal-wheel-power-routes'):root.TechnicNominalWheelPowerRoutes,l?require('./car-source-axle-release'):root.TechnicSourceAxleRelease,l?require('./car-source-pin-release'):root.TechnicSourcePinRelease);if(l)module.exports=api;else root.TechnicDirectRearRotatingSourceReview=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Route,Axle,Pin){'use strict';
const E=1e-7,guard=.0002,flags=Object.freeze({physicalFitCertified:false,wholeMechanismAccepted:false,runningDriveAccepted:false,sourceMatedContactMotionAccepted:false,releaseEligible:false}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pair=(a,b)=>[a,b].sort().join('/');
function bounds(tris){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const t of tris)for(const v of t)for(let i=0;i<3;i++){min[i]=Math.min(v[i],min[i]);max[i]=Math.max(v[i],max[i]);}return {min,max};}
function triangles(r,mesh){if(!mesh?.faces?.length||mesh.faces.length%12)throw Error('Missing checked source mesh '+r.modelId);const ts=[];for(let i=0;i<mesh.faces.length;i+=12)ts.push([0,3,6].map(j=>r.position.map((x,k)=>x+mesh.faces.slice(i+j,i+j+3).reduce((s,n,l)=>s+n*r.matrix[k*3+l],0))));return ts;}
function specs(study,meshes){
 if(study.schema!=='technic-two-rotor-spur-source-research-v1')return null;
 const raw=study.placements,v=C.validateAssembly(raw),route=Route.inspect(raw),gp=route.gearPitchPairs,proof=study.gearProof;
 if(!v.ok||gp.length!==1||!proof?.eligible||!proof.sourcePairContinuousSurfaceSeparation||!Number.isFinite(proof.phaseDegrees)||!Number.isFinite(proof.ratio)||proof.ratio<=0||proof.physicalFitCertified!==false)return null;
 const outputId=study.outputShaft.id,inputId=study.inputShaft.id,outputGear=study.outputGear.id,inputGear=study.inputGear.id,gear={eligible:true,meshes:[{wheelGear:outputGear,jackshaftGear:inputGear,proof}]},pairMate=v.mates.filter(m=>m.type==='gear-pitch');if(pairMate.length!==1||pair(pairMate[0].shaft,pairMate[0].host)!==pair(outputGear,inputGear))return null;
 const records=B.exportModel(raw).records,by=new Map(records.map(r=>[r.id,r])),placed=new Map(raw.map(r=>[r.id,C.place(r)])),groups=new Map(),groupSpecs=[],rear=route.wheels.filter(w=>study.rearWheelIds.includes(w.rim));
 if(rear.length!==2||rear.some(w=>w.shafts.length!==1)||rear.some(w=>w.shafts[0]!==outputId)||rear[0].group!==rear[1].group)return null;
 const og=route.rotorGroups.find(q=>q.parts.includes(outputId)),ig=route.rotorGroups.find(q=>q.parts.includes(inputId));if(!og||!ig||og.id===ig.id||!og.parts.includes(outputGear)||!ig.parts.includes(inputGear))return null;
 const groupInputs=[[og,outputId,1,0],[ig,inputId,-proof.ratio,proof.phaseDegrees]];
 for(const [g,shaft,speed,phase] of groupInputs){
   const p=by.get(shaft),q=placed.get(shaft);if(!g||!q?.rod||Math.abs(q.rod.axis[2])!==1)return null;
   const group={id:g.id,shaft,pivot:[p.position[0],p.position[1]],speed,phase};groupSpecs.push(group);
   for(const id of g.parts){if(groups.has(id)||!by.has(id)||!by.get(id).position.slice(0,2).every((v,i)=>Math.abs(v-group.pivot[i])<E))return null;groups.set(id,group);}
 }
 const ids=new Set([...(study.additions?.map(p=>p.id)||[]),...(study.rebuiltBodyIds||[])]);if(!ids.size||[...ids].some(id=>!by.has(id)))return null;
 const list=records.map(r=>{const g=groups.get(r.id),t=triangles(r,meshes.get(r.modelId)),b=bounds(t),pivot=g?.pivot??null,rr=g?Math.max(...t.flatMap(x=>x.map(v=>Math.hypot(v[0]-pivot[0],v[1]-pivot[1])))):0;
   const swept=g?{min:[pivot[0]-rr,pivot[1]-rr,b.min[2]],max:[pivot[0]+rr,pivot[1]+rr,b.max[2]]}:b;
   return {id:r.id,record:r,group:g?.id??null,pivot,speed:g?.speed??0,phase:g?.phase??0,triangles:t,radius:rr,box:b,swept,changed:ids.has(r.id)};
 });
 const mt=new Map();for(const m of v.mates){const id=pair(m.shaft,m.host);if(!mt.has(id))mt.set(id,[]);mt.get(id).push(m);}
 return {raw,v,route,gear,list,groupSpecs,mt,placed,by};
}
function axialOverlap(a,b){return Math.min(a.box.max[2],b.box.max[2])-Math.max(a.box.min[2],b.box.min[2]);}
function sweptPotential(a,b){return a.swept.min.every((n,i)=>Math.min(a.swept.max[i],b.swept.max[i])-Math.max(n,b.swept.min[i])>=-E);}
function axialOutside(lo,hi,slabs){let cursor=lo;const rows=[];for(const [a,b] of slabs){if(a>cursor)rows.push([cursor,Math.min(a,hi)]);cursor=Math.max(cursor,b);}if(cursor<hi)rows.push([cursor,hi]);return rows.filter(q=>q[1]>q[0]);}
function bearing(a,b,mates,s,meshes){
 const shaft=a.speed?a:b,host=a.speed?b:a;
 if(!shaft.speed||host.speed||!mates.length||!mates.every(m=>m.type==='free-rotation'&&m.shaft===shaft.id&&m.host===host.id))return {status:'bearing-profile-withheld',outsideBoreSeparation:false};
 let ps;try{ps=mates.map(m=>Axle.profile({shaft:shaft.record,host:host.record,placedShaft:s.placed.get(shaft.id),port:s.placed.get(host.id).ports.find(p=>p.index===m.port),mate:m},meshes));}catch(e){return {status:'bearing-profile-withheld',outsideBoreSeparation:false,reason:e.message};}
 if(ps.some(p=>!p.valid||p.axis!==2||p.centre.slice(0,2).some((x,i)=>Math.abs(x-shaft.pivot[i])>E)))return {status:'bearing-profile-withheld',outsideBoreSeparation:false};
 const p=ps[0],slabs=ps.map(p=>[p.centre[2]-p.halfDepthLdu-guard,p.centre[2]+p.halfDepthLdu+guard]).sort((a,b)=>a[0]-b[0]),z=shaft.box,
  outside=axialOutside(z.min[2],z.max[2],slabs).map(([lo,hi])=>({lo,hi,...Pin.radialSlab(host.triangles,[...shaft.pivot,0],2,lo,hi)})),ok=outside.every(r=>r.minimumRadiusLdu===null||r.minimumRadiusLdu>p.maximumShaftRadiusLdu+E);
 return {status:ok?'conditional-round-bore-local-contact-only':'outside-bore-source-contact-withheld',outsideBoreSeparation:ok,shaft:shaft.id,host:host.id,sourceShaftRadiusLdu:p.maximumShaftRadiusLdu,ports:ps.map(q=>({port:q.port,centre:q.centre,halfDepthLdu:q.halfDepthLdu,minimumBoreRadiusLdu:q.minimumBoreRadiusLdu})),slabs,outside,sourceRoundBoreClearanceAccepted:false};
}
function nonmating(a,b){
 const overlap=axialOverlap(a,b);
 if(!a.speed||!b.speed){const rotor=a.speed?a:b,host=a.speed?b:a,z=rotor.box,r=Pin.radialSlab(host.triangles,[...rotor.pivot,0],2,z.min[2],z.max[2]),clear=r.minimumRadiusLdu===null||r.minimumRadiusLdu>rotor.radius+E;
  return {status:clear?'continuous-swept-radial-separation':overlap<=E?'unresolved-axial-face-contact':'radial-proof-withheld',continuousSourceSurfaceSeparation:clear,rotor:rotor.id,fixed:host.id,maximumRotorRadiusLdu:rotor.radius,minimumFixedRadialDistanceLdu:r.minimumRadiusLdu,axialOverlapLdu:overlap,radialMarginLdu:r.minimumRadiusLdu===null?null:r.minimumRadiusLdu-rotor.radius};
 }
 const d=Math.hypot(a.pivot[0]-b.pivot[0],a.pivot[1]-b.pivot[1]),clear=d>a.radius+b.radius+E;
 return {status:clear?'continuous-disjoint-swept-disks':overlap<=E?'unresolved-axial-face-contact':'coupled-swept-proof-withheld',continuousSourceSurfaceSeparation:clear,axialOverlapLdu:overlap,pivotSeparationLdu:d,combinedRadiusLdu:a.radius+b.radius};
}
function audit(study,meshes){
 let s;try{s=specs(study,meshes);}catch(e){return {schema:'technic-rear-source-swept-radial-review-v1',eligible:false,reason:'Source sweep could not establish complete exact geometry: '+e.message,...flags};}if(!s)return {schema:'technic-rear-source-swept-radial-review-v1',eligible:false,reason:'Exact source gear candidate and coaxial rotor identity required.',...flags};
 const results=[],counts={potential:0,broadPhaseSeparated:0,sameRigidRotor:0};
 for(let i=0;i<s.list.length;i++)for(let j=0;j<i;j++){
   const a=s.list[i],b=s.list[j];if(!a.speed&&!b.speed)continue;
   if(a.group&&a.group===b.group){counts.sameRigidRotor++;continue;}
   if(!sweptPotential(a,b)){counts.broadPhaseSeparated++;continue;}
   counts.potential++;const id=pair(a.id,b.id),mates=s.mt.get(id)||[],changed=a.changed||b.changed;let q;
   if(mates.length&&mates.every(m=>m.type==='gear-pitch')){const r=s.gear.meshes.find(m=>pair(m.wheelGear,m.jackshaftGear)===id);q={status:r?.proof.sourcePairContinuousSurfaceSeparation?'continuous-exact-gear-pair-separation':'gear-pair-proof-withheld',continuousSourceSurfaceSeparation:!!r?.proof.sourcePairContinuousSurfaceSeparation};}
   else if(mates.length&&mates.every(m=>m.type==='free-rotation'))q=bearing(a,b,mates,s,meshes);
   else if(mates.length)q={status:'unmodelled-relative-mate-withheld',continuousSourceSurfaceSeparation:false};
   else q=nonmating(a,b);
   results.push({pair:[a.id,b.id],changed,mates:mates.map(m=>({type:m.type,port:m.port??null})),...q});
 }
 const relevant=results.filter(r=>r.changed),isBearing=r=>r.status==='conditional-round-bore-local-contact-only'&&r.outsideBoreSeparation,verified=r=>r.continuousSourceSurfaceSeparation===true||isBearing(r),boundary=r=>r.status==='unresolved-axial-face-contact';
 const summarize=rows=>({pairs:rows.length,separated:rows.filter(r=>r.continuousSourceSurfaceSeparation).length,localizedBearingPairs:rows.filter(isBearing).length,axialBoundaryPairs:rows.filter(boundary).length,unresolvedPositiveOrOtherPairs:rows.filter(r=>!verified(r)&&!boundary(r)).length,completeRelativeSourceClearance:rows.every(r=>r.continuousSourceSurfaceSeparation)});
 const added=summarize(relevant),all=summarize(results);
 return {schema:'technic-rear-source-swept-radial-review-v1',scope:'All different rigid rear rotor groups and fixed parts in the exact candidate; swept AABB/radial source surface separation, checked gear meshes, and exact source bore-contact localization. Unresolved face contact, mated bearing motion, initial same-rotor interfaces, solid containment, strength and running fit remain unverified.',placementSha256:s.route.placementSha256,groups:s.groupSpecs,counts,added,all,eligible:added.unresolvedPositiveOrOtherPairs===0,rows:results,...flags};
}
return Object.freeze({audit,axialOutside,sweptPotential,nonmating,flags});
});

