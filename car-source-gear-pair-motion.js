/* Conservative continuous source-surface pair separation under two fixed-axis
 * counter-rotations. All candidate interval pairs use a normalized separating
 * projection and an explicit angular displacement bound. Any unresolved
 * interval or source contact is withheld; no physical fit or solid theorem. */
'use strict';
const S=require('./cad-source-surface'),C=require('./connections'),B=require('./cad-bridge'),Route=require('./car-nominal-wheel-power-routes'),H=require('./car-access-sha256'),Native=require('./cad-native-parts');
const E=1e-7,rad=Math.PI/180,dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],maxR=t=>Math.max(...t.flatMap(q=>q.map(p=>Math.hypot(p[0],p[1])))),proj=(a,n)=>a.v.map(p=>dot(p,n)),rotate=(tris,degrees,centre)=>{
 const c=Math.cos(degrees*rad),s=Math.sin(degrees*rad);return tris.map(t=>t.map(([x,y,z])=>[centre[0]+c*x-s*y,centre[1]+s*x+c*y,centre[2]+z]));};
function projectionGap(a,b,n){
 const len=Math.hypot(...n);if(len<E)return -Infinity;const p=proj(a,n),q=proj(b,n);return Math.max(Math.min(...q)-Math.max(...p),Math.min(...p)-Math.max(...q))/len;
}
function separation(a,b,required){
 let margin=Math.max(...a.min.map((x,i)=>Math.max(x-b.max[i],b.min[i]-a.max[i])));if(margin>required+E)return margin;
 function check(n){const g=projectionGap(a,b,n);if(g>margin)margin=g;return g>required+E;}
 if(check(a.normal)||check(b.normal))return margin;
 for(const u of a.edges)for(const v of b.edges)if(check(cross(u,v)))return margin;
 for(const u of a.edges)if(check(cross(a.normal,u)))return margin;
 for(const v of b.edges)if(check(cross(b.normal,v)))return margin;
 return margin;
}
const policy=Object.freeze({maximumTrianglesPerGear:5000,baseIntervals:128,maxDepth:8,maxIntervals:8192,maxPairTests:4000000});
const flags=Object.freeze({physicalFitCertified:false,wholeMechanismAccepted:false,loadOrTorqueAccepted:false,gearContactForceAccepted:false,sourceSolidContainmentAccepted:false,runningDriveAccepted:false,releaseEligible:false});
function audit(triangles,centreA,centreB,{phaseDegrees=11.25,centreDistanceLdu=40,elapsedDegrees=360,baseIntervals=policy.baseIntervals,maxDepth=policy.maxDepth,maxIntervals=policy.maxIntervals,maxPairTests=policy.maxPairTests}={}){
 if(!Array.isArray(triangles)||!triangles.length||triangles.length>policy.maximumTrianglesPerGear||triangles.some(t=>t.length!==3||t.some(p=>p.length!==3||!p.every(Number.isFinite))))throw Error('Bounded actual source triangles required.');
 if(![20,40].includes(centreDistanceLdu)||![centreA,centreB].every(v=>v.length===3&&v.every(Number.isFinite))||Math.abs(centreA[2]-centreB[2])>E||Math.abs(Math.hypot(centreA[0]-centreB[0],centreA[1]-centreB[1])-centreDistanceLdu)>E)throw Error('Exact coplanar '+centreDistanceLdu+' LDU parallel gear centres required.');
 if(!Number.isFinite(phaseDegrees)||!Number.isFinite(elapsedDegrees)||elapsedDegrees<=0||elapsedDegrees>360||!Number.isInteger(baseIntervals)||baseIntervals<1||baseIntervals>policy.baseIntervals||!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>policy.maxDepth||!Number.isInteger(maxIntervals)||maxIntervals<1||maxIntervals>policy.maxIntervals||!Number.isInteger(maxPairTests)||maxPairTests<1||maxPairTests>policy.maxPairTests)throw Error('Invalid bounded angular proof policy.');
 const r=maxR(triangles),threshold=centreDistanceLdu-r,outer=triangles.filter(t=>maxR([t])>=threshold-E),distanceBound=2*r,stats={sourceTriangles:triangles.length,radiallyRelevantTriangles:outer.length,intervals:0,certifiedIntervals:0,pairTests:0,splitIntervals:0,maximumDepth:0,minimumCertifiedPlaneSlackLdu:null};
 let failure=null;
 function verify(lo,hi,depth){
   if(stats.intervals>=maxIntervals){failure={kind:'budget-withheld',lo,hi,reason:'interval budget'};return false;}
   stats.intervals++;stats.maximumDepth=Math.max(stats.maximumDepth,depth);const mid=(lo+hi)/2,required=distanceBound*(hi-lo)*rad/2,fa=S.index(rotate(outer,mid,centreA)),fb=rotate(outer,phaseDegrees-mid,centreB);
   let weak=null,min=Infinity;
   scan:for(const t of fb){const b=S.triangle(t);if(!b.valid)continue;
     for(const a of fa.query(b,required+E)){
       if(stats.pairTests>=maxPairTests){failure={kind:'budget-withheld',lo,hi,reason:'pair budget'};return false;}
       stats.pairTests++;const margin=separation(a,b,required);if(margin>required+E){min=Math.min(min,margin-required);continue;}
       if(S.intersects(a,b)){failure={kind:'sampled-source-surface-intersection',lo,hi,midDegrees:mid};return false;}
       weak={margin,required};break scan;
     }
   }
   if(!weak){stats.certifiedIntervals++;if(Number.isFinite(min))stats.minimumCertifiedPlaneSlackLdu=Math.min(stats.minimumCertifiedPlaneSlackLdu??Infinity,min);return true;}
   if(depth>=maxDepth){failure={kind:'interval-withheld',lo,hi,depth,...weak};return false;}
   stats.splitIntervals++;return verify(lo,mid,depth+1)&&verify(mid,hi,depth+1);
 }
 let covered=0;for(let i=0;i<baseIntervals;i++){const lo=elapsedDegrees*i/baseIntervals,hi=elapsedDegrees*(i+1)/baseIntervals;if(!verify(lo,hi,0))break;covered=hi;}
 const full=covered===elapsedDegrees&&!failure;
 return {schema:'technic-continuous-opposed-gear-source-surface-v1',scope:'Only source triangle surfaces of two coplanar matched equal-tooth gears over an exact parallel counter-rotation. No gap tolerances, contact physics, containment, or surrounding assembly motion.',centreDistanceLdu,phaseDegrees,requestedDegrees:elapsedDegrees,coveredDegrees:covered,sourcePairContinuousSurfaceSeparation:full,failure,stats,...flags};
}
const compactFacesSha256='f13b608828185e9ae83d2969ab974fe5abf59e3fc7dcbe1df130f341b5897b96',pinnedFacesSha256='8c9688b97a480317e480b2453b5c32cca8e5a8c71d30d8d5d322e4471604a186',matrix=[1,0,0,0,-1,0,0,0,-1],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),memo=new Map();
function auditCandidate(study,mesh){
 const reject=reason=>({schema:'technic-native-rear-gear-pair-motion-review-v1',eligible:false,reason,meshes:[],...flags});
 const compact=study?.schema==='technic-compact-rear-jackshaft-study-v1',modelId=compact?'10928':'4019',facesSha=compact?compactFacesSha256:pinnedFacesSha256,spacing=compact?20:40,expectedPhase=compact?22.5:11.25;
 if(!Array.isArray(study?.placements)||!mesh?.faces||H.hash(JSON.stringify(Array.from(mesh.faces)))!==facesSha)return reject('Pinned exact '+modelId+' source faces required.');
 const raw=study.placements,v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)return reject('Exact connected candidate required.');
 const phase=study.phaseModel;if(phase?.wheelPhaseDegrees!==0||phase.jackshaftPhaseDegrees!==expectedPhase||phase.meshesUsingIdenticalPhase!==2||!phase.cardinalExportDoesNotEncodePhase)return reject('Exact shared native phase required.');
 const route=Route.inspect(raw),pairs=v.mates.filter(m=>m.type==='gear-pitch'),jack=raw.filter(p=>p.part===study.jackshaft?.part&&same(p.position,study.jackshaft.centre)&&same(p.axis,[0,0,1]));
 if(route.nominalWheelCoupledPairs!==1||route.nominalBearingSupportedWheels!==4||pairs.length!==2||jack.length!==1)return reject('Exactly one coupled rear route and its unique jackshaft required.');
 const g=v.mates.filter(m=>m.shaft===jack[0].id&&m.type==='keyed'&&pairs.some(p=>[p.shaft,p.host].includes(m.host))).map(m=>m.host);
 if(g.length!==2||new Set(g).size!==2||pairs.some(p=>[p.shaft,p.host].filter(id=>g.includes(id)).length!==1))return reject('Two exact keyed gears share the jackshaft.');
 const all=B.exportModel(raw).records,records=new Map(all.map(r=>[r.id,r])),rows=[],triangles=[];
 for(let i=0;i<mesh.faces.length;i+=12)triangles.push([0,3,6].map(j=>[mesh.faces[i+j],-mesh.faces[i+j+1],-mesh.faces[i+j+2]]));
 for(const p of pairs){const jid=g.includes(p.shaft)?p.shaft:p.host,wid=jid===p.shaft?p.host:p.shaft,j=records.get(jid),w=records.get(wid);
   if(![j,w].every(r=>r?.modelId===modelId&&same(r.matrix,matrix)))return reject('Exact mapped cardinal gear transforms required.');
   const delta=j.position.map((n,i)=>n-w.position[i]);if(delta[2]!==0||!(compact?[[0,-20,0]]:[[40,0,0],[-40,0,0],[0,-40,0]]).some(d=>same(d,delta)))return reject('Unchanged known-centre gear axis required.');
   const key=JSON.stringify([modelId,delta]);let proof=memo.get(key);if(!proof){proof=audit(triangles,[0,0,0],delta,{phaseDegrees:-phase.jackshaftPhaseDegrees,centreDistanceLdu:spacing});memo.set(key,proof);}
   rows.push({wheelGear:wid,jackshaftGear:jid,wheelPosition:w.position,jackshaftPosition:j.position,neutralMatrix:w.matrix,proof});
 }
 const native=Native.parts[modelId];
 return {schema:'technic-native-rear-gear-pair-motion-review-v1',eligible:rows.length===2&&rows.every(r=>r.proof.sourcePairContinuousSurfaceSeparation&&r.proof.coveredDegrees===360),placementSha256:route.placementSha256,gearSource:{modelId,sourceRootSha256:native.sourceRootSha256,sourceBundleSha256:native.sourceBundleSha256,parsedFacesSha256:facesSha},sharedJackshaftId:jack[0].id,sharedNativePhaseDegrees:phase.jackshaftPhaseDegrees,meshes:rows,...flags};
}
module.exports=Object.freeze({audit,auditCandidate,projectionGap,separation,policy,flags,pinnedFacesSha256,compactFacesSha256});
