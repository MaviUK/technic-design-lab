'use strict';
const A=require('node:assert/strict'),S=require('./cad-nonmating-insertion-path');
function range(a,b,v,start,end){const q=S.translationRange(v,start,end),moving=q.translated?a.map(p=>p.map((n,i)=>n+q.endOffset[i])):a;return S.separated(moving,b,q.travel);}
const a=[[1,0,0],[2,0,0],[1,1,0]],b=[[0,0,0],[1,0,0],[0,1,0]],c=[[2,0,0],[3,0,0],[2,1,0]],v=[-4,0,0];
A(!range(a,b,v,0,1).separated);A(range(a,b,v,0,.99).separated);A(!range(a,b,v,1,1).separated);
A(!range(c,b,[4,0,0],0,1).separated);A(!range(c,b,[4,0,0],0,.99).separated);A(range(c,b,[4,0,0],1,1).separated);
A.throws(()=>S.translationRange(v,.9,.1),/Invalid/);A.throws(()=>S.translationRange([Infinity,0,0],0,1),/Invalid/);
let state=734911,rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
for(let i=0;i<10000;i++){
 const start=rand()*.8,end=start+rand()*(1-start),t=start+rand()*(end-start),velocity=[0,0,0];velocity[i%3]=(rand()-.5)*20;
 const A0=Array.from({length:3},()=>[rand()*2,rand()*2,rand()*2]),p=A0[0].map((x,k)=>x-velocity[k]*(1-t)),B0=[p,[p[0]+1,p[1],p[2]],[p[0],p[1]+1,p[2]]];
 A(!range(A0,B0,velocity,start,end).separated,'Known source boundary time contact was incorrectly separated');
}
A.equal(S.flags.physicalFitCertified,false);console.log('CONTINUOUS_SOURCE_INTERVAL_COUPONS_OK 10000 known-contact subintervals');
