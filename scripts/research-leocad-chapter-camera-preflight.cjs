#!/usr/bin/env node
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),B=require('../cad-bridge'),N=require('../cad-native-parts'),H=require('../car-access-sha256'),Chapter=require('./leocad-chapter-camera.cjs'),Worker=require('./leocad-check.cjs');
const file=process.argv[2];A(file,'Exact CAD input required');const input=JSON.parse(fs.readFileSync(file)),raw=input.placements,groups=input.cadStepGroups,AIM='1976ef7acb2ba7b238b1b9593722bbf40e28fa2994db28806220a324268a7863';
A.equal(H.hash(JSON.stringify(raw)),AIM);A.equal(raw.length,441);A.equal(groups.length,20);
const original=B.exportModel(raw,{steps:groups}),p=Worker.plan(raw,'/tmp/preflight-cameras',{frontEnd:input.frontEnd,steps:groups,libpath:'/tmp/native-library'});A.equal(p.exported.ldr,original.ldr);A.deepEqual(p.exported.inventory,original.inventory);A.equal(p.jobs.length,30);A.deepEqual(p.cameras,B.cameras(raw,input.frontEnd));A.equal(p.chapterCameras.length,20);
for(const [i,c]of p.cameras.entries()){const j=p.jobs[i+1];A.equal(j.id,c.id);A.deepEqual(j.args.slice(-9),[...c.position,...c.target,...c.up].map(String));}
for(const r of original.records){
 const b=N.parts[r.part].boundsLdu,points=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const v=[x,y,z].map((s,i)=>b.center[i]+s*b.size[i]/2);points.push(r.position.map((t,i)=>t+v.reduce((sum,w,j)=>sum+w*r.matrix[i*3+j],0)));}
 const box=Chapter.sourceBox(r);for(let i=0;i<3;i++){A(Math.abs(box.min[i]-Math.min(...points.map(p=>p[i])))<1e-8);A(Math.abs(box.max[i]-Math.max(...points.map(p=>p[i])))<1e-8);}
}
const byId=new Map(original.records.map(r=>[r.id,r])),visible=[];
for(const [i,c]of p.chapterCameras.entries()){
 visible.push(...groups[i].map(id=>Chapter.sourceBox(byId.get(id))));A.equal(c.visiblePlacements,visible.length);A.equal(c.step,i+1);A.equal(c.orthographic,true);A(Math.abs(c.distanceLdu-Math.max(100,c.diagonalLdu*2.5))<1e-5);
 for(let j=0;j<3;j++){A(Math.abs(c.sourceBoundsLdu.min[j]-Math.min(...visible.map(b=>b.min[j])))<1e-5);A(Math.abs(c.sourceBoundsLdu.max[j]-Math.max(...visible.map(b=>b.max[j])))<1e-5);}
 const job=p.jobs[10+i];for(const flag of ['--fade-steps','--highlight','--orthographic','--camera-position-ldraw'])A(job.args.includes(flag));A.equal(job.args[job.args.indexOf('--from')+1],String(i+1));A.equal(job.args[job.args.indexOf('--to')+1],String(i+1));A.deepEqual(job.args.slice(-9),[...c.position,...c.target,...c.up].map(String));
}
const bad=groups.map(g=>g.slice());bad[0][0]='unknown';A.throws(()=>Chapter.chapterCameras(original,bad,p.cameras.find(c=>c.id==='front-left')),/Unknown or repeated/);A.throws(()=>Chapter.chapterCameras(original,groups.slice(0,-1),p.cameras.find(c=>c.id==='front-left')),/Complete explicit/);
console.log('CHAPTER_CAMERA_PREFLIGHT '+JSON.stringify({parts:raw.length,chapters:p.chapterCameras.length,exactNativeBounds:true,sourceStep4:p.chapterCameras[3],unchangedLdr:true,unchangedFixedCameraPoses:true,actualRenderingAccepted:false,physicalFitCertified:false}));
