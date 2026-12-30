'use strict';
const A=require('node:assert/strict'),Engine=require('./car-blocked-frame-interface-release');
const s={vulnerablePartTargets:['a'],vulnerableMateTargets:['b'],partLossSum:9,mateLossSum:8,maxPartLoss:4,maxMateLoss:3},wrap=summary=>({summary});
A.equal(Engine.supportDeficit(wrap(s),wrap(s)).cost,0);
const bad={...s,vulnerablePartTargets:['a','c'],vulnerableMateTargets:['b','c'],partLossSum:11,mateLossSum:9,maxPartLoss:5};const d=Engine.supportDeficit(wrap(s),wrap(bad));A.deepEqual(d.extra,['c']);A.equal(d.cost,204);
const improved={...bad,vulnerableMateTargets:['b'],mateLossSum:8,maxPartLoss:4};A(Engine.supportDeficit(wrap(s),wrap(improved)).cost<d.cost);A.equal(Engine.supportDeficit(wrap(s),wrap({...s,partLossSum:5,mateLossSum:5})).cost,0);
console.log('EXACT_ORIGINAL_SUPPORT_DEFICIT_COUPONS_OK');
