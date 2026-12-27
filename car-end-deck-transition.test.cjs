const assert=require('node:assert/strict'),F=require('./car-fascia'),S=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(reversed=false){
 const x=reversed?21.5:4.5,dir=reversed?-1:1;
 const l={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:18,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,9],[9,2,-9],[17,2,9],[17,2,-9]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:6.5,bottom:0,planWidth:Math.min(18,11+(reversed?26-i:i)*2.2)}))},placements:[raw('base','32278',[x,3,-7])]};
 const old=F.refineEndContours(l,S,{maxGroups:1,allowSupports:false});assert.equal(old.endContours.groups.length,1);
 const upper=[raw('upper','32278',[x,5,-7]),raw('upright','32523',[x+dir,3,0],X,Y),raw('upright-pin-low','2780',[x+dir*.5,3,0],X,Y),raw('upright-pin-high','2780',[x+dir*.5,5,0],X,Y)];
 const seed={...old,placements:old.placements.concat(upper)};
 assert(C.validateAssembly(seed.placements).ok);assert(Mount.screenCladding(l,upper).ok);return seed;
}
const same=(a,b)=>{assert.equal(a.length,b.length);assert(a.every((v,i)=>v.view===b[i].view&&v.samples===b[i].samples&&b[i].nearSamples>=v.nearSamples&&b[i].cladSamples>=v.cladSamples&&(b[i].continuousEdges??0)>=(v.continuousEdges??0)&&(b[i].deckContacts??0)>=(v.deckContacts??0)));};
for(const reversed of [false,true]){
 const seed=fixture(reversed),snap=JSON.stringify(seed),out=F.refineEndTransitions(seed,S,{maxGroups:1,allowSupports:false}),r=out.endDeckTransitions,g=r.groups[0];
 assert.equal(JSON.stringify(seed),snap);assert.equal(r.physicalFitCertified,false);assert.equal(r.status,'nominal-selected');assert.equal(g.role,reversed?'rear':'front');assert.equal(r.addedParts,6);
 assert.deepEqual(seed.placements,out.placements.slice(0,seed.placements.length));assert.deepEqual(out.mount,seed.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(seed,out.placements.slice(seed.placements.length)).ok);
 assert(g.seamContacts[0]>0&&g.seamContacts[2]>0);assert(r.after[0].deckContacts>r.before[0].deckContacts&&r.after[2].deckContacts>r.before[2].deckContacts);
 assert.deepEqual(r.before,F.reviewEndTransitions(seed,S));assert.deepEqual(r.after,F.reviewEndTransitions(out,S));same(r.before,r.after);same(F.reviewEndContours(seed,S),F.reviewEndContours(out,S));same(S.review(seed),S.review(out));same(S.reviewQuarters(seed),S.reviewQuarters(out));
 const a=C.validateAssembly(seed.placements),b=C.validateAssembly(out.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(b.mates.map(key));assert(b.ok);assert(a.mates.every(m=>keys.has(key(m))));
 const roots=Object.values(g.roots).flat();assert.equal(roots.length,4);assert.equal(new Set(roots.map(p=>p.hostPort)).size,4);for(const p of roots){const mates=b.mates.filter(m=>m.type==='pin-joint'&&m.shaft===p.pinId);assert.equal(mates.length,2);assert(mates.some(m=>m.host+':'+m.port===p.hostPort));assert(mates.some(m=>m.host+':'+m.port===p.panelPort));}
 for(const id of g.skinIds)assert(S.isBodyPaint(out,out.placements.find(p=>p.id===id)));
 const old=Shape.review(seed),next=Shape.review(out);assert(next.side.intersectionOverUnionPercent>=old.side.intersectionOverUnionPercent&&next.top.intersectionOverUnionPercent>=old.top.intersectionOverUnionPercent);
 assert.deepEqual(F.refineEndTransitions(seed,S,{maxGroups:1,allowSupports:false}),out);
 assert.deepEqual(F.refineEndTransitions(seed,S,{maxParts:seed.placements.length+5}).placements,seed.placements);
 const bare=structuredClone(seed);bare.endContours.appearance={};const refused=F.refineEndTransitions(bare,S);assert.equal(refused.endDeckTransitions.status,'withheld');assert.deepEqual(refused.placements,bare.placements);
 const asymmetric=structuredClone(seed);delete asymmetric.endContours.appearance[seed.endContours.groups[0].skinIds[0]];assert.equal(F.refineEndTransitions(asymmetric,S).endDeckTransitions.status,'withheld');
 const gated=F.refineEndTransitions(seed,S,{protectBody:()=>false,allowSupports:false});assert.deepEqual(gated.placements,seed.placements);
}
const flat=fixture();flat.target.stations.forEach(s=>s.planWidth=18);assert.deepEqual(F.reviewEndTransitions(flat,S),[]);assert.equal(F.refineEndTransitions(flat,S).endDeckTransitions.status,'withheld');
console.log('Independent bumper-to-deck transitions: both ends gain visible old/new seams and overhead same-piece contacts with four exact pinned roots, original body, lower ends and mates retained; asymmetric, flat, budget and preservation fallback tested.');
