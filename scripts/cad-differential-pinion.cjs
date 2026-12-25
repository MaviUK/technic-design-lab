// Original finite-pose source study of a 12T double bevel and 28T crown.
// CC BY 4.0 source parts, no CAD source geometry embedded in the profile.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),L=require('../ldraw-preview'),Source=require('./cad-differential-source.cjs'),
 M=require('./cad-bevel-mesh.cjs'),Profile=require('../car-differential-source-profile'),Retention=require('../car-differential-axial-search'),Native=require('../cad-native-parts');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),round=x=>Math.round(x*1e6)/1e6||0,rad=d=>d*Math.PI/180,
 I=[1,0,0,0,1,0,0,0,1],policy={stationsXLdu:[39,40,41,42,43,44,45,46],facesZLdu:[0,40],phasesDeg:[0,5,10,12.5,15,17.5,20,25],samplesPerPitch:6,
 proximityWitnessLdu:1.5,refineCaseStepLdu:.25,refinePinionShiftsLdu:[-.25,0,.25],refinementSamplesPerPitch:12};
function part(folder,id){
 const b=Source.bundle(folder,id),g=L.parse(b),record={modelId:id,position:[0,0,0],matrix:I};
 return {triangles:Source.triangles(g,record),rootSha256:hash(b.files[b.root]),bundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),triangleCount:g.faces.length/12};
}
function pinionMatrix(phaseDeg){const c=Math.cos(rad(phaseDeg)),s=Math.sin(rad(phaseDeg));return [0,0,1,s,c,0,-c,s,0];}
function crownMatrix(r){const c=Math.cos(rad(r)),s=Math.sin(rad(r));return [c,-s,0,s,c,0,0,0,1];}
const transform=(mesh,m,p)=>mesh.map(t=>t.map(v=>[0,1,2].map((i)=>p[i]+m[i*3]*v[0]+m[i*3+1]*v[1]+m[i*3+2]*v[2])));
function relativePinion(mesh,x,z,h,ringDeg,phaseDeg){
 const pinion=transform(mesh,pinionMatrix(phaseDeg),[x,0,z]),rc=Math.cos(rad(ringDeg)),rs=Math.sin(rad(ringDeg));
 return pinion.map(t=>t.map(([a,b,c])=>[rc*a+rs*b,-rs*a+rc*b,c-20-h]));
}
function summarise(poses){
 const crossPoses=poses.filter(p=>p.intersectingPairs>0).length,noWitnessPoses=poses.filter(p=>p.nearWitnessLdu===null).length,near=poses.map(p=>p.nearWitnessLdu).filter(n=>n!==null);
 return {poses:poses.length,crossPoses,noWitnessPoses,failedPoses:crossPoses+noWitnessPoses,intersectionPairs:poses.reduce((s,p)=>s+p.intersectingPairs,0),maximumNearWitnessLdu:near.length?round(Math.max(...near)):null,sampledPolicyPassed:crossPoses===0&&noWitnessPoses===0};
}
function generate(folder){
 const r=part(folder,'65413'),g=part(folder,'32270');
 for(const k of ['rootSha256','bundleSha256']){assert.equal(r[k],Profile.parts['65413'][k]);assert.equal(g[k],Native.parts['32270'][k==='rootSha256'?'sourceRootSha256':'sourceBundleSha256']);}
 const index=M.index(r.triangles),selected=Retention.search().selected.proof,[lo,hi]=selected.caseShiftRangeLdu,nominal=selected.nominalCaseOffsetLdu,caseOffsets=[lo,nominal,hi];
 const sample=({xLdu,zLdu,phaseDeg},h,shift=0,steps=policy.samplesPerPitch,fullTurn=false)=>{
   const ratio=zLdu===0?-28/12:28/12,poses=[];
   for(let k=0;k<(fullTurn?28:1)*steps;k++){
    const ringDeg=k*360/(28*steps),pinionDeg=phaseDeg+ratio*ringDeg,m=M.examine(index,relativePinion(g.triangles,xLdu+shift,zLdu,h,ringDeg,pinionDeg),{gap:policy.proximityWitnessLdu});
    poses.push({ringDeg:round(ringDeg),pinionDeg:round(pinionDeg),intersectingPairs:m.intersectingPairs,nearWitnessLdu:m.nearWitnessLdu===null?null:round(m.nearWitnessLdu)});
   }return {caseOffsetLdu:h,pinionShiftLdu:shift,...summarise(poses),details:poses};
 };
 const by=(a,b)=>a.failedPoses-b.failedPoses||a.crossPoses-b.crossPoses||a.intersectionPairs-b.intersectionPairs||(a.maximumNearWitnessLdu??Infinity)-(b.maximumNearWitnessLdu??Infinity);
 const rows=[];
 for(const zLdu of policy.facesZLdu)for(const xLdu of policy.stationsXLdu)for(const phaseDeg of policy.phasesDeg){
   const q={xLdu,zLdu,phaseDeg},states=caseOffsets.map(h=>sample(q,h)),full=summarise(states.flatMap(s=>s.details));
   rows.push({...q,ratio:zLdu===0?-28/12:28/12,states:states.map(({details,...s})=>s),full});
 }
 const fullPasses=rows.filter(q=>q.full.sampledPolicyPassed).length,neutralPasses=rows.filter(q=>q.states[1].sampledPolicyPassed),bestNeutral=rows.slice().sort((a,b)=>by(a.states[1],b.states[1])||by(a.full,b.full))[0],
   bestFull=rows.slice().sort((a,b)=>by(a.full,b.full)||by(a.states[1],b.states[1]))[0],refinement=[];
 for(let h=lo;h<=hi+1e-8;h+=policy.refineCaseStepLdu){
   const states=policy.refinePinionShiftsLdu.map(d=>sample(bestNeutral,round(h),d,policy.refinementSamplesPerPitch));
   refinement.push({caseOffsetLdu:round(h),states:states.map(({details,...s})=>s),allThreePass:states.every(s=>s.sampledPolicyPassed)});
 }
 const wholeTurn=sample(bestNeutral,nominal,0,policy.samplesPerPitch,true),{details,...wholeTurnSummary}=wholeTurn;
 const crownPose={id:'crown',modelId:'65413',colour:'4',position:[0,0,20+nominal],matrix:I},pinionPose={id:'pinion',modelId:'32270',colour:'7',position:[bestNeutral.xLdu,0,bestNeutral.zLdu],matrix:pinionMatrix(bestNeutral.phaseDeg).map(round)};
 const coupon=[{...crownPose,boundsLdu:Source.bounds(transform(r.triangles,crownPose.matrix,crownPose.position))},{...pinionPose,boundsLdu:Source.bounds(transform(g.triangles,pinionPose.matrix,pinionPose.position))}];
 const partInfo=({triangles,...x})=>x;
 return {schema:'technic-differential-pinion-source-study-v1',release:'2026-11',parts:{'65413':partInfo(r),'32270':partInfo(g)},credits:'Philippe Hurbain (65413) and Marc Klein (32270), official LDraw parts, CC BY 4.0; original contributor headers retained.',
   policy,caseOffsetsLdu:caseOffsets,caseRangeFromRetainedOutputLdu:[lo,hi],candidateCount:rows.length,initialPoseCount:rows.length*caseOffsets.length*policy.samplesPerPitch,neutralPassingCandidates:neutralPasses.length,fullSamplePassingCandidates:fullPasses,
   rows,bestNeutral,bestFull,refinement,wholeTurn:{...wholeTurnSummary,firstFailed:details.find(p=>p.intersectingPairs>0||p.nearWitnessLdu===null)??null},
   coupon,fullContinuousMeshAccepted:false,completeAxialRangeAccepted:false,pinionInstalled:false,physicalFitCertified:false,
   scope:'Bounded finite source-surface intersection and vertex-to-triangle proximity witnesses; all rejected placements are research only. Neither no intersection nor proximity proves contact, closed-solid clearance, engagement under torque, backlash, tolerance, retention, unsupported assembly fit or physical buildability.'};
}
if(require.main===module){
 const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);
 if(mode==='--verify'){assert.deepEqual(p,require('../car-differential-pinion-profile'));console.log('Verified '+p.candidateCount+' bounded source pinion setups, '+p.initialPoseCount+' initial finite poses and exact diagnostic bounds; '+p.fullSamplePassingCandidates+' complete sampled cases.');}
 else{fs.writeFileSync(mode,'/* Generated finite source-pinion evidence; see scripts/cad-differential-pinion.cjs. */\n(function(root,factory){const p=factory();if(typeof module===\'object\'&&module.exports)module.exports=p;else root.TechnicDifferentialPinionProfile=p;})(typeof globalThis!==\'undefined\'?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify({candidateCount:p.candidateCount,neutral:p.neutralPassingCandidates,full:p.fullSamplePassingCandidates,bestNeutral:p.bestNeutral,bestFull:p.bestFull,wholeTurn:p.wholeTurn,refinement:p.refinement.map(s=>[s.caseOffsetLdu,s.allThreePass])},null,2));}
}
module.exports={generate,pinionMatrix,crownMatrix,relativePinion,summarise,policy};
