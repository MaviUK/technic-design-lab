const assert=require('node:assert/strict');
const M=require('./editor-model.js'),C=require('./connections.js'),P=require('./parts.js');
assert.equal(M.nominal.length,118);assert.equal(M.placeable.length,120);
for(const id of ["54200","3039","3298","3037","15068","11477"])assert(M.nominal.some(p=>p.id===id&&p.kind==='slope'));assert(M.nominal.some(p=>p.id==='3710'&&p.kind==='plate'));assert(M.nominal.some(p=>p.id==='50450'&&p.length===32));assert(M.placeable.some(p=>p.id==='50450'));for(const id of ['3031','3032','3035','3958','3036'])assert(M.nominal.some(p=>p.id===id&&p.kind==='plate'));
for(const def of M.placeable){
 const mesh=M.mesh(def);assert(mesh.positions.length>0);assert.equal(mesh.positions.length,mesh.normals.length);
 assert.equal(mesh.positions.length%9,0);assert(mesh.positions.every(Number.isFinite));assert(mesh.normals.every(Number.isFinite));
}
const a=M.create('a','32524'),b=M.create('b','32524',[10,0,0]),pin=M.create('p','2780',[20,0,0],'rb:0');
const b2=M.snap(b,a,{selectedHole:0,targetHole:0,side:1}),pin2=M.snap(pin,a,{targetHole:0,side:1});
assert.deepEqual(b2.position,[0,0,1]);assert.deepEqual(pin2.position,[0,0,.5]);assert(C.validateAssembly([a,b2,pin2]).ok);
assert.deepEqual(M.snap(b,a,{selectedHole:2,targetHole:4,side:-1}).position,[2,0,-1]);
for(let axis=0;axis<3;axis++){
 let p=a;for(let i=0;i<4;i++){p=M.rotate(p,axis);assert.equal(M.dot(p.axis,p.along),0);}
 assert.deepEqual(p,a);
}
const rotated=M.rotate(a,1);const p3=M.snap(pin,rotated,{targetHole:1,side:-1});
assert.deepEqual(p3.axis,[1,0,0]);assert.equal(Math.abs(M.dot(M.sub(p3.position,C.place(rotated).ports[1].center),p3.axis)),.5);
const cross=M.create('cross','60483');
assert.throws(()=>M.snap(pin,cross,{targetHole:1}),/round holes/);
const axle=M.create('axle','3705');assert.throws(()=>M.snap(axle,cross,{targetHole:1,axialOffset:2}),/unseated/);
const seated=M.snap(axle,cross,{targetHole:1,axialOffset:.5});assert(C.validateAssembly([seated,cross]).ok);
assert.deepEqual(M.move(a,0,.5).position,[.5,0,0]);assert.throws(()=>M.move(a,0,.3));
assert.throws(()=>M.validate([a,a]),/Duplicate/);assert.throws(()=>M.create('x','3648'),/Unsupported/);
assert.throws(()=>M.validate(Array.from({length:M.CAPACITY+1},(_,i)=>M.create('x'+i,'2780'))),/1000/);
const parts=[a,b2,pin2,{...pin2,id:'p2',colour_key:'rb:1',position:[6,0,.5]}],s=M.snapshot(parts);
assert(s.result.validation.ok);assert.equal(s.parts.length,3);assert.equal(s.parts.find(p=>p.id==='32524').quantity,2);
assert.deepEqual(M.restore(s),parts);assert.equal(M.restore({kind:'custom',parameters:{mode:'beam'}}),null);
assert.equal(M.snapshot([]),null);assert(M.bounds(parts).size.every(v=>v>0));
console.log('PASS all 118 nominal meshes; half-stud placement, cardinal rotations, snap geometry, compatible holes, validation, bounds, coloured BOM, snapshot/restore and limits.');
const half=M.create('half','4274'), host=M.create('half-host','32316');
const halfSeated=M.snap(half,host,{targetHole:2,side:-1});assert.deepEqual(halfSeated.position,[2,0,0]);assert.deepEqual(halfSeated.axis,[0,0,-1]);assert(C.validateAssembly([host,halfSeated]).ok);
assert.throws(()=>M.snap(half,host,{targetHole:2,axialOffset:.5}),/half pin/i);

