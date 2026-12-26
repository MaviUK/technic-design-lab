const assert=require('node:assert/strict'),W=require('./car-source-wheel-groups'),D=require('./car-direct-rear-axle'),C=require('./connections'),CAD=require('./cad-bridge');
const q=D.assess({wheelDiameterMm:56,trackStuds:14}).alternatives[0],g=W.exactGroups(q.raw,q.records);assert.deepEqual(g.map(x=>x.ids),[['left-wheel-rim','left-wheel-tyre'],['right-wheel-rim','right-wheel-tyre']]);
const shifted=q.records.map(r=>r.id==='left-wheel-tyre'?{...r,position:[r.position[0]+.01,...r.position.slice(1)]}:r);assert.deepEqual(W.exactGroups(q.raw,shifted).map(x=>x.ids),[g[1].ids]);
const recoloured=q.records.map(r=>r.id==='right-wheel-rim'?{...r,colour:Number(r.colour)+1}:r);assert.deepEqual(W.exactGroups(q.raw,recoloured).map(x=>x.ids),[g[0].ids]);
const coupon=q.raw.filter(r=>g[0].ids.includes(r.id));assert(C.validateAssembly(coupon).ok);assert.deepEqual(W.exactGroups(coupon.slice().reverse(),CAD.audit(coupon).records),[g[0]]);
assert.throws(()=>W.exactGroups(q.raw,[...q.records,q.records[0]]),/identities required/);assert.throws(()=>W.exactGroups(coupon.filter(x=>x.id.includes('tyre')),CAD.audit(coupon).records),/identities required/);
console.log('PASS exact one-to-one mapped wheel/tyre membership, source shift and colour exclusions, stable group order and disconnected/unseated/duplicate rejection.');
const pinCoupon=C.beamCoupon({beam:'32524',index:2,secondPin:true}).placements,pinRecords=CAD.audit(pinCoupon).records,sg=W.exactStructuralGroups(pinCoupon,pinRecords,[]);
assert.deepEqual(sg.groups,[pinRecords.map(r=>r.id)]);assert.equal(sg.exactRecords,4);assert.equal(sg.isolated,0);
const free=C.beamCoupon({beam:'32524',pin:'3673',index:2,secondPin:true}).placements;assert(C.validateAssembly(free).ok);assert.equal(W.exactStructuralGroups(free,CAD.audit(free).records,[]).groups.length,0);
const changed=pinRecords.map(r=>r.id==='beam-a'?{...r,position:[r.position[0]+.01,...r.position.slice(1)]}:r);
assert.throws(()=>W.exactStructuralGroups(pinCoupon,changed,[]),/Unresolved structural source identity omitted/);assert(!W.exactStructuralGroups(pinCoupon,changed,['beam-a']).groups.flat().includes('beam-a'));
const long=[];for(let i=0;i<41;i++){long.push({id:'rail-'+i,part:'32524',position:[0,0,i],along:[1,0,0],axis:[0,0,1]});if(i<40)long.push({id:'friction-'+i,part:'2780',position:[i%2?0:4,0,i+.5],axis:[0,0,1]});}
assert(C.validateAssembly(long).ok);const large=W.exactStructuralGroups(long,CAD.audit(long).records,[]);assert.equal(large.groups.length,0);assert.equal(large.oversized.length,1);assert.equal(large.oversized[0].length,81);assert.equal(large.exactRecords,81);
console.log('PASS exact friction-only maximal structural components, unresolved identity exclusion, free-pin rejection and 80-record size cap.');
