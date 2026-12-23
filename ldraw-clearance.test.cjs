const assert=require('node:assert/strict');
const P=require('./parts.js'),C=require('./connections.js'),S=require('./ldraw-clearance.js');
const cube=new Float32Array([
 -.3,-.3,-.3,.3,-.3,-.3,-.3,.3,-.3,
 -.3,-.3,.3,.3,-.3,.3,-.3,.3,.3
]);
const geometry={faces:new Float32Array([0,0,0,20,0,0,0,20,0,0,0,0,0,0,0,20,0,0,0,20,0,0,0,0]),center:[0,0,0],size:[20,20,20]};
const def=P.registerVisualPart({id:'vclearance1',name:'Fixture visual',modelId:'99991',model:geometry});
def.mesh.positions.set(cube);
const beam={id:'beam',part:'32524',position:[0,0,0],axis:[0,0,1],along:[1,0,0]};
const close={id:'visual',part:'vclearance1',position:[0,0,0],axis:[0,0,1],along:[1,0,0]};
const near=S.screen([beam,close]);
assert.equal(near.status,'screened');
assert.equal(near.screenedPairs,1);
assert.deepEqual(near.potentialIntersections[0].parts,['beam','visual']);
assert(C.validateAssembly([beam,close]).issues.some(x=>x.code==='PREVIEW_ONLY'));
const far=S.screen([beam,{...close,position:[40,0,0]}]);
assert.equal(far.potentialIntersections.length,0);
assert.equal(S.screen([beam]).status,'not-applicable');
assert.equal(S.screen([beam,close],{maxTriangles:1}).status,'partial');
assert.equal(S.screen([beam,close],{maxPairs:0}).status,'partial');
assert.throws(()=>S.screen(Array.from({length:401},(_,i)=>({...beam,id:'b'+i}))),/Invalid/);
console.log('PASS visual-to-nominal broadphase: overlap, separation, source cap, pair cap, and unchanged nominal validation.');
