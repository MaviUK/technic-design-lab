/* Fixed camera mechanical improvement guard. Visual equality is permitted;
 * exact matched feature pixel identity and no new wrong visible labels
 * are mandatory. A positive mechanical route is separately validated. */
'use strict';
const A=require('node:assert/strict'),roles=['glass','headlight','rear-lamp','grille'];
function guard(prior,selected,read){
 A.equal(prior.views.length,7);A.equal(selected.views.length,7);A.equal(new Set(prior.views.map(v=>v.view)).size,7);
 const views=prior.views.map((a,i)=>{
   const b=selected.views[i];A.equal(a.view,b.view);A.equal(a.usedForBuild,b.usedForBuild);A.equal(a.target,b.target);A(a.target>0&&a.target+a.extra>0&&b.target+b.extra>0);
   const shapeNonRegression=!b.clipped&&b.hit*(a.target+a.extra)>=a.hit*(b.target+b.extra);
   const details=roles.map(role=>{
     const p=a.roles.find(r=>r.role===role),q=b.roles.find(r=>r.role===role);A(p&&q&&p.target===q.target);A.equal(a.roleEvidence[role].pixels,b.roleEvidence[role].pixels);
     const ao=read('baseline',a,role,'observed'),am=read('baseline',a,role,'matched'),bo=read('refined',b,role,'observed'),bm=read('refined',b,role,'matched');
     A(ao.length===am.length&&ao.length===bo.length&&ao.length===bm.length);let lost=0,newSpill=0,h=[0,0,0,0];for(let j=0;j<ao.length;j++){A((!am[j]||ao[j])&&(!bm[j]||bo[j]));h[0]+=ao[j];h[1]+=am[j];h[2]+=bo[j];h[3]+=bm[j];if(am[j]&&!bm[j])lost++;if(bo[j]&&!bm[j]&&(!ao[j]||am[j]))newSpill++;}
     A.deepEqual(h,[p.observed,p.match,q.observed,q.match]);return {role,beforeMatched:p.match,afterMatched:q.match,lost,newSpill,beforeSpill:p.observed-p.match,afterSpill:q.observed-q.match,beforeUncertain:p.uncertain,afterUncertain:q.uncertain,nonRegression:lost===0&&newSpill===0&&q.match>=p.match&&q.observed-q.match<=p.observed-p.match&&q.uncertain<=p.uncertain};
   });return {view:a.view,usedForBuild:a.usedForBuild,beforeIoU:a.iouPercent,afterIoU:b.iouPercent,shapeNonRegression,details,nonRegression:shapeNonRegression&&details.every(r=>r.nonRegression)};
 });return {views,eligible:views.every(v=>v.nonRegression)};
}
module.exports={guard,roles};
