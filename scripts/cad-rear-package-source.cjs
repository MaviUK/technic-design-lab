// Actual pinned rotating-part bounds in the catalogue local axis frame.
// Source convex envelopes only; not a gear/shaft solid or tolerance test.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),N=require('../cad-native-parts'),D=require('../car-differential-source-profile');
const ids=['3705','3707','44294','4519','32073','3737','60485','4265c','4019','41896','41897','44772','2997','55013','32270','6589'],hash=x=>crypto.createHash('sha256').update(x).digest('hex'),
 up=x=>Math.ceil(x*1e6-1e-9)/1e6||0,down=x=>Math.floor(x*1e6+1e-9)/1e6||0,I=[1,0,0,0,1,0,0,0,1];
function generate(folder){
 const parts={};for(const id of ids){
   const n=N.parts[id],modelId=n?.modelId??id,b=S.bundle(folder,modelId),g=L.parse(b),rootSha256=hash(b.files[b.root]),bundleSha256=hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))]));
   assert.equal(rootSha256,n?.sourceRootSha256??D.parts[id].rootSha256);assert.equal(bundleSha256,n?.sourceBundleSha256??D.parts[id].bundleSha256);
   const vertices=S.triangles(g,{matrix:n?.matrix??I,position:n?.offset??[0,0,0]}).flat();
   parts[id]={modelId,rootSha256,bundleSha256,maximumRadialLdu:up(Math.max(...vertices.map(p=>Math.hypot(p[0],p[1])))),axialSpanLdu:[down(Math.min(...vertices.map(p=>p[2]))),up(Math.max(...vertices.map(p=>p[2])))]};
 }
 return {schema:'technic-rear-package-source-envelope-v1',parts,physicalFitCertified:false,scope:'Actual transformed source vertices bound arbitrary rigid spin about the mapped local primary axis; radial and axial bounds do not establish bore clearance or physical fit.'};
}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-rear-package-source-profile'));console.log('Verified 16 actual source spin envelopes and mapped axial spans.');}else{fs.writeFileSync(mode,"/* Generated source spin envelope facts. */\n(function(r,f){const p=f();if(typeof module==='object'&&module.exports)module.exports=p;else r.TechnicRearPackageSourceProfile=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){return "+JSON.stringify(p)+";});\n");console.log(p.parts);}}
module.exports={generate};
