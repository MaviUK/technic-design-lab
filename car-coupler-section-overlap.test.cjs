'use strict';
const A=require('node:assert/strict'),S=require('./car-coupler-section-overlap');
function box(lo,hi){const v=Array.from({length:8},(_,i)=>[0,1,2].map(j=>i&(1<<j)?hi[j]:lo[j]));return [[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]].map(t=>t.map(i=>v[i]));}
const a=box([0,0,0],[2,2,4]);
for(const [label,b,expect,area] of [['contact',box([2,0,0],[3,2,4]),'no-positive-material-overlap-in-sampled-sections',null],['clearance',box([3,0,0],[4,2,4]),'no-positive-material-overlap-in-sampled-sections',null],['penetration',box([1.5,0,0],[3,2,4]),'source-material-overlap-observed',1]]){
 const r=S.diagnose(a,b,{lo:0,hi:4});A.equal(r.classification,expect,label);A.equal(r.maxOverlapAreaLdu2,area);A.equal(r.sampledSections,r.resolvedSections);A.equal(r.physicalFitCertified,false);
 console.log('COUPLER_SECTION_UNIT '+JSON.stringify({label,classification:r.classification,overlap:r.maxOverlapAreaLdu2}));
}
const hollow=box([-3,-3,0],[3,3,4]).concat(box([-1,-1,0],[1,1,4])),inset=box([-1,-1,0],[1,1,4]);const r=S.diagnose(hollow,inset,{lo:0,hi:4});A.equal(r.classification,'no-positive-material-overlap-in-sampled-sections');
const open=a.slice(0,-2);A.equal(S.diagnose(open,inset,{lo:0,hi:4}).classification,'unresolved-contour-or-sampling');
A.throws(()=>S.slice(a,0),/vertex/);
