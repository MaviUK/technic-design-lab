const assert=require('node:assert/strict'),Skin=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),Body=require('./car-scale-bodywork'),Fascia=require('./car-fascia');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'});
function coupon(z=3,height=8,width=10){const placements=[raw('rail-a','32525',[3,4.5,z]),raw('rail-b','32525',[3,4.5,-z])];for(const x of [3,13]){placements.push(raw('cross-'+x,z===3?'32524':'32523',[x,3.5,-z],Y,Z));for(const zz of [-z,z])placements.push(raw('pin-'+x+'-'+zz,'2780',[x,4,zz],Y,X));}
 return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:width,heightStuds:height,lengthStuds:18,axlesStuds:[1,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[1,1,-5],[1,1,5],[17,1,-5],[17,1,5]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:19},(_,x)=>({x,top:height,bottom:0,planWidth:width})),colourPreviewOnly:[200,30,20]},placements};
}
const large=coupon(),short=coupon();short.dimensions={...short.dimensions,lengthStuds:6,axlesStuds:[1,5],overallWidthStuds:8};short.target.stations=Array.from({length:7},(_,x)=>({x,top:8,bottom:0,planWidth:8}));short.placements=[raw('rail-a','32316',[.5,4.5,3]),raw('rail-b','32316',[.5,4.5,-3])];for(const x of [.5,4.5]){short.placements.push(raw('cross-'+x,'32524',[x,3.5,-3],Y,Z));for(const zz of [-3,3])short.placements.push(raw('pin-'+String(x).replace('.','-')+'-'+zz,'2780',[x,4,zz],Y,X));}
short.mount.staticArchReservations=short.mount.staticArchReservations.map((a,i)=>({...a,centre:[i<2?-3:9,1,a.centre[2]]}));
const original=short,snapshot=JSON.stringify(original);assert(C.validateAssembly(original.placements).ok);
const side=Skin.refine(original,{features:[]},{maxGroups:2}),r=side.exteriorSkin;
assert.equal(JSON.stringify(original),snapshot);assert(r.addedParts>0,JSON.stringify(r));assert(r.groups.some(g=>g.mode==='studded-side-cladding'),JSON.stringify(r.groups));
assert.deepEqual(side.placements.slice(0,original.placements.length),original.placements);
assert(C.validateAssembly(side.placements).ok);assert.equal(side.placements.length,side.bom.reduce((n,x)=>n+x.quantity,0));assert.equal(side.placements.length,original.placements.length+r.addedParts);
assert(Mount.screenCladding(original,side.placements.slice(original.placements.length)).ok);
for(const p of side.placements.slice(original.placements.length)){const q=C.place(p);if(q.def.kind==='pin')assert.equal(side.validation.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);else {assert(q.cells.every(c=>Body.boxFits(original,c.box,true)&&Body.reserveFits(original,c.box)));if(q.def.kind==='plate')assert(side.validation.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length>=2);}}
assert(r.after.every((a,i)=>a.cladSamples>=r.before[i].cladSamples&&a.nearSamples>=r.before[i].nearSamples));assert.deepEqual(Skin.review(side),r.after);
assert(r.after[0].cladSamples>r.before[0].cladSamples);assert.equal(r.after[0].cladSamples,r.after[1].cladSamples);
assert.equal(r.physicalFitCertified,false);assert(Shape.review(side).meanOverlapPercent>=Shape.review(original).meanOverlapPercent);
const capped=Skin.refine(original,{features:[]},{maxParts:original.placements.length});assert.deepEqual(capped.placements,original.placements);assert.equal(capped.exteriorSkin.addedParts,0);
const deck=coupon(1,6.5,6),d=Skin.refine(deck,{features:[]},{maxGroups:1,maxParts:deck.placements.length+6});assert(d.exteriorSkin.groups.some(g=>g.mode==='pinned-panel'),JSON.stringify(d.exteriorSkin));assert(C.validateAssembly(d.placements).ok);
// A larger car has room for a continuous plate using two separate carriers
// and four seated studs per side, with both longitudinal ends supported.
const bridged=Skin.refine(deck,{features:[]},{maxGroups:1});
const bridge=bridged.exteriorSkin.groups.find(g=>g.mode==='dual-carrier-side-cladding');
assert(bridge,JSON.stringify(bridged.exteriorSkin.groups));
assert.equal(bridge.partIds.length,14);assert.equal(bridge.skinIds.length,2);
for(const id of bridge.skinIds){
 const q=C.place(bridged.placements.find(p=>p.id===id));assert(q.def.length>=8);
 const joints=bridged.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch');
 assert.equal(joints.length,4);assert.equal(new Set(joints.map(m=>m.shaft)).size,2);
 const xs=joints.map(m=>m.center[0]).sort((a,b)=>a-b),boxes=q.cells.map(c=>c.box);
 assert(xs[2]-xs[1]<=6);assert(xs[0]-Math.min(...boxes.map(b=>b.min[0]))<=2.5);
 assert(Math.max(...boxes.map(b=>b.max[0]))-xs[3]<=2.5);
}
assert(C.validateAssembly(bridged.placements).ok);assert(Mount.screenCladding(deck,bridged.placements.slice(deck.placements.length)).ok);
assert(bridged.exteriorSkin.after[0].cladSamples>bridged.exteriorSkin.before[0].cladSamples);
const protectedNoSource={...original,fascia:{roles:[{role:'headlight',after:{matchedSamples:2}}]}};assert.equal(Skin.refine(protectedNoSource).exteriorSkin.reason,'Original labelled fascia cues required to protect accepted details.');
// A skin plate covered by a farther neutral beam is not visible body skin.
const p=raw('skin','3020',[5,4,3.9],Y,[-1,0,0]),far=raw('cover','32524',[1,4,4.5],Y,X),hidden={...large,placements:[p],exteriorSkin:{appearance:{skin:'body'}}};
const exposed=Skin.review(hidden)[1].cladSamples,occluded=Skin.review({...hidden,placements:[p,far]})[1].cladSamples;assert(exposed>occluded);
const glass={...large,cabinBodywork:{plan:{regions:[{foot:[5,5],crest:[7,7.5]},{foot:[13,5],crest:[11,7.5]}]}}};
const before=Skin.review(glass);assert(before[0].samples<Skin.review(large)[0].samples);assert(before[2].samples<Skin.review(large)[2].samples);
const reserve=Skin.refine(glass,{features:[]},{maxGroups:2});for(const p of reserve.placements.slice(glass.placements.length).filter(p=>p.part!=='2780'))for(const c of C.place(p).cells)assert(!(c.box.max[0]>5&&c.box.min[0]<13&&c.box.max[1]>5.15&&c.box.min[1]<6.8),'opaque skin intersects estimated window reserve');
// Real matched end cues are checked on the final model, not only before cladding.
const forLamps={...large,dimensions:{...large.dimensions,axlesStuds:[5,13]}},cue={features:[{role:'headlight',view:'front',pair:'image-left',box:{left:.25,top:.375,width:.1,height:.125}},{role:'headlight',view:'front',pair:'image-right',box:{left:.65,top:.375,width:.1,height:.125}}]};
const lamps=Fascia.refine(forLamps,cue),scores=Fascia.review(lamps,cue);assert(scores[0].matchedSamples>0,JSON.stringify(lamps.fascia));
const final=Skin.refine(lamps,cue,{maxGroups:2});const end=Fascia.review(final,cue);assert(end[0].matchedSamples>=scores[0].matchedSamples&&end[0].overlapPercent>=scores[0].overlapPercent);
console.log('PASS external skin: paired studded skin, pinned deck panel, immutable connected input, true visible skin, window reserve, part cap, fascia protection, exact BOM and seated fasteners.');

