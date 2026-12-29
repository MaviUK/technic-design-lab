/* Read only exact dependency DATs from the verified official archive.
 * Keep all original attribution/licence headers; no third-party model. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),H=require('node:crypto'),Z=require('node:zlib'),A=require('node:assert/strict'),L=require('../ldraw-preview'),Assets=require('../car-browser-native-assets'),C=require('../car-rear-coupler-source-profile');
const hash=x=>H.createHash('sha256').update(x).digest('hex');
function bundleFor(dir,id){
 const root='parts/'+id+'.dat',files={},active=new Set();
 function walk(name,depth=0){
  A(depth<48&&!active.has(name),'circular source bundle');if(Object.hasOwn(files,name))return;
  A(/^(parts|p)\/[a-zA-Z0-9_./-]+\.dat$/.test(name)&&!name.includes('..'),'unsafe DAT name');
  const f=P.join(dir,name);A(fs.existsSync(f),'missing source file '+name);const s=fs.readFileSync(f,'utf8');files[name]=s;active.add(name);
  for(const line of s.split(/\r?\n/)){const a=line.trim().split(/\s+/);if(a[0]!=='1'||a.length<15)continue;const child=a.slice(14).join(' ').replace(/\\/g,'/').toLowerCase();A(!child.includes('..')&&!child.startsWith('/'),'unsafe DAT dependency');
    const base=name.slice(0,name.lastIndexOf('/')+1),next=[base+child,'parts/'+child,'p/'+child].find(n=>fs.existsSync(P.join(dir,n)));A(next,'missing source dependency: '+child);walk(next,depth+1);
  }active.delete(name);
 }
 walk(root);A(/0 !LDRAW_ORG Part/.test(files[root])&&!/Unofficial_Part/.test(files[root])&&/0 !LICENSE/.test(files[root]),'official credited root required');return {root,files};
}
(async()=>{
 const dir=process.argv[2],out=process.argv[3];fs.mkdirSync(out,{recursive:true});const models=['59443','6538a'],manifest=require('./ldraw-matched.json'),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1)))));
 const shafts=[{id:'3708',length:12,mesh:meshes.get('3708')},{id:'50451',length:16,mesh:meshes.get('50451')}],results=[];
 for(const id of models){
  A(manifest.models.includes(id),'source not in pinned official inventory');const b=bundleFor(dir,id),mesh=L.parse(b),proof=C.check(mesh,shafts),root=b.files[b.root],chunk=Z.gzipSync(Buffer.from(JSON.stringify({[id]:b})),{level:9});
  const row={id,title:root.split(/\r?\n/)[0],author:root.split(/\r?\n/).find(l=>l.startsWith('0 Author:')),sourceRelease:manifest.release,sourceRootSha256:hash(root),sourceBundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),faceSha256:hash(JSON.stringify(Array.from(mesh.faces))),boundsLdu:{center:mesh.center,size:mesh.size},chunkBytes:chunk.length,chunkSha256:hash(chunk),proof,physicalFitCertified:false,releaseEligible:false};results.push(row);
  fs.writeFileSync(P.join(out,id+'.json.gz'),chunk);console.log('REAR_COUPLER_SOURCE '+JSON.stringify({id,title:row.title,sourceRootSha256:row.sourceRootSha256,sourceBundleSha256:row.sourceBundleSha256,faceSha256:row.faceSha256,boundsLdu:row.boundsLdu,chunkBytes:row.chunkBytes,chunkSha256:row.chunkSha256,canonicalMatrix:proof.matrix,radialMaxLdu:proof.radialMaxLdu,centreAxialSurfaceExtentLdu:proof.centreAxialSurfaceExtentLdu,unexpectedCavitySurfaceHits:proof.unexpectedCavitySurfaceHits,core:proof.core,poses:proof.poses,geometryCandidate:proof.geometryCandidate,physicalFitCertified:false}));
 }
 fs.writeFileSync(P.join(out,'coupler-source-report.json'),JSON.stringify({schema:'technic-rear-coupler-source-research-v1',results,physicalFitCertified:false,releaseEligible:false},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
