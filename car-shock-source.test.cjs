const assert=require('node:assert/strict'),fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto'),S=require('./car-shock-source'),profiles=require('./car-shock-source-profiles'),N=require('./cad-native-parts'),L=require('./ldraw-preview'),B=require('./cad-bridge'),Shocks=require('./car-shock-integration');
const hash=a=>crypto.createHash('sha256').update(a).digest('hex'),manifest=require('./cad-native-bundles/manifest.json');
for(const [id,p] of Object.entries(profiles)){
 const chunk=manifest.chunks.find(c=>c.models.includes(id)),bytes=fs.readFileSync('cad-native-bundles/'+chunk.file);assert.equal(hash(bytes),chunk.sha256);
 const b=JSON.parse(z.gunzipSync(bytes))[id],n=N.parts[id];assert.equal(hash(b.files[b.root]),n.sourceRootSha256);assert.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),n.sourceBundleSha256);
 assert.deepEqual(p,{...S.profile(b,L.parse,id),sourceRootSha256:n.sourceRootSha256,sourceBundleSha256:n.sourceBundleSha256});
 assert(p.rigidRadiusStuds>.5&&p.rigidRadiusStuds<.501);assert.equal(p.rigidHalfWidthStuds,.5);
 const full=L.parse(b),rigid=p.components.slice(0,2).map(c=>L.parse({...b,root:'parts/'+c.part+'.dat'}));
 // Every rigid vertex lies inside the outward-rounded continuous capsule,
 // including the shortest span, actual extended CAD pose and interior samples.
 for(let step=0;step<=28;step++){
   const span=4.625+step*.03125,d=S.describe(p,span);
   assert.equal(d.rigidComponents[0].translationLdu[1],span*20);
   assert.equal(d.rigidComponents[1].translationLdu[1],0);assert.equal(d.saleableAssemblyQuantity,1);assert.equal(d.spring.compressedGeometryAvailable,false);
   assert.equal(d.sourceNativeExportAvailable,span===5.5);
   for(let k=0;k<2;k++)for(let i=0;i<rigid[k].faces.length;i+=12)for(let j=0;j<9;j+=3){
     const [x,y0,z]=rigid[k].faces.slice(i+j,i+j+3),y=y0+d.rigidComponents[k].translationLdu[1];
     assert(Math.hypot(x,Math.max(-y,y-span*20,0))<=p.rigidRadiusStuds*20+1e-7);
     assert(Math.abs(z)<=p.rigidHalfWidthStuds*20+1e-7);
     if(span===5.5){const i0=k===0?i:i+rigid[0].faces.length;assert(Math.abs(full.faces[i0+j]-x)<.00001&&Math.abs(full.faces[i0+j+1]-y)<.00001&&Math.abs(full.faces[i0+j+2]-z)<.00001);}
   }
 }
 assert.throws(()=>S.describe(p,4.5),/outside/);assert.throws(()=>S.describe(p,5.6),/outside/);
 const range={minSpanStuds:4.9,maxSpanStuds:5.1,minDegrees:-3,maxDegrees:4};
 assert(S.audit(p,range,{ok:true,minDegrees:-3,maxDegrees:4},5).rangeRetained);
 assert(!S.audit(p,range,{ok:true,minDegrees:-2.875,maxDegrees:4},5).rangeRetained);
 assert(!S.audit(p,range,{ok:false,minDegrees:0,maxDegrees:0},5).rangeRetained);
 assert.throws(()=>S.audit(p,{...range,minSpanStuds:4.5},{},5),/outside/);
 const raw={id:'a',part:id,axis:[0,0,1],along:[1,0,0],position:[0,0,0],shockSpanStuds:5,colour_key:'unspecified'};
 assert.throws(()=>B.exportModel([raw]),/Compressed shock geometry/);
 assert(B.verifyRoundTrip([{...raw,shockSpanStuds:5.5}]).unchanged);
}
// Source-verified axial hardware disks: every native triangle vertex
// fits the rotationally invariant radial projection and retained axial width.
for(const [profile,axis,halfLength] of [[S.halfBush,2,.25],[S.fiveAxle,0,2.5]]){
 const chunk=manifest.chunks.find(c=>c.models.includes(profile.modelId)),bytes=fs.readFileSync('cad-native-bundles/'+chunk.file);assert.equal(hash(bytes),chunk.sha256);
 const b=JSON.parse(z.gunzipSync(bytes))[profile.modelId],n=N.parts[profile.part];assert.equal(hash(b.files[b.root]),n.sourceRootSha256);assert.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),n.sourceBundleSha256);
 const m=L.parse(b);for(let i=0;i<m.faces.length;i+=12)for(let j=0;j<9;j+=3){const a=Array.from(m.faces.slice(i+j,i+j+3));assert(Math.abs(a[axis])/20<=halfLength+1e-7);assert(Math.hypot(...a.filter((_,i)=>i!==axis))/20<=profile.radiusStuds+1e-7);}
}
assert.throws(()=>Shocks.screen([],{},'left',{},[],0,1,{radialEnvelopeStuds:.49}),/Invalid conservative/);
console.log('PASS both pinned shock shortcuts, exact component geometry, continuous rigid capsule, truthful compressed export gate and complete-range rejection.');
