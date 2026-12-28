'use strict';
const A=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),G=require('./car-fixed-source-gap-study');
const W=N.WIDTH,H=N.HEIGHT,at=(x,y)=>y*W+x,m=new Uint8Array(W*H);
for(let y=20;y<40;y++)for(let x=30;x<50;x++)m[at(x,y)]=1;
const distance=G._distance(m),before=m.slice();
for(let y=26;y<29;y++)for(let x=36;x<40;x++)before[at(x,y)]=0;
for(let y=20;y<23;y++)for(let x=44;x<46;x++)before[at(x,y)]=0;
const b=G._metrics(m,before,distance);
A.equal(b.missed,18);A.equal(b.internalPixels,12);A.equal(b.largest,12);A.equal(b.largestInternal,12);A.equal(b.components,2);
const candidate=before.slice();for(let y=26;y<29;y++)for(let x=36;x<40;x++)candidate[at(x,y)]=1;const c=G._metrics(m,candidate,distance);
A.equal(c.missed,6);A.equal(c.largest,6);A.equal(c.internalPixels,0);A.equal(b.deep-c.deep,12);A(c.weighted<b.weighted);
const unrelated=candidate.slice();unrelated[at(90,90)]=1;A.deepEqual(G._metrics(m,unrelated,distance),c); // original exact silhouette gate must reject excess, never this auxiliary metric alone
A.throws(()=>G._distance(new Uint8Array(W*H).fill(1)));
console.log('Exact foreground gap components, deep recovery, boundary distinction and independent excess gate control passed.');
