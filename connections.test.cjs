'use strict';
const assert=require('node:assert/strict'), P=require('./parts.js'), C=require('./connections.js');
const has=(v,code)=>v.issues.some(i=>i.code===code);
let n=0;
function test(name,fn){fn();n++;console.log('PASS',name);}
test('122 unique IDs, source metadata, 118 nominal, 2 visual-only, 1 pitch-only and 1 explicit research-only part',()=>{
 assert.equal(P.catalog.length,122);
 assert.equal(new Set(P.catalog.map(x=>x.id)).size,122);
 assert.equal(P.catalog.filter(x=>x.geometryStatus==="nominal").length,118);
 assert.equal(P.catalog.filter(x=>x.geometryStatus==='preview').length,2);
 assert.equal(P.catalog.filter(x=>x.geometryStatus==='research').length,1);
 assert.equal(P.catalog.filter(x=>x.geometryStatus==='pitch-only').length,1);
 for(const id of ["54200","3039","3298","3037","15068","11477"]){assert.equal(P.byId[id].kind,'slope');assert.equal(P.byId[id].geometryStatus,'nominal');}
 assert.equal(P.byId['3710'].kind,'plate');assert.equal(P.byId['3710'].geometryStatus,'nominal');
 assert.ok(P.catalog.every(x=>x.source.startsWith('https://')));
 assert.equal(P.byId['50450'].kind,'axle');assert.equal(P.byId['50450'].length,32);assert.equal(P.byId['50450'].geometryStatus,'nominal');
 for(const id of ['2459','80267','80268']){assert.equal(P.byId[id].geometryStatus,'nominal');assert.equal(P.byId[id].cadCompactPanel,true);assert.equal(P.byId[id].ports.length,2);}
 for(const id of ['3031','3032','3035','3958','3036']){assert.equal(P.byId[id].kind,'plate');assert.equal(P.byId[id].geometryStatus,'nominal');}
});
test('valid two-pin beam coupon',()=>{
 const {validation:v,bom}=C.beamCoupon();assert.equal(v.ok,true);assert.equal(v.mates.length,4);assert.equal(v.components.length,1);assert.equal(v.partCount,4);assert.equal(v.portCount,14);assert.equal(bom.reduce((s,x)=>s+x.quantity,0),4);
});
test('all straight supported beams with both pins',()=>{
 for(const b of P.catalog.filter(p=>p.kind==='beam'&&p.portTypes.every(x=>x==='round'))){
  for(const pin of ['2780','3673'])assert.ok(C.beamCoupon({beam:b.id,pin}).validation.ok);
 }
});
test('frictionless pin retains joint classification',()=>{
 const v=C.beamCoupon({pin:'3673',secondPin:false}).validation;assert.ok(v.ok);assert.ok(v.mates.every(x=>x.friction===false&&x.type==='pin-joint'));
});
test('half-stud offset is incompatible',()=>{
 const v=C.beamCoupon({offset:.5}).validation;assert.equal(v.ok,false);assert.ok(has(v,'INCOMPATIBLE_INTERSECTION'));assert.ok(has(v,'PIN_NOT_SEATED'));
});
test('one-stud offset leaves a pin unseated',()=>assert.ok(has(C.beamCoupon({offset:1}).validation,'PIN_NOT_SEATED')));
test('valid mixed axle and bush with free/keyed mates',()=>{
 const v=C.axleCoupon().validation;assert.ok(v.ok);assert.deepEqual(v.mates.map(x=>x.type),['free-rotation','keyed','keyed']);
});
test('2L axle cannot cover all three hosts',()=>{const v=C.axleCoupon({axle:'32062'}).validation;assert.equal(v.ok,false);assert.ok(has(v,'INCOMPATIBLE_INTERSECTION'));});
test('3L and longer centred axles fully engage all three hosts',()=>{for(const p of P.catalog.filter(x=>x.kind==='axle'&&x.length>=3))assert.ok(C.axleCoupon({axle:p.id}).validation.ok);});
test('pin cannot enter cross hole',()=>{
 const p=C.axleCoupon().placements.slice(0,2);p.push({id:'bad-pin',part:'2780',position:[0,0,.5],axis:[0,0,1]});
 const v=C.validateAssembly(p);assert.ok(has(v,'INCOMPATIBLE_INTERSECTION'));assert.ok(has(v,'PIN_NOT_SEATED'));
});
test('rotating hole axes are recognised',()=>{
 const raw=[
 {id:'a',part:'32316',position:[0,0,0],axis:[1,0,0],along:[0,1,0]},
 {id:'b',part:'32316',position:[1,0,0],axis:[-1,0,0],along:[0,1,0]},
 {id:'pin',part:'2780',position:[.5,0,0],axis:[1,0,0]}];
 assert.ok(C.validateAssembly(raw).ok);
});
test('perpendicular hole axes reject a pin',()=>{
 const raw=C.beamCoupon({secondPin:false}).placements;raw[1].axis=[0,1,0];
 assert.ok(has(C.validateAssembly(raw),'INCOMPATIBLE_INTERSECTION'));
});
test('intersecting beams are rejected',()=>{
 const raw=C.beamCoupon().placements;raw[1].position=[0,0,0];
 assert.ok(has(C.validateAssembly(raw),'BODY_OVERLAP'));
});
test('duplicate physical shafts and reused hole rejected',()=>{
 const raw=C.beamCoupon().placements;raw.push({...raw[2],id:'pin-duplicate'});
 const v=C.validateAssembly(raw);assert.ok(has(v,'SHAFT_OVERLAP'));assert.ok(has(v,'PORT_OCCUPIED'));
});
test('dangling axle and disconnected bodies rejected',()=>{
 const raw=C.axleCoupon().placements;raw[3].position=[8,0,1];const v=C.validateAssembly(raw);
 assert.ok(has(v,'AXLE_UNSUPPORTED'));assert.ok(has(v,'DISCONNECTED'));
});
test('half-depth axle insertion rejected',()=>{
 const raw=C.axleCoupon().placements;raw[3].position=[0,0,2];raw[3].part='4519';
 assert.ok(has(C.validateAssembly(raw),'DISCONNECTED'));
});
test('unsupported geometry and invalid inputs fail closed',()=>{
 assert.throws(()=>C.validateAssembly([{id:'g',part:'3648',position:[0,0,0]}]),/Unsupported/);
 assert.throws(()=>C.validateAssembly([{id:'f',part:'64178',position:[0,0,0]}]),/Unsupported/);
 assert.throws(()=>C.validateAssembly([{id:'b',part:'32524',position:[.4,0,0]}]),/position/);
 assert.throws(()=>C.validateAssembly([{id:'b',part:'32524',position:[0,0,0],along:[0,0,1]}]),/perpendicular/);
 assert.throws(()=>C.validateAssembly([{id:'b',part:'32524',position:[0,0,0],axis:[1,1,0]}]),/axis/);
 const raw=C.beamCoupon().placements;raw.push(raw[0]);assert.throws(()=>C.validateAssembly(raw),/Duplicate/);
 assert.throws(()=>C.validateAssembly([]),/1–1300/);
});
console.log(n+' connection and catalogue tests passed.');

