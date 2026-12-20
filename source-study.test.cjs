const assert=require('node:assert/strict');
const S=require('./source-study.js');
const P=require('./parts.js');
const T=require('./technique-library.js');
const record=S.demo();
const got=S.inspect(JSON.stringify(record));
assert.equal(got.record.schema,'technic-source-study-v1');
assert.equal(got.record.source.kind,'original-design');
assert.equal(got.record.source.setNumber,'');
assert.equal(got.record.steps.length,2);
assert(got.record.steps.flatMap(s=>s.add).length===got.record.placements.length);
assert.equal(got.engineeringReview,'nominal-checks-pass');
assert.equal(got.sourceReview,'not-independently-verified');
assert.equal(got.rightsReview,'not-independently-verified');
assert.equal(got.physicalReview,'not-tested');
assert.equal(got.readyForPublicLearning,false);
assert.equal(got.parts.reduce((s,p)=>s+p.quantity,0),got.record.placements.length);
assert(got.features.connectionTypes['pin-joint']>=2);
assert(Object.keys(got.features.pieceKinds).includes('beam'));
assert.deepEqual(S.inspect(got.record).record,got.record);
assert.equal(S.template('42083').placements.length,0);
assert.equal(S.template('42083').source.setNumber,'42083');
assert.equal(S.template('42083').source.access,'private-study');
assert.throws(()=>S.template('unlisted'),/Choose a listed research set/);
assert(T.referenceQueue.every(entry=>S.template(entry.set).source.locator===''));
assert.throws(()=>S.inspect({schema:'wrong'}),/technic-source-study-v1/);
assert.throws(()=>S.inspect('{invalid'),/invalid/);
assert.throws(()=>S.inspect(' '.repeat(160001)),/160 KB/);
const update=(fn)=>{const data=JSON.parse(JSON.stringify(record));fn(data);return data;};
assert.throws(()=>S.inspect(update(r=>r.source.access='private-study')),/Original designs/);
assert.throws(()=>S.inspect(update(r=>{r.source.kind='official-instructions';r.source.setNumber='42083';r.source.access='original';})),/cannot be labelled original/);
assert.throws(()=>S.inspect(update(r=>r.source.locator='')),/Book\/page\/step/);
assert.throws(()=>S.inspect(update(r=>r.placements=[])),/1–100 modelled placements/);
assert.throws(()=>S.inspect(update(r=>r.steps=[])),/1–100 steps/);
assert.throws(()=>S.inspect(update(r=>r.steps[0].number=9)),/Step numbers/);
assert.throws(()=>S.inspect(update(r=>r.steps[0].add[0]='does-not-exist')),/not in the assembly/);
assert.throws(()=>S.inspect(update(r=>r.steps[1].add.push(r.steps[0].add[0]))),/only once/);
assert.throws(()=>S.inspect(update(r=>r.steps[1].add.pop())),/Every assembly placement/);
assert.throws(()=>S.inspect(update(r=>r.placements[0].part='missing-part-id')),/Unsupported connection geometry/);
assert.throws(()=>S.inspect(update(r=>r.placements[0].position=[.27,0,0])),/half-stud/);
assert.throws(()=>S.inspect(update(r=>r.placements[0].part='3743')),/nominal engineering part types/);
// Review flags or BOM supplied by the sender are not trusted.
const claimed=update(r=>{r.reviewed=true;r.verified=true;r.parts=[{id:'foo',quantity:9999}];});
const inspected=S.inspect(claimed);
assert.equal(inspected.record.reviewed,undefined);
assert.equal(inspected.record.verified,undefined);
assert.equal(inspected.record.parts,undefined);
assert.equal(inspected.readyForPublicLearning,false);
// A source claim may be accepted into local draft inspection but never
// elevated to a verified source just because the record says so.
const official=update(r=>{r.source={kind:'official-instructions',setNumber:'42083',
 locator:'Book 1, page 1, step 1 (user claim only)',creator:'LEGO',
 access:'private-study',note:'NOT independently checked'};});
const provisional=S.inspect(official);
assert.equal(provisional.record.source.setNumber,'42083');
assert.equal(provisional.sourceReview,'not-independently-verified');
assert.equal(provisional.readyForPublicLearning,false);
assert(S.template('42143').source.setNumber==='42143');
console.log('PASS source records: exact parts and steps, invalid input, provenance, false verification claims, source reuse controls and conservative pattern classification.');
