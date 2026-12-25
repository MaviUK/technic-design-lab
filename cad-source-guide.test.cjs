const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),F=require('./scripts/cad-fixed-frame.cjs'),X=require('./scripts/cad-feature-feedback.cjs'),G=require('./scripts/cad-source-guide.cjs'),B=require('./cad-bridge'),Body=require('./car-coordinated-body'),S=require('./scripts/cad-private-reference.cjs'),V=require('./car-visual-feedback'),fixture=require('./car-mechanical-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
const {plan,pack}=fixture({type:'hatchback',frontEnd:'right'}),ref=F.pack(Bench.syntheticPrepared(pack.target)),p=F.unpack(ref),features=X.prepare(p,plan);
const manifest=require('./scripts/ldraw-cad-source.json'),native=require('./cad-native-parts'),fallback=require('./cad-axial-half-bushes.json');
assert.equal(manifest.release,native.release);assert.equal(manifest.archive_sha256,require('./scripts/ldraw-matched.json').archive_sha256);
assert.deepEqual(manifest.models,[...new Set(Object.values(native.parts).map(v=>v.modelId))].filter(x=>!fallback[x]).sort());
// Deliberately non-box synthetic triangles (not asserted to be the real
// beam). The production loader uses dependency- and root-hash-checked data.
const vertices=[[0,-4,-5],[60,-4,-5],[0,4,5],[60,4,5],[20,-4,10],[60,5,9]],faces=Float64Array.from([0,1,2,1,3,2,0,4,2,4,5,2].flatMap((_,i,a)=>i%3?[]:[...vertices[a[i]],...vertices[a[i+1]],...vertices[a[i+2]],0,0,0]));
const meshes=new Map([['32525',{faces}]]),place=(id,position,axis=[0,0,1],along=[1,0,0])=>({id,part:'32525',position,axis,along,colour_key:'unspecified'}),a=place('a',[9,3,0]),b=place('b',[10,4,0],[0,1,0],[1,0,0]),d={id:'synthetic-source-test',frontEnd:'right',ground:.5,placements:[a]},g=G.guide(ref,d,meshes,features);
const raster=G.createRasters(p,meshes,d.ground),whole=(raw)=>p.frames.map(f=>F.project(S.sourceMesh(raw,meshes,d.ground),f));
assert.deepEqual(raster.raster([a,b]),whole([a,b]));
assert.deepEqual(raster.raster([a,{...b,id:'rename'}]),whole([a,b]));assert.equal(raster.stats().hits,2);
assert.deepEqual(raster.raster([]).map(r=>r.mask.some(Boolean)),Array(9).fill(false));
assert.deepEqual(raster.raster([a]),whole([a]));
const clipped=place('clipped',[100,4,0]);assert.deepEqual(raster.raster([a,clipped]),whole([a,clipped]));assert(raster.raster([clipped]).some(r=>r.clipped));
assert.throws(()=>G.createRasters(p,new Map()).raster([a]),/Missing/);
assert.throws(()=>raster.raster([a,a]),/Duplicate/);
const tiny=G.createRasters(p,meshes,0,{cacheEntries:1,cacheBytes:32*1024*1024});tiny.raster([a,b]);assert.equal(tiny.stats().entries,1);assert.equal(tiny.stats().evictions,1);
const zero=G.createRasters(p,meshes,0,{cacheEntries:0});zero.raster([a]);assert.equal(zero.stats().entries,0);
const before=g.assess([a]),after=g.assess([a,b]);assert.deepEqual(g.addition(before,[b]),after);
assert.deepEqual(before.sourceMasks,whole([a]));assert.deepEqual(after.sourceMasks,whole([a,b]));
assert.deepEqual(g.assess([a]),before);assert.equal(g.geometryMode,G.MODE);assert.equal(g.basis,G.BASIS);
assert.deepEqual(after.summary,F.evaluate(ref,{...d,placements:[a,b]},S.sourceMesh([a,b],meshes,d.ground),features).actual);
const same=Body.dualPanelDeficits(g,before);assert(same.valid&&!same.gateReady);assert(same.violations.some(v=>v.id==='source:focus-gain'&&v.excess===.25));
const changed=structuredClone(after);changed.nominalSummary.valid=false;assert(!Body.dualPanelDeficits(g,changed).valid);
const weakened=structuredClone(before);weakened.nominalSummary.orthogonalMeanIoUPercent-=2;assert(Body.dualPanelDeficits(g,weakened).violations.some(v=>v.id==='nominal:orthogonal'&&v.excess===2));
const r=F.evaluate(ref,d,S.sourceMesh([a],meshes,d.ground),features);assert.equal(r.geometryBasis,G.BASIS);assert.throws(()=>F.choose(ref,[d],[r]),/Mismatched/);
console.log('PASS source triangle union, rotated and overlapping parts, removals, ground/frame clipping, pose cache limits, dual deficits, fixed focus and independent CAD non-promotion.');
