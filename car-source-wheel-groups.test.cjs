const assert=require('node:assert/strict'),W=require('./car-source-wheel-groups'),D=require('./car-direct-rear-axle'),C=require('./connections'),CAD=require('./cad-bridge');
const q=D.assess({wheelDiameterMm:56,trackStuds:14}).alternatives[0],g=W.exactGroups(q.raw,q.records);assert.deepEqual(g.map(x=>x.ids),[['left-wheel-rim','left-wheel-tyre'],['right-wheel-rim','right-wheel-tyre']]);
const shifted=q.records.map(r=>r.id==='left-wheel-tyre'?{...r,position:[r.position[0]+.01,...r.position.slice(1)]}:r);assert.deepEqual(W.exactGroups(q.raw,shifted).map(x=>x.ids),[g[1].ids]);
const recoloured=q.records.map(r=>r.id==='right-wheel-rim'?{...r,colour:Number(r.colour)+1}:r);assert.deepEqual(W.exactGroups(q.raw,recoloured).map(x=>x.ids),[g[0].ids]);
const coupon=q.raw.filter(r=>g[0].ids.includes(r.id));assert(C.validateAssembly(coupon).ok);assert.deepEqual(W.exactGroups(coupon.slice().reverse(),CAD.audit(coupon).records),[g[0]]);
assert.throws(()=>W.exactGroups(q.raw,[...q.records,q.records[0]]),/identities required/);assert.throws(()=>W.exactGroups(coupon.filter(x=>x.id.includes('tyre')),CAD.audit(coupon).records),/identities required/);
console.log('PASS exact one-to-one mapped wheel/tyre membership, source shift and colour exclusions, stable group order and disconnected/unseated/duplicate rejection.');
