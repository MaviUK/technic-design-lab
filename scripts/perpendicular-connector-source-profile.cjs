'use strict';
/* Research only. Named 20 LDU source seats, cardinal full-depth core rays,
 * conservative non-port volume and complete official dependency hashes. */
const fs=require('node:fs'),P=require('node:path'),Z=require('node:zlib'),H=require('node:crypto'),A=require('node:assert/strict'),L=require('../ldraw-preview'),{sourcePorts,boreClear}=require('./verify-cad-body-parts.cjs'),{columns}=require('./cad-skin-source.cjs');
const I=[1,0,0,0,1,0,0,0,1],X=[1,0,0],Y=[0,1,0],T=[0,0,1],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),mul=(m,p)=>[0,1,2].map(i=>dot(m.slice(i*3,i*3+3),p)),round=x=>Math.round(x*1e6)/1e6||0,sha=v=>H.createHash('sha256').update(v).digest('hex'),port=(center,axis)=>({center,axis,type:'round',depth:1}),eps=1e-5;
const specs=[
 {id:'44809',name:'Bent perpendicular 3-round-bore connector',source:'https://library.ldraw.org/parts/8823',author:'Guy Vivan',ports:[port([0,0,-1],X),port([0,0,0],Y),port([1,0,0],T)]},
 {id:'32557',name:'Offset perpendicular 4-round-bore connector',source:'https://library.ldraw.org/parts/5822',author:'Donald Sutter',ports:[port([0,0,0],X),port([0,-1,0],X),port([-.5,1,0],T),port([.5,1,0],T)]}
];
const box=(center,half)=>({min:center.map((x,i)=>x-half[i]),max:center.map((x,i)=>x+half[i])}),inside=(p,b)=>p.every((x,i)=>x>=b.min[i]-eps&&x<=b.max[i]+eps),overlap=(a,b)=>a.min.every((x,i)=>Math.min(a.max[i],b.max[i])-Math.max(x,b.min[i])>eps),rot=a=>a[0]?[0,0,-1,0,1,0,1,0,0]:a[1]?[1,0,0,0,0,-1,0,1,0]:I;
function one(folder,s){
 const bundle=JSON.parse(Z.gunzipSync(fs.readFileSync(P.join(folder,s.id+'.json.gz'))));A.equal(bundle.root,'parts/'+s.id+'.dat');const head=bundle.files[bundle.root].split(/\r?\n/).slice(0,12);A(head.some(x=>x.includes('Author: '+s.author))&&head.some(x=>/CC BY 4\.0/.test(x))&&head.some(x=>/!LDRAW_ORG Part UPDATE/.test(x)));
 const g=L.parse(bundle),native={modelId:s.id,matrix:I,offset:[0,0,0],anchor:'Source native origin, identity local basis; original full 20 LDU round seats checked against source surface and independent pin coupons.',source:s.source,sourceRootSha256:sha(bundle.files[bundle.root]),sourceBundleSha256:sha(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:g.center,size:g.size}};
 const named=sourcePorts(bundle,native),ports=s.ports.map(p=>{const m=rot(p.axis);return {...p,pairedMouthPrimitive:named.some(q=>q.type==='round'&&Math.abs(dot(q.axis,p.axis))>1-eps&&q.center.every((n,i)=>Math.abs(n-p.center[i])<eps)),clearCore:boreClear(g,{matrix:m,offset:[0,0,0]},{...p,center:mul(m,p.center),axis:mul(m,p.axis)})};});
 const portBoxes=s.ports.map(p=>box(p.center,[.5,.5,.5])),bounds={min:g.center.map((n,i)=>(n-g.size[i]/2)/20),max:g.center.map((n,i)=>(n+g.size[i]/2)/20)},extras=[],boxes=portBoxes.slice(),rows=columns(g.faces,I,false,true);
 // Retain conservative cells only outside the actual full-seat boxes.
 // All bounds use the stock quarter/half-stud lattice; never create
 // a solid body reservation within a required port or outside source bounds.
 for(const [lo,y,hi,z0,z1] of rows)for(let x=lo;x<hi;x++)for(let j=Math.round(z0*4);j<Math.round(z1*4);j++){
  const a=[x*.5,y*.5,j*.25].map((v,i)=>Math.max(v,bounds.min[i])),b=[(x+1)*.5,(y+1)*.5,(j+1)*.25].map((v,i)=>Math.min(v,bounds.max[i]));
  if(a.some((v,i)=>b[i]-v<=eps))continue;const q={min:a,max:b};if(portBoxes.some(p=>inside(a,p)&&inside(b,p)))continue;
  A(!portBoxes.some(p=>overlap(q,p)),s.id+' extra conservative volume overlaps full bore cell');
  const r={center:a.map((v,i)=>round((v+b[i])/2)),half:a.map((v,i)=>round((b[i]-v)/2))};extras.push(r);boxes.push(box(r.center,r.half));
 }
 let count=0,miss=0;for(let i=0;i<g.faces.length;i+=12){const vs=[0,3,6].map(o=>Array.from(g.faces.slice(i+o,i+o+3)).map(x=>x/20));for(let a=0;a<=8;a++)for(let b=0;b<=8-a;b++){const p=vs[0].map((x,k)=>(a*x+b*vs[1][k]+(8-a-b)*vs[2][k])/8);count++;if(!boxes.some(q=>inside(p,q)))miss++;}}
 const report={id:s.id,name:s.name,author:s.author,sourceHeader:head,ports,native,bodyBoxes:extras,surfaceSamples:count,uncovered:miss,eligible:ports.every(p=>p.clearCore)&&miss===0,physicalFitCertified:false};
 console.log('PERPENDICULAR_SOURCE_PROFILE '+JSON.stringify(report));return {report,bundle,definition:{id:s.id,name:s.name,kind:'connector',ports:s.ports,bodyBoxes:extras,geometryStatus:'nominal',source:s.source,referenceRelease:'2026-11',cadPerpendicularStock:true}};
}
const [folder,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const results=specs.map(s=>one(folder,s)),eligible=results.filter(x=>x.report.eligible),map=Object.fromEntries(eligible.map(x=>[x.report.id,x.bundle])),bytes=Z.gzipSync(Buffer.from(JSON.stringify(map)),{level:9}),chunk={file:'source-19.json.gz',models:eligible.map(x=>x.report.id),compressedBytes:bytes.length,sha256:sha(bytes)},report={rows:results.map(x=>x.report),definitions:eligible.map(x=>x.definition),mappings:Object.fromEntries(eligible.map(x=>[x.report.id,x.report.native])),chunk,physicalFitCertified:false};
fs.writeFileSync(P.join(out,'profile.json'),JSON.stringify(report,null,2)+'\n');if(eligible.length){fs.writeFileSync(P.join(out,chunk.file),bytes);console.log('PERPENDICULAR_CHUNK '+JSON.stringify(chunk));}
