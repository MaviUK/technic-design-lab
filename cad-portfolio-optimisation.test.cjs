const assert=require('node:assert/strict'),ME=require('./car-mechanical-integration'),Body=require('./car-coordinated-body'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),C=require('./connections');
const mapped=id=>!!require('./cad-native-parts').parts[id],{portfolio,mechanical,reference}=Review.context('coupe'),family=portfolio.families[0],parent=family.designs[1];
const ctx=ME.cadPortfolioContext(mechanical,family,mapped);assert.deepEqual(ctx.base.placements,family.designs[0].placements);
for(const mutate of [f=>f.zones.find(z=>z.id==='engine').box.min[1]++,f=>f.mechanical.mounts[0].bearings++,f=>f.config.z+=2,f=>f.designs[0].placements[0].position[0]++,f=>f.changes[0].after.min[1]++]){
 const f=structuredClone(family);mutate(f);assert.throws(()=>ME.cadPortfolioContext(mechanical,f,mapped),/Portfolio|portfolio/);
}
assert.throws(()=>ME.cadPortfolioOptimise(mechanical,family,{...parent,familyId:'other'},null,mapped),/Invalid portfolio optimisation parent/);
assert.throws(()=>ME.cadPortfolioOptimise(mechanical,family,parent,{geometryMode:'nominal'},mapped),/Invalid mapped portfolio/);
assert(Body.portfolioSearchPolicy.maxModules<=13&&Body.portfolioSearchPolicy.maxExtraParts===28);
const features={specHash:'synthetic-unit-test-only'},featureSummary=score=>({specHash:features.specHash,regions:['roof','bonnet'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),
 summary=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:reference.views.map(v=>({id:v.id,weight:1,iouPercent:score,rawIoUPercent:score}))});
// Deliberately fabricated score values test acceptance decisions only;
// these are not CAD renders or claims about the fixture's visual quality.
function evidence(d,score,feature=score,nominal=score){
 return {id:d.id,referenceHash:F.hash(JSON.stringify(reference)),designHash:F.hash(JSON.stringify(d)),geometryBasis:'leocad-worker-verified',objHash:'synthetic-unit-test-only',parts:d.placements.length,actual:summary(score),nominal:summary(nominal),features:{actual:featureSummary(feature),nominal:featureSummary(feature)}};
}
const baseline=portfolio.families.flatMap(f=>f.designs.map((d,i)=>evidence(d,[35,f.id===family.id?44:45,43][i]))),review=Review.select(reference,portfolio,baseline,features,null),planned=Review.lanePlan(portfolio,review,baseline);
assert.throws(()=>Review.lanePlan(portfolio,{...review,preferredId:'unverified'},baseline),/not a verified/);
assert.equal(planned.length,2);assert.equal(planned[0].parent.id,review.preferredId);
function lanes(scores,feature=50){
 return planned.map(({family,parent},i)=>{const d={...family.designs.at(-1),id:family.id+'-mixed-test',familyId:family.id,parentId:parent.id,revisionKind:'portfolio-mixed-support-skin'};assert(C.validateAssembly(d.placements).ok);return {familyId:family.id,parentId:parent.id,designs:[d],results:[evidence(d,scores[i],Array.isArray(feature)?feature[i]:feature)]};});
}
const positive=lanes([48,50],[50,52]),chosen=Review.chooseOptimised(reference,portfolio,review,baseline,features,positive);
assert(chosen.improved);assert.equal(chosen.finalIoUPercent,50);assert.equal(chosen.preferredId,positive[1].designs[0].id);
const equal=lanes([45,45]),held=Review.chooseOptimised(reference,portfolio,review,baseline,features,equal);
assert(!held.improved);assert.equal(held.finalIoUPercent,45);assert.equal(held.preferredId,review.preferredId);
const noFeature=lanes([48,50],45);assert(!Review.chooseOptimised(reference,portfolio,review,baseline,features,noFeature).improved);
const bad=structuredClone(positive);bad[0].results[0].geometryBasis='checked-ldraw-source-not-leocad';assert.throws(()=>Review.chooseOptimised(reference,portfolio,review,baseline,features,bad),/Mismatched revision evidence/);
const substituted=structuredClone(positive);substituted[0].designs[0].familyId=planned[1].family.id;assert.throws(()=>Review.chooseOptimised(reference,portfolio,review,baseline,features,substituted),/identity changed/);
assert.throws(()=>Review.chooseOptimised(reference,portfolio,review,baseline,features,positive.slice(1)),/Invalid portfolio optimisation lanes/);
console.log('PASS exact rederived family base/bay/mechanics, tamper and cross-family substitution rejection, fixed global+feature independent gates and incumbent fallback.');
