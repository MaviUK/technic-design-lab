'use strict';
const A=require('node:assert/strict'),C=require('../connections'),S=require('../car-nominal-support-paths');
const one=C.beamCoupon({beam:'32524',pin:'2780',index:0,secondPin:false}),two=C.beamCoupon({beam:'32524',pin:'2780',index:0,secondPin:true});
A(one.validation.ok&&two.validation.ok);let a=S.graph(one.placements,['beam-a'],['beam-b']),b=S.graph(two.placements,['beam-a'],['beam-b']);
A.equal(a.summary.partCutCount,1);A.equal(a.summary.mateCutCount,2);A.equal(a.summary.partLossSum,1);A.equal(a.summary.mateLossSum,2);A.deepEqual(a.summary.vulnerablePartTargets,['beam-b']);A.deepEqual(a.summary.vulnerableMateTargets,['beam-b']);A.equal(b.summary.partCutCount,0);A.equal(b.summary.mateCutCount,0);A(S.compare(a,b).eligible);A(!S.compare(b,a).eligible);A(!S.compare(a,a).eligible);A.equal(S.cross(a,'beam-a','beam-b').count,3);A.equal(S.cross(b,'beam-a','beam-b').count,0);A.throws(()=>S.graph(one.placements,['bad'],['beam-b']));
const translated=one.placements.map(p=>({...p,position:[p.position[0]+10,p.position[1],p.position[2]]}));A.deepEqual(S.graph(translated,['beam-a'],['beam-b']).summary,a.summary);
console.log('Support path single/double exact pin coupons passed; no physical strength inference.');
