// Reproduce the neutral component transforms and sampled axial key corridor
// from the official CC BY 4.0 assembly shortcut by Philippe Hurbain.
// Individual parts retain their source authors/headers. No set model or
// proprietary build is referenced; the shortcut is never a purchase part.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict'),L=require('../ldraw-preview');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),E=1e-7,I=[1,0,0,0,1,0,0,0,1],
 ref='65414c01',ids=['casing','crown','side-positive','side-negative','planet-a','planet-b','planet-c'];
// Official reference https://library.ldraw.org/parts/11789, neutral source
// poses; rounded satellite matrices intentionally preserve source values.
const records=[
 ['65414',[0,0,-20],I],['65413',[0,0,20],I],
 ['6589',[0,0,17],[-1,0,0,0,1,0,0,0,-1]],['6589',[0,0,-17],I],
 ['6589',[0,-17,0],[-.96593,-.25882,0,0,0,1,-.25882,.96593,0]],
 ['6589',[14.7224,8.5,0],[.48296,.12941,-.86603,-.83652,-.22414,-.5,-.25882,.96593,0]],
 ['6589',[-14.7224,8.5,0],[.48296,.12941,.86603,.83652,.22414,-.5,-.25882,.96593,0]]
].map(([modelId,position,matrix],i)=>({id:ids[i],modelId,position,matrix}));
function bundle(folder,id){const b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(folder,id+'.json.gz'))));assert.equal(b.root,'parts/'+id+'.dat');return b;}
function sourceRecords(b){
 return b.files[b.root].split(/\r?\n/).map(s=>s.trim().split(/\s+/)).filter(t=>t[0]==='1').map((t,i)=>{
   assert.equal(t.length,15);return {id:ids[i],modelId:t[14].replace(/\.dat$/,''),position:t.slice(2,5).map(Number),matrix:t.slice(5,14).map(Number)};
 });
}
const out=n=>Math.round(n*1e6)/1e6||0,mul=(m,v)=>[0,1,2].map(i=>m.slice(i*3,i*3+3).reduce((s,n,j)=>s+n*v[j],0));
function triangles(g,r){return Array.from({length:g.faces.length/12},(_,i)=>[0,3,6].map(j=>mul(r.matrix,Array.from(g.faces.slice(i*12+j,i*12+j+3))).map((n,k)=>n+r.position[k])));}
function bounds(ts){const a=ts.flat();return {min:[0,1,2].map(i=>out(Math.min(...a.map(p=>p[i])))),max:[0,1,2].map(i=>out(Math.max(...a.map(p=>p[i]))))};}
function crossing(t,x,y){const [a,b,c]=t,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
 if(Math.abs(det)<1e-9)return null;const dx=x-a[0],dy=y-a[1],u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det;
 if(u< -E||v< -E||u+v>1+E)return null;return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
}
function raySamples(){
 const a=[];for(const x of [-5.6,-3,0,3,5.6])for(const y of [-1.9,0,1.9])a.push([x,y],[y,x]);
 return [...new Map(a.map(p=>[p.join(','),p])).values()];
}
function generate(folder,{verifyShortcut=false}={}){
 const parts={},mesh={};for(const id of ['65414','65413','6589']){const b=bundle(folder,id),g=L.parse(b);mesh[id]=g;
  parts[id]={rootSha256:hash(b.files[b.root]),bundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),triangles:g.faces.length/12,centerLdu:g.center.map(out),sizeLdu:g.size.map(out)};
 }
 if(verifyShortcut){const b=bundle(folder,ref);assert.deepEqual(sourceRecords(b),records,'Official shortcut component poses changed.');}
 const ts=records.map(r=>({...r,ts:triangles(mesh[r.modelId],r)})),samples=raySamples(),all=ts.flatMap(r=>r.ts),envelope=bounds(all),sides=[];
 for(const sign of [-1,1]){
   const side=sign<0?'side-negative':'side-positive',hits=(x,y)=>ts.flatMap(r=>r.ts.flatMap(t=>{const n=crossing(t,x,y);return n===null?[]:[{id:r.id,depth:sign*n}];}));
   const inside=samples.flatMap(p=>hits(...p));const shallow=inside.filter(h=>h.depth>10.5+E&&h.depth<=30+E);
   assert.equal(shallow.length,0,'Nominal interior key ray blocked.');
   const bottom=inside.filter(h=>h.depth>=0&&h.depth<10.5-E).sort((a,b)=>b.depth-a.depth)[0];assert(bottom&&bottom.id==='casing');
   // Off-key points inside the approximate round bore must meet a side
   // gear face, not a round open through-hole. This is a sample, not a fit proof.
   const off=[[-3.5,-3.5],[-3.5,3.5],[3.5,-3.5],[3.5,3.5]];
   const first=off.map(p=>hits(...p).filter(h=>h.depth>10.5&&h.depth<=30+E).sort((a,b)=>b.depth-a.depth)[0]);
   assert(first.every(h=>h?.id===side&&Math.abs(h.depth-17)<E),'Cross key entry not recovered.');
   sides.push({nativeSign:sign,sideGearId:side,outerMouthLdu:30,keyEntryLdu:17,keyNominalInnerLdu:10,sampledBlindStopLdu:out(bottom.depth),interiorRays:samples.length,offKeyRays:off.length,nominalTipLdu:10.5,nominalKeyOverlapLdu:6.5,nominalSampledBottomGapLdu:out(10.5-bottom.depth),interiorRayHitsAtNominal:0});
 }
 assert.deepEqual(sides.map(s=>s.sampledBlindStopLdu),[9.5,8]);assert.deepEqual(envelope.min.slice(2),[-30]);assert.deepEqual(envelope.max.slice(2),[30]);
 return {schema:'technic-source-differential-profile-v1',release:'2026-11',source:'https://library.ldraw.org/parts/11789',sourceShortcut:ref,author:'Philippe Hurbain (assembly, casing, crown); Jeroen Ottens and LDraw contributors (internal bevel gear)',license:'CC BY 4.0; original DAT credit and license headers retained in pinned source artifact',parts,records:ts.map(({ts,...r})=>({...r,boundsLdu:bounds(ts)})),envelopeLdu:envelope,outputSockets:sides,physicalFitCertified:false,scope:'Pinned source nominal component poses and sampled interior axial rays only; not tooth contact, source solid Boolean, rotation fit or measured clearance.'};
}
if(require.main===module){const folder=process.argv[2],mode=process.argv[3];assert(folder&&mode);const profile=generate(folder,{verifyShortcut:mode==='--verify'});
 if(mode==='--verify'){assert.deepEqual(profile,require('../car-differential-source-profile'));console.log('Verified pinned differential component transforms, source hashes, bounds and axial samples.');}
 else {fs.writeFileSync(mode,'/* Generated source dimensions and neutral component poses; see scripts/cad-differential-source.cjs. */\n(function(root,factory){const p=factory();if(typeof module===\'object\'&&module.exports)module.exports=p;else root.TechnicDifferentialSourceProfile=p;})(typeof globalThis!==\'undefined\'?globalThis:this,function(){return '+JSON.stringify(profile,null,2)+';});\n');console.log(profile.outputSockets);}
}
module.exports={generate,records,bundle,triangles,bounds};
