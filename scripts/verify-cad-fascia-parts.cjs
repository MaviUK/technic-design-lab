/* Source qualification for original nominal 1x1/1x2 fascia tiles.
 * Pinned public LDraw archive; exact bounds and sampled open underside
 * sockets are independently checked, not physical clutch/tolerance tests. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),L=require('../ldraw-preview'),C=require('../connections');
const ids={'2412b':{length:2,kind:'tile'},'3069b':{length:2,kind:'tile'},'3070b':{length:1,kind:'tile'},'98138':{length:1,kind:'tile'},'3024':{length:1,kind:'plate'}},models=Object.keys(ids).sort(),matrix=[1,0,0,0,-1,0,0,0,-1],hash=x=>crypto.createHash('sha256').update(x).digest('hex'),eps=1e-5;
const near=(a,b)=>Math.abs(a-b)<=eps;
function geometry(g,offset){const t=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<g.faces.length;i+=12){const tri=[];for(const j of [0,3,6]){const v=[g.faces[i+j]+offset[0],-g.faces[i+j+1],-g.faces[i+j+2]];for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k]);}tri.push(v);}t.push(tri);}return {t,min,max};}
function rayY(tri,x,z){const [a,b,c]=tri,ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2],det=ax*bz-az*bx;if(Math.abs(det)<1e-8)return null;const dx=x-a[0],dz=z-a[2],u=(dx*bz-dz*bx)/det,v=(ax*dz-az*dx)/det;if(u< -eps||v< -eps||u+v>1+eps)return null;return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);}
function probe(t,c){const xy=[[0,0],...Array.from({length:8},(_,i)=>[4*Math.cos(i*Math.PI/4),4*Math.sin(i*Math.PI/4)]),...Array.from({length:8},(_,i)=>[5.5*Math.cos(i*Math.PI/4),5.5*Math.sin(i*Math.PI/4)])],samples=xy.map(([a,b])=>{const floors=t.map(tri=>rayY(tri,c[0]+a,c[2]+b)).filter(y=>y!==null&&y>=-8-eps&&y< -4-eps);return {offset:[a,b],intersections:floors.length};});return {centre:c,checked:samples.length,open:samples.filter(x=>!x.intersections).length,blocked:samples.filter(x=>x.intersections)};}
function verify(folder,{emit=false}={}){
 const entries={},bundles={},reports=[];
 for(const id of models){const d=ids[id],b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(folder,id+'.json.gz')))),g=L.parse(b);A.equal(b.root,'parts/'+id+'.dat');A.equal(typeof b.files[b.root],'string');
   const nominal=C.place({id,part:id,position:[0,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});A.equal(nominal.def.kind,d.kind);A.equal(nominal.def.length,d.length);A.equal(nominal.def.width,1);
   const offset=[10*(d.length-1),0,0],a=geometry(g,offset),sockets=nominal.sockets.map(q=>q.center.map(x=>x*20)),probes=sockets.map(c=>probe(a.t,c));
   A.equal(sockets.length,d.length);A(sockets.every((c,i)=>near(c[0],20*i)&&near(c[1],-8)&&near(c[2],0)));
   const validBounds=a.min[0]>=-10-eps&&a.max[0]<=20*d.length-10+eps&&a.min[2]>=-10-eps&&a.max[2]<=10+eps&&near(a.min[1],-8)&&near(a.max[1],d.kind==='plate'?4:0);
   const report={id,kind:d.kind,root:b.root,bounds:{min:a.min,max:a.max},sourceBounds:{center:g.center,size:g.size},nominalSockets:sockets,nominalStuds:nominal.studs.map(q=>q.center.map(x=>x*20)),validBounds,probes,physicalFitCertified:false};
   console.log('FASCIA_SOURCE_PROBE '+JSON.stringify(report));A(validBounds,'Source bounds outside documented nominal '+id);A(probes.every(p=>p.open===p.checked),'Sampled stud cavity occluded in '+id);A.equal(nominal.studs.length,d.kind==='plate'?1:0);
   const anchor=d.kind==='plate'?'Official 1x1 plate centered on nominal stud base y=0; underside y=-8, top stud to +4 LDU.':'Official centred fascia tile; nominal top y=0, underside socket plane y=-8; '+d.length+' stud socket centres on 20 LDU grid. Sampled open underside cavity only; physical fit unverified.';
   entries[id]={modelId:id,matrix,offset,anchor,source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',sourceRootSha256:hash(b.files[b.root]),sourceBundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:g.center,size:g.size}};bundles[id]={root:b.root,files:b.files};reports.push(report);
 }
 const bytes=z.gzipSync(Buffer.from(JSON.stringify(bundles)),{level:9}),chunk={file:'source-11.json.gz',models,compressedBytes:bytes.length,sha256:hash(bytes)};
 if(emit){console.log('FASCIA_NATIVE_REGISTRY '+JSON.stringify(entries));console.log('FASCIA_NATIVE_CHUNK '+JSON.stringify(chunk));console.log('FASCIA_NATIVE_BASE64 '+bytes.toString('base64'));}
 return {entries,chunk,bytes,reports};
}
if(require.main===module){const r=verify(process.argv[2],{emit:process.argv.includes('--emit')});if(process.argv.includes('--verify-registry'))for(const [id,e] of Object.entries(r.entries))A.deepEqual(require('../cad-native-parts').parts[id],e);}
module.exports={verify,models};
