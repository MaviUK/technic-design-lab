/* v0.94 — independent bounded iterative search. Never replaces a legacy
 * model or a v0.92 candidate in-place. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-coordinated-body'):root.TechnicCoordinatedBody,local?require('./car-visual-feedback'):root.TechnicVisualFeedback);
 if(local)module.exports=api;else root.TechnicDesignOptimiser=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(B,F){
 'use strict';
 const schema='technic-design-optimisation-v1',scope='Independent iterative body-module studies only. Real nominal connection, hull, static wheel and mechanical-space audits; fixed common camera comparisons. Confidence is heuristic and the search is bounded, not globally optimal. Wheels and mechanisms are not installed. No physical strength, assembly access, mechanical performance or buildability certification.';
 function generate(body,prepared){
   if(body.packageStudy.target!==prepared.target)throw Error('Optimisation requires the same fixed target as the original assembly.');
   const advisor=F.prepare(prepared),candidates=[];
   for(const c of body.candidates){
     const out=advisor.ready?B.refine(body,c.id,advisor,F.decision):null;
     if(out)candidates.push(out);
     else candidates.push({id:'optimised-'+c.id,label:'Optimised '+c.label.toLowerCase(),placements:[],summary:{id:'optimised-'+c.id,sourceId:c.id,label:'Optimised '+c.label.toLowerCase(),status:'withheld',reason:!advisor.ready?'Reliable assigned side, overhead and end views are required.':'A complete nominal body study is required.',physicalFitCertified:false}});
   }
   const accepted=candidates.filter(c=>c.placements.length),dominates=(a,b)=>a.summary.after.weightedIoUPercent>=b.summary.after.weightedIoUPercent&&a.summary.afterHull>=b.summary.afterHull&&a.summary.parts<=b.summary.parts&&(a.summary.after.weightedIoUPercent>b.summary.after.weightedIoUPercent||a.summary.afterHull>b.summary.afterHull||a.summary.parts<b.summary.parts),
     pareto=accepted.filter(a=>!accepted.some(b=>a!==b&&dominates(b,a))),preferred=pareto.slice().sort((a,b)=>b.summary.after.weightedIoUPercent-a.summary.after.weightedIoUPercent||b.summary.afterHull-a.summary.afterHull||a.summary.parts-b.summary.parts||a.id.localeCompare(b.id))[0];
   return {body,prepared,advisor,candidates,summary:{schema,status:accepted.length?'nominal-improvements':'no-accepted-improvement',preferredId:preferred?.id??null,paretoIds:pareto.map(c=>c.id),references:advisor.evidence,policy:B.optimisationPolicy,feedbackPolicy:F.policy,candidates:candidates.map(c=>c.summary),scope,feedbackScope:F.scope,physicalFitCertified:false,completedBody:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(c=>c.id===id),source=c&&study.body.candidates.find(b=>b.id===c.summary.sourceId);
   if(!c?.placements.length||!source)throw Error('No accepted optimisation to export.');
   const baseline=B.exportStudy(study.body,source.id),out=B.exportStudy({packageStudy:study.body.packageStudy,candidates:[c]},id),advisor=F.prepare(study.prepared),
     before=advisor.assess(baseline.placements).summary,after=advisor.assess(out.placements).summary;
   if(!F.decision(before,after).ok||!B.optimisationHullGate(baseline.review,out.review)||B.hullScore(baseline.review)!==c.summary.beforeHull||B.hullScore(out.review)!==c.summary.afterHull||out.placements.length>baseline.placements.length+B.optimisationPolicy.maxExtraParts||out.modules.length>baseline.modules.length+B.optimisationPolicy.maxExtraModules||JSON.stringify(before)!==JSON.stringify(c.summary.before)||JSON.stringify(after)!==JSON.stringify(c.summary.after)||JSON.stringify(out.review)!==JSON.stringify(c.summary.review)||out.placements.length!==c.summary.parts)throw Error('Optimised assembly or fixed-frame review changed.');
   return {...out,schema:'technic-optimised-body-study-v1',sourceId:source.id,visualComparison:{before,after},references:advisor.evidence,search:c.summary.search,scope,physicalFitCertified:false,buildabilityPromoted:false,completedBody:false};
 }
 return Object.freeze({generate,exportStudy,scope});
});
