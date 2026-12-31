'use strict';
/* Exact mapped 483-part research vehicle, neutral fitted diagnostic frames.
 * This verifies illustration visibility only, never uploaded-photo likeness
 * or actual physical assembly. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),V=require('../car-fixed-view-visuals'),Access=require('../car-candidate-access'),I=require('../car-instruction-illustrator'),Book=require('../car-instruction-booklet'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256');
(async()=>{
 const spec=JSON.parse(fs.readFileSync(P.join(__dirname,'../research/instruction-seated-xray/saloon.json'))),{design,target,expected}=spec,meshes=await Assets.load(async url=>new Response(fs.readFileSync(P.join(__dirname,'..',url)))),prep=N.prepare(target,{}),reference={schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:'left',views:prep.frames.map(f=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:null,mask:null}))};
 A.equal(H.hash(JSON.stringify(design.placements)),spec.hash);A.equal(design.placements.length,483);
 const source=R.createRasters(prep,meshes,design.ground).raster(design.placements),nominal=prep.frames.map(f=>N.raster(N.geometry(design),f,true));A(source.every(x=>!x.clipped)&&nominal.every(x=>!x.clipped));const visuals=V.pack(prep.frames,nominal,source),access=await Access.review(design);A.equal(access.placementHash,spec.hash);A.equal(access.report.chapters.length,21);A.equal(access.report.stats.residualParts,0);
 const input={design,access,reference,visuals},session=await I.prepare(input,meshes),plan=Book.plan(input,session.summary);A.equal(plan.operations,484);
 const entries=plan.chapters.flatMap(c=>c.operations.map(o=>({chapter:c.number,...o}))),rows=[];
 for(const e of expected){const o=entries.find(x=>x.row.key===e.key);A(o);const r=Book.checkRender(o.checkpoint?session.render(o.row.key):session.renderFocused(o.row.key),o,plan,design),v=r.views.at(-1);A.deepEqual(r.addedIds,e.ids);A.equal(v.illustrationCamera.visibleAddedCount,e.actualVisible);
  if(e.cutaway){A.deepEqual(v.cutaway,e.cutaway);A(v.label.includes('X-ray of hidden seated geometry'));A.equal(v.cutaway.displayedAddedCount,1);A(v.cutaway.occludedPixelCount>0);A(v.image.data.some((n,i,a)=>i%4===0&&n>a[i+2]+15));const forged=structuredClone(r);forged.views.at(-1).cutaway.poseChanged=true;A.throws(()=>Book.checkRender(forged,o,plan,design),/X-ray/);const missing=structuredClone(r);delete missing.views.at(-1).cutaway;A.throws(()=>Book.checkRender(missing,o,plan,design),/X-ray/);}
  else{A(!v.cutaway);A(!v.label.includes('X-ray'));}rows.push({key:e.key,actualVisible:v.illustrationCamera.visibleAddedCount,cutaway:v.cutaway??null});}
 A.equal(rows.filter(r=>r.cutaway?.displayedAddedCount===1).length,4);A.equal(rows.filter(r=>!r.cutaway).length,3);
 console.log('SEATED_SOURCE_XRAY '+JSON.stringify({placements:483,chapters:21,operations:484,rows,physicalFitCertified:false,independentCADAccepted:false,sourcePhotoLikenessTested:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