// Independent upright-frame coupon: two mirrored longitudinal bores,
// with a transverse pinned base, support a pair of outboard stud relays.
const rp=[raw('relay-upright-a','32316',[7,3,2],X,Y),raw('relay-upright-b','32316',[7,3,-2],X,Y),raw('relay-cross','32316',[6,3,-2],X,Z),raw('relay-base-a','2780',[6.5,3,2],X,Y),raw('relay-base-b','2780',[6.5,3,-2],X,Y)];
const relay={...large,dimensions:{...large.dimensions,overallWidthStuds:12,heightStuds:9},target:{...large.target,stations:large.target.stations.map(s=>({...s,top:9,planWidth:12}))},placements:rp,exteriorSkin:{schema:'technic-car-exterior-skin-v1',appearance:{},groups:[]}};
assert(C.validateAssembly(rp).ok);const rs=JSON.stringify(relay),late=Skin.refineRelays(relay,{features:[]},{maxGroups:1}),lr=late.sideRelaySkin;assert.equal(JSON.stringify(relay),rs);assert(lr.groups.length===1,JSON.stringify(lr));assert(lr.groups[0].spacerIds.length>=2);assert.deepEqual(late.placements.slice(0,rp.length),rp);assert(C.validateAssembly(late.placements).ok);assert(Mount.screenCladding(relay,late.placements.slice(rp.length)).ok);assert.deepEqual(Skin.review(late),lr.after);assert(lr.after[0].cladSamples>lr.before[0].cladSamples);assert.equal(lr.after[0].cladSamples,lr.after[1].cladSamples);assert.equal(lr.physicalFitCertified,false);
for(const id of lr.groups[0].spacerIds.concat(lr.groups[0].skinIds))assert.equal(late.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch'&&m.shaft===lr.groups[0].studParents[id]).length,2);
for(const p of late.placements.slice(rp.length).filter(p=>p.part==='2780'))assert.equal(late.validation.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
const cappedRelay=Skin.refineRelays(relay,{features:[]},{maxParts:rp.length});assert.equal(cappedRelay.sideRelaySkin.addedParts,0);
const protectedRelay={...relay,cabinGlazing:{after:[{matchedSamples:1}]}};assert.equal(Skin.refineRelays(protectedRelay,{features:[]}).sideRelaySkin.reason,'Original roof and side window review required to protect accepted surfaces.');
const roofProtected={...relay,roofSkin:{after:{samples:1}}},roofGate=Skin.refineRelays(roofProtected,{features:[]},{roofReview:l=>({meanGapStuds:l.placements.length>rp.length?2:1,nearHeightPercent:50})});assert.equal(roofGate.sideRelaySkin.addedParts,0);
const windowProtected={...relay,cabinGlazing:{after:[{matchedSamples:1}]}};const windowGate=Skin.refineRelays(windowProtected,{features:[]},{windowReview:l=>[{matchedSamples:l.placements.length>rp.length?0:1,overlapPercent:l.placements.length>rp.length?0:10,precisionPercent:100}]});assert.equal(windowGate.sideRelaySkin.addedParts,0);
const actual=Shape.review(late,{includeOutline:true});assert(actual.side.outline.some(p=>p.top!==null&&p.bottom!==null));assert(actual.side.outline.some(p=>p.top===null&&p.bottom===null));assert.equal(actual.meanOverlapPercent,Shape.review(late).meanOverlapPercent);
console.log('PASS late mirrored stud relay, seated spacer and skin interfaces, independent roof and window protection, final silhouette trace.');

// Continuous extensions seat on free studs already present in the accepted
// skin. Every new interface must match its recorded socket audit.
const serializedLate=JSON.stringify(late);
const extended=Skin.refineExtensions(late,{features:[]},{maxGroups:12}),er=extended.surfaceExtension;
assert.equal(JSON.stringify(late),serializedLate);
assert(er.groups.length>0,JSON.stringify(er));
assert.deepEqual(extended.placements.slice(0,late.placements.length),late.placements);
assert(C.validateAssembly(extended.placements).ok);
assert(Mount.screenCladding(late,extended.placements.slice(late.placements.length)).ok);
assert.deepEqual(Skin.review(extended),er.after);
assert(er.after.every((a,i)=>a.cladSamples>=er.before[i].cladSamples&&a.nearSamples>=er.before[i].nearSamples));
assert(er.after.some((a,i)=>a.cladSamples>er.before[i].cladSamples));
assert.equal(er.after[0].cladSamples,er.after[1].cladSamples);
assert.equal(extended.bom.reduce((n,x)=>n+x.quantity,0),extended.placements.length);
assert.equal(er.physicalFitCertified,false);
for(const group of er.groups)for(const id of group.skinIds){
  const joints=extended.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch');
  const placed=C.place(extended.placements.find(p=>p.id===id));
  assert(joints.length>=2);if(placed.def.length>=6)assert(joints.length>=4);
  assert.deepEqual(joints.map(m=>m.stud).sort(),group.studContacts[id].slice().sort());
  assert(er.extensionDepths[id]>=1&&er.extensionDepths[id]<=3);
  assert.equal(er.extensionDepths[id],1+Math.max(...joints.map(m=>er.extensionDepths[m.shaft]||0)));
  assert(Skin.isBodyPaint(extended,placed));
}
assert.deepEqual(Skin.refineExtensions(late,{features:[]},{maxGroups:12}),extended);
assert.equal(Skin.refineExtensions(late,{features:[]},{maxParts:late.placements.length}).surfaceExtension.addedParts,0);
const extensionRoof={...late,roofSkin:{after:{samples:1}}};
assert.equal(Skin.refineExtensions(extensionRoof,{features:[]}).surfaceExtension.addedParts,0);
assert.equal(Skin.refineExtensions(extensionRoof,{features:[]},{roofReview:l=>({meanGapStuds:l.placements.length>late.placements.length?2:1,nearHeightPercent:50})}).surfaceExtension.addedParts,0);
const extensionWindow={...late,cabinGlazing:{after:[{matchedSamples:1}]}};
assert.equal(Skin.refineExtensions(extensionWindow,{features:[]},{windowReview:l=>[{matchedSamples:l.placements.length>late.placements.length?0:1,overlapPercent:l.placements.length>late.placements.length?0:10,precisionPercent:100}]}).surfaceExtension.addedParts,0);
console.log('PASS continuous silhouette-seated plates, exact free stud contacts, layer cap, mirrored coverage, connectivity, budget, deterministic output and protected roof/window withholding.');

// Lower-profile connector coupon starts with two already connected rails.
const hpBase={...coupon(3,6,8),exteriorSkin:{appearance:{}},sideRelaySkin:{appearance:{}},surfaceExtension:{appearance:{}}},hpSnapshot=JSON.stringify(hpBase);
const hp=Skin.refineHalfPins(hpBase,{features:[]},{maxGroups:3}),hpr=hp.halfPinSkin;assert(hpr.groups.length>0,JSON.stringify(hpr));assert.equal(JSON.stringify(hpBase),hpSnapshot);
assert.deepEqual(hp.placements.slice(0,hpBase.placements.length),hpBase.placements);assert(C.validateAssembly(hp.placements).ok);assert(Mount.screenCladding(hpBase,hp.placements.slice(hpBase.placements.length)).ok);
assert(hpr.after.every((a,i)=>a.cladSamples>=hpr.before[i].cladSamples&&a.nearSamples>=hpr.before[i].nearSamples));assert.deepEqual(Skin.review(hp),hpr.after);assert(hpr.after[2].cladSamples>hpr.before[2].cladSamples);
assert.equal(hpr.physicalFitCertified,false);assert.equal(hp.placements.length,hp.bom.reduce((n,x)=>n+x.quantity,0));
for(const group of hpr.groups){for(const [id,port] of Object.entries(group.pinPorts)){const m=hp.validation.mates.filter(m=>m.shaft===id&&m.type==='stud-pin-joint');assert.equal(m.length,1);assert.equal(m[0].host+':'+m[0].port,port);}
 for(const [id,studs] of Object.entries(group.studContacts))assert.deepEqual(hp.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch').map(m=>m.stud).sort(),studs.slice().sort());}
assert.equal(Skin.refineHalfPins(hpBase,{features:[]},{maxParts:hpBase.placements.length}).halfPinSkin.addedParts,0);
assert.deepEqual(hp,Skin.refineHalfPins(hpBase,{features:[]},{maxGroups:3}));
console.log('PASS low-profile direct deck skin, exact free bore and stud identities, budget, preserved original model and deterministic symmetric output.');
