/* Copy only the exact four-photo job and independently accepted previous
 * candidate, never the prior candidate's generated CAD or holdout data to
 * the new optimizer. Previous evidence is retained for auditing. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),B=require('../cad-bridge'),C=require('../connections');
const [profile,old,out]=process.argv.slice(2),expected={coupe:[473,602,26],estate:[499,699,31]}[profile];A(expected&&old&&out);fs.mkdirSync(out,{recursive:true});
const read=n=>JSON.parse(fs.readFileSync(P.join(old,n+'.json')));
const [origin,job,worker,review,selected]=['model','job','worker-result','independent-known-camera-review','large-study'].map(read);
A.equal(origin.profile,profile);A.equal(review.profile,profile);A.equal(origin.result.placements.length,expected[0]);A.equal(worker.candidate.placements.length,expected[1]);A.equal(worker.access.report.chapters.length,expected[2]);
A(review.knownCameraGatePassed&&review.gate.eligible&&review.gate.rows.every(r=>r.geometryNonRegression&&r.roles.every(t=>t.nonRegression)));A.equal(review.baselineParts,expected[0]);A.equal(review.selectedParts,expected[1]);
A.deepEqual(selected.incumbent.placements,origin.result.placements);A.deepEqual(selected.candidate.placements,worker.candidate.placements);A.deepEqual(job.incumbent.placements,origin.result.placements);A.deepEqual(worker.access.placements,worker.candidate.placements);A.equal(worker.access.report.stats.residualParts,0);
A(C.validateAssembly(worker.candidate.placements).ok&&B.audit(worker.candidate.placements).complete&&B.verifyRoundTrip(worker.candidate.placements).unchanged);
for(const [from,to] of [['model','model'],['job','job'],['worker-result','initial-worker-result'],['independent-known-camera-review','accepted-parent-known-camera-review']])fs.copyFileSync(P.join(old,from+'.json'),P.join(out,to+'.json'));
console.log('EXACT_PREVIOUS_ORIGINAL_PARENT '+JSON.stringify({profile,original:expected[0],parent:expected[1],chapters:expected[2],knownCameraGain:review.gate.gain,heldoutNeverPassedToNewWorker:true,physicalFitCertified:false}));
