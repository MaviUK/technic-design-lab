const assert=require('node:assert/strict'),F=require('./cad-feedback-benchmark.cjs');
assert.deepEqual(F.selectedTypes(),[['van','left'],['hatchback','right']]);
const shards=['van','hatchback'].flatMap(t=>F.selectedTypes(t));assert.deepEqual(shards,F.selectedTypes());assert.equal(new Set(shards.map(x=>x[0])).size,2);
assert.throws(()=>F.selectedTypes('coupe'));assert.throws(()=>F.selectedTypes(''));assert.throws(()=>F.selectedTypes('van,hatchback'));
console.log('Feedback vehicle shards exactly preserve both original synthetic benchmarks and reject unknown shards.');
