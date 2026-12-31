#!/usr/bin/env node
'use strict';
/* Exact source triangles in fixed design-bound estimated cameras. This
 * diagnostic deliberately has no photo-role or independent-view verdict. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),B=require('../cad-bridge'),R=require('../cad-native-raster'),Cam=require('../car-calibrated-holdout-projection'),Sweep=require('../car-source-role-visibility-sweep'),Clash=require('../cad-frame-replacement-clash'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256'),Redundancy=require('../car-nominal-connection-redundancy-research'),root=P.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(P.join(root,p))),checkpoint=n=>read('research/split-frame-checkpoint/'+n);
(async()=>{
 const split=checkpoint('local-minivan-split-frame-candidate.json'),bridges=checkpoint('local-minivan-split-bridge-atlas.json'),recovery=checkpoint('local-minivan-rear-leg-recovery.json'),atlas=checkpoint('local-minivan-top-seat-atlas.json'),p=split.placements.concat(bridges.pairs[4].parts,recovery.ranked[0].adds,atlas.ranked[0].adds),alt=read('research/open-frame-seat-portfolio-connected-441-candidate.json').placements;
 const added=raw=>{const r=Redundancy.propose(raw,{includeHost:x=>!x.id.startsWith('mount-')}),v=Redundancy.verify(raw,r.ranked);A(v.eligible);return v.placements;},variants=[['generic441',alt],['original443',added(p)],['generic443',added(alt)]],expected=read('research/minivan-native-estimated-owner-diagnostics.json'),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.join(root,n))));
 A.equal(H.hash(JSON.stringify(p)),'1976ef7acb2ba7b238b1b9593722bbf40e28fa2994db28806220a324268a7863');A.equal(mesh.size,104);A.equal([...mesh.values()].reduce((a,m)=>a+m.faces.length/12,0),204274);
 const ids=[...new Set([p,...variants.map(x=>x[1])].flat().map(x=>x.id))],labels=new Map(ids.map((id,i)=>[id,i+1])),owner=k=>ids[k-1]||null,base=new Map(p.map(x=>[x.id,JSON.stringify(x)])),cache=new Map;
 function records(raw){return B.exportModel(raw).records.map(x=>{const k=JSON.stringify([x.modelId,x.position,x.matrix]);if(!cache.has(k))cache.set(k,R.recordMesh(x,mesh.get(x.modelId),0));return {id:x.id,mesh:cache.get(k)};});}
 const prior=records(p),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const r of prior)for(const v of r.mesh.vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i]);}
 const dims={lengthStuds:hi[0]-lo[0],heightStuds:hi[1]-lo[1],overallWidthStuds:hi[2]-lo[2]},shift=[lo[0],lo[1],(lo[2]+hi[2])/2],transform=v=>v.map((x,i)=>x-shift[i]),views=Sweep.specs(dims),baseImages=[];
 A.deepEqual(dims,expected.dimensions);A.deepEqual(shift,expected.shift);A.equal(views.length,21);
 for(const v of views){const c=Cam.create(v.camera,v.width,v.height,{ownerIds:true});for(const r of prior)c.draw(r.mesh,transform,labels.get(r.id));baseImages.push(c.result());}A(baseImages.every(x=>!x.clipped));A.equal(baseImages[0].triangles,1199220);
 const out=[],screen=Clash.create(mesh);
 for(const [name,raw]of variants){
  const changed=raw.filter(x=>base.get(x.id)!==JSON.stringify(x)).map(x=>x.id),clash=screen.screen(raw,changed);A.deepEqual({changes:changed,...clash},expected.sourceClash[name]);A(clash.eligible);
  const next=new Map(raw.map(x=>[x.id,JSON.stringify(x)])),retained=new Set(p.filter(x=>next.get(x.id)===base.get(x.id)).map(x=>x.id)),rows=[],rec=records(raw);
  for(const [i,v]of views.entries()){
   const c=Cam.create(v.camera,v.width,v.height,{ownerIds:true});for(const r of rec)c.draw(r.mesh,transform,labels.get(r.id));const a=baseImages[i],b=c.result(),mask=Cam.compare(a,b);let lostRetained=0,gainedRetained=0,changedVisible=0,oldChangedVisible=0,newAmbiguousRetained=0;const changes={};
   for(let q=0;q<a.mask.length;q++){const x=owner(a.roles[q]),y=owner(b.roles[q]),oldRetained=retained.has(x),newRetained=retained.has(y);if(a.mask[q]&&!a.ambiguous[q]&&oldRetained&&(x!==y||b.ambiguous[q])){lostRetained++;if(b.ambiguous[q])newAmbiguousRetained++;const k=x+' -> '+(y||'background');changes[k]=(changes[k]||0)+1;}if(b.mask[q]&&!b.ambiguous[q]&&newRetained&&(x!==y||a.ambiguous[q]))gainedRetained++;if(b.mask[q]&&!b.ambiguous[q]&&!newRetained)changedVisible++;if(a.mask[q]&&!a.ambiguous[q]&&!oldRetained)oldChangedVisible++;}
   rows.push({id:v.id,mask,lostRetained,gainedRetained,changedVisible,oldChangedVisible,newAmbiguousRetained,changes:Object.entries(changes).sort((a,b)=>b[1]-a[1]).slice(0,12)});
  }
  const total={name,parts:raw.length,retained:retained.size,views:rows,missed:rows.reduce((n,x)=>n+x.mask.missed,0),extra:rows.reduce((n,x)=>n+x.mask.extra,0),lostRetained:rows.reduce((n,x)=>n+x.lostRetained,0),gainedRetained:rows.reduce((n,x)=>n+x.gainedRetained,0),visibleChanged:rows.reduce((n,x)=>n+x.changedVisible,0),clipped:rows.some(x=>x.mask.clipped),sourcePhotoGateAccepted:false,physicalFitCertified:false,independentCADAccepted:false};A.deepEqual(total,expected.models.find(x=>x.name===name));out.push(total);console.log('MINIVAN_ESTIMATED_OWNER_REPLAY '+JSON.stringify({name,missed:total.missed,extra:total.extra,lostRetained:total.lostRetained,gainedRetained:total.gainedRetained,clipped:total.clipped}));
 }
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({dimensions:dims,shift,models:out,physicalFitCertified:false},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
