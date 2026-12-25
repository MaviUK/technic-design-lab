/* CI regression only: regenerated public original coupe portfolio, using the
 * exact existing independent CAD artifacts. Never accepts private filenames. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),F=require('./cad-fixed-frame.cjs'),A=require('./cad-private-request.cjs'),API=require('../car-browser-portfolio');
const root=process.env.RUNNER_TEMP;if(!root||process.env.GITHUB_ACTIONS!=='true')throw Error('Synthetic CI adapter requires the existing public workflow.');
const dir=path.join(root,'cad-evidence','portfolio','coupe'),data=JSON.parse(fs.readFileSync(path.join(dir,'portfolio.json'),'utf8')),family=data.portfolio.families[0],design=family?.designs.at(-1);
assert(design);assert(data.reference.views.every(v=>v.basis===null||v.basis.startsWith('synthetic')),'Only public synthetic source evidence may enter this workflow.');
const result={schema:'technic-browser-portfolio-v1',reference:data.reference,candidates:[{design,score:A.nominal(data.reference,design),family}]};
const request=API.handoff(result,design.id),review=A.reviewVerifiedArtifacts(request,path.join(dir,design.id));
assert(review.externalCADArtifactsVerified);assert.equal(review.physicalFitCertified,false);assert.equal(review.visualRankAccepted,false);assert.equal(review.comparison.geometryBasis,'leocad-worker-verified');assert.equal(review.referenceHash,F.hash(JSON.stringify(data.reference)));
fs.writeFileSync(path.join(dir,'synthetic-private-request-regression.json'),JSON.stringify(review,null,2)+'\n');
console.log('PASS browser request binding to independently rendered synthetic CAD:',review.status,review.candidateId,review.comparison.actual.weightedIoUPercent);
