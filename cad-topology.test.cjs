const assert=require('node:assert/strict'),C=require('./connections'),Body=require('./car-coordinated-body'),B=require('./cad-bridge'),{base,coupons,fixture}=require('./scripts/cad-topology-coupons.cjs');
const all=coupons(),hosts=base().map(C.place),verify=m=>Body.verifyTopologyModule(m,hosts);
assert.equal(all.length,5);
for(const {type,module:m,placements} of all){
 const legs=m.added.filter(q=>q.id.includes('-leg-0-')),external=m.expected.filter(e=>e.host.startsWith('host-frame'));
 const delta=C.place(base()[1]).ports[external[1].hostPort].center.map((n,i)=>n-C.place(base()[1]).ports[external[0].hostPort].center[i]);
 if(type==='offset-panel-or-frame'){assert.equal(delta.filter(Boolean).length,2);assert.equal(m.kind,'offset-mirror');assert.equal(placements.length,8);}
 else {
  assert.equal(m.kind,'carrier');assert.equal(placements.length,16);assert.equal(legs.length,2);
  if(type==='staggered-carrier'){assert.equal(delta.filter(Boolean).length,2);assert.notEqual(legs[0].part,legs[1].part);assert.deepEqual(legs[0].along,legs[1].along);}
  if(type==='orthogonal-carrier')assert.equal(legs[0].along.reduce((n,v,i)=>n+v*legs[1].along[i],0),0);
  if(type==='return-carrier')assert.deepEqual(legs[0].along.map(n=>-n||0),legs[1].along);
  if(type==='parallel-carrier'){assert.deepEqual(legs[0].along,legs[1].along);assert.equal(legs[0].part,legs[1].part);}
  const x=structuredClone(m),inside=x.expected.filter(e=>e.host.includes('-leg-')),first=inside[0],other=inside[2];[first.component,other.component]=[other.component,first.component];assert.throws(()=>verify(x),/topology/);
 }
 const duplicate=structuredClone(m);duplicate.expected[1].pin=duplicate.expected[0].pin;assert.throws(()=>verify(duplicate),/topology/);
 const broken=structuredClone(m);broken.expected.pop();assert.throws(()=>verify(broken),/topology/);
 const wrong=structuredClone(m);wrong.family='pretend';assert.throws(()=>verify(wrong),/topology/);
}
const f=fixture();assert.equal(f.placements.length,72);assert(B.verifyRoundTrip(f.placements).unchanged);
console.log('PASS five actual-source-mapped topology types, offset anchor geometry, two unique external seats per mirrored side, separate closed support paths, malformed paths withheld, 72-piece independent calibration fixture.');
