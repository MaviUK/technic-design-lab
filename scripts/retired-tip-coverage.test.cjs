'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),z=require('node:zlib'),crypto=require('node:crypto'),H=require('../car-access-sha256'),C=require('../connections'),Tip=require('../car-retired-wheel-tip-coverage'),clone=o=>JSON.parse(JSON.stringify(o));
const packed=fs.readFileSync(P.join(__dirname,'../research/fixtures/retired-wheel-tip-geometry.json.gz'));A.equal(crypto.createHash('sha256').update(packed).digest('hex'),'5a44a7234146571f708f79de9a28ff0a4b3eee347496db8aac4d1d765fb6fab6');
const f=JSON.parse(z.gunzipSync(packed)),p=f.parent,q=f.candidate,proof=f.proof;A.equal(f.schema,'retired-wheel-tip-geometry-fixture-v1');A.equal(H.hash(JSON.stringify(p.placements)),f.parentHash);A.equal(H.hash(JSON.stringify(q.placements)),f.candidateHash);A.equal(p.placements.length,759);A.equal(q.placements.length,783);
const fx=Math.min(...p.mount.mounts.map(m=>m.centre[0])),front=p.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]),proxy={...q,mount:{...q.mount,staticArchReservations:p.mount.staticArchReservations}};
A.deepEqual(Tip.review(p,proxy,front),proof);A.equal(proof.samples.length,2);A.equal(proof.actualSourceScoresAdjusted,false);
for(const [name,mutate] of [
 ['fake body sample',(p,q)=>{p.placements.push({id:'test-body-cell',part:'3024',position:[15.25,13,15.25],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});}],
 ['alter tyre position',(p,q)=>{q.placements.find(x=>x.id===q.mount.mounts.find(x=>x.id===front[0].id).tyreId).position[2]-=.5;}],
 ['retired shaft still present',(p,q)=>{q.placements.push(p.placements.find(x=>x.id===front[0].axleId));}],
 ['interior lost sample',(p,q)=>{const ids=new Set(p.placements.filter(x=>Math.abs(x.position[0]-15)<5&&x.position[2]>0&&!x.id.startsWith('mount-')&&C.place(x).def.kind==='panel').map(x=>x.id));A(ids.size>0);q.placements=q.placements.filter(x=>!ids.has(x.id));}],
 ['new shaft wrong stock',(p,q)=>{q.placements.find(x=>x.id===q.mount.mounts.find(x=>x.id===front[0].id).axleId).part='3706';}]
]){const a=clone(p),b=clone(proxy);mutate(a,b);A.equal(Tip.review(a,b,front),null,name);}
console.log('PASS exact mirrored retired-tip geometry, no source-score adjustment, five protected negative cases');
