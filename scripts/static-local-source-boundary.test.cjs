'use strict';
const A=require('node:assert/strict'),Q=require('../cad-static-local-source-boundary'),r=(id,y=0)=>({id,modelId:id,position:[0,y,0],matrix:[1,0,0,0,1,0,0,0,1]}),mesh=(triangles)=>({faces:triangles.flatMap(t=>[...t.flat(),0,0,1])}),b=mesh([[[0,0,0],[1,0,1],[1,1,0]],[[0,1,1],[1,0,1],[0,0,0]]]),a=mesh([[[.25,1,.25],[.75,1,.25],[.5,1,.75]]]);
const c=Q.proof(r('a'),a,r('b'),b);A(c.eligible&&c.boundaryTriangles===1&&c.unresolvedTriangles===0);A.equal(c.solidNoncontainmentCertified,false);
const tiny=Q.proof(r('a',-(2**-45)),a,r('b'),b);A(!tiny.eligible&&tiny.unresolvedTriangles===1);A(Q.proof(r('a',2**-45),a,r('b'),b).strictTriangles===1);console.log('PASS exact dyadic local support and tiny penetration withheld');
