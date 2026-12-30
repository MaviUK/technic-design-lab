/* Nominal body-region bookkeeping only for replaced outboard axle tips.
 * Actual uploaded-view native-triangle scores remain unmodified. A lost
 * body, tyre, rim, interior or retained-part sample is never exempted. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','car-shape-review','car-accuracy','car-exterior-skin'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCarShapeReview,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin]));if(local)module.exports=api;else root.TechnicRetiredWheelTipCoverage=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,Shape,A,Skin){
'use strict';
const E=1e-7,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scope='Nominal target-region samples exclusively occupied by the replaced, protruding original front axle tips beyond unchanged tyre envelopes. Actual whole-design source pixels are never adjusted.',schema='technic-retired-front-shaft-tip-region-v1';
function cells(raw){return raw.flatMap(p=>{const q=C.place(p);return (q.rod?[{box:q.rod.box}]:q.cells).map(c=>({...c,id:p.id,part:p.part}));});}
function covered(c,x,z){return x>=c.box.min[0]&&x<=c.box.max[0]&&z>=c.box.min[2]&&z<=c.box.max[2]&&(!c.radial||Math.abs(c.radial.axis[1])!==1||Math.hypot(x-c.radial.center[0],z-c.radial.center[2])<=c.radial.radius);}
function review(parent,candidate,front){
 try{
 if(!Array.isArray(front)||front.length!==2||parent.mount.groundPlaneStuds!==candidate.mount.groundPlaneStuds||!same(parent.dimensions,candidate.dimensions)||!same(parent.target,candidate.target))return null;
 const oldBy=new Map(parent.placements.map(p=>[p.id,p])),nextBy=new Map(candidate.placements.map(p=>[p.id,p])),axles=front.map(m=>{
  const n=candidate.mount.mounts.find(x=>x.id===m.id),a=oldBy.get(m.axleId),t=oldBy.get(m.tyreId),u=nextBy.get(n?.tyreId),newAxle=nextBy.get(n?.axleId);
  if(!n||newAxle?.part!=='15462'||n.shaftPart!=='15462'||!a||nextBy.has(a.id)||!t||!u||t.part!==u.part||!same(t.position,u.position)||!same(t.axis,u.axis)||!same(t.along,u.along)||!same(m.centre,n.centre))return null;
  const q=C.place(a),tyre=C.place(t);if(!q.rod||q.def.kind!=='axle'||Math.abs(q.rod.axis[2])!==1)return null;
  const sign=Math.sign(m.centre[2]),out=sign>0?Math.max(...tyre.cells.map(c=>c.box.max[2])):Math.min(...tyre.cells.map(c=>c.box.min[2]));
  return {id:a.id,centre:m.centre,sign,tyreOuterZStuds:out};
 });
 if(axles.some(x=>!x)||axles[0].sign!==-axles[1].sign)return null;
 const before=Shape.regionalReview(parent).regions,after=Shape.regionalReview(candidate).regions,failed=before.map((r,i)=>({r,n:after[i],i})).filter(({r,n})=>!Shape.preservesRegions([r],[n]));
 if(!failed.length||failed.some(({r,n})=>r.plane!=='top'||r.targetSamples!==n.targetSamples||r.coveredSamples<=n.coveredSamples||n.protrudingSamples>r.protrudingSamples||r.start!==n.start||r.end!==n.end||r.region!==n.region))return null;
 const a=cells(parent.placements),b=cells(candidate.placements),stations=parent.target.stations,L=parent.dimensions.lengthStuds,z0=Math.floor(Math.min(...a.map(c=>c.box.min[2]))*2),z1=Math.ceil(Math.max(...a.map(c=>c.box.max[2]))*2),samples=[],regionChecks=[];
 for(const {r,n,i} of failed){
  let count=0;
  for(let xi=Math.floor(r.start*2);(xi+.5)/2<r.end;xi++){const x=(xi+.5)/2,lo=Math.floor(x),hi=Math.min(L,lo+1),u=x-lo,width=stations[lo].planWidth+(stations[hi].planWidth-stations[lo].planWidth)*u;
   for(let zi=z0;zi<z1;zi++){const z=(zi+.5)/2;if(Math.abs(z)>width/2||b.some(c=>covered(c,x,z)))continue;const hits=a.filter(c=>covered(c,x,z));if(!hits.length)continue;
    const shaft=axles.find(s=>s.sign===Math.sign(z));if(!shaft||hits.some(c=>c.id!==shaft.id)||shaft.sign*(z-shaft.tyreOuterZStuds)<=E||shaft.sign*(z-shaft.tyreOuterZStuds)>1+E||Math.abs(x-shaft.centre[0])>.5+E)return null;
    count++;samples.push({region:r.region,plane:'top',x,z,retiredAxleId:shaft.id,tyreOuterZStuds:shaft.tyreOuterZStuds});
   }
  }
  if(count!==r.coveredSamples-n.coveredSamples||!Shape.preservesRegions([r],[{...n,coveredSamples:n.coveredSamples+count}]))return null;
  regionChecks.push({region:r.region,beforeCovered:r.coveredSamples,actualCovered:n.coveredSamples,excludedRetiredTipSamples:count,beforeProtruding:r.protrudingSamples,actualProtruding:n.protrudingSamples});
 }
 if(!samples.length||samples.length>8||!samples.every(s=>samples.some(t=>t.region===s.region&&t.x===s.x&&t.z===-s.z&&t.retiredAxleId!==s.retiredAxleId)))return null;
 if(!A.protectExteriorSkin(parent,candidate,Skin))return null;
 return {schema,scope,samples,regionChecks,allOtherRegionalChecksPreserved:true,actualSkinChecksPreserved:true,actualSourceScoresAdjusted:false,physicalFitCertified:false,releaseEligible:false};
 }catch{return null;}
}
return Object.freeze({schema,scope,review});
});
