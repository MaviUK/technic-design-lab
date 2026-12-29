'use strict';
const A=require('node:assert/strict');
for(const [path,methods] of [
 ['../car-fixed-source-gap-study',['create']],
 ['../car-wide-surface-cladding-precise',['proposals','merge']],
 ['../car-directed-surface-cladding-precise',['proposals','merge']],
 ['../car-calibrated-append-ranker',['create']],
 ['../car-calibrated-holdout-projection',['create','compare']],
 ['../car-hull-surface-depth',['ranker']],
 ['../car-exact-source-evaluator',['create']],
 ['../car-candidate-access',['review']],
 ['../car-fascia-visibility',['create']],
 ['./cad-streamed-obj-pieces.cjs',['inspect','visit']],
 ['./cad-independent-role-depth.cjs',['parse','match','ownerMaps']],
 ['./calibrated-external-obj.cjs',['compareMask','project']]
]){const m=require(path);A(methods.every(k=>typeof m[k]==='function'),path);}
console.log('PASS exact calibrated research runtime dependency closure.');