test('single fully seated half pins expose genuine stud planes for two-point plate connection',()=>{
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along});
 const a=raw('host','32316',[0,0,0]),b=raw('half1','4274',[1,0,0]),c=raw('half2','4274',[3,0,0]),plate=raw('roof','3020',[0,.9,0],Z,X);
 const valid=C.validateAssembly([a,b,c,plate]);assert(valid.ok);assert.equal(valid.mates.filter(m=>m.type==='stud-pin-joint').length,2);assert.equal(valid.mates.filter(m=>m.type==='stud-clutch'&&m.host==='roof').length,2);
 assert.deepEqual(C.place(b).studs[0].center,[1,.5,0]);assert.deepEqual(C.place(b).studs[0].normal,Y);
 assert(has(C.validateAssembly([b]),'STUD_PIN_NOT_SEATED'));
 const bad=C.validateAssembly([a,{...b,position:[1,.5,0]}]);assert(has(bad,'STUD_PIN_NOT_SEATED'));
 assert(has(C.validateAssembly([raw('cross','60483',[0,0,0]),b]),'STUD_PIN_NOT_SEATED'));
 assert(has(C.validateAssembly([a,b,{...b,id:'duplicate'}]),'PORT_OCCUPIED'));
 assert(has(C.validateAssembly([a,b,c,{...plate,position:[0,1.3,0]}]),'DISCONNECTED'));
 const reverse={...b,axis:[0,-1,0]}, opposite=raw('lower','3023',[0,-.9,0],[0,0,-1],X);
 assert(C.validateAssembly([a,reverse,opposite]).ok);
});

