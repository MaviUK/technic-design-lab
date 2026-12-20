const assert=require('node:assert/strict');
const T=require('./technique-library.js'),C=require('./connections.js'),M=require('./editor-model.js');
assert.deepEqual(T.records.map(x=>x.id),['two-beam-pin','supported-axle','spur-gear-pair','rolling-frame']);
assert.equal(T.referenceQueue.length,6);
assert(T.referenceQueue.every(x=>x.status==='reference-only'));
assert(new Set(T.referenceQueue.map(x=>x.set)).size===6);
for(const entry of T.records){
 const result=T.build(entry.id),data=T.summary(entry.id);
 assert.equal(result.techniqueId,entry.id);
 assert.equal(result.status,'nominal-pass',entry.id);
 assert.equal(result.validation.ok,true,entry.id+': '+JSON.stringify(result.validation.issues));
 assert.equal(data.nominalStatus,'nominal-pass');
 assert.equal(result.placements.length,data.partCount);
 assert(result.parts.length>0);
 assert(result.placements.every(p=>M.clean(p)));
 assert.deepEqual(C.validateAssembly(result.placements).issues,[]);
 assert(entry.provenance.includes('not extracted from an official set'));
 // Every build creates an independent editable model; modifying one must not mutate another.
 const again=T.build(entry.id);
 assert.notStrictEqual(result.placements,again.placements);
 assert.deepEqual(result.placements,again.placements);
}
assert.throws(()=>T.build('42083'),/Unknown construction technique/);
assert.throws(()=>T.summary('missing'),/Unknown construction technique/);
assert(T.records.every(t=>!/\bverified physical\b/i.test(t.purpose)));
console.log('PASS technique library: 4 original nominal coupons, no false premium-set provenance, independent models and valid parts lists.');
