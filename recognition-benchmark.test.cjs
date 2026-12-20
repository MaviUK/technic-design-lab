const assert=require('node:assert/strict');
const B=require('./recognition-benchmark.js'),R=require('./part-suggestions.js'),
 P=require('./parts.js');
assert.equal(B.cases.length,31);
assert.equal(B.cases.filter(c=>c.setNumber==null&&c.book==='Book One').length,8);
assert.equal(B.cases.filter(c=>c.setNumber==null&&c.book==='Book Two').length,5);
assert.deepEqual(B.cases.filter(c=>c.setNumber==null&&c.book==='Book One').map(c=>c.page),[24,35,67,80,88,112,120,142]);
assert.deepEqual(B.cases.filter(c=>c.setNumber==null&&c.book==='Book One').map(c=>c.steps),['1–4','21–23','73–75','102','115','152','167–169','200–202']);
assert(new Set(B.cases.map(c=>c.id)).size===31);
assert.deepEqual(B.cases.filter(c=>c.setNumber==null&&c.book==='Book Two').map(c=>c.page),[9,27,28,29,74]);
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
assert.equal(trial.sourceBook,'Book Two');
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
const firstBook=B.cases.find(c=>c.book==='Book One');
const additional=B.add(session,{caseId:firstBook.id,region,imageWidth:1000,imageHeight:700,
 answers:suggestions,label:'nominal-id',partId:'32524',sourceFileName:'page-024.png'});
assert.equal(additional.sourceBook,'Book One');
assert.equal(additional.sourcePage,24);
assert.equal(additional.sourceFileName,'page-024.png');
metrics=B.report(session);
assert.equal(metrics.total,5);
assert.equal(metrics.byBook.length,11);
assert.deepEqual(metrics.byBook.slice(0,2).map(c=>c.trials),[1,4]);
assert.deepEqual(metrics.byBook.slice(0,2).map(c=>c.labelled),[1,2]);
assert.equal(metrics.byBook[0].top1,1);
assert.equal(metrics.byBook[1].top1,1);
assert.equal(metrics.top1,2);
assert.equal(metrics.top5,3);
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
// Onboarding a new premium set should not require repository changes, uploads,
// a source PDF in the browser or a claim of independent verification.
const generic=B.start();
assert.equal(generic.books.length,11);
const registered=B.registerBook(generic,{
 setNumber:'49999',setName:'Example test vehicle',book:'Book One',pageCount:310
});
assert.equal(registered.sourceStatus,'user-entered-not-inspected');
assert.equal(registered.pageCount,310);
const firstCase=B.registerCase(generic,{
 setNumber:'49999',book:'Book One',page:74,steps:'105–107',
 focus:'Transmission module',target:'gears/axles'
});
assert.equal(firstCase.id,'local-49999-book-one-p0074');
assert.equal(firstCase.groundTruth,'not-provided');
assert.equal(firstCase.sourceStatus,'user-entered-not-reviewed');
assert.equal(generic.cases.length,32);
assert.equal(B.report(generic).byBook.length,12);
const candidate=B.add(generic,{caseId:firstCase.id,region,imageWidth:200,imageHeight:200,
 answers:suggestions,label:'nominal-id',partId:'2780'});
assert.equal(candidate.sourceSetNumber,'49999');
assert.equal(candidate.sourceBook,'Book One');
const report=B.report(generic);
assert.equal(report.byBook[11].setNumber,'49999');
assert.equal(report.byBook[11].trials,1);
assert.equal(report.byBook[0].trials,0);
const manifest=B.manifest(generic);
assert.equal(manifest.schema,'technic-booklet-registry-v1');
assert.equal(manifest.books.length,12);
assert.equal(manifest.cases.length,32);
assert.equal(manifest.sourceReview,'not-independently-verified');
assert.equal(manifest.rightsReview,'not-cleared-for-redistribution');
assert.equal(manifest.trials,undefined);
assert.equal(manifest.cases[31].sourceStatus,'user-entered-not-reviewed');
assert(!JSON.stringify(manifest).includes('candidates'));
assert.throws(()=>B.registerBook(generic,{setNumber:'49999',setName:'Duplicate',book:'book one'}),/already registered/);
assert.throws(()=>B.registerBook(generic,{setNumber:'xx',setName:'Bad',book:'Book One'}),/4–7 digits/);
assert.throws(()=>B.registerBook(generic,{setNumber:'42143',setName:'Ferrari',book:'Book One',pageCount:3000}),/Page count/);
assert.throws(()=>B.registerCase(generic,{setNumber:'49999',book:'Book One',page:500,
 steps:'1',focus:'Too late',target:'axles'}),/within/);
assert.throws(()=>B.registerCase(generic,{setNumber:'49999',book:'Book One',page:74,
 steps:'107',focus:'Duplicate page',target:'axles'}),/already a registered/);
assert.throws(()=>B.registerCase(generic,{setNumber:'40000',book:'Book One',page:1,
 steps:'1',focus:'Unlisted book',target:'gears'}),/Register the set/);
assert.equal(generic.books.length,12);
assert.equal(generic.cases.length,32);

const modeStudy=B.start();
for(const [origin,quality] of [['seeded-colour','not-assessed'],['manual-foreground','review-needed']]){
 const input={...region,origin,quality};
 const point=B.add(modeStudy,{caseId:B.cases[0].id,region:input,imageWidth:1000,imageHeight:700,
   answers:suggestions,label:'nominal-id',partId:origin==='manual-foreground'?'2780':'32524'});
 assert.equal(point.selectionMethod,origin);
 assert.equal(point.segmentationQuality,quality);
 assert.equal(point.mask,undefined);
}
const byMode=B.report(modeStudy).bySelection;
assert.equal(byMode.find(x=>x.method==='seeded-colour').trials,1);
assert.equal(byMode.find(x=>x.method==='seeded-colour').top1,1);
assert.equal(byMode.find(x=>x.method==='manual-foreground').trials,1);
assert.equal(byMode.find(x=>x.method==='manual-foreground').top1,0);
assert.equal(byMode.find(x=>x.method==='manual-foreground').top5,1);
assert(!JSON.stringify(modeStudy).includes('mask'));

console.log('PASS two-book benchmark: eight Book One engineering and five Book Two case locators, source-book metrics, unknown exclusions, no images, and claim rejection.');