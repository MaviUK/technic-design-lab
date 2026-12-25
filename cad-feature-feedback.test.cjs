const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),F=require('./scripts/cad-fixed-frame.cjs'),X=require('./scripts/cad-feature-feedback.cjs'),fixtures=require('./car-mechanical-fixture.cjs'),benchmark=require('./scripts/cad-feedback-benchmark.cjs');
function setup(type,frontEnd){
 const {pack,plan}=fixtures({type,frontEnd}),ref=F.pack(benchmark.syntheticPrepared(pack.target)),saved=JSON.parse(JSON.stringify(ref));
 // Regression: raw camera arrays contain signed zeros; serialized packs
 // are byte-identical even after reloading. Never ignore pixel/scale changes.
 assert.equal(F.hash(JSON.stringify(ref)),F.hash(JSON.stringify(saved)));
 const changed=structuredClone(saved);changed.views[0].ox+=1;assert.notEqual(F.hash(JSON.stringify(changed)),F.hash(JSON.stringify(saved)));
 const prepared=F.unpack(saved),feature=X.prepare(prepared,plan);
 assert.equal(X.prepare(F.unpack(JSON.parse(JSON.stringify(saved))),plan).specHash,feature.specHash);
 return {prepared,feature,plan,ref:saved};
}
const van=setup('van','left'),hatch=setup('hatchback','right'),reverse=setup('hatchback','left');
assert.equal(van.feature.manifest.length,13);
assert.deepEqual(van.feature.manifest.filter(x=>x.status==='withheld').map(x=>x.id),['windscreen-rise','rear-window-rise']);
assert(hatch.feature.manifest.every(x=>x.status==='measurable-outline-region'));
const L=hatch.feature.landmarks.lengthStuds;assert.deepEqual(hatch.feature.landmarks.frontRise,reverse.feature.landmarks.rearRise.slice().reverse().map(x=>L-x));
assert.deepEqual(hatch.feature.landmarks.rearRise,reverse.feature.landmarks.frontRise.slice().reverse().map(x=>L-x));
for(const {prepared,feature,plan} of [van,hatch,reverse]){
 const self=feature.assess(prepared.registered);
 assert(self.regions.filter(x=>x.status==='measured-outline-region').every(x=>x.iouPercent===100&&x.missingPixels===0&&x.excessPixels===0));
 const blank=prepared.registered.map(r=>({...r,mask:new Uint8Array(N.WIDTH*N.HEIGHT)})),empty=feature.assess(blank);
 assert(empty.regions.filter(x=>x.status==='measured-outline-region').every(x=>x.iouPercent===0));
 assert(X.decision(empty,self,X.focus(empty).map(x=>x.id)).ok);
 assert(!X.decision(self,empty,X.focus(self).map(x=>x.id)).ok);
 const front=prepared.frames.findIndex(f=>f.pose.id==='front'),erased=prepared.registered.map(r=>({...r,mask:new Uint8Array(r.mask)})),frame=prepared.frames[front];
 for(let i=0;i<erased[front].mask.length;i++)if((frame.oy-Math.floor(i/N.WIDTH)-.5)/frame.scale<prepared.target.dimensions.heightStuds*.56)erased[front].mask[i]=0;
 const measured=feature.assess(erased);
 assert.equal(measured.regions.find(r=>r.id==='front-lower-profile').iouPercent,0);
 assert.equal(measured.regions.find(r=>r.id==='front-upper-profile').iouPercent,100);
 assert.equal(measured.regions.find(r=>r.id==='rear-lower-profile').iouPercent,100);
 const clipped=prepared.registered.map((r,i)=>({...r,clipped:i===front}));
 assert.equal(feature.assess(clipped).regions.find(r=>r.id==='front-lower-profile').status,'withheld');
 const missing=structuredClone(prepared);missing.registered=prepared.registered.map((r,i)=>['left','right'].includes(prepared.frames[i].pose.id)?null:r);
 const absent=X.prepare(missing,plan);assert(absent.manifest.filter(x=>x.id.includes('arch')||x.id==='roof-outline').every(x=>x.status==='withheld'));
 assert.throws(()=>X.prepare(prepared,{...plan,dimensions:{...plan.dimensions,axlesStuds:[0,99]}}),/landmarks/);
 assert.throws(()=>X.prepare(prepared,{...plan,source:{...plan.source,frontEnd:plan.source.frontEnd==='left'?'right':'left'}}),/landmarks/);
}
const target=hatch.prepared.target,design={id:'prism-coupon',frontEnd:target.frontEnd,ground:0,placements:[{id:'beam',part:'32525',position:[6,3,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}]};
const pts=[];for(const x of [3,12])for(const y of [1,6])for(const z of [-3,3])pts.push([x*20,-z*20,y*20]);
const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],mesh=F.parseObj(pts.map(v=>'v '+v.join(' ')).concat(['g Piece000'],faces.map(f=>'f '+f.map(i=>i+1).join(' '))).join('\n'));
const guide=F.proxyGuide(hatch.ref,design,mesh,hatch.feature),baseline=F.evaluate(hatch.ref,design,mesh,hatch.feature),state=guide.assess(design.placements);
assert.deepEqual(guide.featureSummary,baseline.features.actual);assert.deepEqual(state.features,guide.featureSummary);assert(guide.focus.length===3&&Number.isFinite(guide.objective(state)));assert.deepEqual(guide.featureDecision(state),X.decision(guide.featureSummary,state.features,guide.focus.map(q=>q.id)));
const added=[{...design.placements[0],id:'extra',position:[6,4,0]}];assert.deepEqual(guide.addition(state,added).features,guide.assess([...design.placements,...added]).features);
assert.throws(()=>F.chooseFeatureRevision(hatch.ref,design,design,baseline,[],[],hatch.feature),/Mismatched revision evidence/);
console.log('PASS thirteen fixed feature ROIs, measured arch vicinity, roof transition withholding, reversed front, isolated feature loss, missing/clipped evidence, reference serialization binding, exact proxy parity and source-only nonpromotion.');
