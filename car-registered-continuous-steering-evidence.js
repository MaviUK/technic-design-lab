/* Independent browser-side structural checks for a selected registered
 * neutral-rear steering diagnostic. Not an external CAD or fit certificate. */
(function(root,f){const p=f();if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicRegisteredContinuousSteeringEvidence=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const schema='technic-registered-continuous-steering-research-v1',jobSchema='technic-registered-continuous-steering-job-v1',flags=['sourceContinuousMotionAccepted','sourceRunningFitCertified','physicalFitCertified','solidNoncontainmentCertified','independentCADAccepted','vehicleInstalled','ordinaryAssemblyAccepted','workingDriveAccepted','fullVehicleAccepted'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),int=n=>Number.isSafeInteger(n)&&n>=0,finite=n=>typeof n==='number'&&Number.isFinite(n);
function identity(a){
 if(a?.sourceFiniteFrontClear!==true||a.sourcePoseCount!==15||a.distinctPoseCount!==15||!int(a.sourceRecords)||a.sourceRecords<1||a.sourceRecords>300||!int(a.nominalMates)||!Array.isArray(a.angles)||a.angles.length!==5||!a.angles.every(finite)||a.angles[0]>=-8||a.angles[1]!==-8||a.angles[2]!==0||a.angles[3]!==8||a.angles[4]<=8||a.angles[0]<-30||a.angles[4]>30)throw Error('Fifteen distinct finite source configurations required.');
 const fields={sourceRecords:a.sourceRecords,nominalMates:a.nominalMates,angles:[a.angles[0],a.angles[4]],frontRecordKey:a.frontRecordKey,parentRecordKey:a.parentRecordKey,nominalMateKey:a.nominalMateKey};
 ids(fields);return fields;
}
function ids(e){const parse=s=>{if(typeof s!=='string'||s.length>500000)throw Error('Invalid source evidence identity.');const a=JSON.parse(s);if(!Array.isArray(a))throw Error('Invalid source identity records.');return a;},front=parse(e.frontRecordKey),parent=parse(e.parentRecordKey),mates=parse(e.nominalMateKey),set=new Set();
 for(const r of parent.concat(front)){if(!Array.isArray(r)||r.length!==5||typeof r[0]!=='string'||!r[0]||set.has(r[0])||typeof r[1]!=='string'||!Array.isArray(r[3])||r[3].length!==3||!r[3].every(finite)||!Array.isArray(r[4])||r[4].length!==9||!r[4].every(finite))throw Error('Invalid exact source identity record.');set.add(r[0]);}
 if(!front.length||!parent.length||set.size!==e.sourceRecords||mates.length!==e.nominalMates||mates.some(m=>!set.has(m?.host)||!set.has(m?.shaft)||m.host===m.shaft))throw Error('Source identity counts or mate graph changed.');
 return set;
}
function ready(a){try{identity(a);return true;}catch{return false;}}
function makeJob(job,a){
 if(!job?.target||!job.plan||typeof job.rowId!=='string'||!job.rowId||!Array.isArray(job.shift)||job.shift.length!==3||!job.shift.every(finite)||!int(a?.index)||a.index>3)throw Error('Select a finite screened registered candidate.');
 return {schema:jobSchema,action:'registered-continuous',target:job.target,plan:job.plan,rowId:job.rowId,shift:job.shift.slice(),index:a.index,expected:identity(a)};
}
function validateJob(job){try{const e=job?.expected;return job?.schema===jobSchema&&job.action==='registered-continuous'&&!!job.target&&!!job.plan&&typeof job.rowId==='string'&&!!job.rowId&&Array.isArray(job.shift)&&job.shift.length===3&&job.shift.every(finite)&&int(job.index)&&job.index<=3&&e&&int(e.sourceRecords)&&e.sourceRecords>1&&e.sourceRecords<=300&&int(e.nominalMates)&&Array.isArray(e.angles)&&e.angles.length===2&&e.angles.every(finite)&&e.angles[0]>=-30&&e.angles[0]<-8&&e.angles[1]>8&&e.angles[1]<=30&&ids(e).size===e.sourceRecords;}catch{return false;}}
function matches(job,frozen){try{return validateJob(job)&&same(job.expected,identity(frozen));}catch{return false;}}
function valid(r,job){try{
 if(!validateJob(job)||r?.schema!==schema||r.rowId!==job.rowId||r.index!==job.index||!same(r.shift,job.shift)||!flags.every(k=>r[k]===false)||typeof r.scope!=='string'||r.sourceRecordCount!==job.expected.sourceRecords||!int(r.nominalPartCount)||r.nominalPartCount<1||r.nominalPartCount>300||r.nominalMateCount!==job.expected.nominalMates||!same(r.angles,job.expected.angles)||!['frontRecordKey','parentRecordKey','nominalMateKey'].every(k=>r[k]===job.expected[k]))return false;
 const keys=['nonMatingRelativePairs','strictSourceSurfacePairs','exactSharedInvariantPlanePairs','remainingUnclassifiedPairs','sampledCoplanarFacePatchPairs','exactMatingPairs','sameRigidGroupPairs'];if(!keys.every(k=>int(r[k]))||!r.nonMatingRelativePairs||r.strictSourceSurfacePairs+r.exactSharedInvariantPlanePairs+r.remainingUnclassifiedPairs!==r.nonMatingRelativePairs||r.nonMatingRelativePairs+r.exactMatingPairs+r.sameRigidGroupPairs!==r.sourceRecordCount*(r.sourceRecordCount-1)/2||r.sampledCoplanarFacePatchPairs>r.exactSharedInvariantPlanePairs||!Array.isArray(r.rows)||r.rows.length>r.nonMatingRelativePairs)return false;
 const idSet=ids(job.expected),pairKeys=new Set(),angles=[r.angles[0],-8,0,8,r.angles[1]],dyadic=x=>x&&typeof x.numerator==='string'&&/^-?(0|[1-9][0-9]*)$/.test(x.numerator)&&x.numerator.length<1000&&Number.isSafeInteger(x.powerOfTwo),nonnegative=x=>finite(x)&&x>=0;
 let shared=0,remaining=0,extra=0,patches=0;for(const row of r.rows){
  if(!Array.isArray(row.ids)||row.ids.length!==2||!row.ids.every(id=>idSet.has(id))||row.ids[0]===row.ids[1]||!Array.isArray(row.groups)||row.groups.length!==2||row.groups.some(g=>typeof g!=='string'||!g)||row.groups[0]===row.groups[1]||!dyadic(row.exactGapLdu)||!dyadic(row.planeA)||!dyadic(row.planeB)||!finite(row.approximateGapLdu))return false;
  const key=JSON.stringify(row.ids.slice().sort());if(pairKeys.has(key))return false;pairKeys.add(key);
  const gap=BigInt(row.exactGapLdu.numerator);
  if(row.status==='exact-shared-invariant-plane'){
   shared++;if(gap!==0n||row.exactGapLdu.powerOfTwo!==0||row.approximateGapLdu!==0||!same(row.planeA,row.planeB)||!Array.isArray(row.fragments)||row.fragments.length!==2||!row.fragments.every(f=>['faces','edges','vertices'].every(k=>int(f[k])))||!Array.isArray(row.samples)||row.samples.length!==5||!row.samples.every((s,i)=>s.angle===angles[i]&&typeof s.complete==='boolean'&&int(s.tested)&&int(s.positiveTrianglePairs)&&s.positiveTrianglePairs<=s.tested&&nonnegative(s.maxTriangleOverlapAreaLdu2)&&((s.positiveTrianglePairs===0&&s.maxTriangleOverlapAreaLdu2===0&&s.maxPair===null)||(s.positiveTrianglePairs>0&&s.maxTriangleOverlapAreaLdu2>0&&Array.isArray(s.maxPair)&&s.maxPair.length===2&&s.maxPair.every(int))))||row.sampledCoplanarFacePatch!==row.samples.some(s=>s.positiveTrianglePairs>0))return false;
   if(row.sampledCoplanarFacePatch)patches++;
  }else if(row.status==='strict-invariant-plane'){if(gap<=0n||row.approximateGapLdu<=0)return false;extra++;}
  else if(row.status==='invariant-support-overlap'){if(gap>=0n||row.approximateGapLdu>=0)return false;remaining++;}
  else return false;
 }
 return shared===r.exactSharedInvariantPlanePairs&&remaining===r.remainingUnclassifiedPairs&&patches===r.sampledCoplanarFacePatchPairs&&extra<=r.strictSourceSurfacePairs;
 }catch{return false;}}
return Object.freeze({schema,jobSchema,flags,ready,makeJob,validateJob,matches,valid});
});
