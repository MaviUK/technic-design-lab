'use strict';
const A=require('node:assert/strict'),S=require('./cad-nonmating-insertion-path'),shift=(t,d)=>t.map(p=>p.map((v,i)=>v+d[i]));
const a=[[2,0,0],[3,0,0],[2,1,0]],b=[[0,0,0],[1,0,0],[0,1,0]];
A(S.separated(a,b,[0,0,0]).separated);A(S.separated(shift(a,[-4,0,0]),b,[0,0,0]).separated);A(!S.separated(a,b,[4,0,0]).separated,'Interior time contact must not be declared clear');
const c=[[2,2,0],[3,2,0],[2,3,0]],d=[[2,-2,0],[3,-2,0],[2,-1,0]];A(S.separated(c,d,[4,4,0]).separated,'Swept bounding-box overlap may be eliminated by nonoverlapping time intervals');
const p=[[0,0,0],[2,0,0],[0,2,0]],q=[[1.5,2,0],[2,1.5,0],[2,2,0]];A(S.separated(p,q,[0,0,0]).separated,'Coplanar axis separation missing');
const e=[[2,0,0],[3,0,0],[2,1,0]],f=[[1,0,0],[2,0,0],[1,1,0]];A(!S.separated(e,f,[0,0,0]).separated,'Endpoint contact must remain withheld');
const g=shift(b,[0,0,3]);A(S.separated(b,g,[0,0,0]).separated);A(!S.separated(g,b,[0,0,3]).separated,'Start-plane contact must remain withheld');A.equal(S.flags.sourceContinuousMotionAccepted,false);console.log('CONTINUOUS_NONMATING_TRIANGLE_EXACT_COUPONS '+JSON.stringify({midpathContactWithheld:true,endpointContactWithheld:true,startingContactWithheld:true,timeIntervalSeparated:true,coplanarSeparated:true,physicalFitCertified:false}));
