'use strict';
const A=require('node:assert/strict'),G=require('./car-incremental-fixed-body-motion'),X=require('./car-cross-group-source-envelopes');
const v=[[105,17,-3],[110,20,-6],[112,15,5]],pivot=[100,10,2],rad=Math.PI/180;
for(const type of ['left','right','rear','tie'])for(const lever of [-1,1])for(const range of G.segments(type==='rear'?[0,360]:[-8,10],type==='rear'?15:2)){
 const box=G.sweptBox(v,type,pivot,lever,range);for(let i=0;i<=50;i++){const t=(range[0]+(range[1]-range[0])*i/50)*rad,c=Math.cos(t),s=Math.sin(t);for(const [x,y,z] of v){let p;if(type==='rear')p=[pivot[0]+(x-pivot[0])*c-(y-pivot[1])*s,pivot[1]+(x-pivot[0])*s+(y-pivot[1])*c,z];else if(type==='tie')p=[x+lever*20*(c-1),y,z+lever*20*s];else p=[pivot[0]+(x-pivot[0])*c-(z-pivot[2])*s,y,pivot[2]+(x-pivot[0])*s+(z-pivot[2])*c];A(p.every((n,d)=>n>=box.min[d]&&n<=box.max[d]));}}}
A.throws(()=>G.sweptBox([], 'tie',null,1,[-8,8]));A.throws(()=>G.sweptBox(v,'tie',null,2,[-8,8]));A.throws(()=>G.sweptBox(v,'left',null,1,[-8,8]));A.throws(()=>G.segments([8,-8],2));A.equal(G.margin({min:[0,0,0],max:[1,1,1]},{min:[1,0,0],max:[2,1,1]}),0);
// Off-midpoint sweep passes near x=0 at 90 degrees even though start/end do not.
const full=G.sweptBox([[10,0,0]],'rear',[0,0,0],0,[0,180]);A(full.max[1]>10&&full.min[1]<0);
const mesh={faces:[0,0,0,2,0,0,0,2,0,0,0,0]},r=(id,p)=>({id,modelId:'a',position:p,matrix:[1,0,0,0,1,0,0,0,1]}),meshes=new Map([['a',mesh]]);
const moving=[{id:'motion',group:'left',intervals:[{range:[-8,8],box:{min:[-1,-1,-1],max:[4,4,4]}}]}],report=G.screen([r('clear',[10,0,0]),r('overlap',[3,0,0]),r('touch',[4,0,0])],moving,meshes);
A.equal(report.checkedIntervals,3);A.equal(report.strictlySeparated,1);A.equal(report.unresolved,2);A.throws(()=>G.screen([r('motion',[10,0,0])],moving,meshes));A.throws(()=>G.screen([r('missing',[0,0,0])],moving,new Map()));A.equal(G.flags.physicalFitCertified,false);A.equal(G.flags.releaseEligible,false);console.log('PASS analytic source swept bounds, signed tie, complete time subdivisions, touching/overlap withheld, actual native triangle gap controls.');
