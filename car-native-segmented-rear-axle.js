/* Native segmented coaxial rear shaft fallback. Exact source-stock central
 * stops; preserve the user's original outboard shaft extent and all retained
 * body/seat interfaces. This is a nominal equal-rate rotor, not a differential,
 * transmission, torque test, source mated-motion, axial retention or fit. */
'use strict';
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','parts','cad-native-parts','car-nominal-wheel-power-routes','car-inline-rear-rotor-research','car-source-axle-release','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCadNativeParts,root.TechnicNominalWheelPowerRoutes,root.TechnicInlineRearRotatingSourceReview,root.TechnicSourceAxleRelease,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicNativeSegmentedRearAxle=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,N,Route,Rotors,Axle,H){
const schema='technic-native-segmented-rear-axle-v1',eps=1e-7,part='59443',round=n=>Math.round(n*1e6)/1e6||0,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),raw=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),flags=Object.freeze({physicalFitCertified:false,independentCADAccepted:false,runningDriveAccepted:false,sourceMatedContactMotionAccepted:false,differentialMotionAccepted:false,axialRetentionCertified:false,releaseEligible:false});
function identify(layout){
 const m=layout?.mount?.mounts;if(layout?.mount?.status!=='nominal-mounted'||m?.length!==4||!['left','right'].includes(layout.source?.frontEnd))return null;
 const x=(layout.source.frontEnd==='left'?Math.max:Math.min)(...m.map(q=>q.centre[0])),rear=m.filter(q=>Math.abs(q.centre[0]-x)<eps).sort((a,b)=>a.centre[2]-b.centre[2]);
 return rear.length===2&&rear[0].centre[2]<0&&rear[1].centre[2]>0&&Math.abs(rear[0].centre[2]+rear[1].centre[2])<eps&&rear[0].centre[1]===rear[1].centre[1]?rear:null;
}
function verifiedSource(mesh){
 const map=N.parts[part],p=P.byId[part];
 if(!mesh?.faces||!map||p?.sourceCentralKeyStop!==true||map.sourceRootSha256!=='4c451f31b44a80755de7ed364ddf606a472bdbdf4b36a410646b09b3623911f5'||map.sourceBundleSha256!=='8d09a476f8b0ef5f5864b867c072ac3c88434b92fb4986a6d49f021f7c0262f4'||!Array.isArray(mesh.center)||mesh.center.some(x=>Math.abs(x)>eps)||Math.abs(mesh.size[2]-40)>eps||mesh.size.slice(0,2).some(x=>x>20))return null;
 const ts=[];for(let i=0;i<mesh.faces.length;i+=12)ts.push([0,3,6].map(k=>Array.from(mesh.faces.slice(i+k,i+k+3))));
 const radius=Math.max(...ts.flatMap(t=>t.map(v=>Math.hypot(v[0],v[1])))),negative=Axle.crossCore(ts,[0,0,-10.26],2,9.74),positive=Axle.crossCore(ts,[0,0,10.26],2,9.74),stop=Axle.crossCore(ts,[0,0,0],2,.4);
 return radius<=10.001&&negative.slabTriangles>0&&positive.slabTriangles>0&&!negative.coreIntersections&&!positive.coreIntersections&&stop.coreIntersections>0?{radius,negative,positive,stop,...flags}:null;
}
function inventory(layout,meshes){
 const rear=identify(layout),raw=layout?.placements;if(!rear||!Array.isArray(raw)||raw.length+1>C.MAX)return null;
 const before=C.validateAssembly(raw);if(!before.ok||before.components.length!==1)return null;const route=Route.inspect(raw);if(route.nominalBearingSupportedWheels!==4||route.nominalWheelCoupledPairs!==0||route.gearPitchPairs.length)return null;
 const by=new Map(raw.map(p=>[p.id,C.place(p)])),oldIds=rear.map(q=>q.axleId),old=oldIds.map(id=>by.get(id)),x=rear[0].centre[0],y=rear[0].centre[1];
 if(new Set(oldIds).size!==2||old.some(p=>!p||p.def.kind!=='axle'||p.position[0]!==x||p.position[1]!==y||Math.abs(p.axis[2])!==1))return null;
 const limits=old.map(p=>[round(p.rod.center[2]-p.rod.length/2),round(p.rod.center[2]+p.rod.length/2)]);
 if(limits[0][1]>=limits[1][0]||limits[0][0]>=0||limits[1][1]<=0)return null;
 const seats=[];for(const m of before.mates.filter(m=>oldIds.includes(m.shaft)||oldIds.includes(m.host))){
  if(!oldIds.includes(m.shaft)||oldIds.includes(m.host))return null;
  const h=by.get(m.host),t=h?.ports[m.port];if(!t||Math.abs(t.axis[2])!==1||t.center[0]!==x||t.center[1]!==y||!['keyed','free-rotation'].includes(m.type))return null;
  seats.push({mate:m,lo:round(t.center[2]-t.depth/2),hi:round(t.center[2]+t.depth/2),center:t.center[2],originalShaft:m.shaft});
 }
 if(seats.filter(q=>q.mate.type==='free-rotation').length!==4||seats.some(q=>q.lo<limits[0][0]-eps||q.hi>limits[1][1]+eps))return null;
 const retained=raw.filter(p=>!oldIds.includes(p.id)),solids=retained.map(C.place).filter(p=>!p.rod).flatMap(p=>p.cells),stock=Object.values(P.byId).filter(p=>p.kind==='axle'&&Number.isInteger(p.length)&&p.length>=2&&p.length<=16&&meshes.has(p.id)&&N.parts[p.id]).sort((a,b)=>a.length-b.length||a.id.localeCompare(b.id));
 const lo=limits[0][0],hi=limits[1][1],free=new Set();
 for(let z=lo+2;z<=hi-2+eps;z=round(z+1)){
  if(seats.some(q=>Math.min(q.hi,z+1)-Math.max(q.lo,z-1)>eps))continue;
  let p;try{p=C.place(rawPart('inline-seam-check',x,y,z));}catch(e){continue;}if(p.cells.some(q=>solids.some(s=>C.cellOverlap(q,s))))continue;free.add(round(z));
 }
 return {rear,before,route,by,oldIds,limits,seats,retained,stock,lo,hi,x,y,free};
}
function rawPart(id,x,y,z){return raw(id,part,x,y,z);}
function partitions(i,{max=80}={}){
 const options=[],seen=new Set();let visits=0;
 function go(pos,segments,seams){if(++visits>20000||options.length>=500||segments.length>=6)return;
  for(const p of i.stock){
   const end=round(pos+p.length);if(end>i.hi+eps)continue;
   const next=segments.concat({part:p.id,lo:pos,hi:end});
   if(Math.abs(end-i.hi)<=eps){
    if(next.length<2||i.retained.length+next.length+seams.length>C.MAX||i.seats.some(q=>!next.some(s=>s.lo<=q.lo+eps&&s.hi>=q.hi-eps)))continue;
    const k=JSON.stringify(next);if(!seen.has(k)){seen.add(k);options.push({segments:next,seams:seams.slice(),score:seams.reduce((n,z)=>n+Math.abs(z),0)});}continue;
   }
   if(i.free.has(end)&&next.length<5)go(end,next,seams.concat(end));
  }
 }
 go(i.lo,[],[]);
 options.sort((a,b)=>a.segments.length-b.segments.length||a.score-b.score||Math.abs(a.seams.reduce((n,x)=>n+x,0))-Math.abs(b.seams.reduce((n,x)=>n+x,0))||a.seams.join(',').localeCompare(b.seams.join(',')));
 return {options:options.slice(0,max),total:options.length,visits};
}
function seamProof(placements,shafts,joiners,meshes,source){
 const v=C.validateAssembly(placements),by=new Map(placements.map(p=>[p.id,C.place(p)])),records=new Map(B.exportModel(placements).records.map(r=>[r.id,r])),rows=[];
 if(!v.ok||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return null;
 for(const j of joiners){
  const p=by.get(j.id),m=v.mates.filter(q=>q.host===j.id);if(m.length!==2||m.some(q=>q.type!=='keyed'||!shafts.some(s=>s.id===q.shaft))||new Set(m.map(q=>q.shaft)).size!==2||new Set(m.map(q=>q.port)).size!==2)return null;
  const tips=[];
  for(const t of m){
   const shaft=by.get(t.shaft),port=p.ports[t.port],sg=Math.sign(port.center[2]-p.position[2]),near=shaft.position[2]-sg*shaft.rod.length/2;
   if(Math.abs(near-p.position[2])>eps||shaft.position[0]!==p.position[0]||shaft.position[1]!==p.position[1])return null;
   const r=records.get(t.shaft),f=meshes.get(r.modelId)?.faces;if(!f)return null;let lo=Infinity,hi=-Infinity,radius=0;
   for(let i=0;i<f.length;i+=12)for(const k of [0,3,6]){const v=r.position.map((x,a)=>x+f.slice(i+k,i+k+3).reduce((n,c,b)=>n+c*r.matrix[a*3+b],0));lo=Math.min(lo,v[2]);hi=Math.max(hi,v[2]);radius=Math.max(radius,Math.hypot(v[0]-r.position[0],v[1]-r.position[1]));}
   const sourceZ=-20*p.position[2],tipGap=Math.abs(sourceZ-(sg>0?hi:lo));if(Math.abs(tipGap-.5)>.001||radius<5.99||radius>6.001)return null;
   tips.push({shaft:t.shaft,port:t.port,tipGapLdu:tipGap,radiusLdu:radius,sourceCoreClear:true,physicalFitCertified:false});
  }
  rows.push({id:j.id,part:j.part,tips,centralStopCoreObserved:source.stop.coreIntersections,physicalFitCertified:false});
 }
 return rows;
}
function mountFor(layout,i,segments,shafts,v,proof){
 const m=JSON.parse(JSON.stringify(layout.mount));m.architecture='Independent front wheels; source-checked segmented coaxial rear rotor (nominal)';m.partsAddedNet+=shafts.length+proof.length-i.oldIds.length;m.axialRetentionCertified=false;
 m.mounts=m.mounts.map(q=>{
  const j=i.rear.findIndex(t=>t.id===q.id);if(j<0)return q;const shaft=shafts[j?shafts.length-1:0],seatIds=shafts.filter((p,k)=>i.seats.some(s=>s.originalShaft===q.axleId&&segments[k].lo<=s.lo+eps&&segments[k].hi>=s.hi-eps)).map(p=>p.id),local=v.mates.filter(a=>a.shaft===shaft.id&&a.type==='free-rotation');
  return {...q,axleId:shaft.id,shaftPart:shaft.part,shaftLengthStuds:C.place(shaft).rod.length,roundBearingCount:local.length,bearingCentresStuds:local.map(a=>i.by.get(a.host).ports[a.port].center[2]),nominalUnfilledAxialSpaceStuds:null,nominalShaftEndProtrusionStuds:null,researchSegmentedBearingShafts:seatIds};
 });
 m.segmentedRearCoupling={shaftIds:shafts.map(p=>p.id),jointIds:proof.map(q=>q.id),originalOuterExtentStuds:[i.lo,i.hi],nominalEqualRateOnly:true,...flags};return m;
}
function generate(layout,meshes,{maxAlternatives=4}={}){
 const reject=(reason,diagnostics={})=>({schema,alternatives:[],reason,diagnostics,...flags}),source=verifiedSource(meshes?.get(part));if(!source)return reject('Exact checked 59443 source profile and central stop required.');
 const i=inventory(layout,meshes);if(!i)return reject('Require a valid original symmetric independent mounted rear station and exact seats.');
 const p=partitions(i),diagnostics={freeSeams:[...i.free],partitions:p.total,visited:p.visits,rejected:{},tested:0},alternatives=[],no=k=>diagnostics.rejected[k]=(diagnostics.rejected[k]??0)+1;
 for(const q of p.options){
  if(alternatives.length>=maxAlternatives)break;diagnostics.tested++;
  const shafts=q.segments.map((s,k)=>raw('segmented-rear-shaft-'+k,s.part,i.x,i.y,round((s.lo+s.hi)/2))),joiners=q.seams.map((z,k)=>rawPart('segmented-rear-joiner-'+k,i.x,i.y,z)),added=shafts.concat(joiners),placements=i.retained.concat(added);
  if(new Set(placements.map(p=>p.id)).size!==placements.length)continue;
  const v=C.validateAssembly(placements);if(!v.ok||v.components.length!==1){no(v.issues[0]?.code??'nominal');continue;}
  const expected=i.before.mates.map(m=>{if(!i.oldIds.includes(m.shaft))return key(m);const s=i.seats.find(q=>key(q.mate)===key(m)),k=q.segments.findIndex(t=>t.lo<=s.lo+eps&&t.hi>=s.hi-eps);return k<0?null:key({...m,shaft:shafts[k].id});}),actual=new Set(v.mates.map(key));
  if(expected.some(k=>!k||!actual.has(k))||v.mates.length!==expected.length+2*joiners.length){no('exact original joint reassignment');continue;}
  const route=Route.inspect(placements),wheels=route.wheels.filter(w=>i.rear.some(q=>q.rimId===w.rim)),pair=route.wheelPairs.find(p=>p.wheels.every(w=>i.rear.some(q=>q.rimId===w)));
  if(route.nominalBearingSupportedWheels!==4||route.nominalWheelCoupledPairs!==1||route.gearPitchPairs.length||wheels.length!==2||wheels.some(w=>w.shafts.length!==1)||pair?.route?.kind!=='same-coaxial-keyed-group'||pair.route.nominalParallelAxisRatio!==1||pair.route.inconsistentPitchCycle||v.mates.filter(m=>shafts.some(p=>p.id===m.shaft)&&m.type==='free-rotation').length!==4){no('nominal wheel coupling/retained bearings');continue;}
  const proof=seamProof(placements,shafts,joiners,meshes,source);if(!proof){no('nominal and exact source central seams');continue;}
  const rotor=Rotors.audit({schema:'technic-inline-rear-joiner-research-v1',placements,shafts,additions:added,rearWheelIds:i.rear.map(q=>q.rimId)},meshes);
  if(!rotor.eligible||rotor.added.unresolvedPositiveOrOtherPairs||rotor.added.axialBoundaryPairs||rotor.added.localizedBearingPairs!==4){no('continuous source rotor outside exact local bearings');continue;}
  alternatives.push({schema,status:'nominal-segmented-rear-candidate',placements,additions:added,shafts,joiners,segments:q.segments,removedShaftIds:i.oldIds,rearWheelIds:i.rear.map(q=>q.rimId),proof,rotor,validation:v,bom:C.billOfMaterials(placements),mount:mountFor(layout,i,q.segments,shafts,v,proof),powerRoute:pair.route,placementHash:H.hash(JSON.stringify(placements)),...flags});
 }
 return {schema,alternatives,reason:alternatives.length?null:'No exact stock partition retained all prior joints and source clearance.',diagnostics,...flags};
}
return Object.freeze({schema,identify,verifiedSource,inventory,partitions,seamProof,generate,flags});
});