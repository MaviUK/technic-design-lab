/* Preserve previously verified geometry and choose only a full local
 * instruction-replay candidate, before independent unseen evaluation. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),dir=process.argv[2],mode=process.argv[3]||'overlay',read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json')));
A(['overlay','direct','overhead-overlay','overhead-direct'].includes(mode));const q=read('calibrated-window-'+mode+'-study'),base=read('calibrated-large-append-study'),prior=base.candidate,n=q.candidate;
A(q.candidate&&q.comparison.eligible&&q.comparison.gain>0&&q.sourceComparison.eligible&&q.heldOutUsedForSelection===false&&q.independentCADAccepted===false&&q.releaseEligible===false);
A.deepEqual(prior,q.start);A(prior.placements.every((p,i)=>JSON.stringify(p)===JSON.stringify(n.placements[i]))&&n.placements.length>prior.placements.length&&Object.keys(q.appearance).length>0);
A.equal(q.access.report.stats.removedParts,n.placements.length);A.equal(q.access.report.stats.residualParts,0);A(q.access.chaptersLdr);
fs.writeFileSync(P.join(dir,'calibrated-prior-selection.json'),JSON.stringify({candidate:prior}));
fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:n,incumbent:prior}));
console.log('WINDOW_HOLDOUT_SELECTED '+JSON.stringify({parts:n.placements.length,prior:prior.placements.length,mode,opaqueAppearanceLabels:Object.keys(q.appearance).length,independentCADAccepted:false,releaseEligible:false}));
