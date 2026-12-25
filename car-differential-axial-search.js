/* Original joint axial-retention search. Distances in native LDU. The
 * source-sampled blind stops/key seat are not measured mould tolerances.
 * The feasible set is a convex polytope in two output shifts and case shift,
 * and all linear extrema occur at its eight vertices when the shaft box
 * is wholly feasible. No static sampling of arbitrary time points. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile);
 if(local)module.exports=api;else root.TechnicDifferentialAxialSearch=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P){
 'use strict';
 const E=1e-7,round=n=>Math.round(n*1e6)/1e6||0;
 const policy=Object.freeze({minimumSampledBottomGapLdu:.5,minimumKeyOverlapLdu:4,minimumCavityFreedomLdu:.5,minimumFixedGapLdu:.5,
   fixedGapOptionsLdu:Object.freeze([.5,1,1.5]),caseGapOptionsLdu:Object.freeze([-.5,0,.5,1,1.5,2])});
 const key=(q,t)=>Math.max(0,Math.min(q.keyEntryLdu-q.keyNominalInnerLdu,q.keyEntryLdu-t));
 function evaluate({negative,positive},custom=policy){
   const entries=[negative,positive],names=['negative','positive'],signs=[-1,1];
   if(entries.some(x=>!x||!['tipLdu','inwardLdu','outwardLdu','caseGapLdu'].every(k=>Number.isFinite(x[k]))||x.inwardLdu<0||x.outwardLdu<0)||!['minimumSampledBottomGapLdu','minimumKeyOverlapLdu','minimumCavityFreedomLdu','minimumFixedGapLdu'].every(k=>Number.isFinite(custom[k])&&custom[k]>=0))throw Error('Invalid axial range inputs.');
   const minCavity=negative.caseGapLdu+positive.caseGapLdu-negative.inwardLdu-positive.inwardLdu,
     nominalCase=(positive.caseGapLdu-negative.caseGapLdu)/2,minFixed=Math.min(...entries.flatMap(x=>[x.inwardLdu,x.outwardLdu]));
   // Prove nonempty case interval for EVERY shaft coordinate before using
   // the eight vertices. If it fails the full rectangle cannot be certified.
   if(minCavity<custom.minimumCavityFreedomLdu-E||minFixed<custom.minimumFixedGapLdu-E)return {ok:false,reason:'Insufficient cavity freedom or fixed shaft clearance',minimumCavityFreedomLdu:round(minCavity),physicalFitCertified:false};
   const vertices=[];
   for(const n of [-negative.inwardLdu,negative.outwardLdu])for(const p of [-positive.inwardLdu,positive.outwardLdu]){
     const lo=-negative.caseGapLdu-n,hi=positive.caseGapLdu+p;
     if(lo>hi+E)return {ok:false,reason:'Coupled shaft extremes bind the differential cage',physicalFitCertified:false};
     for(const h of [lo,hi])vertices.push({negativeShaftShiftLdu:round(n),positiveShaftShiftLdu:round(p),caseShiftLdu:round(h),
       negativeTipLdu:round(negative.tipLdu+n+h),positiveTipLdu:round(positive.tipLdu+p-h)});
   }
   const seats=entries.map((x,i)=>{
     const q=P.outputSockets.find(p=>p.nativeSign===signs[i]),t=vertices.map(v=>v[names[i]+'TipLdu']),lo=Math.min(...t),hi=Math.max(...t),bottom=lo-q.sampledBlindStopLdu,overlap=key(q,hi);
     return {nativeSign:signs[i],minTipLdu:round(lo),maxTipLdu:round(hi),minimumSampledBottomGapLdu:round(bottom),minimumKeyOverlapLdu:round(overlap),
       nominalTipLdu:round(x.tipLdu-signs[i]*nominalCase),nominalFaceGapLdu:round(x.caseGapLdu-signs[i]*nominalCase),
       passesPolicy:bottom>=custom.minimumSampledBottomGapLdu-E&&overlap>=custom.minimumKeyOverlapLdu-E};
   });
   const caseRange=vertices.map(v=>v.caseShiftLdu),margin=Math.min(minCavity,minFixed,...seats.map(x=>x.minimumSampledBottomGapLdu),...seats.map(x=>x.minimumKeyOverlapLdu-custom.minimumKeyOverlapLdu+custom.minimumSampledBottomGapLdu));
   return {ok:seats.every(x=>x.passesPolicy),reason:seats.every(x=>x.passesPolicy)?null:'Sampled key depth or blind-stop margin fails',nominalCaseOffsetLdu:round(nominalCase),minimumCavityFreedomLdu:round(minCavity),minimumFixedGapLdu:round(minFixed),
     caseShiftRangeLdu:[Math.min(...caseRange),Math.max(...caseRange)],seats,vertices,marginLdu:round(margin),
     minimumKeyOverlapLdu:Math.min(...seats.map(x=>x.minimumKeyOverlapLdu)),sumKeyOverlapLdu:round(seats.reduce((s,x)=>s+x.minimumKeyOverlapLdu,0)),
     fullShaftRectangleFeasible:true,coupledLinearExtrema:true,physicalFitCertified:false};
 }
 function search({negativeTipLdu=10.5,positiveTipLdu=10.5}={}){
   const candidates=[];let tested=0,feasible=0;
   const f=policy.fixedGapOptionsLdu,g=policy.caseGapOptionsLdu;
   for(const nIn of f)for(const nOut of f)for(const pIn of f)for(const pOut of f)for(const nG of g)for(const pG of g){
     const inputs={negative:{tipLdu:negativeTipLdu,inwardLdu:nIn,outwardLdu:nOut,caseGapLdu:nG},positive:{tipLdu:positiveTipLdu,inwardLdu:pIn,outwardLdu:pOut,caseGapLdu:pG}};
     const proof=evaluate(inputs);tested++;
     if(proof.ok){feasible++;candidates.push({inputs,proof});}
   }
   candidates.sort((a,b)=>b.proof.marginLdu-a.proof.marginLdu||b.proof.minimumKeyOverlapLdu-a.proof.minimumKeyOverlapLdu||b.proof.sumKeyOverlapLdu-a.proof.sumKeyOverlapLdu||b.proof.minimumCavityFreedomLdu-a.proof.minimumCavityFreedomLdu||Math.abs(a.proof.nominalCaseOffsetLdu)-Math.abs(b.proof.nominalCaseOffsetLdu));
   return {schema:'technic-differential-axial-search-v1',tested,feasible,candidates,selected:candidates[0]??null,physicalFitCertified:false,scope:'Entire coupled nominal hard-stop polytope; sampled source key corridor, no full moulded profile, fit, torque, loaded running clearance or physical certification.'};
 }
 return Object.freeze({policy,evaluate,search});
});
