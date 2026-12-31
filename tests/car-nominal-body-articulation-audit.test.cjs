'use strict';
const A=require('node:assert/strict'),C=require('../connections'),J=require('../car-nominal-body-articulation-audit');
const seat=(point,axis,type='pin-joint')=>({point,axis,type}),z=[0,0,1],x=[1,0,0],o=[0,0,0];
const cases=[
 ['single round pivot',[seat(o,z)],1,1],
 ['two distinct parallel round pins',[seat(o,z),seat([2,0,0],z)],0,1],
 ['two coaxial nominal seats are not two rotational anchors',[seat(o,z),seat([0,0,2],z)],1,1],
 ['orthogonal circular axes',[seat(o,z),seat(o,x)],0,0],
 ['one exact keyed seat restrains rotation but not axial sliding',[seat(o,z,'keyed')],0,1],
 ['single nominal stud neglecting friction',[seat(o,z,'stud-clutch')],1,1],
 ['two distinct nominal studs',[seat(o,z,'stud-clutch'),seat([1,0,0],z,'stud-clutch')],0,1],
 ['oblique exact nominal axis',[seat([2,3,4],[.6,.8,0])],1,1]
];
for(const [name,seats,rotation,translation] of cases)for(const origin of [[0,0,0],[4,3,2],[-20,10,4]]){
 const r=J.idealised(seats,origin);A.equal(r.rotationNullity,rotation,name);A.equal(r.translationNullity,translation,name);A.equal(r.possibleIdealisedRotationAxes.length,rotation);A.equal(r.physicalFitCertified,false);A.equal(r.frictionResistanceInferred,false);A.equal(r.axialRetentionInferred,false);
}
const one=C.beamCoupon({secondPin:false}),two=C.beamCoupon({secondPin:true});A(one.validation.ok&&two.validation.ok&&one.validation.components.length===1&&two.validation.components.length===1);
const a=J.audit(one.placements,['beam-a']),b=J.audit(two.placements,['beam-a']);A(a.summary.possibleIdealisedRotationTargets.includes('beam-b'));A(!b.summary.possibleIdealisedRotationTargets.includes('beam-b'));
A(a.groups.some(g=>g.targets.includes('beam-b')&&g.discovery.some(d=>d.kind!=='local-fixed-neighbours')&&g.idealised.rotationNullity===1));A(b.groups.every(g=>!g.targets.includes('beam-b')||g.idealised.rotationNullity===0));
const d=J.compare(a,b);A(d.nonRegressionOnRetainedTargets&&d.clearedRetainedTargets.includes('beam-b'));const reverse=J.compare(b,a);A(!reverse.nonRegressionOnRetainedTargets&&reverse.newlyFlaggedRetainedTargets.includes('beam-b'));
const intended=J.audit(one.placements,['beam-a'],{movingIds:['beam-b']});A(!intended.summary.possibleIdealisedRotationTargets.includes('beam-b'));A(intended.groups.some(g=>g.containsDeclaredOrWheelMotion&&g.idealised.rotationNullity===1));
A.throws(()=>J.audit(one.placements,['beam-a'],{movingIds:['forged']}),/unknown declared moving/);A.throws(()=>J.idealised([seat(o,[0,0,0])]),/invalid nominal axis/);
console.log('NOMINAL_ROTATION_MATRIX_AND_EXACT_REAL_STOCK_COUPONS '+JSON.stringify({idealisedCases:cases.length,onePin:a.summary.possibleIdealisedRotationTargets,twoPins:b.summary.possibleIdealisedRotationTargets,retainedClear:d.clearedRetainedTargets,physicalFitCertified:false,loadedMotionCertified:false}));
