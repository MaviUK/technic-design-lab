'use strict';
/* Generate a research-only pair of exact official library assets. This runs
 * against the existing SHA-256-pinned public LDraw archive, never a car kit
 * or model. The temporary checkout is patched only for isolated tests. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),z=require('node:zlib'),L=require('../ldraw-preview');
const root=P.resolve(__dirname,'..'),archive=P.resolve(process.argv[2]),out=P.resolve(process.argv[3]),hash=x=>crypto.createHash('sha256').update(x).digest('hex'),models=['3710','54200'];
function bundle(id){
 const files={},start='parts/'+id+'.dat',resolve=(parent,name)=>{name=name.replace(/\\/g,'/').toLowerCase();A(/^[a-z0-9_.\/-]+$/.test(name)&&!name.includes('..')&&!name.startsWith('/'));const dir=parent.slice(0,parent.lastIndexOf('/')+1),p=[dir+name,'parts/'+name,'p/'+name].find(n=>fs.existsSync(P.join(archive,n)));A(p,'Missing '+name+' from '+parent);return p;};
 function visit(name){if(Object.hasOwn(files,name))return;A(/^(parts|p)\/[a-z0-9_.\/-]+$/.test(name)&&!name.includes('..'));const fn=P.resolve(archive,name);A(fs.realpathSync(fn).startsWith(archive+P.sep));const data=fs.readFileSync(fn,'utf8');files[name]=data;
   for(const l of data.split(/\r?\n/)){const a=l.trim().split(/\s+/);if(a[0]==='1'&&a.length>=15)visit(resolve(name,a.slice(14).join(' ')));}
 }
 visit(start);A(/!LICENSE/.test(files[start]));return {root:start,files};
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),mul=(m,v)=>[0,1,2].map(i=>dot(m.slice(3*i,3*i+3),v)),round=n=>Math.abs(n)<1e-10?0:n;
function localTriangles(mesh,m,t){const a=[];for(let i=0;i<mesh.faces.length;i+=12)a.push([0,3,6].map(j=>mul(m,Array.from(mesh.faces.slice(i+j,i+j+3))).map((n,k)=>n+t[k])));return a;}
function heights(tri,x,z){const ys=[];for(const [a,b,c] of tri){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),dx=x-a[0],dz=z-a[2],det=u[0]*v[2]-u[2]*v[0];if(Math.abs(det)<1e-8)continue;const s=(dx*v[2]-dz*v[0])/det,t=(u[0]*dz-u[2]*dx)/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)ys.push(a[1]+s*u[1]+t*v[1]);}return ys.sort((a,b)=>a-b);}
const matrices=[[1,0,0,0,-1,0,0,0,-1],[-1,0,0,0,-1,0,0,0,1],[0,0,1,0,-1,0,1,0,0],[0,0,-1,0,-1,0,-1,0,0]];
function mapping(id,mesh,b){
 const maxY=mesh.center[1]+mesh.size[1]/2,sz=mesh.size,options=[];
 for(const m of matrices){
   const mid=mul(m,mesh.center),offset=[(id==='3710'?30:0)-mid[0],maxY-(id==='3710'?8:0),-mid[2]].map(round),tri=localTriangles(mesh,m,offset),span=[0,1,2].map(i=>[Math.min(...tri.flatMap(t=>t.map(p=>p[i]))),Math.max(...tri.flatMap(t=>t.map(p=>p[i]))) ]);
   // The pinned 54200 source has a measured 15.6 LDU height; retain
   // the conservative nominal 16 LDU envelope in the connection engine.
   const expected=id==='3710'?[[-10,70],[-8,4],[-10,10]]:[[-10,10],[0,15.6],[-10,10]];
   if(!span.every((v,i)=>v.every((n,j)=>Math.abs(n-expected[i][j])<.0001)))continue;
   if(id==='54200'){
     const a=heights(tri,-8,5).at(-1),b=heights(tri,8,5).at(-1),c=heights(tri,-8,-5).at(-1),d=heights(tri,8,-5).at(-1);
     if(![a,b,c,d].every(Number.isFinite)||a-b<4||c-d<4||Math.abs(a-c)>.01||Math.abs(b-d)>.01)continue;
   }
   options.push({m,offset,span});
 }
 A(options.length,id+' expected exact stock geometry and axis missing: '+JSON.stringify({center:mesh.center,size:sz,headers:b.files[b.root].split(/\r?\n/).slice(0,8)}));
 if(id==='54200')A.equal(options.length,1,'unique descending slope orientation');
 const {m,offset,span}=options[0];
 return {modelId:id,matrix:m,offset,anchor:id==='3710'?'Four top stud bases on local X=0,20,40,60 LDU; source underside maps to local Y=-8. Original native solid; clutch and mould fit unverified.':'One nominal underside socket at local origin; source underside maps to Y=0 and measured slope descends toward local +X. Native source surface; clutch and mould fit unverified.',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',sourceRootSha256:hash(b.files[b.root]),sourceBundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:mesh.center,size:mesh.size}};
}
fs.mkdirSync(out,{recursive:true});const bundles={},parts={};
for(const id of models){const b=bundle(id),mesh=L.parse(b);bundles[id]=b;parts[id]=mapping(id,mesh,b);}
const nativePath=P.join(root,'cad-native-parts.js'),native=fs.readFileSync(nativePath,'utf8'),spot='"parts": {';
A(native.includes(spot)&&models.every(id=>!Object.hasOwn(require('../cad-native-parts').parts,id)));fs.writeFileSync(nativePath,native.replace(spot,spot+'\n'+models.map(id=>'    '+JSON.stringify(id)+': '+JSON.stringify(parts[id])+',').join('\n')));
const partsPath=P.join(root,'parts.js'),catalog=fs.readFileSync(partsPath,'utf8');A(catalog.includes("...[[\'3034\',8,2"));fs.writeFileSync(partsPath,catalog.replace("...[[\'3034\',8,2","...[[\'3710\',4,1,null],['3034',8,2"));
const dir=P.join(root,'cad-native-bundles'),manifest=JSON.parse(fs.readFileSync(P.join(dir,'manifest.json'),'utf8')),raw=Buffer.from(JSON.stringify(bundles)),bytes=z.gzipSync(raw,{level:9}),entry={file:'source-'+String(manifest.chunks.length).padStart(2,'0')+'.json.gz',models,compressedBytes:bytes.length,sha256:hash(bytes)};
A.equal(manifest.models,93);manifest.models+=models.length;manifest.chunks.push(entry);fs.writeFileSync(P.join(dir,entry.file),bytes);fs.writeFileSync(P.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const sourcePath=P.join(root,'scripts','ldraw-cad-source.json'),source=JSON.parse(fs.readFileSync(sourcePath,'utf8'));source.models=[...source.models,...models].sort();fs.writeFileSync(sourcePath,JSON.stringify(source,null,2)+'\n');
fs.writeFileSync(P.join(out,'metadata.json'),JSON.stringify({parts,entry},null,2));fs.writeFileSync(P.join(out,entry.file),bytes);
console.log('NEW_NATIVE_STOCK_METADATA '+JSON.stringify({parts,entry}));console.log('NEW_NATIVE_STOCK_CHUNK '+bytes.toString('base64'));
