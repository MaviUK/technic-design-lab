const assert=require('node:assert/strict');
const E=require('./engineering-comparison.js');
const B=require('./recognition-benchmark.js');
assert.equal(E.schema,'technic-engineering-comparison-v1');
assert.equal(E.topics.length,5);
assert.equal(new Set(E.topics.map(x=>x.id)).size,5);
assert.equal(B.cases.length,31);
const session=E.start();
assert.equal(session.reviews.length,0);
assert.equal(session.readyForPublicLearning,false);
for(const topic of E.topics){
 const found=E.references(topic.id),comparison=E.compare(topic.id,session);
 assert.equal(comparison.topic.id,topic.id);
 assert.equal(comparison.referenceCount,found.length);
 assert(found.length>=1,topic.id+' must have source leads');
 assert.equal(comparison.referenceSets.length,new Set(found.map(r=>r.setNumber)).size);
 assert.equal(comparison.readyForPublicLearning,false);
 assert(comparison.note.includes('not by analysing manual images'));
 for(const item of found){
   assert(B.cases.some(c=>c.id===item.caseId));
   assert(item.book&&Number.isInteger(item.page)&&item.page>0);
   assert(item.evidenceStatus.includes('not confirmed'));
   assert(!Object.hasOwn(item,'partId'));
 }
}
const gearbox=E.references('gear-transmission');
assert(gearbox.some(x=>x.setNumber==='42083'));
assert(gearbox.some(x=>x.setNumber==='42143'));
assert(gearbox.some(x=>x.setNumber==='42232'));
const carCount=new Set(gearbox.map(r=>r.setNumber)).size;
assert(carCount>=3,'cross-car study requires multiple cars');
const choice=gearbox[0];
const add=E.record(session,{
 topicId:'gear-transmission',caseId:choice.caseId,
 assessment:'candidate',
 observation:'Possible supported gear pair. Need to check rotation and part IDs.',
 partCheck:'user-reported',
 connectionCheck:'not-checked',physicalTest:'not-tested',
 approved:true,verified:true
});
assert.equal(add.reviewerStatus,'user-reported; not independently verified');
assert.equal(add.readyForPublicLearning,false);
assert.equal(add.approved,undefined);
assert.equal(add.verified,undefined);
assert.equal(add.partCheck,'user-reported');
assert.equal(session.reviews.length,1);
const updated=E.record(session,{
 topicId:'gear-transmission',caseId:choice.caseId,
 assessment:'not-relevant',observation:'Different mechanism after closer review.',
 partCheck:'not-checked',connectionCheck:'not-checked',physicalTest:'not-tested'
});
assert.equal(session.reviews.length,1,'duplicate page reviews must replace');
assert.equal(updated.assessment,'not-relevant');
let summary=E.compare('gear-transmission',session);
assert.equal(summary.rejectedAsNotRelevant,1);
assert.equal(summary.candidateReviews,0);
assert.equal(summary.userReportedPartChecks,0);
assert.equal(summary.userReportedPhysicalTests,0);
const other=gearbox.find(x=>x.caseId!==choice.caseId);
E.record(session,{topicId:'gear-transmission',caseId:other.caseId,
 assessment:'candidate',observation:'Original support observation; must confirm.',
 partCheck:'user-reported',connectionCheck:'user-reported',
 physicalTest:'user-reported'
});
summary=E.compare('gear-transmission',session);
assert.equal(summary.candidateReviews,1);
assert.equal(summary.userReportedPhysicalTests,1);
assert.equal(summary.readyForPublicLearning,false);
assert(!summary.reviews.some(r=>r.readyForPublicLearning===true));
assert.throws(()=>E.record(session,{topicId:'suspension-steering',caseId:choice.caseId,
 assessment:'candidate',observation:'Wrong topic'}),/not in the selected topic queue/);
assert.throws(()=>E.record(session,{topicId:'gear-transmission',caseId:'invented',
 assessment:'candidate',observation:'Unknown page'}),/Unknown topic/);
assert.throws(()=>E.record(session,{topicId:'gear-transmission',caseId:choice.caseId,
 assessment:'verified',observation:'False status'}),/Invalid user-reported/);
assert.throws(()=>E.record(session,{topicId:'gear-transmission',caseId:choice.caseId,
 assessment:'candidate',observation:''}),/Observation/);
assert.throws(()=>E.record(session,{topicId:'gear-transmission',caseId:choice.caseId,
 assessment:'candidate',observation:'x'.repeat(401)}),/Observation/);
assert.throws(()=>E.record(session,{topicId:'gear-transmission',caseId:choice.caseId,
 assessment:'candidate',observation:'valid',physicalTest:'certified'}),/Invalid user-reported/);
assert.throws(()=>E.references('bad-topic'),/Unknown engineering topic/);
const out=E.exportSession(session);
assert.equal(out.schema,'technic-engineering-comparison-v1');
assert.equal(out.topicNotes.length,5);
assert.equal(out.reviews.length,2);
assert.equal(out.rightsReview,'not-cleared-for-redistribution');
assert.equal(out.sourceReview,'not-independently-verified');
assert.equal(out.readyForPublicLearning,false);
assert.equal(out.containsImages,false);
assert(!JSON.stringify(out).includes('data:image'));
assert(!JSON.stringify(out).includes('bundle_base64'));
assert(!JSON.stringify(out).includes('manual.jpg'));
assert(out.topicNotes.every(n=>n.sourceReferences.every(c=>c.page>0&&c.book)));
assert(out.reviews.every(r=>r.readyForPublicLearning===false));
assert(out.topicNotes.every(n=>n.hypothesis));
console.log('PASS five mechanisms, cross-car reference matching, reviewer-gated notes, unverified statuses, no source-page export and no claimed accuracy.');