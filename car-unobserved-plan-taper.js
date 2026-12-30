/* Research-only estimate for side-only designs. No inferred image, calibration,
 * shape-recognition or physical certification. It only removes an explicitly
 * assumed end-corner envelope outside the longitudinal tyre reservations. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-vehicle-target'):root.TechnicVehicleTarget);if(local)module.exports=api;else root.TechnicUnobservedPlanTaper=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Target){'use strict';
const schema='technic-unobserved-end-taper-prior-v1',endFraction=.16,clearance=.5,round=n=>Math.round(n*100)/100,smooth=t=>t*t*(3-2*t),copy=x=>Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,copy(v)])):x,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function derive(plan,sideBasis='uploaded-photo'){
 const d=plan?.dimensions,w=plan?.wheelProposal,s=plan?.target?.stations,L=d?.lengthStuds,W=d?.overallWidthStuds,ax=d?.axlesStuds;
 if(sideBasis!=='uploaded-photo'||plan?.schema!=='technic-car-scale-plan-v1'||!plan.source||plan.source.topView||plan.source.frontView||plan.target?.depthPrior||!Number.isInteger(L)||L<18||L>100||!Number.isFinite(W)||W<7||W>52||!Array.isArray(ax)||ax.length!==2||!ax.every(Number.isFinite)||ax[0]>=ax[1]||!Number.isFinite(w?.radiusStuds)||w.radiusStuds<=0||!Array.isArray(s)||s.length!==L+1||s.some((q,i)=>q.x!==i||q.planWidth!==W||!Number.isFinite(q.top)||!Number.isFinite(q.bottom)))throw Error('Use an original side-only constant-width scale plan; actual end or overhead evidence takes precedence.');
 const left=Math.max(0,Math.min(L,ax[0]-w.radiusStuds-clearance)),right=Math.max(0,Math.min(L,ax[1]+w.radiusStuds+clearance));
 if(left>right)throw Error('Invalid protected tyre footprint.');
 const revised=copy(plan),stations=revised.target.stations;
 for(const q of stations){
   const t=q.x<left&&left>0?(left-q.x)/left:q.x>right&&right<L?(q.x-right)/(L-right):0;
   q.planWidth=round(W*(1-endFraction*smooth(t)));
 }
 // Never narrow a station adjacent to the longitudinal protected tyre region:
 // interpolation must preserve the entire tyre envelope, not only stations.
 const lo=Math.floor(left),hi=Math.ceil(right);
 for(const q of stations)if(q.x>=lo&&q.x<=hi)q.planWidth=W;
 const changed=stations.filter((q,i)=>q.planWidth!==s[i].planWidth).length;
 const prior={schema,method:'bounded symmetric 16% end-edge taper outside tyre-footprint stations',endFraction,tyreLongitudinalClearanceStuds:clearance,protectedStations:[lo,hi],changedStations:changed,overheadBasis:'assumed-end-taper-prior',sourceWidthMeasured:plan.scale?.actualWidthMm!==null&&Number.isFinite(plan.scale?.actualWidthMm),actualOverheadObserved:false,actualEndObserved:false,cameraCalibrated:false,physicalFitCertified:false,heldOutUsedForSelection:false};
 revised.target.topWidthMethod='unobserved end taper assumption; no overhead measurement';
 revised.target.depthPrior=prior;revised.warnings=[...(revised.warnings??[]),'End-corner width tapers only as an explicit design prior. Supply an actual overhead image to replace this assumption.'];
 return {schema,plan:revised,prior,physicalFitCertified:false,heldOutUsedForSelection:false};
}
function targets(plan,sideBasis='uploaded-photo'){
 const alt=derive(plan,sideBasis),original=Target.reconstruct(plan,{sideBasis}),candidate=Target.reconstruct(alt.plan,{sideBasis});
 if(original.evidence.overhead.constrained||candidate.evidence.overhead.constrained||original.evidence.end.constrained||candidate.evidence.end.constrained||!same(original.dimensions,candidate.dimensions)||!same(original.grid.n,candidate.grid.n)||candidate.grid.cells.some((v,i)=>v&&!original.grid.cells[i])||!same(original.summary.closure.side,candidate.summary.closure.side)||candidate.summary.emptyLongitudinalSections!==original.summary.emptyLongitudinalSections)throw Error('Unobserved taper must be a conservative subset that preserves the actual side projection and shared dimensions.');
 candidate.evidence.overhead={basis:'assumed-end-taper-prior',constrained:false};
 candidate.summary.evidence=candidate.evidence;
 candidate.summary.warnings=[...candidate.summary.warnings,'The end taper is an unobserved design prior, not an extracted overhead silhouette.'];
 return {...alt,original,candidate};
}
return Object.freeze({schema,endFraction,clearance,derive,targets});
});