'use strict';
/* Ephemeral research source profile. A 2L joiner has two source-supported
 * keyed sockets; only exact distinct shaft endpoints at the central seam
 * are considered. This is NOT a generic through-port mapping. */
const fs=require('node:fs'),P=require('node:path'),Z=require('node:zlib'),H=require('node:crypto'),A=require('node:assert/strict'),L=require('../ldraw-preview'),Axle=require('../car-source-axle-release');
const [folder,out]=process.argv.slice(2),I=[1,0,0,0,1,0,0,0,1],sha=x=>H.createHash('sha256').update(x).digest('hex'),ids=['59443','6538a'],maps={},definitions=[],bundles={},rows=[];
fs.mkdirSync(out,{recursive:true});
for(const id of ids){
 const bundle=JSON.parse(Z.gunzipSync(fs.readFileSync(P.join(folder,id+'.json.gz'))));A.equal(bundle.root,'parts/'+id+'.dat');const header=bundle.files[bundle.root].split(/\r?\n/).slice(0,14);
 A(header.some(s=>/CC BY 4\.0/.test(s))&&header.some(s=>/!LDRAW_ORG Part UPDATE/.test(s)));
 const g=L.parse(bundle),triangles=[];for(let i=0;i<g.faces.length;i+=12)triangles.push([0,3,6].map(k=>Array.from(g.faces.slice(i+k,i+k+3))));
 const maxRad=Math.max(...triangles.flatMap(t=>t.map(v=>Math.hypot(v[0],v[1])))),a=Axle.crossCore(triangles,[0,0,-10.26],2,9.74),b=Axle.crossCore(triangles,[0,0,10.26],2,9.74),stop=Axle.crossCore(triangles,[0,0,0],2,.4),native={modelId:id,matrix:I,offset:[0,0,0],anchor:'Research-only exact native centered Z, two separate nominal 1L key seats; no through-shaft permitted.',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',sourceRootSha256:sha(bundle.files[bundle.root]),sourceBundleSha256:sha(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([x],[y])=>x.localeCompare(y))])),boundsLdu:{center:g.center,size:g.size}};
 const eligible=g.center.every(x=>Math.abs(x)<1e-5)&&Math.abs(g.size[2]-40)<1e-5&&g.size.slice(0,2).every(x=>x<=20)&&maxRad<=10.001&&a.slabTriangles>0&&b.slabTriangles>0&&a.coreIntersections===0&&b.coreIntersections===0&&stop.coreIntersections>0;
 const report={id,header,native,maxRad,negativeSocket:a,positiveSocket:b,centralStop:stop,eligible,physicalFitCertified:false};rows.push(report);console.log('INLINE_JOINER_SOURCE '+JSON.stringify(report));
 if(!eligible)continue;
 definitions.push({id,kind:'connector',name:'Inline 2L keyed joiner — research only',ports:[-.5,.5].map(z=>({center:[0,0,z],axis:[0,0,1],type:'cross',depth:1})),geometryStatus:'nominal',source:native.source,referenceRelease:'2026-11',cadInlineJoinerResearch:true,sourceCentralKeyStop:true});maps[id]=native;bundles[id]=bundle;
}
const bytes=Z.gzipSync(Buffer.from(JSON.stringify(bundles)),{level:9}),chunk={file:'source-19.json.gz',models:definitions.map(q=>q.id),compressedBytes:bytes.length,sha256:sha(bytes)};fs.writeFileSync(P.join(out,'profile.json'),JSON.stringify({rows,definitions,mappings:maps,chunk,physicalFitCertified:false},null,2));if(definitions.length)fs.writeFileSync(P.join(out,chunk.file),bytes);
