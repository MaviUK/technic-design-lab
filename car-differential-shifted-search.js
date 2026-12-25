/* Co-design a translated retained output stack and a finite source mesh
 * window. Translation changes absolute shaft tips/collars and casing, not
 * the analytically proven relative key depths. No pinion is installed. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-differential-axial-search'):root.TechnicDifferentialAxialSearch,local?require('./car-differential-offset-profile'):root.TechnicDifferentialOffsetProfile);
 if(local)module.exports=api;else root.TechnicDifferentialShiftedSearch=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(R,P){
 'use strict';
 const schema='technic-differential-shifted-retention-search-v1',policy=Object.freeze({translationsLdu:[0,.5,1,1.5,2,2.5,3],pinionCentreOptionsXLdu:[40.5,41,41.5],pinionFloatEachWayLdu:.5,sourceGridStepLdu:.25,phaseDeg:15}),round=n=>Math.round(n*1e6)/1e6||0;
 function translate(input,delta){
   if(!Number.isFinite(delta)||Math.abs(delta*2-Math.round(delta*2))>1e-7)throw Error('Choose a half-LDU shaft and case translation.');
   return Object.fromEntries([['negative',-1],['positive',1]].map(([name,sign])=>[name,{...input[name],tipLdu:round(input[name].tipLdu+sign*delta),caseGapLdu:round(input[name].caseGapLdu+sign*delta)}]));
 }
 function meshWindow(proof,pinionCentre,profile=P){
   if(!proof?.ok||!policy.pinionCentreOptionsXLdu.includes(pinionCentre))return {ok:false,reason:'Invalid retained output or pinion centre.'};
   const [lo,hi]=proof.caseShiftRangeLdu,xlo=pinionCentre-policy.pinionFloatEachWayLdu,xhi=pinionCentre+policy.pinionFloatEachWayLdu,step=policy.sourceGridStepLdu,
     hs=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>round(lo+i*step)),xs=Array.from({length:Math.round((xhi-xlo)/step)+1},(_,i)=>round(xlo+i*step));
   if(profile?.schema!=='technic-differential-offset-window-source-v1'||profile.policy?.phaseDeg!==policy.phaseDeg||profile.policy.pitchSamples!==12||profile.policy.nearWitnessLdu!==1.5||!Array.isArray(profile.cells))return {ok:false,reason:'Invalid source offset profile.'};
   const index=new Map(profile.cells.map(q=>[q.h+':'+q.x,q]));if(index.size!==profile.cells.length)return {ok:false,reason:'Duplicate source offset cell.'};
   const good=q=>q?.sampledPolicyPassed===true&&q.poses===profile.policy.pitchSamples&&q.failedPoses===0&&q.crossPoses===0&&q.noWitnessPoses===0&&q.intersectionPairs===0&&Number.isFinite(q.maximumNearWitnessLdu)&&q.maximumNearWitnessLdu<=profile.policy.nearWitnessLdu+1e-6;
   const cells=hs.flatMap(h=>xs.map(x=>({h,x,evidence:index.get(h+':'+x)??null}))),failed=cells.filter(q=>!good(q.evidence));
   return {ok:failed.length===0,caseRangeLdu:[lo,hi],pinionXRangeLdu:[xlo,xhi],phaseDeg:policy.phaseDeg,cellCount:cells.length,
     finitePoseCount:cells.reduce((n,q)=>n+(q.evidence?.poses??0),0),failedCellCount:failed.length,missingCellCount:cells.filter(q=>!q.evidence).length,
     maximumNearWitnessLdu:failed.length?null:round(Math.max(...cells.map(q=>q.evidence.maximumNearWitnessLdu))),sourceGridStepLdu:step,fullContinuousMeshAccepted:false,physicalFitCertified:false};
 }
 function search(profile=P){
   const base=R.search(),candidates=[];let tested=0,axialPassed=0;
   for(const [baseIndex,q] of base.candidates.entries())for(const delta of policy.translationsLdu){
     const inputs=translate(q.inputs,delta),proof=R.evaluate(inputs);if(proof.ok)axialPassed++;
     for(const x of policy.pinionCentreOptionsXLdu){tested++;const mesh=meshWindow(proof,x,profile);if(proof.ok&&mesh.ok)candidates.push({baseIndex,translationLdu:delta,pinionCentreXLdu:x,inputs,proof,mesh});}
   }
   candidates.sort((a,b)=>b.proof.marginLdu-a.proof.marginLdu||b.proof.minimumKeyOverlapLdu-a.proof.minimumKeyOverlapLdu||b.proof.sumKeyOverlapLdu-a.proof.sumKeyOverlapLdu||a.mesh.maximumNearWitnessLdu-b.mesh.maximumNearWitnessLdu||a.translationLdu-b.translationLdu||a.pinionCentreXLdu-b.pinionCentreXLdu);
   const selected=candidates[0]??null,cycle=profile.cycle;
   let cycleEvidence=null;
   if(selected&&cycle&&cycle.baseIndex===selected.baseIndex&&cycle.translationLdu===selected.translationLdu&&cycle.pinionCentreXLdu===selected.pinionCentreXLdu){
     const [lo,hi]=selected.proof.caseShiftRangeLdu,[xl,xh]=selected.mesh.pinionXRangeLdu,expected=[[lo,xl],[lo,xh],[hi,xl],[hi,xh],[selected.proof.nominalCaseOffsetLdu,selected.pinionCentreXLdu]],poseCount=28*profile.policy.combinedCycleCrownRevolutions*profile.policy.cycleSamplesPerPitch;
     const valid=profile.policy.combinedCycleCrownRevolutions===3&&profile.policy.cycleSamplesPerPitch===8&&cycle.crownRevolutions===3&&cycle.pinionRevolutions===7&&cycle.cases?.length===5&&cycle.poseCount===5*poseCount&&cycle.cases.every((c,i)=>c.h===expected[i][0]&&c.x===expected[i][1]&&c.poses===poseCount&&c.sampledPolicyPassed===true&&c.failedPoses===0&&c.crossPoses===0&&c.noWitnessPoses===0&&c.intersectionPairs===0&&Number.isFinite(c.maximumNearWitnessLdu)&&c.maximumNearWitnessLdu<=profile.policy.nearWitnessLdu+1e-6);
     cycleEvidence={...cycle,passed:valid&&cycle.passed===true,fullContinuousMeshAccepted:false,physicalFitCertified:false};
   }
   return {schema,policy,tested,axialPassed,feasible:candidates.length,candidates,selected,cycleEvidence,physicalFitCertified:false,scope:'Exact translated shaft/case axial hard-stop vertices coupled to a bounded finite source gear grid. No supported or continuous source mesh, torque or physical acceptance.'};
 }
 return Object.freeze({schema,policy,translate,meshWindow,search});
});
