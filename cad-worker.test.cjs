const assert=require('node:assert/strict'),B=require('./cad-bridge'),W=require('./scripts/leocad-check.cjs'),V=require('./scripts/leocad-worker.cjs'),fixtures=require('./scripts/cad-worker-fixtures.cjs');
const p={id:'beam',part:'32525',position:[0,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'};
const inventory=B.exportModel([p]).inventory;
assert(W.compareCsv('Part Name,Color,Quantity,Part ID,Color Code\n"Technic Beam","Main Color",1,32525.dat,16\n',inventory).matches);
assert(!W.compareCsv('Part Name,Color,Quantity,Part ID,Color Code\n"32525","Main Color",1,32523.dat,16\n',inventory).matches);
assert.throws(()=>W.compareCsv('Part Name,Color,Quantity,Part ID,Color Code\nname,color,1,32525',inventory),/width/);
assert.deepEqual(V.expectedBounds([p]),[{id:'beam',modelId:'32525',box:[-9,-10,-9,209,10,9]}]); // exact v26.09 axis, first-hole anchor
for(const f of fixtures()){assert(B.audit(f.placements).complete);assert(B.verifyRoundTrip(f.placements).unchanged);assert.equal(V.expectedBounds(f.placements).length,f.placements.length);}
console.log('PASS actual LeoCAD CSV column precedence, rigid CAD bounds, synthetic mounted chassis and nominal four-step coupon.');
