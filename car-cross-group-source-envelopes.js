/* Fixed exact-source cross-group separation only. Source topology and all
 * prior local contact limitations remain: no whole-mechanism running claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-nominal-wheel-power-routes','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNominalWheelPowerRoutes,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicCrossGroupSourceEnvelopes=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Route,H){'use strict';
const E=1e-5,rad=Math.PI/180,flags=Object.freeze({physicalFitCertified:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,sourceMatedContactMotionAccepted:false,runningDriveAccepted:false,differentialMotionAccepted:false,loadedMotionCertified:false,simultaneousMotionCertified:false,axialRetentionCertified:false,wholeMechanismAccepted:false,releaseEligible:false});
function trigRange(a,b,lo,hi){
 if(![a,b,lo,hi].every(Number.isFinite)||lo>hi)throw Error('Invalid trigonometric interval');
 const f=x=>a*Math.cos(x)+b*Math.sin(x),p=Math.atan2(b,a),vals=[f(lo),f(hi)];
 for(let k=Math.ceil((lo-p)/Math.PI);k<=Math.floor((hi-p)/Math.PI);k++)vals.push(f(p+k*Math.PI));
 return [Math.min(...vals),Math.max(...vals)];
}
function worldVertices(record,mesh){
 if(!mesh?.faces?.length||mesh.faces.length%12||!Array.isArray(record.position)||record.position.length!==3||!Array.isArray(record.matrix)||record.matrix.length!==9)throw Error('Missing complete native geometry '+record.id);
 const a=mesh.faces,rows=[];for(let i=0;i<a.length;i+=12)for(const j of [0,3,6]){
 const p=[a[i+j],a[i+j+1],a[i+j+2]],v=record.position.map((x,k)=>x+p.reduce((t,y,l)=>t+y*record.matrix[k*3+l],0));if(!v.every(Number.isFinite))throw Error('Nonfinite native geometry');rows.push(v);}
 return rows;
}
function frontEnvelope(record,mesh,k,degrees){
 const g=k.groups[record.id],lo=degrees[0]*rad,hi=degrees[1]*rad,v=worldVertices(record,mesh);let min=Infinity,max=-Infinity;
 if(!['tie','left','right'].includes(g))throw Error('Missing moving steering rigid group');
 const p=g==='tie'?null:k.pivots[g]?.map((x,i)=>x*(i===0?20:-20));if(g!=='tie'&&(!p||!p.every(Number.isFinite)))throw Error('Missing steering source pivot');
 for(const [x,,z] of v){const [a,b]=g==='tie'?trigRange(k.lever*20,0,lo,hi):trigRange(x-p[0],-(z-p[2]),lo,hi),o=g==='tie'?x-k.lever*20:p[0];min=Math.min(min,a+o);max=Math.max(max,b+o);}
 return {id:record.id,modelId:record.modelId,group:g,x:[min-E,max+E],vertices:v.length};
}
function rearEnvelope(record,mesh,pivot){
 if(!pivot||pivot.length!==2||!pivot.every(Number.isFinite))throw Error('Missing rear rotor source pivot');
 const v=worldVertices(record,mesh);let r=0;for(const [x,y] of v)r=Math.max(r,Math.hypot(x-pivot[0],y-pivot[1]));
 return {id:record.id,modelId:record.modelId,group:'equal-rate-rear',x:[pivot[0]-r-E,pivot[0]+r+E],vertices:v.length,radiusLdu:r};
}
function separation(front,rear){
 if(!front.length||!rear.length)throw Error('Both exact moving groups required');let minimum=Infinity,closest=null;const unresolved=[];
 for(const a of front)for(const b of rear){const margin=Math.max(b.x[0]-a.x[1],a.x[0]-b.x[1]);if(margin<minimum){minimum=margin;closest=[a.id,b.id];}if(margin<=0)unresolved.push({front:a.id,rear:b.id,marginLdu:margin});}
 return {strictAllCrossGroupPairs:unresolved.length===0,minimumPairMarginLdu:minimum,closestPair:closest,checkedPairs:front.length*rear.length,unresolved,...flags};
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),schema='technic-exact-cross-group-source-separation-v1',scope='Analytic longitudinal separation of all moving front steering source triangles from every moving rear equal-rate rotor source triangle, over the stated steering interval and full rear revolution only. Does not certify stationary interfaces, shaft retention, running drive, differential, load, whole mechanism or simultaneous physical movement.';
function identity(q,motion){
 const ensure=(x,m)=>{if(!x)throw Error('Cross-group source identity withheld: '+m);},raw=q.placements,records=B.exportModel(raw).records,by=new Map(records.map(p=>[p.id,p])),placed=new Map(raw.map(p=>[p.id,C.place(p)])),k=q.researchSteering?.kinematics,mechanics=q.mechanicalResearch,range=[motion?.minDegrees,motion?.maxDegrees],placementHash=hash(raw);
 ensure(records.length===raw.length&&by.size===records.length&&C.validateAssembly(raw).ok&&k&&k.groups&&k.pivots&&Number.isFinite(k.lever)&&k.lever>0,'exact connected native records and steering groups required');
 ensure(range[0]<=-8&&range[1]>=8&&range[0]>=-12&&range[1]<=12&&motion.neutral&&motion.physicalFitCertified===false,'bounded steering yaw interval required');ensure(Object.keys(k.groups).every(id=>by.has(id)&&['fixed','left','right','tie'].includes(k.groups[id])),'unknown front movement identity');
 const front=records.filter(p=>['left','right','tie'].includes(k.groups[p.id]));ensure(front.length&&['left','right','tie'].every(g=>front.some(p=>k.groups[p.id]===g)),'all front rigid groups required');
 ensure(['direct-long','segmented-coaxial'].includes(mechanics?.architecture),'supported equal-rate coupling required');
 const shaftIds=mechanics.architecture==='direct-long'?[mechanics.shaft?.id]:mechanics.shafts?.map(p=>p.id);ensure(shaftIds?.length&&new Set(shaftIds).size===shaftIds.length&&shaftIds.every(id=>placed.get(id)?.rod&&Math.abs(placed.get(id).rod.axis[2])===1),'exact shaft records required');
 const inspect=Route.inspect(raw),wheels=inspect.wheels.filter(w=>w.shafts.some(id=>shaftIds.includes(id)));ensure(wheels.length===2&&wheels.every(w=>w.shafts.length===1&&w.tyres?.length===1&&w.nominalBearingSupported)&&wheels[0].group===wheels[1].group&&inspect.gearPitchPairs.length===0&&inspect.nominalWheelCoupledPairs===1,'rear wheel and coupling identity');
 const group=inspect.rotorGroups.find(g=>g.id===wheels[0].group),sweep=mechanics.sourceRotorSweep;ensure(group&&sweep?.eligible&&sweep.placementSha256===placementHash&&sweep.groups?.length===1,'exact prior rear sweep required');const p=sweep.groups[0],shaft=shaftIds[0],pivot=by.get(shaft).position.slice(0,2);ensure(p.id===group.id&&p.shaft===shaft&&p.speed===1&&p.phase===0&&same(p.pivot,pivot),'rear rotor pivot or rate changed');
 const rear=group.parts.map(id=>by.get(id));ensure(rear.length&&rear.every(r=>r&&r.position.slice(0,2).every((v,i)=>Math.abs(v-pivot[i])<1e-7)&&!front.some(f=>f.id===r.id))&&shaftIds.every(id=>group.parts.includes(id))&&wheels.every(w=>group.parts.includes(w.rim)&&group.parts.includes(w.tyres[0])),'missing or overlapping rear source records');
 return {placementHash,architecture:mechanics.architecture,range,pivot,k,front,rear};
}
function build(q,motion,meshes){const x=identity(q,motion),front=x.front.map(p=>frontEnvelope(p,meshes.get(p.modelId),x.k,x.range)),rear=x.rear.map(p=>rearEnvelope(p,meshes.get(p.modelId),x.pivot)),proof=separation(front,rear);return {schema,scope,placementHash:x.placementHash,architecture:x.architecture,steeringRangeDegrees:x.range,rearRangeDegrees:[0,360],rearPivotLdu:x.pivot,front,rear,proof,...flags};}
function verify(q,motion,v){const x=identity(q,motion),ensure=(p,m)=>{if(!p)throw Error('Cross-group source proof withheld: '+m);},check=(rows,expected,kind)=>Array.isArray(rows)&&rows.length===expected.length&&rows.every((r,i)=>r.id===expected[i].id&&r.modelId===expected[i].modelId&&r.group===(kind==='front'?x.k.groups[r.id]:'equal-rate-rear')&&Number.isInteger(r.vertices)&&r.vertices>=3&&r.vertices%3===0&&Array.isArray(r.x)&&r.x.length===2&&r.x.every(Number.isFinite)&&r.x[0]<r.x[1]&&(kind==='front'||Number.isFinite(r.radiusLdu)&&r.radiusLdu>0&&Math.abs(r.x[0]-(x.pivot[0]-r.radiusLdu-E))<1e-8&&Math.abs(r.x[1]-(x.pivot[0]+r.radiusLdu+E))<1e-8));ensure(v?.schema===schema&&v.scope===scope&&v.placementHash===x.placementHash&&v.architecture===x.architecture&&same(v.steeringRangeDegrees,x.range)&&same(v.rearRangeDegrees,[0,360])&&same(v.rearPivotLdu,x.pivot)&&Object.entries(flags).every(([k,n])=>v[k]===n)&&check(v.front,x.front,'front')&&check(v.rear,x.rear,'rear'),'exact group and source record identity changed');const p=separation(v.front,v.rear);ensure(p.strictAllCrossGroupPairs&&p.minimumPairMarginLdu>0&&same(p,v.proof),'cross-pair arithmetic or strict separation changed');return true;}
function verifyWithMeshes(q,motion,v,meshes){if(!verify(q,motion,v)||!same(v,build(q,motion,meshes)))throw Error('Cross-group source proof differs from pinned native triangles.');return true;}
return Object.freeze({schema,trigRange,worldVertices,frontEnvelope,rearEnvelope,separation,build,verify,verifyWithMeshes,identity,flags,scope});
});


