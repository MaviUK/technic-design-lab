'use strict';
const A=require('node:assert/strict'),P=require('node:path'),W=require('./leocad-check.cjs'),B=require('../cad-bridge'),N=require('../cad-native-parts');
const placements=[{id:'a',part:'32316',position:[0,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},{id:'b',part:'3710',position:[30,5,2],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},{id:'c',part:'3024',position:[-10,10,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}],steps=[['a'],['b'],['c']],out='/tmp/chapter-camera-control',plans=['left','right'].map(frontEnd=>W.plan(placements,out,{steps,frontEnd}));
for(const [index,p] of plans.entries()){
 A.deepEqual(p.cameras,B.cameras(placements,index?'right':'left'));A.equal(p.stepCameras.length,steps.length);A.equal(p.jobs.length,10+steps.length);A.equal(p.exported.ldr,B.exportModel(placements,{steps}).ldr);
 for(const [i,c] of p.stepCameras.entries()){
   const ids=new Set(steps.slice(0,i+1).flat()),records=p.exported.records.filter(r=>ids.has(r.id)),points=[];
   for(const r of records){const b=N.parts[r.part].boundsLdu;for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const v=[x,y,z].map((s,j)=>b.center[j]+s*b.size[j]/2);points.push(r.position.map((n,k)=>n+v.reduce((sum,q,j)=>sum+q*r.matrix[k*3+j],0)));}}
   const lo=[0,1,2].map(j=>Math.min(...points.map(q=>q[j]))),hi=[0,1,2].map(j=>Math.max(...points.map(q=>q[j])));A.deepEqual(c.nativeBounds,{min:lo,max:hi});A(c.target.every((v,j)=>Math.abs(v-(lo[j]+hi[j])/2)<1e-6));A(Math.abs(c.distance-Math.max(100,2.75*Math.hypot(...hi.map((x,j)=>x-lo[j]))))<1e-6);
   const d=c.position.map((x,j)=>x-c.target[j]);A(Math.abs(d.reduce((n,x,j)=>n+x*c.up[j],0))<1e-4);A(Math.abs(Math.hypot(...d)-c.distance)<1e-5);
   const job=p.jobs[10+i],idx=job.args.indexOf('--camera-position-ldraw');A(idx>=0&&job.args.includes('--orthographic')&&job.args.includes('--fade-steps')&&job.args.includes('--highlight'));A.deepEqual(job.args.slice(idx+1,idx+10),[...c.position,...c.target,...c.up].map(String));A.equal(job.args[job.args.indexOf('--from')+1],String(i+1));A.equal(job.args[job.args.indexOf('--to')+1],String(i+1));
 }
 A(p.stepCameras[0].distance<p.stepCameras[2].distance);A.deepEqual(W.plan(placements,out).stepCameras,[]);
}
console.log('CHAPTER_CAMERA_CONTROLS_PASS exact cumulative native bounds, both orientations, unchanged final cameras and chapter identity.');