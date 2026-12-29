/* Preserve the prior native window candidate and select only a completed
 * connected end-carrier append for separate all-camera CAD evaluation. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json')));
const base=read('calibrated-window-overhead-overlay-study'),q=read('calibrated-end-carrier-window-study'),prior=base.candidate,n=q.candidate;
A(n&&q.comparison.eligible&&q.comparison.gain>0&&q.heldOutUsedForSelection===false&&q.independentCADAccepted===false&&q.releaseEligible===false);
A.deepEqual(prior,q.start);A(prior.placements.every((p,i)=>JSON.stringify(p)===JSON.stringify(n.placements[i]))&&n.placements.length>prior.placements.length);
A.deepEqual(n.cabinGlazing?.appearance,prior.cabinGlazing?.appearance);A.equal(q.access.report.stats.removedParts,n.placements.length);A.equal(q.access.report.stats.residualParts,0);A(q.access.chaptersLdr);
fs.writeFileSync(P.join(dir,'calibrated-prior-selection.json'),JSON.stringify({candidate:prior}));
fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:n,incumbent:prior}));
console.log('END_CARRIER_SELECTED '+JSON.stringify({parts:n.placements.length,prior:prior.placements.length,chapters:q.access.report.chapters.length,independentCADAccepted:false,releaseEligible:false}));
