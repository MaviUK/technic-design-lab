/* Bounded whole-vehicle access competition on checked visual candidates.
 * No independent CAD promotion or physical fit claim. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./car-visual-feedback'):root.TechnicVisualFeedback,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation);
 if(local)module.exports=api;else root.TechnicPortfolioAccess=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(A,V,N){
 'use strict';
 const schema='technic-portfolio-access-comparison-v1',policy=Object.freeze({maxPackageLanes:2,maxCandidates:6,maxWeightedLoss:.30,maxOrthogonalLoss:.30,maxTrustedViewLoss:V.policy.maxTrustedViewLoss,maxObliqueLoss:V.policy.maxObliqueLoss});
 const scope='Bounded comparison of the strongest checked-source candidate in up to two independent package lanes and their exact redesign parents. The access preference is separate from visual ranking, based on nominal bounded assembly replay and fixed-view loss limits, not independent LeoCAD, actual motion or physical buildability.';
 const validScore=s=>s?.valid===true&&Number.isFinite(s.weightedIoUPercent)&&Number.isFinite(s.orthogonalMeanIoUPercent)&&s.views?.length===N.poses.length&&s.views.every((v,i)=>v.id===N.poses[i].id&&Number.isFinite(v.weight)&&v.weight>=0&&(!v.weight||(!v.clipped&&Number.isFinite(v.iouPercent)&&Number.isFinite(v.rawIoUPercent))));
 const valid=c=>c?.design?.physicalFitCertified===false&&validScore(c.score)&&validScore(c.sourceScore)&&typeof c.family?.packageId==='string'&&typeof c.family?.id==='string';
 function visualDecision(leader,candidate){
   const reasons=[];
   for(const [basis,a,b] of [['checked source',leader.sourceScore,candidate.sourceScore],['nominal',leader.score,candidate.score]]){
     if(!validScore(a)||!validScore(b)){reasons.push(basis+': incomplete ranked view evidence');continue;}
     if(b.weightedIoUPercent+policy.maxWeightedLoss+1e-6<a.weightedIoUPercent)reasons.push(basis+': weighted overlap below loss limit');
     if(b.orthogonalMeanIoUPercent+policy.maxOrthogonalLoss+1e-6<a.orthogonalMeanIoUPercent)reasons.push(basis+': orthogonal mean below loss limit');
     for(const [i,v] of a.views.entries()){
       const q=b.views[i];if(v.weight!==q.weight){reasons.push(basis+': view weights changed');continue;}
       const limit=v.weight===1?policy.maxTrustedViewLoss:policy.maxObliqueLoss;
       if(v.weight&&(q.iouPercent+limit+1e-6<v.iouPercent||q.rawIoUPercent+limit+1e-6<v.rawIoUPercent))reasons.push(basis+': '+v.id+' exceeded per-view loss limit');
     }
   }
   return {ok:!reasons.length,reasons};
 }
 function shortlist(result){
   if(result?.schema!=='technic-browser-portfolio-v1'||result.sourceBasis!=='checked-ldraw-source-not-leocad'||!result.preferredSourceId||!Array.isArray(result.candidates))return [];
   const ranked=result.candidates.filter(valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id));
   if(!ranked.length||ranked[0].design.id!==result.preferredSourceId||new Set(result.candidates.map(c=>c.design.id)).size!==result.candidates.length)return [];
   const seen=new Set(),lanes=[];
   for(const c of ranked){
     const packageId=c.family.packageId;if(seen.has(packageId))continue;
     seen.add(packageId);
     const parentId=['local-source-improvement','local-access-improvement','local-feature-surface-improvement'].includes(c.comparison?.status)?c.comparison.parentId:null;
     const parent=parentId?result.candidates.find(x=>x.design.id===parentId):null;
     if(parentId&&(!valid(parent)||parent.family.id!==c.family.id||parent.family.packageId!==packageId||c.design.parentId!==parentId||parent.design.id===c.design.id))throw Error('Redesign parent identity differs in '+c.design.id+'.');
     lanes.push({packageId,candidateId:c.design.id,parentId});
     if(lanes.length===policy.maxPackageLanes)break;
   }
   const repair=result.accessRepair,extra=ranked.filter(c=>repair?.accepted?.includes(c.design.id)&&c.comparison?.status==='local-access-improvement'&&c.design.parentId===repair.parentId&&c.comparison.parentId===repair.parentId&&c.comparison.accessGate?.ok&&c.comparison.accessGate.residualChange<0).sort((a,b)=>a.comparison.accessGate.residualChange-b.comparison.accessGate.residualChange||b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent)[0];
   if(extra&&!lanes.some(l=>l.candidateId===extra.design.id)){
     const parent=ranked.find(c=>c.design.id===repair.parentId);
     if(!parent||parent.family.id!==extra.family.id||parent.family.packageId!==extra.family.packageId)throw Error('Access repair incumbent not in exact shortlist.');
     lanes.push({packageId:extra.family.packageId,candidateId:extra.design.id,parentId:parent.design.id,repair:true});
   }
   return lanes;
 }
 function choose(leader,rows){
   if(rows.some(r=>!r.measured)||!rows.some(r=>r.id===leader))return null;
   const eligible=rows.filter(r=>r.measured&&r.visual.ok&&r.parentGate.ok&&Number.isInteger(r.residualParts));
   return eligible.sort((a,b)=>a.residualParts-b.residualParts||b.sourceScore-a.sourceScore||a.id.localeCompare(b.id))[0]?.id??null;
 }
 async function run(result,progress=()=>{}){
   const summary={schema,status:'withheld',policy,scope,lanes:[],candidates:[],visualLeaderId:result?.preferredSourceId??null,preferredAccessId:null,independentCADAccepted:false,physicalFitCertified:false};
   try{summary.lanes=shortlist(result);}catch(e){summary.reason=e.message;return summary;}
   if(!summary.lanes.length){summary.reason='Complete checked-source visual rankings are required.';return summary;}
   const ids=[...new Set(summary.lanes.flatMap(l=>[l.candidateId,...(l.parentId?[l.parentId]:[])]))];
   if(ids.length>policy.maxCandidates){summary.reason='Bounded shortlist exceeded.';return summary;}
   const leader=result.candidates.find(c=>c.design.id===summary.visualLeaderId),reviews=new Map(),byId=new Map(result.candidates.map(c=>[c.design.id,c]));
   for(const [i,id] of ids.entries()){
     const candidate=byId.get(id);progress('Reviewing hierarchical access for candidate '+(i+1)+' of '+ids.length+'…');
     const row={id,packageId:candidate.family.packageId,parts:candidate.design.placements.length,sourceScore:candidate.sourceScore.weightedIoUPercent,nominalScore:candidate.score.weightedIoUPercent,visual:visualDecision(leader,candidate),parentGate:{ok:false,reason:'Access not measured.'},measured:false,physicalFitCertified:false};
     summary.candidates.push(row);
     try{
       const r=await A.review(candidate.design);
       if(!r.report.staticValid||!r.report.nativeMapped||!Number.isInteger(r.report.stats?.residualParts))throw Error('Static or mapped access review failed.');
       reviews.set(id,r);row.measured=true;row.placementHash=r.placementHash;row.residualParts=r.report.stats.residualParts;row.resolvedParts=r.report.stats.removedParts;row.sequenceComplete=r.report.status===A.complete;row.status=r.report.status;row.parentGate=['local-source-improvement','local-access-improvement','local-feature-surface-improvement'].includes(candidate.comparison?.status)?{ok:false,reason:'Exact redesign predecessor not compared.'}:{ok:true,reason:null};
     }catch(e){row.reason=e.message;}
   }
   for(const l of summary.lanes){
     if(!l.parentId)continue;
     const row=summary.candidates.find(r=>r.id===l.candidateId),before=reviews.get(l.parentId),after=reviews.get(l.candidateId);
     if(!before||!after){row.parentGate={ok:false,reason:'Exact redesign parent access review unavailable.'};continue;}
     try{
       row.parentGate=A.compareReviewed(before,after);if(byId.get(l.candidateId).comparison?.status==='local-access-improvement'&&(row.parentGate.residualChange>=0||!row.parentGate.releasedRetainedIds.length))row.parentGate={...row.parentGate,ok:false,reason:'Strict retained-part release was not reproduced.'};
     }catch(e){row.parentGate={ok:false,parentId:l.parentId,reason:e.message};}
   }
   summary.status=summary.candidates.every(r=>r.measured)?'completed':'partial';
   summary.preferredAccessId=choose(summary.visualLeaderId,summary.candidates);
   if(!summary.preferredAccessId)summary.reason=summary.status==='partial'?'A shortlisted access review failed; no preference issued.':'No reviewed alternative meets every visual and parent-access gate.';
   return summary;
 }
 return Object.freeze({schema,policy,scope,visualDecision,shortlist,choose,run});
});
