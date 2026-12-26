const assert=require('node:assert/strict'),V=require('./car-vehicle-target'),Core=require('./car-photo-model');
function raster(width,height,hit){
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(hit(x,y)?[70,100,60,255]:[255,255,255,255],(y*width+x)*4);
 return {width,height,data};
}
const end=Core.analyse(raster(140,110,(x,y)=>y>=10&&y<=99&&Math.abs(x-70)<=(y<40?30:49)),{view:'front'});
const narrow=Core.analyse(raster(140,110,(x,y)=>y>=10&&y<=99&&Math.abs(x-70)<=(y<60?12:49)),{view:'front'});
function fixture(type='coupe',top=true){
 const L=24,W=10,H=8;
 const stations=Array.from({length:L+1},(_,x)=>({x,top:type==='van'?8:type==='pickup'?(x>6&&x<15?8:4):x>=8&&x<=16?8:4,bottom:x<3||x>21?2:1,planWidth:type==='van'?10:x<4||x>20?6:10}));
 const p=(id,x,y,z)=>({id,part:'32523',position:[x,y,z],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});
 return {schema:'technic-car-scale-layout-v1',dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:H},source:{frontEnd:'left',topView:top?{view:'top'}:null},target:{stations},placements:[p('a',10,3,0),p('b',10,4,0)]};
}
const layout=fixture(),original=JSON.stringify(layout),t=V.reconstruct(layout,{primaryEnd:end,secondaryEnd:narrow,sideBasis:'ai-generated-sheet',topBasis:'ai-generated-sheet',endBasis:'uploaded-photo'});
assert.equal(t.summary.status,'three-axis-estimate');assert.equal(t.summary.evidence.end.basis,'uploaded-photo');
assert.equal(t.sections.length,48);assert(t.occupied>0);assert(t.surface<t.occupied);
assert(t.sections[24].samples>t.sections[0].samples);
assert(t.summary.closure.side.intersectionOverUnionPercent===100);
assert(t.summary.closure.overhead.coveragePercent===100);
assert(t.summary.closure.end.overlapSamples>0);
assert(t.summary.closure.corroboratingEnd.protrudingSamples>0);
assert.equal(t.summary.evidence.corroboratingEnd.constrained,false);
assert(t.summary.closure.corroboratingEnd.intersectionOverUnionPercent<100);
assert(t.summary.closure.end.intersectionOverUnionPercent>t.summary.closure.corroboratingEnd.intersectionOverUnionPercent);
assert(!('grid' in t.summary));assert(!('sections' in t.summary));assert(!('constraints' in t.summary));
assert.deepEqual(V.reconstruct(layout,{primaryEnd:end,secondaryEnd:narrow,sideBasis:'ai-generated-sheet',topBasis:'ai-generated-sheet',endBasis:'uploaded-photo'}).grid.cells,t.grid.cells);
const withoutSecondary=V.reconstruct(layout,{primaryEnd:end});
assert.deepEqual(t.grid.cells,withoutSecondary.grid.cells);
const score=V.evaluate(t,layout);
assert(score.sampledModelEnvelopeVoxels>0);assert.equal(score.outsideHullVoxels,0);
assert.equal(score.physicalFitCertified,false);assert.equal(score.zones.reduce((s,z)=>s+z.surfaceSamples,0),t.surface);
assert.equal(score.zones.reduce((s,z)=>s+z.nearSamples,0),score.nearSurfaceSamples);
const shifted={...layout,placements:layout.placements.map(p=>({...p,position:[p.position[0],p.position[1],p.position[2]+8]}))};
const worse=V.evaluate(t,shifted);
assert.equal(worse.outsideHullPercentOfModel,100);assert(worse.projections.overhead.protrudingSamples>0);assert(worse.projections.end.protrudingSamples>0);
const movedGround={...layout,mount:{groundPlaneStuds:2},placements:layout.placements.map(p=>({...p,position:[p.position[0],p.position[1]+2,p.position[2]]}))};
assert.deepEqual(V.evaluate(t,movedGround),score);
const empty=V.evaluate(t,{...layout,placements:[]});assert.equal(empty.sampledModelEnvelopeVoxels,0);assert.equal(empty.outsideHullPercentOfModel,null);assert.equal(empty.projections.side.coveragePercent,0);
const provisional=V.reconstruct(fixture('coupe',false));assert.equal(provisional.summary.status,'provisional-depth-estimate');assert.deepEqual(Object.keys(provisional.summary.closure),['side']);
assert.deepEqual(Object.keys(V.evaluate(provisional,fixture('coupe',false)).projections),['side']);
const topOnly=V.reconstruct(layout);assert.deepEqual(Object.keys(topOnly.summary.closure),['side','overhead']);
const noTop=V.reconstruct(fixture('coupe',false),{primaryEnd:end});assert.deepEqual(Object.keys(noTop.summary.closure),['side','end']);
const reversed=fixture();reversed.source.frontEnd='right';assert.deepEqual(V.evaluate(V.reconstruct(reversed,{primaryEnd:end}),reversed).zones.map(z=>z.region),['rear-third','middle','front-third']);
const guide=V.guides(t),guide2=V.guides(t,2);
assert(guide.lines.length>0&&guide.lines.length<15000);assert.equal(guide2.lines.length,guide.lines.length);
assert.deepEqual(guide2.lines[0],guide.lines[0].map(p=>[p[0],p[1]+2,p[2]]));
assert.equal(JSON.stringify(layout),original);
const van=V.reconstruct(fixture('van'),{primaryEnd:end}),pickup=V.reconstruct(fixture('pickup'),{primaryEnd:end});
assert(van.occupied>t.occupied);assert.notDeepEqual(pickup.sections,t.sections);
assert.throws(()=>V.reconstruct(layout,{secondaryEnd:narrow}),/requires a primary/);
assert.throws(()=>V.reconstruct(layout,{primaryEnd:{...end,rows:[]}}),/Invalid end/);
assert.throws(()=>V.reconstruct({...layout,target:{stations:[]}}),/Invalid parametric/);
assert.throws(()=>V.evaluate(t,{...layout,dimensions:{...layout.dimensions,lengthStuds:25}}),/share the target/);
assert.throws(()=>V.evaluate(t,{...layout,placements:[{...layout.placements[0],position:[9000,9000,9000]}]}),/bounded 3D grid/);
assert.throws(()=>V.reconstruct({...layout,dimensions:{lengthStuds:100,overallWidthStuds:52,heightStuds:100},target:{stations:Array.from({length:101},(_,x)=>({x,top:100,bottom:0,planWidth:52}))}}),/bounded 3D grid/);
console.log('PASS shared orthographic vehicle hull, symmetric row/column constraints, projection closure, provisional depth, second-end disagreement, deterministic sections, candidate outliers, ground alignment, body-type variation, guide geometry and bounds; no physical certification.');
// Registration is not a reconstructed hull refinement. Sub-voxel shift may
// erase entire thin search sections and >15% of working cells while leaving
// original evidence and actual geometry untouched.
const thin=V.reconstruct(fixture(),{primaryEnd:end}),g=thin.grid,prior=new Uint8Array(g.cells.length),[nx,ny,nz]=g.n;
for(let x=0;x<nx;x++)for(let y=0;y<(x<nx/2?1:2);y++)for(let z=0;z<nz;z++)prior[(x*ny+y)*nz+z]=1;
const target={...thin,grid:{...g,cells:prior},occupied:prior.reduce((a,b)=>a+b,0)};
for(const dy of [-.1,.1]){
  const proxy=V.registeredSearchProxy(target,dy);
  assert(proxy.summary.designSearchOnly&&proxy.summary.verticalRegistrationStuds===dy&&!proxy.physicalFitCertified);
  assert.equal(proxy.occupied,target.occupied/3);
  assert.equal(proxy.sections.filter(s=>!s.samples).length,nx/2);
  assert.throws(()=>V.restrict(target,proxy.grid.cells),/retention budget/);
  for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
    const i=(x*ny+y)*nz+z;if(!proxy.grid.cells[i])continue;
    assert(prior[i]&&y+(dy>0?1:-1)>=0&&y+(dy>0?1:-1)<ny&&prior[i+(dy>0?nz:-nz)]);
  }
  assert.deepEqual(target.grid.cells,prior);
  assert(!target.summary.designSearchOnly);
  assert.throws(()=>V.registeredSearchProxy(proxy,dy),/Exact bounded/);
}
assert.equal(V.registeredSearchProxy(target,0),target);
assert.throws(()=>V.registeredSearchProxy(target,.26),/Exact bounded/);
console.log('PASS fractional search-only registration permits conservative thin-region loss without weakening strict hull refinement or mutating the original target.');
