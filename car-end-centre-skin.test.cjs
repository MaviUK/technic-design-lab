const assert=require('node:assert/strict'),F=require('./car-fascia'),S=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(rear=false){
 const x=rear?23.5:2.5,sign=rear?1:-1;
 const l={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:22,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,11],[9,2,-11],[17,2,11],[17,2,-11]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:6.5,bottom:0,planWidth:Math.min(22,16+(rear?26-i:i)*2.2)}))},placements:[raw('lower','32278',[x,2,-7]),raw('upper','32278',[x,4,-7]),raw('upright','32523',[x-sign,2,0],X,Y),raw('low-pin','2780',[x-sign*.5,2,0],X,Y),raw('high-pin','2780',[x-sign*.5,4,0],X,Y)],endBodywork:{appearance:{}}};
 for(const z of [-7,7]){
   const id='skin-'+z;l.placements.push(raw(id,'71709',[x+sign,3,z]));l.endBodywork.appearance[id]='body';
   for(const y of [2,4])l.placements.push(raw(id+'-pin-'+y,'2780',[x+sign*.5,y,z>0?5:-5],X,Y));
 }
 assert(C.validateAssembly(l.placements).ok);assert(Mount.screenCladding(l,l.placements).ok);return l;
}
for(const rear of [false,true]){
 const seed=fixture(rear),snapshot=JSON.stringify(seed),out=F.refineEndCentre(seed,S,{maxGroups:1}),r=out.endCentreSkin;
 assert.equal(JSON.stringify(seed),snapshot);assert.equal(r.status,'nominal-selected');assert.equal(r.physicalFitCertified,false);assert.equal(r.addedParts,3);assert.equal(r.groups[0].supportId,undefined);assert.equal(r.groups[0].role,rear?'rear':'front');assert(r.groups[0].seamContacts.every(n=>n>0));
 assert.deepEqual(out.placements.slice(0,seed.placements.length),seed.placements);assert.deepEqual(out.mount,seed.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(seed,out.placements.slice(seed.placements.length)).ok);
 assert.deepEqual(r.before.map(v=>[v.samples,v.cladSamples,v.leftSeams,v.rightSeams]),[[836,120,0,0]]);assert.deepEqual(r.after.map(v=>[v.samples,v.cladSamples,v.leftSeams,v.rightSeams]),[[836,456,12,12]]);
 assert.deepEqual(r.before,F.reviewEndCentre(seed,S));assert.deepEqual(r.after,F.reviewEndCentre(out,S));assert(r.after[0].cladSamples>r.before[0].cladSamples&&r.after[0].leftSeams>r.before[0].leftSeams&&r.after[0].rightSeams>r.before[0].rightSeams);
 const before=C.validateAssembly(seed.placements),after=C.validateAssembly(out.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(after.mates.map(key));assert(after.ok);assert(before.mates.every(m=>keys.has(key(m))));
 const roots=r.groups[0].roots;assert.equal(roots.length,2);assert.equal(new Set(roots.map(a=>a.hostPort)).size,2);assert.equal(new Set(roots.map(a=>a.panelPort)).size,2);
 for(const p of roots){const mates=after.mates.filter(m=>m.type==='pin-joint'&&m.shaft===p.pinId);assert.equal(mates.length,2);assert(mates.some(m=>m.host+':'+m.port===p.hostPort));assert(mates.some(m=>m.host+':'+m.port===p.panelPort));}
 for(const fn of [l=>F.reviewEndContours(l,S),l=>F.reviewEndTransitions(l,S),S.review,S.reviewDecks,S.reviewContours,S.reviewQuarters,S.reviewTransitions]){const a=fn(seed),b=fn(out);assert.equal(a.length,b.length);assert(a.every((q,i)=>q.view===b[i].view&&q.samples===b[i].samples&&['nearSamples','cladSamples','continuousEdges','deckContacts'].every(k=>(b[i][k]??0)>=(q[k]??0))));}
 const a=Shape.review(seed),b=Shape.review(out);assert(b.side.intersectionOverUnionPercent>=a.side.intersectionOverUnionPercent&&b.top.intersectionOverUnionPercent>=a.top.intersectionOverUnionPercent);
 assert.deepEqual(F.refineEndCentre(seed,S,{maxGroups:1}),out);assert.deepEqual(F.refineEndCentre(seed,S,{maxParts:seed.placements.length+2}).placements,seed.placements);assert.deepEqual(F.refineEndCentre(seed,S,{protectBody:()=>false}).placements,seed.placements);
 const asym=structuredClone(seed);delete asym.endBodywork.appearance['skin-7'];assert.equal(F.refineEndCentre(asym,S).endCentreSkin.status,'withheld');
 const flat=structuredClone(seed);flat.target.stations.forEach(s=>s.planWidth=22);assert.deepEqual(F.reviewEndCentre(flat,S),[]);assert.equal(F.refineEndCentre(flat,S).endCentreSkin.status,'withheld');
}
console.log('Centred end skin: connected mirrored pins, visible left/right seams and new central target coverage; both end orientations, exact retained mates, deterministic and conservative rejection cases.');
