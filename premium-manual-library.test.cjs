const assert=require('node:assert/strict');
const L=require('./premium-manual-library.js');
const B=require('./recognition-benchmark.js');
assert.equal(L.summary.setCount,5);
assert.equal(L.summary.bookletCount,9);
assert.equal(L.summary.caseCount,18);
assert.equal(L.summary.pageCountReported,3844);
assert.equal(L.summary.imageBytesPublished,0);
assert.equal(new Set(L.books.map(x=>x.setNumber)).size,5);
assert.equal(new Set(L.books.map(x=>x.setNumber+'|'+x.book)).size,9);
assert.equal(new Set(L.cases.map(x=>x.id)).size,18);
const byNumber=Object.fromEntries(
 [...new Set(L.books.map(x=>x.setNumber))].map(n=>[n,L.books.filter(b=>b.setNumber===n)])
);
assert.equal(byNumber['42056'].length,1);
for(const n of ['42115','42143','42172','42232'])
 assert.equal(byNumber[n].length,2,n+' must have both provided books');
assert.deepEqual(L.books.map(x=>x.pageCount),[580,324,332,404,420,420,388,496,480]);
assert(L.books.find(x=>x.setNumber==='42115'&&x.book==='Book One')
 .sourceStatus.includes('partial-pdf-access'));
assert.equal(L.cases.filter(c=>c.setNumber==='42056').length,2);
assert.equal(L.cases.filter(c=>c.setNumber==='42115').length,4);
assert.equal(L.cases.filter(c=>c.setNumber==='42143').length,4);
assert.equal(L.cases.filter(c=>c.setNumber==='42172').length,4);
assert.equal(L.cases.filter(c=>c.setNumber==='42232').length,4);
for(const c of L.cases){
 const manual=L.books.find(b=>b.setNumber===c.setNumber&&b.book===c.book);
 assert(manual,'missing registered manual for '+c.id);
 assert(c.page>=1&&c.page<=manual.pageCount,'PDF page out of range: '+c.id);
 assert.equal(c.groundTruth,'not-provided');
 assert(c.sourceStatus.includes('unverified'));
 assert(!Object.hasOwn(c,'verifiedPartId'));
}
const session=B.start();
assert.equal(session.books.length,11);
assert.equal(session.cases.length,31);
assert.equal(session.trials.length,0);
assert.equal(B.report(session).labelled,0);
assert.equal(B.report(session).top1Rate,null);
assert.equal(B.report(session).top5Rate,null);
assert.equal(B.report(session).byBook.length,11);
const src=B.manifest(session);
assert.equal(src.books.length,11);
assert.equal(src.cases.length,31);
assert.equal(src.sourceReview,'not-independently-verified');
assert.equal(src.rightsReview,'not-cleared-for-redistribution');
assert(!JSON.stringify(src).includes('bundle_base64'));
assert(!JSON.stringify(src).includes('imageBytes'));
assert(!JSON.stringify(src).includes('.pdf'));
assert(!JSON.stringify(src).includes('mask'));
assert(!JSON.stringify(src).includes('prediction'));
assert(src.cases.every(c=>c.groundTruth==='not-provided'));
assert(!JSON.stringify(src).includes('sha256'));
console.log('PASS: nine metadata-only premium booklets, five sets, 18 selected sample cases, existing Bugatti cases, rights flags and zero image distribution.');