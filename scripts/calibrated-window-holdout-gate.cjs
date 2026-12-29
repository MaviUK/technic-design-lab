/* The only reader of original held-out truth window labels after selection.
 * Independent of the observed RGB selection and role ownership algorithm. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path');
const file=process.argv[2],out=process.argv[3];A(file&&out);
const r=JSON.parse(fs.readFileSync(file)),prior=r.results.find(x=>x.id==='prior'),selected=r.results.find(x=>x.id==='refined');A(prior&&selected&&r.heldOutViews.length===3&&r.registration.cameraFit===false&&r.registration.candidateFit===false);A.equal(prior.views.length,7);A.equal(selected.views.length,7);
const views=prior.views.map((v,i)=>{const q=selected.views[i];A.equal(v.view,q.view);A.equal(v.usedForBuild,q.usedForBuild);const a=v.roles.find(x=>x.role==='glass'),b=q.roles.find(x=>x.role==='glass');A.equal(a.target,b.target);
 const beforeSpill=a.observed-a.match,afterSpill=b.observed-b.match;
 return {view:v.view,usedForBuild:v.usedForBuild,beforeIoU:v.iouPercent,afterIoU:q.iouPercent,shapeNonRegression:!q.clipped&&q.iouPercent>=v.iouPercent,glassTarget:a.target,matchedBefore:a.match,matchedAfter:b.match,beforeSpill,afterSpill,uncertainBefore:a.uncertain,uncertainAfter:b.uncertain,precision:b.precision,roleNonRegression:b.match>=a.match&&afterSpill<=beforeSpill&&b.uncertain<=a.uncertain};});
const report={schema:'technic-independent-calibrated-window-holdout-v1',priorParts:prior.parts,candidateParts:selected.parts,views,eligible:views.every(x=>x.shapeNonRegression&&x.roleNonRegression)&&views.some(x=>x.matchedAfter>x.matchedBefore),physicalFitCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,releaseEligible:false};
fs.mkdirSync(P.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));console.log('INDEPENDENT_WINDOW_HOLDOUT '+JSON.stringify(report));A(report.eligible,'Window candidate fails the independent 7-view shape or truth-role guard');
