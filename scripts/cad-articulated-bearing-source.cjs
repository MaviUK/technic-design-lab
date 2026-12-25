// Actual source round bearing profiles and axial retaining collar envelopes.
// Sampled transverse rays are preserved as evidence, not manufactured clearance.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),N=require('../cad-native-parts'),L=require('../ldraw-preview'),B=require('../cad-bearing-rotation'),A=require('../car-articulated-joint-source-profile'),P=require('../parts');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),r=x=>Math.round(x*1e6)/1e6||0,
 bearings=[{id:'6632',port:1,thicknessLdu:10},{id:'11478',port:2,thicknessLdu:10},{id:'32523',port:1,thicknessLdu:20},{id:'32316',port:2,thicknessLdu:20},{id:'60483',port:0,thicknessLdu:20}],collars=['4265c','3713'];
function generate(folder){
 const map=new Map(),load=id=>{if(!map.has(id)){const n=N.parts[id],b=S.bundle(folder,n.modelId),rootSha256=hash(b.files[b.root]),bundleSha256=hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))]));assert.equal(rootSha256,n.sourceRootSha256);assert.equal(bundleSha256,n.sourceBundleSha256);const t=S.triangles(L.parse(b),{matrix:n.matrix,position:n.offset});map.set(id,{modelId:n.modelId,rootSha256,bundleSha256,t,root:b.files[b.root]});}return map.get(id);},
  rad=(t,z,inner)=>{
   const segments=B.slice(t.map(q=>q.map(p=>p.map(v=>v/20))),z/20),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],radii=Array.from({length:720},(_,i)=>{const u=[Math.cos(Math.PI*i/360),Math.sin(Math.PI*i/360)];let v=inner?Infinity:-Infinity;const accept=q=>{if(q>1e-8)v=inner?Math.min(v,q):Math.max(v,q);};for(const [a,b] of segments){const e=[b[0]-a[0],b[1]-a[1]],d=cross(u,e);if(Math.abs(d)<1e-12){if(Math.abs(cross(u,a))<1e-8){accept(a[0]*u[0]+a[1]*u[1]);accept(b[0]*u[0]+b[1]*u[1]);}continue;}const q=cross(a,e)/d,s=cross(a,u)/d;if(s>=-1e-8&&s<=1+1e-8)accept(q);}assert(Number.isFinite(v));return Math.round(v*1e8)/1e8;});return {radii,min:Math.min(...radii),max:Math.max(...radii)};
  },
  axial=[],shaftProfiles=[],shaftRadii=[];
 for(const a of A.shafts){
   const n=load(a.id),rows=[-a.sourceLengthLdu/4,0,a.sourceLengthLdu/4].map(z=>{const p=rad(n.t,z,false);assert(p.min>.13&&p.min<.15&&p.max>=.20&&p.max<=.301);shaftRadii.push(p.radii);return {depthLdu:z,minRadiusLdu:r(20*p.min),maxRadiusLdu:r(20*p.max),profileHash:hash(JSON.stringify(p.radii))};});
   const fullKeySpansLdu=n.root.split(/\r?\n/).map(s=>s.trim().split(/\s+/)).filter(t=>t[0]==='1'&&t[14]==='axlehol8.dat').map(t=>[Number(t[2]),Number(t[2])+Number(t[6])].sort((x,y)=>x-y)).sort((x,y)=>x[0]-y[0]);
   assert(fullKeySpansLdu.length===(a.id==='32062'?3:1));assert(fullKeySpansLdu.every(q=>q[0]>=-a.sourceLengthLdu/2&&q[1]<=a.sourceLengthLdu/2&&q[1]>q[0]));
   if(a.id==='32062'){assert.deepEqual(fullKeySpansLdu,[[-17.5,-11],[-8,8],[11,17.5]]);assert(rows[0].maxRadiusLdu<rows[1].maxRadiusLdu&&rows[2].maxRadiusLdu<rows[1].maxRadiusLdu);}else assert.deepEqual(fullKeySpansLdu,[[-a.sourceLengthLdu/2+2,a.sourceLengthLdu/2-2]]);
   shaftProfiles.push({id:a.id,fullKeySpansLdu,modelId:n.modelId,rootSha256:n.rootSha256,bundleSha256:n.bundleSha256,sections:rows});
 }
 // The most conservative sampled radial profile across all three interior
 // sections of all nine source shafts. This comparison is a sensitivity
 // screen; section shape between sampled planes is not inferred.
 const shaft=shaftRadii[0].map((_,i)=>Math.max(...shaftRadii.map(q=>q[i])));
 for(const b of bearings){
   const n=load(b.id),d=P.byId[b.id],x=b.port*20,t=n.t.map(q=>q.map(p=>[p[0]-x,p[1],p[2]])),bounds=S.bounds(t);assert.deepEqual([bounds.min[2],bounds.max[2]],[-b.thicknessLdu/2,b.thicknessLdu/2]);
   const depths=[-.45,-.35,-.2,0,.2,.35,.45].map(x=>x*b.thicknessLdu),phaseRows=[],fine=Array(720).fill(Infinity);
   for(const z of depths){const p=rad(t,z,true);assert(p.min>.26&&p.min<.45&&p.max>.29&&p.max<.45);const q=B.phaseStudy(p.radii,shaft);for(let i=0;i<720;i++)fine[i]=Math.min(fine[i],q.fine[i]);phaseRows.push({depthLdu:r(z),minimumBoreRadiusLdu:r(p.min*20),maximumBoreRadiusLdu:r(p.max*20),worstSampledGapLdu:r(Math.min(...q.fine)*20),circleSensitivityGapLdu:r(q.circleGap*20)});}
   const holes=d.ports||Array.from({length:d.holes},(_,i)=>({center:[i,0,0],type:d.portTypes[i]})),mounts=holes.map((q,i)=>({index:i,offsetLdu:(i-b.port)*20,type:q.type})).filter(q=>q.index!==b.port);
   axial.push({...b,modelId:n.modelId,rootSha256:n.rootSha256,bundleSha256:n.bundleSha256,boundsLdu:bounds,mounts,sectionRows:phaseRows,worstSampledGapLdu:r(20*Math.min(...fine)),phasesWithNegativeGap:fine.filter(q=>q<-1e-5).length,phasesSampled:fine.length,shaftRotationAccepted:false});
 }
 const retention=collars.map(id=>{const n=load(id),bounds=S.bounds(n.t);return {id,modelId:n.modelId,rootSha256:n.rootSha256,bundleSha256:n.bundleSha256,axialSpanLdu:[bounds.min[2],bounds.max[2]],thicknessLdu:bounds.max[2]-bounds.min[2],radialBoundLdu:r(Math.max(...n.t.flat().map(p=>Math.hypot(p[0],p[1])))),physicalRetentionAccepted:false};});
 return {schema:'technic-articulated-bearing-source-v1',shaftProfiles,bearings:axial,collars:retention,scope:'Pinned source axial bounds, sampled radial gap at seven round-hole depths, 720 relative phases and rays; pooled worst sampled shaft sections. No continuous clearance, retention, strength, load transfer or physical fit accepted.',physicalFitCertified:false};
}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-articulated-bearing-source-profile'));console.log('Verified bearing and collar source profiles and sampled radial phases.');}else{fs.writeFileSync(mode,'/* Generated source bearing/retention observations. */\n(function(r,f){const p=f();if(typeof module==="object"&&module.exports)module.exports=p;else r.TechnicArticulatedBearingSourceProfile=p;})(typeof globalThis!=="undefined"?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify(p.bearings.map(q=>({id:q.id,bounds:q.boundsLdu,gap:q.worstSampledGapLdu,negative:q.phasesWithNegativeGap,mounts:q.mounts})),null,2));}}
module.exports={generate};
