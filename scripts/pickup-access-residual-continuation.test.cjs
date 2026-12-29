'use strict';
const A=require('node:assert/strict'),R=require('../cad-rigid-access'),F=require('../car-native-rear-jackshaft-fixture.cjs'),hash=require('../car-access-sha256').hash;
for(const x of [-1,5,2.3,NaN])A.throws(()=>R.create(hash,{continuationRounds:x}));
for(const n of ['hatchback','van','pickup']){
 const raw=F.original(n).placements,base=R.create(hash),extended=R.create(hash,{continuationRounds:4}),a=base.analyse(raw),b=extended.analyse(raw);
 A.equal(a.stats.residualParts,0);A.equal(b.stats.residualParts,0);A.deepEqual(b.continuation,{requested:4,rounds:[],physicalFitCertified:false});const {continuation,...rest}=b;A.deepEqual(rest,a);A.deepEqual(extended.verify(raw,b),b);
}
console.log('PICKUP_ACCESS_CONTINUATION_DEFAULT_PASS');
