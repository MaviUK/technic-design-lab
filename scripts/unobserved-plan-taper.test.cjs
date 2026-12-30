'use strict';
const A=require('node:assert/strict'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),P=require('../car-unobserved-plan-taper'),F=require('./original-mesh-vehicle-fixtures');
function widthMetrics(plan,alternative,top){
 const L=plan.dimensions.lengthStuds,W=plan.dimensions.overallWidthStuds,b=top.bounds,score=rows=>{
  let error=0,intersection=0,union=0;
  for(let i=0;i<=L;i++){
   const q=top.columns[Math.min(b.width-1,Math.floor(i/L*b.width))],truth=(q.max-q.min+1)/b.height,pred=rows[i].planWidth/W;
   error+=Math.abs(truth-pred);intersection+=Math.min(truth,pred);union+=Math.max(truth,pred);
  }
  return {meanAbsoluteWidthError:error/(L+1),normalizedWidthEnvelopeOverlap:intersection/union};
 };
 return {baseline:score(plan.target.stations),prior:score(alternative.target.stations)};
}
let before=0,after=0,classes=0,measuredPlan=null;
for(const name of Object.keys(F.config)){
 const mesh=F.mesh(name),side=F.render(mesh,'left',{background:'studio'}),profile=Core.analyse(side,{view:'side'});
 A(profile.wheels,name+' requires reliable automatic wheel estimate for this frozen controlled case');
 const plan=Scale.plan(profile,profile.wheels,{mode:'wheel-81',frontEnd:'left'}),frozen=JSON.stringify(plan);
 // Generate the fixed hypothesis BEFORE rendering the independent overhead.
 const next=P.targets(plan),alt=next.plan,L=plan.dimensions.lengthStuds,W=plan.dimensions.overallWidthStuds;
 A.equal(JSON.stringify(plan),frozen,'original plan changed');
 A.deepEqual(alt.source,plan.source);A.deepEqual(alt.dimensions,plan.dimensions);A.deepEqual(alt.wheelProposal,plan.wheelProposal);A.deepEqual(alt.scale,plan.scale);
 A.equal(alt.target.depthPrior.endFraction,.16);A(alt.target.depthPrior.changedStations>0);
 A(alt.target.stations.every((q,i)=>q.x===i&&q.top===plan.target.stations[i].top&&q.bottom===plan.target.stations[i].bottom&&q.planWidth<=W&&q.planWidth>=W*.84-.011));
 const [a,z]=next.prior.protectedStations;
 A(alt.target.stations.every(q=>q.x<a||q.x>z||q.planWidth===W),'tyre reservation narrowed');
 A.deepEqual(next.original.summary.closure.side,next.candidate.summary.closure.side);
 A.equal(next.candidate.evidence.overhead.basis,'assumed-end-taper-prior');A.equal(next.candidate.evidence.overhead.constrained,false);
 A.equal(next.candidate.summary.closure.overhead,undefined);A.equal(next.candidate.summary.closure.end,undefined);
 A.equal(next.candidate.physicalFitCertified,false);A.equal(next.prior.heldOutUsedForSelection,false);
 const top=Core.analyse(F.render(mesh,'top',{background:'studio'}),{view:'top'}),m=widthMetrics(plan,alt,top);
 A(m.prior.meanAbsoluteWidthError<m.baseline.meanAbsoluteWidthError,name+' width error regressed');
 A(m.prior.normalizedWidthEnvelopeOverlap>m.baseline.normalizedWidthEnvelopeOverlap,name+' width-envelope overlap regressed');
 classes++;before+=m.baseline.meanAbsoluteWidthError;after+=m.prior.meanAbsoluteWidthError;
 console.log('UNOBSERVED_TAPER_ENVELOPE '+JSON.stringify({name,stations:L+1,changed:next.prior.changedStations,...m,sideProjectionUnchanged:true,physicalFitCertified:false}));
 if(name==='estate'){
  measuredPlan=Scale.plan(profile,profile.wheels,{mode:'wheel-81',realLengthMm:Math.round(mesh.config.length*1000),realWidthMm:Math.round(mesh.config.width*1000),frontEnd:'right'});
  const measured=P.derive(measuredPlan);A(measured.prior.sourceWidthMeasured);A.deepEqual(measured.plan.dimensions,measuredPlan.dimensions);A.deepEqual(measured.plan.wheelProposal,measuredPlan.wheelProposal);
  const actualTop=Scale.plan(profile,profile.wheels,{mode:'wheel-81',topView:top});
  A.throws(()=>P.derive(actualTop),/actual end or overhead evidence/);
  A.throws(()=>P.derive(plan,'estimated-reference'),/original side-only/);
  A.throws(()=>P.derive(alt),/original side-only/);
  // An actually rectangular plan is a counterexample, not a reason to
  // silently choose the prior from a side-only photo.
  const rectangle={bounds:{width:100,height:30},columns:Array.from({length:100},()=>({min:0,max:29}))},negativeControl=widthMetrics(plan,alt,rectangle);
  A.equal(negativeControl.baseline.meanAbsoluteWidthError,0);A(negativeControl.prior.meanAbsoluteWidthError>0);
  console.log('UNOBSERVED_TAPER_RECTANGULAR_COUNTEREXAMPLE '+JSON.stringify(negativeControl));
 }
}
A(classes===9&&measuredPlan);
console.log('UNOBSERVED_TAPER_RESEARCH_PASS '+JSON.stringify({classes,meanBaselineWidthError:before/classes,meanPriorWidthError:after/classes,relativeReduction:(before-after)/before,actualOverheadObserved:false,automaticSelection:false,physicalFitCertified:false}));
