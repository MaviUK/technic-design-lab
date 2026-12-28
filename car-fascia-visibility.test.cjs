'use strict';
const A=require('node:assert/strict'),G=require('./car-fascia-visibility'),N=require('./car-nine-view-evaluation');
const size=N.WIDTH*N.HEIGHT,owner=new Int32Array(size).fill(-1),ambiguous=new Uint8Array(size),mask=new Uint8Array(size),base=new Float64Array(size).fill(-Infinity),later=base.slice(),i=20*N.WIDTH+20,j=i+1,k=i+2,u=i+3;
for(const p of [i,j,k,u]){owner[p]=0;mask[p]=1;base[p]=2;later[p]=2;}owner[k]=1;ambiguous[u]=1;
const c={role:'headlight',box:{left:0,top:0,width:1,height:1}},r={left:20,top:20,scale:1},ref={width:4,height:1};
const q=G.cuePixels(c,r,ref,{mask},owner,ambiguous,[{id:'lamp'},{id:'body'}],{lamp:'headlight',body:'body'});A.deepEqual(q,{indices:[i,j],ids:['lamp']});
later[i]=2.1;later[j]=2+1e-8;later[k]=3;A.deepEqual(G.depthLoss(base,later,q.indices),[i]);
const a={role:'headlight',targetSamples:10,matchedSamples:4,overlapPercent:20,boxHits:[2,2]};A(G.nominalPass([a],[{...a,matchedSamples:5,boxHits:[2,3]}]));A(!G.nominalPass([a],[{...a,matchedSamples:5,boxHits:[0,5]}]));
const bar={...a,lightBar:{longestUninterruptedColumns:3}};A(!G.nominalPass([bar],[{...bar,lightBar:{longestUninterruptedColumns:2}}]));A(G.create({placements:[],featureCues:{features:[]}},null,null).compare({}).eligible);console.log('PASS exact cue owner, ambiguous owner withholding, occluding positive depth, paired-lamp and continuous bar protection, no-feature bypass.');
