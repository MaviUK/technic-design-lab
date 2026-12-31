'use strict';
const A=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),Q=require('./car-multiview-depth-edge-research'),W=N.WIDTH,H=N.HEIGHT,n=W*H;
const f={u:[1,0,0],v:[0,0,1],n:[0,1,0],scale:1,ox:40,oy:50,pose:{id:'overhead'}},target=new Float64Array(n).fill(-Infinity),actual=new Float64Array(n).fill(-Infinity),registered=new Uint8Array(n),foreground=new Uint8Array(n),modelMask=new Uint8Array(n);
for(let y=40;y<50;y++)for(let x=40;x<50;x++){let i=y*W+x;target[i]=5;actual[i]=2;registered[i]=foreground[i]=modelMask[i]=1;}
const s={f,target,actual,registered,foreground,modelMask,basis:'uploaded-photo'},objective=Q.makeObjective([s],0),box=y=>({cells:[{box:{min:[0,0,0],max:[10,y,10]}}]});
A.deepEqual(Q.project(f,0)(box(5).cells[0].box),{rect:[40,40,50,50],z:5});A.deepEqual(Q.project(f,1)(box(5).cells[0].box),{rect:[40,40,50,50],z:4});
const ideal=objective(box(5)),low=objective(box(3)),outside=objective(box(12)),behind=objective(box(1));A(ideal.hit>low.hit&&ideal.score>low.score&&low.hit>0);A.equal(outside.hit,0);A.equal(behind.hit,0);
const q=new Float64Array(n);q[41*W+41]=2.5;A.equal(Q.sumTable(q)([40,40,42,42]),2.5);
A.throws(()=>Q.makeObjective([{...s,basis:'generated-estimate'}],0));A.throws(()=>Q.makeObjective([],0));A.throws(()=>Q.makeObjective([s],0,'rear'));A(Q.makeObjective([s],0,'overhead')(box(5)).hit>ideal.hit);const shifted={cells:[{box:{min:[40,0,0],max:[50,5,10]}}]};A.equal(objective(shifted).hit,0);
console.log('MULTIVIEW_DEPTH_EDGE_CONTROL_PASS '+JSON.stringify({ideal,low,outside,behind,physicalFitCertified:false}));
