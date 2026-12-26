const assert=require('node:assert/strict'),Q=require('./car-compact-shock-mount-search'),A=require('./car-compact-swing-input');
const o={wheelDiameterMm:56,trackStuds:24,verticalTravelEachWayStuds:.575},d=A.diagnostic(o,'neutral',null,'side-local-stopped'),p=d.candidate.base.parent;
const pos=Q.parameters('positive',p,.575),neg=Q.parameters('negative',p,.575);
assert.deepEqual(Q.moved([60,20,125],pos,0),[60,20,125]);
const a=Q.range([60,0,165],[60,-20,65],pos),b=Q.range([60,0,-165],[60,-20,-65],neg);
assert.deepEqual(a,b);assert(a.ok&&a.strokeLdu>2&&a.strokeLdu<2.01);
assert.equal(Q.range([80,0,165],[60,-20,65],pos).reason,'non-coaxial-eye-planes');
assert.equal(Q.range([60,20,105],[60,-20,15],pos).reason,'nonmonotonic-compression');
assert.equal(Q.range([60,0,165],[60,-20,125],pos).reason,'outside-source-stroke-range');
assert.equal(Q.range([60,20,145],[60,-40,60],pos).reason,'insufficient-stroke');
assert.throws(()=>Q.parameters('unknown',p,.575),/Invalid/);
assert.throws(()=>Q.parameters('positive',p,99),/Invalid/);
assert.throws(()=>Q.range([0,NaN,0],[0,1,0],pos),/Invalid/);
for(const s of ['negative','positive']){const f=Q.parameters(s,p,.575),r=d.records.find(x=>x.id===s+'-rear-moving-arm');for(const pose of A.poses){const native=A.diagnostic(o,pose,d.candidate.id,'side-local-stopped'),a=native.records.find(x=>x.id===r.id),theta=Math.asin(native.base.heightsLdu[s]/f.lever);assert(Q.moved(r.position,f,theta).every((v,i)=>Math.abs(v-a.position[i])<1e-6));}}
assert.match(Q.scope,/physical fit and installation remain unverified/);
console.log('PASS exact shock span extrema, mirrored motion, stroke and axis gates, actual five-pose source transforms and no physical claims.');
