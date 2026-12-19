'use strict';
const assert=require('node:assert/strict'),M=require('./editor-model'),C=require('./connections'),P=require('./parts');
const has=(v,code)=>v.issues.some(i=>i.code===code);
for (const mode of ['pin','gear','rolling']){
 const model=M.example(mode),v=C.validateAssembly(model);
 assert.ok(v.ok,mode+' '+JSON.stringify(v.issues));assert.equal(v.components.length,1);
 assert.deepEqual(M.restore(M.snapshot(model)),model);
}
assert(M.example('rolling').filter(p=>P.byId[p.part].kind==='axle').every(p=>p.axis[1]===0 && p.position[1]===0));
const driver=M.create('a','10928'),driven=M.create('b','3648b',[10,0,0]);
const gear=M.snap(driven,driver);assert.deepEqual(gear.position,[2,0,0]);
assert.equal(C.validateAssembly([driver,gear]).mates[0].ratio,3);
assert(has(C.validateAssembly([driver,{...gear,position:[1.5,0,0]}]),'BODY_OVERLAP'));
assert(has(C.validateAssembly([driver,{...gear,position:[2.5,0,0]}]),'DISCONNECTED'));
assert(has(C.validateAssembly([driver,{...gear,position:[2,0,.5]}]),'BODY_OVERLAP'));
assert.throws(()=>M.snap(M.create('q','32270'),driver),/quarter-stud/);
const bevel=M.snap(M.create('20','32269'),M.create('12','32270'));assert.deepEqual(bevel.position,[2,0,0]);
for(const [id,n] of [['64179',20],['39794',32]]){
 const frame=M.create('f',id),f=C.place(frame);
 assert.equal(f.ports.length,n);assert(f.ports.some(p=>p.localAxis[0]));assert(f.ports.some(p=>p.localAxis[1]));assert(f.ports.some(p=>p.localAxis[2]));
 const side=f.ports.find(p=>p.localAxis[1]===1),axle=M.snap(M.create('a','3737'),frame,{targetHole:side.index});
 assert.deepEqual(C.place(axle).axis,side.axis);
 assert(C.validateAssembly([frame,axle]).ok);
 const reoriented=M.snap(frame,M.create('rod','3737',[10,0,0]),{selectedHole:side.index});
 const p=C.place(reoriented).ports[side.index];assert.deepEqual(p.axis,[0,0,1]);assert.deepEqual(p.center,[10,0,0]);
 // An occupied rod through an open central frame does not trigger body overlap.
 const beam=M.create('inner','32523',[-1,0,0]);
 assert(!has(C.validateAssembly([frame,beam]),'BODY_OVERLAP'));
}
const rim=M.create('r','55982'),tyre=M.snap(M.create('t','30648',[5,0,0]),rim);
assert(C.validateAssembly([rim,tyre]).ok);
assert(C.validateAssembly([rim,M.snap(M.create('t','89201'),rim)]).ok);
assert(has(C.validateAssembly([tyre]),'TYRE_UNSEATED'));
assert.throws(()=>M.snap(tyre,M.create('wrong','2994')),/compatible/);
assert(has(C.validateAssembly([rim,tyre,{...tyre,id:'t2'}]),'BODY_OVERLAP'));
const wheelAxle=M.snap(M.create('shaft','3705'),rim);assert(C.validateAssembly([rim,tyre,wheelAxle]).ok);
const shock=M.create('s','76537'),p=C.place(shock);
assert.deepEqual(p.ports.map(x=>x.center),[[0,0,0],[5.5,0,0]]);
const second=M.snap(shock,M.create('a','4519',[10,0,0]),{selectedHole:1});
assert.deepEqual(C.place(second).ports[1].center,[10,0,0]);
const preview=M.create('preview','32005b');
assert(has(C.validateAssembly([preview]),'PREVIEW_ONLY'));
assert.throws(()=>M.snap(preview,driver),/preview-only/);
assert.throws(()=>M.create('legacy','3648'),/Unsupported/);
console.log('PASS gear pitch and offsets, frame bore directions, open centres, rim/tyre fits, axle engagement, shock mounting, previews and example round-trips.');
