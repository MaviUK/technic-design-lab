(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./car-registered-front-steering'):root.TechnicRegisteredFrontSteering);if(l)module.exports=p;else root.TechnicSourceContinuousSteering=p;})(typeof globalThis!=='undefined'?globalThis:this,function(Pose){
/* Research: continuous plane-separation proof for exact checked native
 * geometry under the existing parallel steering kinematics. A separating
 * plane with conservative vertex-displacement margin is sufficient, not
 * necessary. A failed proof is NOT proof of collision. Exact mating pairs,
 * same-rigid-group members and invariant near boundaries are reported
 * separately; no source running-fit or physical certification. */
'use strict';
const EPS=1e-5,RAD=Math.PI/180,dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],key=(a,b)=>[a,b].sort().join('\u0000'),finite=v=>Array.isArray(v)&&v.every(Number.isFinite),unit=v=>{const n=Math.hypot(...v);return n>1e-9?v.map(x=>x/n):null;},axes=r=>[0,1,2].map(i=>[r.matrix[i],r.matrix[3+i],r.matrix[6+i]]),mul=(r,p)=>r.position.map((v,i)=>v+r.matrix[i*3]*p[0]+r.matrix[i*3+1]*p[1]+r.matrix[i*3+2]*p[2]),separation=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1]),world=[[1,0,0],[0,1,0],[0,0,1]];
function review({records,kinematics,motion,mates,meshes,maxDepth=9,minIntervalDegrees=.02}){
 if(!Array.isArray(records)||!records.length||new Set(records.map(r=>r.id)).size!==records.length||records.length>1500||!(meshes instanceof Map)||!Array.isArray(mates)||!kinematics?.groups||!kinematics?.pivots||!Number.isFinite(kinematics.lever)||!motion?.neutral||!Number.isFinite(motion.minDegrees)||!Number.isFinite(motion.maxDegrees)||motion.minDegrees< -30||motion.maxDegrees>30||motion.minDegrees>0||motion.maxDegrees<0||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>12||!Number.isFinite(minIntervalDegrees)||minIntervalDegrees<=0)throw Error('Invalid exact steering clearance inputs.');
 const unique=new Map(),known=new Set(records.map(r=>r.id)),group=r=>kinematics.groups[r.id]||'fixed',mateMap=new Map();
 for(const m of mates){if(!known.has(m.shaft)||!known.has(m.host)||m.shaft===m.host)throw Error('Invalid exact mate identity.');const k=key(m.shaft,m.host);if(!mateMap.has(k))mateMap.set(k,[]);mateMap.get(k).push({type:m.type,shaft:m.shaft,host:m.host,port:m.port??null,stud:m.stud??null,socket:m.socket??null});}
 function vertices(id){
  if(unique.has(id))return unique.get(id);const m=meshes.get(id),a=m?.faces,points=new Map();
  if(!a?.length||a.length%12)throw Error('Missing source triangles for '+id);
  for(let i=0;i<a.length;i+=12)for(const j of [0,3,6]){const p=[a[i+j],a[i+j+1],a[i+j+2]];if(!finite(p))throw Error('Invalid source coordinate.');points.set(p.join('/'),p);}
  const rows=[...points.values()];unique.set(id,rows);return rows;
 }
 function support(r,points,axis){
  const m=r.matrix,t=r.position,local=[0,1,2].map(i=>axis[0]*m[i]+axis[1]*m[3+i]+axis[2]*m[6+i]),offset=dot(t,axis);let min=Infinity,max=-Infinity;
  for(const p of points){const a=offset+dot(p,local);min=Math.min(min,a);max=Math.max(max,a);}return [min,max];
 }
 const parts=records.map(r=>{
  if(typeof r.id!=='string'||!r.id||!finite(r.position)||r.position.length!==3||!finite(r.matrix)||r.matrix.length!==9||axes(r).some((a,i)=>Math.abs(dot(a,a)-1)>EPS||axes(r).some((b,j)=>i!==j&&Math.abs(dot(a,b))>EPS)))throw Error('Invalid source rigid transform.');
  const g=group(r),p=vertices(r.modelId),pivot=kinematics.pivots[g];let speed=0;
  if(g==='tie')speed=Math.abs(kinematics.lever)*20;
  else if(g!=='fixed'){if(!finite(pivot)||pivot.length!==3)throw Error('Missing actual steering pivot '+g);const c=[pivot[0]*20,-pivot[1]*20,-pivot[2]*20];for(const v of p){const w=mul(r,v);speed=Math.max(speed,Math.hypot(w[0]-c[0],w[2]-c[2]));}}
  return {r,g,p,speed,neutral:world.map(n=>support(r,p,n))};
 });
 const moving=records.filter(r=>group(r)!=='fixed'),poseCache=new Map(),poseAt=a=>{if(!poseCache.has(a))poseCache.set(a,new Map(Pose.sourcePose({frontSource:moving,motion,kinematics},a).map(r=>[r.id,r])));return poseCache.get(a);};
 let planeChecks=0,intervalChecks=0;
 function proveInterval(a,b,lo,hi,depth=0){
  const mid=(lo+hi)/2,half=Math.abs(hi-lo)*RAD/2,map=poseAt(mid),x=a.g==='fixed'?a.r:map.get(a.r.id),y=b.g==='fixed'?b.r:map.get(b.r.id);
  if(!x||!y)throw Error('Missing steering pose record.');
  const aa=axes(x),bb=axes(y),seen=[],candidates=[...world,...aa,...bb,...aa.flatMap(u=>bb.map(v=>cross(u,v)))];let strongest=null;
  intervalChecks++;
  for(const raw of candidates){const n=unit(raw);if(!n||seen.some(v=>Math.abs(dot(v,n))>1-1e-10))continue;seen.push(n);planeChecks++;
   const g=separation(support(x,a.p,n),support(y,b.p,n)),travel=(a.speed+b.speed)*half*Math.hypot(n[0],n[2]),margin=g-travel;
   if(!strongest||margin>strongest.margin)strongest={axis:n,gapLdu:g,travelBoundLdu:travel,margin,midDegrees:mid};
   if(margin>EPS)return {status:'strict',subintervals:1,minMarginLdu:margin};
  }
  if(depth>=maxDepth||Math.abs(hi-lo)<=minIntervalDegrees)return {status:'unresolved',subintervals:0,blocker:{lowDegrees:lo,highDegrees:hi,...strongest}};
  const left=proveInterval(a,b,lo,mid,depth+1);if(left.status!=='strict')return left;
  const right=proveInterval(a,b,mid,hi,depth+1);if(right.status!=='strict')return {...right,subintervals:right.subintervals+left.subintervals};
  return {status:'strict',subintervals:left.subintervals+right.subintervals,minMarginLdu:Math.min(left.minMarginLdu,right.minMarginLdu)};
 }
 const rows=[],exactMates=[],sameGroup={};let regrouped=0,allPairs=0,strict=0,boundaries=0,unresolved=0;
 const maxTravel=Math.max(-motion.minDegrees,motion.maxDegrees)*RAD;
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
  const a=parts[i],b=parts[j],ids=[a.r.id,b.r.id],groups=[a.g,b.g];allPairs++;
  if(a.g===b.g){regrouped++;sameGroup[a.g]=(sameGroup[a.g]??0)+1;continue;}
  const ms=mateMap.get(key(...ids));if(ms){exactMates.push({ids,groups,mates:ms,note:'Relative source running fit not inferred from nominal mate.'});continue;}
  // Y is invariant under every existing steering transform. The neutral
  // source X/Z support can also exclude an entire angular sweep with a
  // conservative bound on maximum point travel from zero.
  const yGap=separation(a.neutral[1],b.neutral[1]),broad=Math.max(yGap,...[0,2].map(k=>separation(a.neutral[k],b.neutral[k])-(a.speed+b.speed)*maxTravel));
  if(broad>EPS){strict++;rows.push({ids,groups,status:'strict',method:'whole sweep support plane',subintervals:1,minMarginLdu:broad});continue;}
  if(Math.abs(yGap)<=EPS){boundaries++;rows.push({ids,groups,status:'invariant-near-boundary',yGapLdu:yGap,note:'Near Y separating plane; no positive-clearance claim.'});continue;}
  const r=proveInterval(a,b,motion.minDegrees,motion.maxDegrees);rows.push({ids,groups,method:'adaptive source support plane',...r});if(r.status==='strict')strict++;else unresolved++;
 }
 if(allPairs!==records.length*(records.length-1)/2||allPairs!==regrouped+exactMates.length+rows.length||rows.length!==strict+boundaries+unresolved)throw Error('Continuous source pair coverage mismatch.');
 return {schema:'technic-experimental-continuous-source-steering-planes-v1',requestedDegrees:[motion.minDegrees,motion.maxDegrees],records:records.length,movingRecords:moving.length,allPairs,sameRigidGroupPairs:regrouped,sameGroup,exactMatingPairs:exactMates.length,exactMates,nonMatingRelativePairs:rows.length,strictPlanePairs:strict,invariantNearBoundaryPairs:boundaries,unresolvedPairs:unresolved,strictAllNonMatingRelativePairs:boundaries===0&&unresolved===0,intervalChecks,planeChecks,poseSamples:poseCache.size,rows,physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,explanation:'Sufficient separating planes for the reported nonmating relative pairs only; excluded mates and near-boundary or unresolved intervals are not clearance-certified. No contact or physical fit claim.'};
}
return {review,EPS};

});
