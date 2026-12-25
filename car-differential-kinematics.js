/* Ideal open differential kinematics in the native source frame.
 * Equal internal 12T bevel gears; 28T crown and perpendicular 12T input.
 * This is a motion hypothesis, not a collision or torque proof. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile);
 if(local)module.exports=api;else root.TechnicDifferentialKinematics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P){
 'use strict';
 const schema='technic-ideal-differential-kinematics-v1',round=n=>Math.round(n*1e6)/1e6||0,
  spinZ=d=>{if(!Number.isFinite(d)||Math.abs(d)>100000)throw Error('Invalid bounded rotation');const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [c,-s,0,s,c,0,0,0,1];},
  mm=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>[0,1,2].reduce((n,k)=>n+a[i*3+k]*b[k*3+j],0))),
  mv=(a,b)=>[0,1,2].map(i=>a.slice(i*3,i*3+3).reduce((n,v,k)=>n+v*b[k],0)),
  planetIds=['planet-a','planet-b','planet-c'];
 function solve({negativeOutputDeg=0,positiveOutputDeg=0}={}){
   if(![negativeOutputDeg,positiveOutputDeg].every(n=>Number.isFinite(n)&&Math.abs(n)<=10000))throw Error('Invalid bounded differential output rotation');
   // Both outputs use the SAME signed world/native Z axis. Positive-side
   // bevel local Z is reversed, so both bevels rotate +delta in their own
   // local frames; all three inward-facing planets rotate -delta.
   const caseDeg=(negativeOutputDeg+positiveOutputDeg)/2||0,deltaDeg=(negativeOutputDeg-positiveOutputDeg)/2||0;
   return {schema,negativeOutputDeg:negativeOutputDeg||0,positiveOutputDeg:positiveOutputDeg||0,caseDeg,deltaDeg,
     negativeRelativeDeg:deltaDeg,positiveRelativeDeg:-deltaDeg||0,sideLocalDeg:deltaDeg,planetLocalDeg:-deltaDeg||0,
     pinionRelativeToStartDeg:-28/12*caseDeg||0,pinionNativePhaseDeg:15-28/12*caseDeg,
     physicalFitCertified:false,internalMeshAccepted:false};
 }
 function records(motion,{caseLocal=true,caseOffsetLdu=0,planetPhaseOffsetsDeg=[0,0,0]}={}){
   if(!Number.isFinite(caseOffsetLdu)||Math.abs(caseOffsetLdu)>10||!Array.isArray(planetPhaseOffsetsDeg)||planetPhaseOffsetsDeg.length!==3||!planetPhaseOffsetsDeg.every(v=>Number.isFinite(v)&&Math.abs(v)<=15))throw Error('Invalid bounded source motion pose');
   const q=solve(motion),r=spinZ(caseLocal?0:q.caseDeg);
   return P.records.map(s=>{
     const idx=planetIds.indexOf(s.id),local=s.id.startsWith('side-')?q.sideLocalDeg:idx>=0?q.planetLocalDeg+planetPhaseOffsetsDeg[idx]:0,
       matrix=mm(r,mm(s.matrix,spinZ(local))).map(round),position=mv(r,s.position).map((v,i)=>round(v+(i===2?caseOffsetLdu:0)));
     return {id:s.id,modelId:s.modelId,position,matrix};
   });
 }
 return Object.freeze({schema,solve,records,spinZ,mm,mv,planetIds,round});
});
