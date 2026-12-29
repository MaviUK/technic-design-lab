'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),P=require('node:path'),C=require('../connections'),Tiles=require('../car-native-direct-detail-tiles'),B=require('../cad-bridge');
const dir=process.argv[2],s=JSON.parse(fs.readFileSync(P.join(dir,'real-terminal-plate-partition-study.json'))).result;
const base=C.validateAssembly(s.placements);A(base.ok);const occupied=new Set(base.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),owners=s.placements.map(C.place),studs=new Map(owners.flatMap(o=>o.studs.map(t=>[t.id,{...t,owner:o.id}]))),groups=Tiles.proposals(s,'test-direct');
A(groups.length>0);const key=v=>v.map(x=>Math.round(x*1e6)).join(','),mirror=v=>[v[0],v[1],-v[2]];
for(const g of groups){
 A.equal(g.roots.length,g.added.length*2);
 A.equal(new Set(g.roots.map(r=>r.stud)).size,g.roots.length);
 for(const p of g.added){
  const q=C.place(p);A.equal(q.sockets.length,2);
  const roots=g.roots.filter(r=>r.host===p.id);A.equal(roots.length,2);
  for(const r of roots){const t=studs.get(r.stud),socket=q.sockets.find(x=>x.id===r.socket);A(t&&socket&&!occupied.has(r.stud)&&t.owner===r.shaft);A.equal(key(t.center),key(socket.center));A.equal(key(t.normal),key(socket.normal));A.equal(key(t.normal),key(r.normal));A.equal(t.normal[1],0);}
 }
 for(const r of g.roots)A(g.roots.some(x=>key(x.centre)===key(mirror(r.centre))&&key(x.normal)===key(mirror(r.normal))));
}
const good=groups.find(g=>Tiles.merge(s,g));A(good);
const n=Tiles.merge(s,good);A(n.validation.ok&&B.audit(n.placements).complete);A.deepEqual(n.placements.slice(0,s.placements.length),s.placements);
for(const field of ['shaft','socket','stud']){const bad=structuredClone(good);bad.roots[0][field]='nonexistent';A.equal(Tiles.merge(s,bad),null);}
console.log('DIRECT_TILE_ROOT_REGRESSION '+JSON.stringify({groups:groups.length,originalParts:s.placements.length,verifiedMates:good.roots.length,tamperedRootsRejected:3}));
