'use strict';
const A=require('node:assert/strict'),G=require('../car-observed-gap-components');
const w=8,h=6,t=new Uint8Array(w*h),m=new Uint8Array(w*h);
for(let y=1;y<5;y++)for(let x=1;x<7;x++)t[y*w+x]=m[y*w+x]=1;
for(const i of [18,19,26,27,14,15])m[i]=0;
let groups=G.components(t,m,w,h);
A.deepEqual(groups.map(x=>[x.size,x.internal,x.bounds]),[[4,true,[2,2,3,3]],[1,false,[6,1,6,1]]]);
const target=groups[0],addition=new Uint8Array(w*h);addition[18]=addition[7]=1;
A.equal(G.newlyCovered(target,m,addition),1);A.equal(G.remaining(target,m),4);m[18]=1;A.equal(G.remaining(target,m),3);A.equal(G.newlyCovered(target,m,addition),0);
const a=new Uint8Array(12).fill(1),b=a.slice();b[3]=b[4]=0;A.deepEqual(G.components(a,b,4,3).map(x=>x.size),[1,1]);
const main={pixels:Array.from({length:20},(_,i)=>i),size:20,internal:true,referenceFraction:.2};const larger={...main,size:25,referenceFraction:.1};A.equal(G.priority([{id:'front',groups:[main]},{id:'left',groups:[larger]}]).id,'front');
A.throws(()=>G.components(a,b,3,3),/mask/);console.log('PASS fixed component connectivity, image boundaries, normalized target choice, exact once-only recovery.');

const second={...main,pixels:Array.from({length:18},(_,i)=>i+50),size:18,referenceFraction:.18},views=[{id:'front',groups:[main,second]},{id:'left',groups:[larger]},{id:'rear',groups:[{...main,internal:false}]}];
A.deepEqual(G.priorities(views).map(q=>[q.id,q.size]),[['front',20],['left',25]]);A.deepEqual(G.atRank(views,0),G.priority(views));A.equal(G.atRank(views,1).id,'left');A.equal(G.atRank(views,2),null);A.throws(()=>G.atRank(views,-1),/rank/);A.throws(()=>G.atRank(views,4),/rank/);A.throws(()=>G.atRank(views,1.5),/rank/);A.deepEqual(G.priorities(views.slice().reverse()),G.priorities(views));console.log('PASS bounded distinct-view alternate component ordering; original largest rank unchanged.');
