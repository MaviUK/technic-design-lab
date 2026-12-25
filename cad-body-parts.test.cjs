const assert=require('node:assert/strict'),P=require('./parts'),C=require('./connections'),I=require('./car-part-portfolio'),B=require('./cad-bridge'),R=require('./cad-native-parts'),{coupons,fixture}=require('./scripts/cad-body-coupons.cjs');
const bent=['32271','6629'];
assert.deepEqual(I.find('cad-body-support').map(e=>e.id).sort(),bent.sort());
for(const id of bent){
 const p=P.byId[id];assert(p.bodyBoxes.length>0&&Object.isFrozen(p.bodyBoxes));assert(p.ports.every(q=>q.center[1]===0&&q.center[2]===0));assert(!I.find('body-support').some(e=>e.id===id));assert(!I.find('steering').some(e=>e.id===id));assert.equal(p.ports[0].type,'cross');
 const q=C.place({id,part:id,position:[0,0,0],axis:[0,0,1],along:[1,0,0]});assert(q.cells.length>q.ports.length);
}
for(const c of coupons()){assert(R.parts[c.part]);assert(B.verifyRoundTrip(c.placements).unchanged);}
const f=fixture();assert.equal(f.placements.length,96);assert.equal(C.validateAssembly(f.placements).components.length,24);assert(B.verifyRoundTrip(f.placements).unchanged);
console.log('PASS twenty-four source-mapped independent body / mixed-port steering coupons, bent-arm conservative occupied envelopes, separate experimental portfolio and neutral round trip.');
