'use strict';
const A=require('node:assert/strict'),S=require('./cad-fixed-order-path-alternatives');
const X=[1,0,0],NX=[-1,0,0],Y=[0,1,0];
const groups=[{id:'a',ids:['a']},{id:'b',ids:['b']},{id:'c',ids:['c','d']}],byGroup=new Map(groups.flatMap(g=>g.ids.map(p=>[p,g.id]))),option=(direction,directionLabel,blockers=[])=>({direction,directionLabel,travelStuds:2,blockers:blockers.map(groupId=>({groupId}))}),paths=new Map([
 ['a',[option(X,'+X'),option(NX,'-X')]],['b',[option(X,'+X'),option(NX,'-X'),option(Y,'+Y')]],['c',[option(X,'+X'),option(NX,'-X',['a']),option(Y,'+Y')]]
]),graph={groups,byGroup,paths},assembly={singleDirections:g=>g.id==='b'?[X,NX]:[X,NX,Y]};
const a={number:1,placementIds:['a'],insertionDirection:NX,travelStuds:2},b={number:2,placementIds:['b'],insertionDirection:NX,travelStuds:2};
A.deepEqual(S.choices(b,new Set(['a']),graph,assembly),[{direction:X,removalLabel:'-X',travelStuds:2}]); // disallowed transverse rod direction
A.deepEqual(S.choices({placementIds:['c','d'],insertionDirection:NX,travelStuds:2},new Set(['a']),graph,assembly),[{direction:[0,-1,0],removalLabel:'+Y',travelStuds:2}]); // blocked reverse direction
A.throws(()=>S.choices({placementIds:['c'],insertionDirection:NX,travelStuds:2},new Set(['a']),graph,assembly),/membership/);
A.throws(()=>S.choices({...b,insertionDirection:Y},new Set(['a']),graph,assembly),/no longer admissible/);
const base={operations:2,rows:[{key:'1',added:1,prior:0,direction:NX,travelStuds:2,status:'no-prior-parts'},{key:'2',added:1,prior:1,direction:NX,travelStuds:2,status:'nonmating-boundaries-withheld'}]};
const good=S.search([a,b],base,graph,assembly,{pair:(m,f,v)=>{A.equal(m,'b');A.equal(f,'a');A.deepEqual(v,[2,0,0]);return {status:'separated-swept-part-bounds'};}});A.equal(good.improved,1);A.equal(good.physicalFitCertified,false);A.equal(good.sourceContinuousMotionAccepted,false);
const bad=S.search([a,b],base,graph,assembly,{pair:()=>({status:'withheld-boundary-interval'})});A.equal(bad.improved,0);A.equal(bad.counts['all-tested-directions-withheld'],1);
console.log('FIXED_ORDER_ALTERNATE_DIRECTION_COUPONS_OK');
