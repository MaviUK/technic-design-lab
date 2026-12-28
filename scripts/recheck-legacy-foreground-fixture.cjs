/* Test-only: recheck exact serialized legacy result against the current real
 * uploaded foreground job. Never manufacture a pass or alter shipped gates. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections');
let assets;
async function verified(job,r){A(r.candidate&&r.access&&r.summary);const x=r.candidate,original=job.incumbent,prior=job.prior?.candidate,prep=N.prepare(job.target,job.source);A.equal(prep.foregroundRegistered?.filter(Boolean).length,4);A.deepEqual(r.access.placements,x.placements);A.deepEqual(x.mount,original.mount);A.deepEqual(x.featureCues,original.featureCues);A.deepEqual(x.placements.slice(0,job.base.placements.length),job.base.placements);A(C.validateAssembly(x.placements).ok&&B.verifyRoundTrip(x.placements).unchanged);A.equal(r.access.report.stats.residualParts,0);A.equal(r.instructionEvidence.placementHash,r.access.placementHash);
 assets??=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1)))));const evalr=E.create(prep,assets,original.mount.groundPlaneStuds??0),exactSource=evalr.compare(original,x);
 function sameProof(measured,old){A(measured.eligible&&measured.foreground?.eligible&&measured.foreground.guardedViews===4&&measured.guardedViews===4);A.deepEqual(measured.views,old.views);if(old.foreground)A.deepEqual(measured.foreground,old.foreground);}
 sameProof(exactSource,r.summary.exactSource);const summary={...r.summary,exactSource};if(prior){A.deepEqual(x.placements.slice(0,prior.placements.length),prior.placements);A.equal(r.summary.priorIdentity.placementHash,job.prior.access.placementHash);summary.increment=evalr.compare(prior,x);sameProof(summary.increment,r.summary.increment);}
 console.log('TEST_ONLY_RECHECKED_LEGACY_SOURCE '+JSON.stringify({parts:x.placements.length,guardedForeground:exactSource.foreground.guardedViews,prior:prior?.placements.length??null}));return {...r,summary};}
module.exports={verified};
