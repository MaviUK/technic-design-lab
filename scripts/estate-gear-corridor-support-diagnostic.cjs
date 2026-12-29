/* Exact diagnostic only: no placements are moved. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),G=require('../car-offset-stock-rear-gear-coupling');
const [dir,out]=process.argv.slice(2),load=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),old=load('worker-result'),job=load(fs.existsSync(P.join(dir,'original-job.json'))?'original-job':'job'),body=old.candidate,review=load('independent-known-camera-review');
A(review.knownCameraGatePassed&&review.selectedParts===699);A.equal(body.placements.length,699);const v=C.validateAssembly(body.placements),g=G.build(job.base);A(v.ok&&g?.added.length===27);
const all=body.placements.concat(g.added),q=C.validateAssembly(all),affected=[...new Set(q.issues.flatMap(i=>i.parts??[]).filter(id=>body.placements.some(p=>p.id===id)))].sort();A.deepEqual(affected,['upper-boot-support-0--1','upper-boot-support-0-1']);A.equal(q.issues.length,2);
const by=new Map(all.map(p=>[p.id,p])),mated=(id,v)=>v.mates.filter(m=>m.host===id||m.shaft===id).map(m=>{const p=C.place(by.get(m.host)),seat=p.ports.find(x=>x.index===m.port);return {mate:m,seat:seat?{center:seat.center,axis:seat.axis,depth:seat.depth,type:seat.type}:null,neighbor:by.get(m.host===id?m.shaft:m.host)};});
const cells=(a,b)=>C.place(a).cells.flatMap(x=>C.place(b).cells.filter(y=>C.cellOverlap(x,y)).map(y=>({original:x.box,gear:y.box,span:x.box.min.map((v,i)=>Math.min(x.box.max[i],y.box.max[i])-Math.max(v,y.box.min[i]))})));
const records=affected.map(id=>{const p=by.get(id),q=C.place(p),near=g.added.flatMap(a=>{const x=cells(p,a);return x.length?[{part:a,cells:x}]:[]});const original=mated(id,v);return {placement:p,original,allPorts:q.ports,near,cells:q.cells.map(x=>x.box)};});
const bridge=g.added.filter(p=>p.id.includes('-frame-')).map(p=>({placement:p,mates:mated(p.id,C.validateAssembly(g.placements)),ports:C.place(p).ports}));
const result={schema:'estate-gear-corridor-support-diagnostic-v1',station:g.station,height:g.height,originalParts:body.placements.length,issues:q.issues,records,bridge,physicalFitCertified:false,releaseEligible:false};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'exact-support-diagnostic.json'),JSON.stringify(result,null,2));
for(const r of records)console.log('ESTATE_GEAR_ORIGINAL_SUPPORT '+JSON.stringify({placement:r.placement,mates:r.original,near:r.near.map(p=>({part:p.part,intersections:p.cells}))}));
for(const p of bridge)console.log('ESTATE_GEAR_BRIDGE_FRAME '+JSON.stringify({placement:p.placement,mates:p.mates.map(x=>({mate:x.mate,seat:x.seat,neighbor:x.neighbor?.id}))}));
