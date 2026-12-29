'use strict';
const A=require('node:assert/strict'),Ordinary=require('./cad-rigid-access'),Research=require('./cad-rigid-access-expanded-research'),Fixture=require('./car-native-rear-jackshaft-fixture.cjs'),hash=require('./car-access-sha256').hash;
for(const flag of [1,'yes',null,{}])A.throws(()=>Research.create(hash,{expandedResidualSearch:flag}));
for(const name of ['hatchback','van','pickup']){
 const p=Fixture.original(name).placements,ordinary=Ordinary.create(hash),research=Research.create(hash,{expandedResidualSearch:true}),a=ordinary.analyse(p),b=research.analyse(p);
 A.equal(a.stats.residualParts,0);A.deepEqual(a,b);A.deepEqual(research.verify(p,b),b);A.equal(research.policy.maxClusterParts,24);A.equal(research.expandedPolicy.maxClusterParts,47);
}
console.log('PASS unchanged nominal search and exact chapter replay on all three mounted chassis fixtures');
