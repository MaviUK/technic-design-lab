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

// Projection-only priority: two original missing samples; one later occupied.
const prior=new Uint8Array(81);prior[4*9+4]=1;const component={pixels:[4*9+4,4*9+5,5*9+5]};
const overhead={scale:1,ox:0,oy:8,u:[1,0,0],v:[0,0,1]},hint=G.focus(component,prior,overhead,7,9,9),box=(lo,hi)=>({min:lo,max:hi});
A.equal(hint.total,2);A.equal(hint.points([[5.5,8,3.5]]),0);A(hint.points([[0,8,0]])>0);
const close=box([5,14,2],[6,15,4]),far=box([0,14,0],[1,15,1]);A.deepEqual(hint.boxes([close]),{hits:2,distance:0});A.equal(hint.boxes([close,close]).hits,2);A.equal(hint.boxes([far]).hits,0);A(hint.boxes([far]).distance>0);
const side={scale:1,ox:0,oy:8,u:[1,0,0],v:[0,1,0]};const v=G.focus(component,prior,side,7,9,9);A.equal(v.points([[5.5,10.5,9]]),0);A(v.points([[5.5,4.5,9]])>0);A.throws(()=>G.focus({pixels:[81]},prior,overhead,0,9,9),/Invalid frozen/);A.throws(()=>G.focus(component,prior,{...overhead,scale:0},0,9,9),/Invalid fixed/);const all=new Uint8Array(prior);for(const i of component.pixels)all[i]=1;A.equal(G.focus(component,all,overhead,0,9,9).total,0);
console.log('PASS target-derived camera priority, occupancy exclusion, ground shift and union without double count.');
