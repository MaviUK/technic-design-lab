'use strict';
const A=require('node:assert/strict'),C=require('./connections'),P=require('./car-coordinated-pin-seats');
const Y=[0,1,0],X=[1,0,0],p=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:Y,along:X,colour_key:'unspecified'}),raw=[p('low','32316',0,0,0),p('high','32316',0,1,0),p('a','2780',0,.5,0),p('b','2780',1,.5,0),p('c','2780',2,.5,0)];
A(C.validateAssembly(raw).ok);const rows=P.options(raw,new Set(['a','b','c']));A(rows.length>0);A(rows.some(x=>x.requires.length>0));A(rows.some(x=>x.requires.length===0));const plans=P.plans(rows);A(plans.some(x=>x.length===2));A(plans.every(P.groupOK));
const valid=plans.map(g=>P.apply(raw,new Map(g.map(x=>[x.id,x.to])))).filter(Boolean);A(valid.length>0);A(valid.every(v=>v.raw.length===raw.length&&C.validateAssembly(v.retained).ok));A.equal(P.apply(raw,new Map([['a',{...raw[2],position:[100,.5,0]}]])),null);
A.equal(P.apply(raw,new Map([['a',{...raw[2],part:'3673'}]])),null);
const g={id:'a',from:raw[2],to:{...raw[2],position:[1,.5,0]},seats:['a','b'],requires:['b']},h={id:'b',from:raw[3],to:{...raw[3],position:[3,.5,0]},seats:['c','d'],requires:[]};A(!P.groupOK([g]));A(P.groupOK([g,h]));A(!P.groupOK([g,{...h,to:raw[2]}]) ,'identity ID swap is not geometry progress');
A.deepEqual(P.metrics({stats:{residualParts:2},blockedCore:[{paths:[{blockers:[{groupId:'x'},{groupId:'y'}]},{blockers:[{groupId:'x'}]}]}]}),{residual:2,minBlocked:1,mandatory:1});console.log('Coordinated pin seat enumeration, dependencies and connected exact original host graph pass.');
