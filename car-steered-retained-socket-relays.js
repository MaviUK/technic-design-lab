/* Original photo-body steering co-design: recover a newly vulnerable mirrored
 * plate pair by creating independently rooted exact stock socket relays.
 * Nominal graph and neutral non-mating source checks only: no running-fit,
 * strength, colour availability or physically proven assembly claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-nominal-support-paths','cad-graft-source-clash'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNominalSupportPaths,root.TechnicGraftSourceClash]));if(local)module.exports=api;else root.TechnicSteeredRetainedSocketRelays=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,S,Clash){'use strict';
const schema='technic-steered-retained-socket-relays-v1',flags={physicalFitCertified:false,sourceRunningFitCertified:false,sourceContinuousMotionAccepted:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false},A=(v,m)=>{if(!v)throw Error(m);},dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],eq=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7),mirror=p=>[p[0],p[1],-p[2]||0],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mateKey=m=>JSON.stringify(m),part=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
const exactMate=(m,expected)=>Object.entries(expected).every(([k,v])=>m[k]===v),sourceId=(tag,id)=>tag+'-'+id.replace(/[^a-zA-Z0-9_-]/g,'_');
function context(original,candidate,rootIds,removedIds,kinematics){
 A(Array.isArray(original?.placements)&&Array.isArray(candidate?.placements)&&Array.isArray(rootIds)&&Array.isArray(removedIds)&&kinematics?.groups,'Expected exact original, neutral replacement and retained roots');
 const before=C.validateAssembly(original.placements),after=C.validateAssembly(candidate.placements);A(before.ok&&after.ok&&before.components.length===1&&after.components.length===1,'Both assemblies must be exactly seated and connected');
 const removed=new Set(removedIds),oldBy=new Map(original.placements.map(p=>[p.id,p])),newBy=new Map(candidate.placements.map(p=>[p.id,p]));A(removed.size===removedIds.length&&removedIds.every(id=>oldBy.has(id)&&!newBy.has(id)),'Invalid explicit removed part IDs');A(original.placements.every(p=>removed.has(p.id)||same(p,newBy.get(p.id))),'Every retained original transform must be exact');
 const roots=rootIds.filter(id=>!removed.has(id));A(roots.length>0&&new Set(roots).size===roots.length&&roots.every(id=>oldBy.has(id)&&newBy.has(id)),'Invalid original chassis root identities');
 const targets=S.graph(original.placements,roots).targets.filter(id=>!removed.has(id)),baseline=S.graph(original.placements,roots,targets),current=S.graph(candidate.placements,roots,targets),risk=S.compare(baseline,current),newPart=risk.after.vulnerablePartTargets.filter(id=>!risk.before.vulnerablePartTargets.includes(id)),newMate=risk.after.vulnerableMateTargets.filter(id=>!risk.before.vulnerableMateTargets.includes(id));
 const placed=candidate.placements.map(C.place),by=new Map(placed.map(p=>[p.id,p])),fixed=new Set(placed.filter(p=>!kinematics.groups[p.id]||kinematics.groups[p.id]==='fixed').map(p=>p.id)),usedPorts=new Set(after.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port));
 const retainedMates=before.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)),mateKeys=new Set(after.mates.map(mateKey));A(retainedMates.every(m=>mateKeys.has(mateKey(m))),'Retained original exact mate lost');
 return {original,candidate,roots,targets,baseline,current,risk,newPart,newMate,placed,by,fixed,usedPorts,validation:after,kinematics};
}
function symmetricPair(c){
 if(c.risk.nonRegression||c.newPart.length||c.newMate.length!==2)return null;
 const a=c.by.get(c.newMate[0]),b=c.by.get(c.newMate[1]);if(!a?.sockets?.length||a.part!==b?.part||a.sockets.length!==b.sockets?.length||!c.fixed.has(a.id)||!c.fixed.has(b.id))return null;
 if(!a.sockets.every(s=>b.sockets.some(t=>eq(mirror(s.center),t.center)&&eq(mirror(s.normal),t.normal))))return null;
 const centre=p=>p.sockets.reduce((n,s)=>n+s.center[2],0)/p.sockets.length;if(centre(a)*centre(b)>=0)return null;return [centre(a)<0?a:b,centre(a)<0?b:a];
}
function relayAtlas(c,face,mesh,tag,{limit=24}={}){
 const screen=Clash.create(mesh),rows=[],seen=new Set(),prefix=sourceId(tag,face.id),v=c.validation,oldKeys=v.mates.map(mateKey),occupied=new Set(v.mates.filter(m=>m.type==='stud-clutch'&&m.host===face.id).map(m=>m.shaft)),occupiedStuds=c.placed.filter(p=>occupied.has(p.id)).flatMap(p=>p.studs),stats={nominalTested:0,nominalAccepted:0,sourceAccepted:0,withheld:0};
 for(const socket of face.sockets){if(occupiedStuds.some(s=>eq(s.center,socket.center)))continue;const pinCentre=socket.center.map((n,i)=>n-socket.normal[i]*.5);
  for(const axis of dirs.filter(a=>Math.abs(dot(a,socket.normal))===1))for(const along of dirs.filter(a=>dot(a,axis)===0)){
   const connector=part(prefix+'-connector','6536',pinCentre.map((n,i)=>n-along[i]),axis,along),p=C.place(connector),cross=p.ports.find(x=>x.type==='cross');if(!cross||!p.ports.some(q=>q.type==='round'&&eq(q.center,pinCentre)&&Math.abs(dot(q.axis,socket.normal))===1))continue;
   for(const h of c.placed.filter(h=>c.fixed.has(h.id)&&h.id!==face.id))for(const port of h.ports){if(c.usedPorts.has(port.id)||port.type!=='round'||Math.abs(dot(port.axis,cross.axis))!==1)continue;const delta=port.center.map((n,i)=>n-cross.center[i]),d=dot(delta,port.axis);if(Math.abs(Math.abs(d)-1)>1e-7||!eq(delta,port.axis.map(n=>n*d)))continue;
    const shaft=part(prefix+'-axle','32062',cross.center.map((n,i)=>(n+port.center[i])/2),port.axis,dirs.find(a=>dot(a,port.axis)===0)),pin=part(prefix+'-stud','4274',pinCentre,socket.normal,dirs.find(a=>dot(a,socket.normal)===0)),added=[connector,shaft,pin],key=JSON.stringify(added);if(seen.has(key))continue;seen.add(key);if(added.some(p=>c.by.has(p.id)))continue;
    stats.nominalTested++;let next;try{next=C.validateAssembly(c.candidate.placements.concat(added));}catch{continue;}if(!next.ok||next.components.length!==1)continue;const ks=new Set(next.mates.map(mateKey));if(!oldKeys.every(k=>ks.has(k)))continue;
    const needed=[{shaft:shaft.id,host:h.id,port:port.index,type:'free-rotation'},{shaft:shaft.id,host:connector.id,type:'keyed'},{shaft:pin.id,host:connector.id,type:'stud-pin-joint'},{shaft:pin.id,host:face.id,type:'stud-clutch'}],newMates=next.mates.filter(m=>!oldKeys.includes(mateKey(m)));if(newMates.length!==needed.length||!needed.every(r=>newMates.some(m=>exactMate(m,r))))continue;stats.nominalAccepted++;
    if(!screen.screen(c.candidate.placements,c.candidate.placements.concat(added)).eligible)continue;stats.sourceAccepted++;
    if(rows.length<limit)rows.push({faceId:face.id,rootId:h.id,rootPort:port.index,rootCentre:port.center,socketCentre:socket.center,socketNormal:socket.normal,added,expected:needed});else stats.withheld++;
   }
  }
 }
 return {rows,stats};
}
function search({original,candidate,rootIds,removedIds,kinematics,meshes,tag='steered-socket-relay',maxCandidates=32}={}){
 A(meshes&&Number.isInteger(maxCandidates)&&maxCandidates>=1&&maxCandidates<=64,'Exact source meshes and bounded search required');const c=context(original,candidate,rootIds,removedIds,kinematics),pair=symmetricPair(c),stats={newPartVulnerabilities:c.newPart,newMateVulnerabilities:c.newMate,atlases:[],pairsTested:0,supportAccepted:0,uniqueCandidates:0,withheld:0};if(!pair)return {schema,candidates:[],stats,reason:'No uniquely mirrored newly vulnerable socket pair requiring relay.',...flags};
 const atlas=pair.map(face=>relayAtlas(c,face,meshes,tag)),screen=Clash.create(meshes),seen=new Set(),candidates=[];stats.atlases=atlas.map((a,i)=>({faceId:pair[i].id,...a.stats,options:a.rows.length}));
 for(const a of atlas[0].rows)for(const b of atlas[1].rows){stats.pairsTested++;const added=[...a.added,...b.added],placements=candidate.placements.concat(added);if(placements.length>C.MAX)continue;const v=C.validateAssembly(placements),oldKeys=new Set(c.validation.mates.map(mateKey)),newIds=new Set(added.map(p=>p.id)),newMates=v.mates.filter(m=>newIds.has(m.host)||newIds.has(m.shaft));if(!v.ok||v.components.length!==1||!c.validation.mates.every(m=>v.mates.some(n=>mateKey(m)===mateKey(n)))||newMates.length!==8||![...a.expected,...b.expected].every(r=>newMates.some(m=>exactMate(m,r))))continue;const risk=S.compare(c.baseline,S.graph(placements,c.roots,c.targets));if(!risk.nonRegression)continue;stats.supportAccepted++;
  const proof=screen.screen(candidate.placements,placements);if(!proof.eligible||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)continue;const key=JSON.stringify(B.exportModel(added).records.map(r=>[r.modelId,r.position,r.matrix]));if(seen.has(key))continue;seen.add(key);stats.uniqueCandidates++;
  const k=JSON.parse(JSON.stringify(kinematics));for(const p of added)k.groups[p.id]='fixed';const result={...candidate,placements,validation:v,bom:C.billOfMaterials(placements),researchSteeredSocketRelay:{schema,groups:[a,b],risk,physicalFitCertified:false,releaseEligible:false},...flags};
  if(candidates.length<maxCandidates)candidates.push({candidate:result,kinematics:k,relays:[a,b],risk,proof,...flags});else stats.withheld++;
 }
 return {schema,candidates,stats,reason:candidates.length?null:'No pair restored original graph support paths with exact neutral source clearance.',...flags};
}
return Object.freeze({schema,flags,context,symmetricPair,relayAtlas,search});
});
