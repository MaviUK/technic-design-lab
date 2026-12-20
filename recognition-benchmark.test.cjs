const assert=require('node:assert/strict');
const B=require('./recognition-benchmark.js'),R=require('./part-suggestions.js'),
 P=require('./parts.js');
assert.equal(B.cases.length,5);
assert.deepEqual(B.cases.map(c=>c.page),[9,27,28,29,74]);
assert.deepEqual(B.cases[0].steps,'481–483');
const session=B.start();
assert.equal(session.schema,'technic-local-recognition-benchmark-v1');
assert.equal(session.setNumber,'42083');
assert.equal(session.sourceReview,'not-independently-verified');
assert.equal(session.trials.length,0);
let metrics=B.report(session);
assert.equal(metrics.top1Rate,null);
assert.equal(metrics.top5Rate,null);
assert.equal(metrics.labelled,0);
const reference=R.renderTemplate(P.byId['32524'],0);
assert(reference);
const region={rect:[.1,.2,.4,.3],mask:reference.mask,maskSize:28,pixels:150};
const suggestions=[{id:'32524',score:99.8},{id:'2780',score:42.2}];
const trial=B.add(session,{caseId:B.cases[0].id,region,imageWidth:1000,imageHeight:700,
 step:'Book Two / page 9 / step 481',
 sourceFileName:'book2_pdf_page_009.png',answers:suggestions,
 label:'nominal-id',partId:'32524',note:'Human-confirmed beam in this selected frame.',
 verified:true,approved:true});
assert.equal(trial.partId,'32524');
assert.equal(trial.sourcePage,9);
assert.equal(trial.sourceFileName,'book2_pdf_page_009.png');
assert.equal(trial.region.length,4);
assert.equal(trial.candidates.length,2);
assert.equal(trial.candidates[0].score,99.8);
assert.equal(trial.mask,undefined);
assert.equal(trial.verified,undefined);
assert.equal(trial.approved,undefined);
assert.equal(trial.sourceReview,'unverified');
assert.equal(trial.physicalReview,'not-tested');
assert.equal(session.trials.length,1);
metrics=B.report(session);
assert.equal(metrics.top1,1);
assert.equal(metrics.top5,1);
assert.equal(metrics.top1Rate,1);
assert.equal(metrics.top5Rate,1);
assert.equal(metrics.coverageByCase[0].attempts,1);
B.add(session,{caseId:B.cases[1].id,region,imageWidth:1000,imageHeight:700,
 answers:suggestions,label:'nominal-id',partId:'2780'});
metrics=B.report(session);
assert.equal(metrics.labelled,2);
assert.equal(metrics.top1,1);
assert.equal(metrics.top5,2);
assert.equal(metrics.top1Rate,.5);
assert.equal(metrics.top5Rate,1);
B.add(session,{caseId:B.cases[2].id,region,imageWidth:1000,imageHeight:700,
 answers:[],label:'unknown'});
B.add(session,{caseId:B.cases[3].id,region,imageWidth:1000,imageHeight:700,
 answers:[],label:'not-modelled'});
metrics=B.report(session);
assert.equal(metrics.total,4);
assert.equal(metrics.unknown,1);
assert.equal(metrics.unmodelled,1);
assert.equal(metrics.labelled,2);
assert(metrics.meaning.includes('not independently'));
assert(!JSON.stringify(session).includes('mask'));
assert.throws(()=>B.add(session,{caseId:'unlisted',region,answers:suggestions,label:'unknown'}),/Invalid benchmark session/);
assert.throws(()=>B.add(session,{caseId:B.cases[0].id,region:{rect:[.9,.9,.3,.3]},
 imageWidth:100,imageHeight:100,answers:[],label:'unknown'}),/valid local image region/);
assert.throws(()=>B.add(session,{caseId:B.cases[0].id,region,imageWidth:100,
 imageHeight:100,answers:[{id:'2780',score:25},{id:'2780',score:15}],label:'unknown'}),/duplicate/);
assert.throws(()=>B.add(session,{caseId:B.cases[0].id,region,imageWidth:100,
 imageHeight:100,answers:[],label:'nominal-id',partId:'not-in-geometry'}),/modelled nominal/);
assert.throws(()=>B.add(session,{caseId:B.cases[0].id,region,imageWidth:100,
 imageHeight:100,answers:[],label:'nominal-id',partId:'3743'}),/modelled nominal/);
assert.throws(()=>B.add(session,{caseId:B.cases[0].id,region,imageWidth:100,
 imageHeight:100,answers:[],label:'approved'}),/explicit human label/);
console.log('PASS real-source benchmark: five actual Bugatti Book Two locators, human-labelled top1/top5 metrics, unknown exclusions, no images, and claim rejection.');