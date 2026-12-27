const assert=require('node:assert/strict'),F=require('./car-fascia'),S=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
// A connected original assembly with independent outboard short
// carriers. The central front surface has no carrier one stud behind it.
function fixture(rear=false){
 const x=rear?22.5:3.5,sign=rear?1:-1;
 const l={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:22,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,11],[9,2,-11],[17,2,11],[17,2,-11]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:6.5,bottom:0,planWidth:Math.min(22,16+(rear?26-i:i)*2.2)}))},placements:[raw('lower','32278',[x,2,-7]),raw('upper','32278',[x,4,-7]),raw('upright','32523',[x-sign,2,0],X,Y),raw('low-pin','2780',[x-sign*.5,2,0],X,Y),raw('high-pin','2780',[x-sign*.5,4,0],X,Y)],endBodywork:{appearance:{}}};
 for(const z of [-7,7]){
   const id='skin-'+z,d=Math.sign(z);l.placements.push(raw(id,'71709',[x+sign*2,3,z]));l.endBodywork.appearance[id]='body';
   for(const y of [2,4]){
     l.placements.push(raw('carrier-'+z+'-'+y,'32316',[x+sign,y,z>0?4:-8]));
     for(const j of [4,6])l.placements.push(raw('carrier-pin-'+z+'-'+y+'-'+j,'2780',[x+sign*.5,y,j*d],X,Y));
     l.placements.push(raw(id+'-pin-'+y,'2780',[x+sign*1.5,y,5*d],X,Y));
   }
 }
 assert(C.validateAssembly(l.placements).ok);assert(Mount.screenCladding(l,l.placements).ok);return l;
}
const key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
for(const rear of [false,true]){
 const seed=fixture(rear),snapshot=JSON.stringify(seed),direct=F.refineEndCentre(seed,S,{allowSupports:false}),out=F.refineEndCentre(seed,S,{maxGroups:1}),r=out.endCentreSkin;
 assert.deepEqual(direct.placements,seed.placements);assert.equal(direct.endCentreSkin.status,'withheld');
 assert.equal(JSON.stringify(seed),snapshot);assert.equal(r.status,'nominal-selected');assert.equal(r.physicalFitCertified,false);assert.equal(r.addedParts,6);assert.equal(r.groups[0].role,rear?'rear':'front');
 const g=r.groups[0];assert(g.supportId&&g.roots.length===2&&g.supportRoots.length===2);assert(g.seamContacts.every(n=>n>0));
 assert.deepEqual(out.placements.slice(0,seed.placements.length),seed.placements);assert.deepEqual(out.mount,seed.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(seed,out.placements.slice(seed.placements.length)).ok);
 assert.deepEqual(r.before.map(v=>[v.samples,v.cladSamples,v.leftSeams,v.rightSeams]),[[836,120,0,0]]);assert.deepEqual(r.after.map(v=>[v.samples,v.cladSamples,v.leftSeams,v.rightSeams]),[[836,456,12,12]]);
 assert.deepEqual(r.before,F.reviewEndCentre(seed,S));assert.deepEqual(r.after,F.reviewEndCentre(out,S));assert(r.after[0].cladSamples>r.before[0].cladSamples&&r.after[0].leftSeams>r.before[0].leftSeams&&r.after[0].rightSeams>r.before[0].rightSeams);
 const before=C.validateAssembly(seed.placements),after=C.validateAssembly(out.placements),keys=new Set(after.mates.map(key));assert(after.ok);assert(before.mates.every(m=>keys.has(key(m))));
 const beam=C.place(out.placements.find(p=>p.id===g.supportId));assert.equal(beam.def.kind,'beam');
 const roots=g.roots.concat(g.supportRoots);assert.equal(new Set(roots.map(a=>a.pinId)).size,4);assert.equal(new Set(g.roots.map(a=>a.hostPort).concat(g.supportRoots.map(a=>a.supportPort))).size,4);
 for(const [a,b] of [...g.roots.map(q=>[q,q.panelPort]),...g.supportRoots.map(q=>[q,q.supportPort])]){const mates=after.mates.filter(m=>m.type==='pin-joint'&&m.shaft===a.pinId);assert.equal(mates.length,2);assert(mates.some(m=>m.host+':'+m.port===a.hostPort));assert(mates.some(m=>m.host+':'+m.port===b));}
 assert(g.supportRoots.every(q=>seed.placements.some(p=>q.hostPort.startsWith(p.id+':'))));assert(g.roots.every(q=>beam.ports.some(p=>p.id===q.hostPort)));
 for(const fn of [l=>F.reviewEndContours(l,S),l=>F.reviewEndTransitions(l,S),S.review,S.reviewDecks,S.reviewContours,S.reviewQuarters,S.reviewTransitions]){const a=fn(seed),b=fn(out);assert.equal(a.length,b.length);assert(a.every((q,i)=>q.view===b[i].view&&q.samples===b[i].samples&&['nearSamples','cladSamples','continuousEdges','deckContacts'].every(k=>(b[i][k]??0)>=(q[k]??0))));}
 const a=Shape.review(seed),b=Shape.review(out);assert(b.side.intersectionOverUnionPercent>=a.side.intersectionOverUnionPercent&&b.top.intersectionOverUnionPercent>=a.top.intersectionOverUnionPercent);
 assert.deepEqual(F.refineEndCentre(seed,S,{maxGroups:1}),out);assert.deepEqual(F.refineEndCentre(seed,S,{maxParts:seed.placements.length+5}).placements,seed.placements);assert.deepEqual(F.refineEndCentre(seed,S,{protectBody:()=>false}).placements,seed.placements);
 const blocked=structuredClone(seed),x=rear?23.5:2.5;for(const [i,y] of [2,4].entries())blocked.mount.staticArchReservations[i]={centre:[x,y,0],radiusStuds:.25,halfWidthStuds:.5};assert(Mount.screenCladding(blocked,blocked.placements).ok);assert.equal(F.refineEndCentre(blocked,S,{allowSplitSupports:false}).endCentreSkin.status,'withheld');
 const asymmetric=structuredClone(seed);delete asymmetric.endBodywork.appearance['skin-7'];assert.equal(F.refineEndCentre(asymmetric,S).endCentreSkin.status,'withheld');
}
console.log('Generated centre mounting fallback: both end orientations, direct route withheld, 4 disjoint exact two-seated pin joints, visible horizontal seams and centre gain, exact retained mates, deterministic and budget/protection fallback.');
