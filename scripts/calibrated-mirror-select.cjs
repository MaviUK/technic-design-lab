/* Select a colour-only inferred mirror for separate held-out evaluation.
 * The underlying connected placements and instruction inventory are fixed. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json')));
const base=read('calibrated-end-carrier-window-study'),q=read('calibrated-mirrored-window-study'),prior=base.candidate,n=q.candidate;
A(n&&q.proof.eligible&&q.proof.pairs.length>0&&q.proof.unobservedSideInference===true&&q.heldOutUsedForSelection===false&&q.independentCADAccepted===false&&q.releaseEligible===false);
A.deepEqual(prior,q.start);A.deepEqual(n.placements,prior.placements);A.deepEqual(n.validation,prior.validation);A.deepEqual(n.bom,prior.bom);
for(const p of q.proof.pairs){A.equal(n.cabinGlazing.appearance[p.inferredId],'glass');A.equal(prior.cabinGlazing.appearance[p.sourceId],'glass');A(!prior.cabinGlazing.appearance[p.inferredId]);A(p.sourceProof.triangleCount>0&&p.reflectedContacts.length>=2);}
A.equal(q.access.report.stats.removedParts,n.placements.length);A.equal(q.access.report.stats.residualParts,0);A(q.access.chaptersLdr);
fs.writeFileSync(P.join(dir,'calibrated-prior-selection.json'),JSON.stringify({candidate:prior}));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:n,incumbent:prior}));console.log('MIRROR_HOLDOUT_SELECTED '+JSON.stringify({parts:n.placements.length,inferredPairs:q.proof.pairs.length,physicalFitCertified:false,releaseEligible:false}));
