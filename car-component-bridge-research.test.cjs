'use strict';
const A=require('node:assert/strict'),C=require('./connections'),G=require('./car-component-bridge-research');
const p=(id,position)=>({id,part:'32523',position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
const direct=[p('a',[4,2,0]),p('b',[4,2,1])],d=C.validateAssembly(direct);A.equal(d.components.length,2);A(d.issues.every(x=>x.code==='DISCONNECTED'));
const options=G.enumerate(direct,{near:q=>q[0]>=2&&q[0]<=6,maxPoses:10000,maxOptions:10000,tag:'direct-control'});const valid=options.options.filter(o=>o.kind==='direct').map(o=>G.validate(direct,o)).filter(Boolean);A(valid.length&&valid.every(x=>x.components===1&&x.newMates.length===2));
const separated=[p('c',[4,2,0]),p('d',[4,4,0])],s=C.validateAssembly(separated);A.equal(s.components.length,2);A(s.issues.every(x=>x.code==='DISCONNECTED'));const beams=G.enumerate(separated,{near:q=>q[0]>=2&&q[0]<=6,maxPoses:30000,maxOptions:10000,tag:'beam-control'});const stock=beams.options.filter(o=>o.kind==='stock').filter(o=>G.validate(separated,o));A(stock.length);const x=G.validate(separated,stock[0]);A.equal(x.newMates.length,4);A.equal(x.components,1);
const forged={...stock[0],roots:stock[0].roots.slice(1)};A.equal(G.validate(separated,forged),null);const truncated=G.enumerate(separated,{maxPoses:1,tag:'bound-control'});A(truncated.stats.poseLimited);
console.log('GENERIC_COMPONENT_BRIDGE_CONTROLS_PASS '+JSON.stringify({direct:valid.length,stock:stock.length,sourceFitCertified:false,physicalFitCertified:false}));
