// Finite source study of the actual internal open differential gears.
// Contact/tangent surfaces counted conservatively. No physical-fit inference.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),
 S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),
 K=require('../car-differential-kinematics'),P=require('../car-differential-source-profile'),N=require('../cad-native-parts'),R=require('../car-differential-shifted-search');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),round=K.round,I=[1,0,0,0,1,0,0,0,1],E=1e-7,
 phases=[-7.5,-5,-2.5,-1.25,-1,-.75,-.5,-.25,0,.25,.5,.75,1,1.25,2.5,5,7.5],coarseAngles=Array.from({length:12},(_,i)=>i*2.5),angles=Array.from({length:144},(_,i)=>i*2.5);
const toothGap=1.5,policy={sampleStepDeg:2.5,fullRelativeRevolutionDeg:360,planetOffsetsDeg:phases,phaseSearchAnglesDeg:coarseAngles,proximityWitnessLdu:toothGap,shaftSurfaceSamplesStepDeg:5,hardStopTipEndpoints:true};
function part(folder,id){
 const b=S.bundle(folder,id),g=L.parse(b),rootSha256=hash(b.files[b.root]),bundleSha256=hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),
 prev=P.parts[id],native=N.parts[id];
 assert.equal(rootSha256,prev?.rootSha256??native?.sourceRootSha256);assert.equal(bundleSha256,prev?.bundleSha256??native?.sourceBundleSha256);
 return {mesh:g,rootSha256,bundleSha256,triangles:g.faces.length/12};
}
function crossing(t,x,y){
 const [a,b,c]=t,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],d=ux*vy-uy*vx;
 if(Math.abs(d)<1e-9)return null;const dx=x-a[0],dy=y-a[1],u=(dx*vy-dy*vx)/d,v=(ux*dy-uy*dx)/d;
 return u>=-E&&v>=-E&&u+v<=1+E?a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]):null;
}
const rays=()=>{const a=[];for(const x of [-5.6,-3,0,3,5.6])for(const y of [-1.9,0,1.9])a.push([x,y],[y,x]);return [...new Map(a.map(p=>[p.join(','),p])).values()];};
const axisPairs=K.planetIds.flatMap(p=>['side-negative','side-positive'].map(s=>[s,p])),nonMates=[['side-negative','side-positive'],['planet-a','planet-b'],['planet-a','planet-c'],['planet-b','planet-c']];
const sides=['side-negative','side-positive'],housing=['casing','crown'],gears=[...sides,...K.planetIds];
function generate(folder){
 const parts=Object.fromEntries(['65414','65413','6589','3737'].map(id=>[id,part(folder,id)])),ts=r=>S.triangles(parts[r.modelId].mesh,r),
  poses=d=>K.records({negativeOutputDeg:d,positiveOutputDeg:-d}),reference=poses(0),
  fixed=Object.fromEntries(reference.filter(r=>housing.includes(r.id)).map(r=>[r.id,ts(r)])),fixedIndex=Object.fromEntries(housing.map(id=>[id,M.index(fixed[id])]));
 assert.deepEqual(reference,P.records.map(({boundsLdu,...r})=>r));
 const make=d=>{const rec=poses(d),mesh=Object.fromEntries(rec.filter(r=>gears.includes(r.id)).map(r=>[r.id,ts(r)])),idx=Object.fromEntries(gears.map(id=>[id,M.index(mesh[id])]));return {rec,mesh,idx};};
 const coarse=coarseAngles.map(make),phaseRows=[];
 for(const [pi,id] of K.planetIds.entries()){
   const rows=[];
   for(const phase of phases){
     let failed=0,intersections=0,missing=0,maxWitness=0;
     for(const [j,d] of coarseAngles.entries()){
       const offsets=[0,0,0];offsets[pi]=phase;
       const r=K.records({negativeOutputDeg:d,positiveOutputDeg:-d},{planetPhaseOffsetsDeg:offsets}).find(r=>r.id===id),mesh=ts(r);
       for(const side of sides){const q=M.examine(coarse[j].idx[side],mesh,{gap:toothGap});if(q.intersectingPairs||q.nearWitnessLdu===null)failed++;intersections+=q.intersectingPairs;missing+=q.nearWitnessLdu===null?1:0;maxWitness=Math.max(maxWitness,q.nearWitnessLdu??0);}
     }
     rows.push({phaseDeg:phase,pairSamples:24,failedPairSamples:failed,intersectingPairs:intersections,missingWitnessSamples:missing,maximumNearWitnessLdu:round(maxWitness)});
   }
   const best=rows.slice().sort((a,b)=>a.failedPairSamples-b.failedPairSamples||a.intersectingPairs-b.intersectingPairs||Math.abs(a.phaseDeg)-Math.abs(b.phaseDeg)||a.phaseDeg-b.phaseDeg)[0];
   phaseRows.push({planetId:id,rows,best,passingOffsets:rows.filter(r=>r.failedPairSamples===0).map(r=>r.phaseDeg)});
 }
 // Never alter the original source phasing merely to mask an obstruction.
 const {seats}=R.search().selected.proof,raySet=rays(),rayCore=raySet.filter(v=>Math.hypot(...v)<=5.6+E);
 const pairSummary=Object.fromEntries([...axisPairs,...nonMates].map(pair=>[pair.join('/'),{pair,samples:0,intersectingSamples:0,intersectingTrianglePairs:0,missingWitnessSamples:0,maxWitnessLdu:0,firstIntersectionDeg:null}]));
 const contacts=Object.fromEntries(housing.flatMap(h=>gears.map(g=>[h+'/'+g,{pair:[h,g],samples:0,neutralTrianglePairs:null,intersectingSamples:0,minimumTrianglePairs:Infinity,maximumTrianglePairs:0}])));
 const shaft=Object.fromEntries(seats.map(s=>[s.nativeSign,{nativeSign:s.nativeSign,tipLdu:[s.minTipLdu,s.maxTipLdu],keyOverlapLdu:s.minimumKeyOverlapLdu,rayPoses:0,blockedRayPoses:0,blockedCoreRayPoses:0,minimumBottomGapLdu:Infinity,maximumShallowRayHits:0,shallowHitComponents:{},firstBlocked:null,surfacePoses:0,surfaceContactSamples:0,shaftContactComponents:{},firstSurfaceContact:null}]));
 const samples=[],coupons={};let first=null;
 const shaftRecord=(sign,delta,tip)=>({id:sign===-1?'output-negative':'output-positive',modelId:'3737',position:[0,0,sign*(tip+99.5)],matrix:K.mm(K.spinZ(-sign*delta),sign===-1?[0,1,0,0,0,-1,-1,0,0]:N.parts['3737'].matrix).map(round)});
 function coupon(d,rec){
   const rs=[...rec,...seats.map(s=>shaftRecord(s.nativeSign,d,s.nominalTipLdu))];
   return {relativeRotationDeg:d,records:rs.map(r=>({...r,colour:r.id==='casing'?'72':r.id==='crown'?'71':r.id.startsWith('side-')?'4':r.id.startsWith('planet-')?'14':'0',boundsLdu:S.bounds(ts(r))})),physicalFitCertified:false,diagnosticOnly:true};
 }
 for(const d of angles){
   const a=make(d),blocks=[],pairTests=[...axisPairs,...nonMates];
   for(const pair of pairTests){
     const intended=axisPairs.some(p=>p[0]===pair[0]&&p[1]===pair[1]),q=M.examine(a.idx[pair[0]],a.mesh[pair[1]],{gap:intended?toothGap:0}),s=pairSummary[pair.join('/')];s.samples++;
     if(q.intersectingPairs){s.intersectingSamples++;s.intersectingTrianglePairs+=q.intersectingPairs;s.firstIntersectionDeg??=d;blocks.push({pair,intersectingTrianglePairs:q.intersectingPairs});}
     if(intended){if(q.nearWitnessLdu===null){s.missingWitnessSamples++;blocks.push({pair,missingWitness:true});}else s.maxWitnessLdu=Math.max(s.maxWitnessLdu,round(q.nearWitnessLdu));}
   }
   for(const h of housing)for(const g of gears){const s=contacts[h+'/'+g],q=M.examine(fixedIndex[h],a.mesh[g],{gap:0});s.samples++;if(d===0)s.neutralTrianglePairs=q.intersectingPairs;if(q.intersectingPairs)s.intersectingSamples++;s.minimumTrianglePairs=Math.min(s.minimumTrianglePairs,q.intersectingPairs);s.maximumTrianglePairs=Math.max(s.maximumTrianglePairs,q.intersectingPairs);}
   const all={...fixed,...a.mesh},indices={...fixedIndex,...a.idx};
   // Ray origins rotate WITH each keyed shaft, while the case-local round
   // sockets stay fixed. Filter only triangles whose projected AABB can
   // intersect the <= 6 LDU probe disk; never discard a crossing triangle.
   const nearAxis=Object.entries(all).flatMap(([id,tri])=>tri.filter(t=>{const b=M.triangle(t);return b.min[0]<=6&&b.max[0]>=-6&&b.min[1]<=6&&b.max[1]>=-6;}).map(t=>({id,t})));
   for(const seat of seats){
     const sign=seat.nativeSign,s=shaft[sign],rot=K.spinZ(-sign*d),tip=seat.minTipLdu,blockIds={},coreBlock=0;
     let bottom=-Infinity,shallow=0,coreShallow=0;
     for(const ray of raySet){
       const [x,y]=K.mv(rot,[...ray,0]),core=rayCore.includes(ray);
       for(const {id,t} of nearAxis){const z=crossing(t,x,y);if(z===null)continue;const depth=sign*z;if(depth>tip+E&&depth<=30+E){shallow++;if(core)coreShallow++;blockIds[id]=(blockIds[id]||0)+1;}else if(depth>=0&&depth<=tip+E)bottom=Math.max(bottom,depth);}
     }
     assert(Number.isFinite(bottom));s.rayPoses++;if(shallow){s.blockedRayPoses++;s.firstBlocked??={relativeRotationDeg:d,shallowHits:shallow,components:Object.keys(blockIds).sort()};}if(coreShallow)s.blockedCoreRayPoses++;
     s.minimumBottomGapLdu=Math.min(s.minimumBottomGapLdu,round(tip-bottom));s.maximumShallowRayHits=Math.max(s.maximumShallowRayHits,shallow);
     for(const [id,n] of Object.entries(blockIds))s.shallowHitComponents[id]=(s.shallowHitComponents[id]||0)+n;
     // Actual 10L source shaft surface at both coupled hard-stop depth
     // endpoints. Count source contacts separately; no assumed clearance.
     if(d%policy.shaftSurfaceSamplesStepDeg===0)for(const end of [seat.minTipLdu,seat.maxTipLdu]){
       s.surfacePoses++;const sr=shaftRecord(sign,d,end),mesh=ts(sr),hit={};
       for(const [id,index] of Object.entries(indices)){const q=M.examine(index,mesh,{gap:0});if(q.intersectingPairs){hit[id]=q.intersectingPairs;s.shaftContactComponents[id]=(s.shaftContactComponents[id]||0)+q.intersectingPairs;}}
       if(Object.keys(hit).length){s.surfaceContactSamples++;s.firstSurfaceContact??={relativeRotationDeg:d,tipLdu:end,components:hit};}
     }
   }
   samples.push({relativeRotationDeg:d,failedToothPairCount:blocks.filter(q=>axisPairs.some(p=>p.join('/')===q.pair.join('/'))).length,nonMateIntersectionCount:blocks.filter(q=>nonMates.some(p=>p.join('/')===q.pair.join('/'))).length});
   if(d===0)coupons.neutral=coupon(d,a.rec);
   if(blocks.length&&!first){first={relativeRotationDeg:d,blocks};coupons.firstObstruction=coupon(d,a.rec);}
 }
 const scenarios=[{label:'Straight line',negativeOutputDeg:360,positiveOutputDeg:360},{label:'Unequal wheel rotation',negativeOutputDeg:360,positiveOutputDeg:180},{label:'One output stationary',negativeOutputDeg:180,positiveOutputDeg:0},{label:'Opposite output rotation',negativeOutputDeg:180,positiveOutputDeg:-180},{label:'Reverse unequal rotation',negativeOutputDeg:-360,positiveOutputDeg:-180}].map(({label,...q})=>({label,...K.solve(q)}));
 return {schema:'technic-internal-differential-motion-evidence-v1',sourceProfile:P.schema,parts:Object.fromEntries(Object.entries(parts).map(([id,{mesh,...p}])=>[id,p])),policy,scenarios,phaseSearch:{planetCount:3,offsetChoicesPerPlanet:phases.length,totalPairSamples:3*phases.length*12*2,fullCoarsePassingPlanets:phaseRows.filter(r=>r.passingOffsets.length).length,rows:phaseRows},
  fullCycle:{poses:angles.length,gearPairSamples:angles.length*10,intendedPairSamples:angles.length*6,nonMatePairSamples:angles.length*4,failedToothPoses:samples.filter(s=>s.failedToothPairCount>0).length,failedNonMatePoses:samples.filter(s=>s.nonMateIntersectionCount>0).length,firstObstruction:first,pairs:Object.values(pairSummary),samples},
  housingSurfaceObservations:Object.values(contacts),shaftRayCount:raySet.length,shaftCoreRayCount:rayCore.length,shaftEvidence:Object.values(shaft),coupons,
  sourceInternalMotionAccepted:false,continuousMeshAccepted:false,differentialDriveVerified:false,physicalFitCertified:false,
  scope:'Ideal equal-bevel differential kinematics, finite source triangle intersections and proximity witnesses, rotating near-edge and core output-key rays, actual source shaft contacts at sampled axial endpoints. Housing and keyed interfaces can have intended surface contact or faceted CAD overlap. No inference of physical jamming or clearance, torque, continuous conjugacy, manufacturing tolerance or vehicle/assembly acceptance.'};
}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);
 if(mode==='--verify'){assert.deepEqual(p,require('../car-differential-internal-motion-profile'));console.log('Verified '+p.phaseSearch.totalPairSamples+' phase pair samples, '+p.fullCycle.gearPairSamples+' full-cycle gear pair samples, rotating shafts and neutral/obstructed source poses. Internal and physical acceptance withheld.');}
 else {fs.writeFileSync(mode,'/* Generated finite source motion evidence; scripts/cad-differential-internal-motion.cjs. */\n(function(root,factory){const p=factory();if(typeof module===\'object\'&&module.exports)module.exports=p;else root.TechnicDifferentialInternalMotionProfile=p;})(typeof globalThis!==\'undefined\'?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify({phase:p.phaseSearch.rows.map(r=>[r.planetId,r.best,r.passingOffsets]),cycle:{poses:p.fullCycle.poses,failedTooth:p.fullCycle.failedToothPoses,failedNonMate:p.fullCycle.failedNonMatePoses,first:p.fullCycle.firstObstruction},shaft:p.shaftEvidence},null,2));}
}
module.exports={generate};
