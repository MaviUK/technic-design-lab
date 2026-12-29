'use strict';
const A=require('node:assert/strict'),C=require('./car-rear-coupler-source-profile');
const triangle=[[0,0,-.25],[4,0,-.25],[0,4,-.25]],upper=triangle.map(p=>[p[0],p[1],.25]);
A.deepEqual(C.ray([triangle,upper,triangle],.3,.8),[-.25,.25]);A.deepEqual(C.ray([triangle],4,4),[]);A.deepEqual(C.bounds([triangle,upper]),{lo:[0,0,-.25],hi:[4,4,.25],size:[4,4,.5],center:[2,2,0]});
const p=C.tris({faces:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,0])},C.matrixForAxis(0),[0,0,3]);A.deepEqual(p,[[[0,0,3],[0,0,4],[1,0,3]]]);
console.log('PASS exact-axis transform, finite bounds and ray/duplicate-face observations');
