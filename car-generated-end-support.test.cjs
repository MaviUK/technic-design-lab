const assert=require('node:assert/strict'),F=require('./car-fascia'),S=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review');
function fixture(reverse=false){
 const l={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:18,heightStuds:10,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,9],[9,2,-9],[17,2,9],[17,2,-9]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:10,bottom:0,planWidth:Math.min(18,9+i*2.2)}))},placements:[{id:'base',part:'32316',position:[3.5,3,-2],axis:[1,0,0],along:[0,0,1],colour_key:'unspecified'}]};
 if(reverse){l.target.stations.reverse().forEach((s,i)=>s.x=i);l.placements[0].position[0]=26-l.placements[0].position[0];}return l;
}
for(const reversed of [false,true]){
 const l=fixture(reversed),snapshot=JSON.stringify(l),direct=F.refineEndContours(l,S,{maxGroups:1,allowSupports:false});
 assert.equal(direct.endContours.status,'withheld');assert.deepEqual(direct.placements,l.placements);
 const out=F.refineEndContours(l,S,{maxGroups:1}),r=out.endContours,g=r.groups[0];
 assert.equal(JSON.stringify(l),snapshot);assert.equal(r.status,'nominal-selected');assert.equal(r.physicalFitCertified,false);assert.equal(g.role,reversed?'rear':'front');
 assert.equal(r.addedParts,9);assert.equal(g.supportIds.length,1);assert.equal(g.skinIds.length,2);assert.deepEqual(out.placements.slice(0,1),l.placements);
 assert.deepEqual(out.mount,l.mount);assert.deepEqual(out.bom,M.bom(out.placements));
 const v=C.validateAssembly(out.placements);assert(v.ok);assert(Mount.screenCladding(l,out.placements.slice(1)).ok);
 const roots=Object.values(g.supportRoots).flat(),panel=Object.values(g.roots).flat();
 assert.equal(roots.length,2);assert.equal(panel.length,4);assert(roots.every(p=>p.hostPort.startsWith('base:')));
 assert.equal(new Set(roots.map(p=>p.hostPort)).size,2);assert(panel.every(p=>p.hostPort.startsWith(g.supportIds[0]+':')));
 assert.equal(new Set([...roots.map(p=>p.supportPort),...panel.map(p=>p.hostPort)]).size,6);
 for(const p of roots.concat(panel)){const mates=v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===p.pinId);assert.equal(mates.length,2);assert(mates.some(m=>m.host+':'+m.port===p.hostPort));assert(mates.some(m=>m.host+':'+m.port===(p.panelPort||p.supportPort)));}
 assert.deepEqual(r.before,F.reviewEndContours(l,S));assert.deepEqual(r.after,F.reviewEndContours(out,S));
 assert(r.after.every((a,i)=>a.cladSamples>=r.before[i].cladSamples&&a.nearSamples>=r.before[i].nearSamples&&a.samples===r.before[i].samples));
 assert(r.after[0].cladSamples>r.before[0].cladSamples&&r.after[2].cladSamples>r.before[2].cladSamples);
 const a=Shape.review(l),b=Shape.review(out);assert(b.side.intersectionOverUnionPercent>=a.side.intersectionOverUnionPercent&&b.top.intersectionOverUnionPercent>=a.top.intersectionOverUnionPercent);
 assert.deepEqual(F.refineEndContours(l,S,{maxGroups:1}),out);
 assert.deepEqual(F.refineEndContours(l,S,{maxGroups:1,maxParts:9}).placements,l.placements);
 assert.deepEqual(F.refineEndContours(l,S,{maxGroups:1,protectBody:()=>false}).placements,l.placements);
}
const flat=fixture();flat.target.stations.forEach(s=>s.planWidth=18);assert.deepEqual(F.refineEndContours(flat,S).placements,flat.placements);
const noMount=fixture();noMount.mount.status='unmounted';assert.deepEqual(F.refineEndContours(noMount,S).placements,noMount.placements);
console.log('Generated lower end support: direct search fails; nine-part mirrored modules succeed at both ends, exact six pin joints, six distinct support bores, preserved exterior targets, deterministic and bounded fallback.');
