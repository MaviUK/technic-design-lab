#!/usr/bin/env node
/* Offline evidence tool: original LDraw triangles vs nominal browser
   envelopes, identical camera and image-space frame. No LeoCAD emulation. */
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),B=require('../cad-bridge'),N=require('../cad-native-parts'),L=require('../ldraw-preview'),Nine=require('../car-nine-view-evaluation');
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)},flip=a=>[a[0],-a[1],-a[2]],W=Nine.WIDTH,H=Nine.HEIGHT;
function bundleFor(dir,id){
 const f=path.join(dir,id+'.json.gz');if(fs.existsSync(f))return JSON.parse(z.gunzipSync(fs.readFileSync(f)));
 const b=require('../cad-axial-half-bushes.json')[id];if(b)return b;throw Error('Missing pinned source bundle '+id+'.');
}
function loadNative(dir){
 const meshes=new Map();
 for(const info of Object.values(N.parts)){
   const bundle=bundleFor(dir,info.modelId),root=bundle.files[bundle.root];
   if(crypto.createHash('sha256').update(root).digest('hex')!==info.sourceRootSha256)throw Error('Native root hash changed for '+info.modelId);
   if(crypto.createHash('sha256').update(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([a],[b])=>a.localeCompare(b))])).digest('hex')!==info.sourceBundleSha256)throw Error('Native dependency bundle changed for '+info.modelId);
   const m=L.parse(bundle),near=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<.00002);
   if(!near(m.center,info.boundsLdu.center)||!near(m.size,info.boundsLdu.size))throw Error('Source native bounds changed for '+info.modelId);
   meshes.set(info.modelId,m);
 }
 return meshes;
}
function compare(raw,meshes,frontEnd='left'){
 const a=B.exportModel(raw),nominal=Nine.geometry({placements:raw}),vertices=[];
 for(const r of a.records){
   const src=meshes.get(r.modelId)?.faces;if(!src)throw Error('Missing checked mesh '+r.modelId);
   const m=r.matrix,t=r.position;for(let i=0;i<src.length;i+=12)for(let j=0;j<9;j+=3){
     const v=[src[i+j],src[i+j+1],src[i+j+2]],q=[dot(m.slice(0,3),v)+t[0],dot(m.slice(3,6),v)+t[1],dot(m.slice(6,9),v)+t[2]];
     vertices.push(q[0]/20,-q[1]/20,-q[2]/20);
   }
 }
 const pts=Float32Array.from(vertices),views=[];
 for(const camera of B.cameras(raw,frontEnd)){
   const n=unit(flip(camera.position.map((v,i)=>v-camera.target[i]))),v=unit(flip(camera.up)),u=unit(cross(v,n));let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
   const bound=(x,y)=>{minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)};
   for(let i=0;i<pts.length;i+=3){const a=[pts[i],pts[i+1],pts[i+2]];bound(dot(a,u),dot(a,v));}
   for(const s of nominal)for(const x of [s.box.min[0],s.box.max[0]])for(const y of [s.box.min[1],s.box.max[1]])for(const z of [s.box.min[2],s.box.max[2]]){bound(dot([x,y,z],u),dot([x,y,z],v));}
   const scale=Math.min((W-12)/Math.max(.01,maxX-minX),(H-12)/Math.max(.01,maxY-minY)),ox=W/2-(minX+maxX)*scale/2,oy=H/2+(minY+maxY)*scale/2,actual=new Uint8Array(W*H),frame={u,v,n,scale,ox,oy};
   const project=i=>{const a=[pts[i],pts[i+1],pts[i+2]];return [ox+dot(a,u)*scale,oy-dot(a,v)*scale];};
   for(let i=0;i<pts.length;i+=9){
     const a=project(i),b=project(i+3),c=project(i+6),ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-8)continue;
     const loX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),hiX=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),loY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),hiY=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
     for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const dx=x+.5-a[0],dy=y+.5-a[1],s=(dx*by-dy*bx)/det,t=(ax*dy-ay*dx)/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)actual[y*W+x]=1;}
   }
   const m=Nine.raster(nominal,frame,true).mask;let nativePixels=0,nominalPixels=0,intersection=0,union=0;for(let i=0;i<m.length;i++){nativePixels+=actual[i];nominalPixels+=m[i];intersection+=actual[i]&&m[i]?1:0;union+=actual[i]||m[i]?1:0;}
   views.push({id:camera.id,nativePixels,nominalPixels,intersection,union,iouPercent:Math.round(10000*intersection/union)/100});
 }
 return {parts:a.total,nativeTriangles:pts.length/9,views,meanIouPercent:Math.round(100*views.reduce((s,v)=>s+v.iouPercent,0)/views.length)/100,physicalFitCertified:false,scope:'Source mesh silhouette versus nominal simplified envelopes; difference is expected, not a fit verdict or LeoCAD render.'};
}
if(require.main===module){const [file,dir]=process.argv.slice(2);if(!file||!dir){console.error('Usage: node scripts/compare-cad-geometry.cjs design.json <pinned-bundle-directory>');process.exitCode=2;}else{const raw=JSON.parse(fs.readFileSync(file,'utf8'));console.log(JSON.stringify(compare(raw.placements,loadNative(dir),raw.frontEnd||'left'),null,2));}}
module.exports={loadNative,compare};
