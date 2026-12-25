const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),H=require('./car-multiview-hull');
const T=require('./car-vehicle-target'),Browser=require('./car-browser-portfolio'),Pack=require('./car-packaging');
const plan={schema:'technic-car-scale-plan-v1',source:{frontEnd:'left'},dimensions:{lengthStuds:36,overallWidthStuds:20,heightStuds:12,axlesStuds:[9,27]},wheelProposal:{radiusStuds:3},target:{stations:Array.from({length:37},(_,x)=>({x,bottom:0,top:12,planWidth:20}))}};
const target=T.reconstruct(plan),{n,lo,hi,cells}=target.grid;
const make=field=>{const p=N.prepare(target,{}),solids=H.runs(target.grid,field);p.registered=p.frames.map(f=>N.raster(solids,f,true));p.refs=p.frames.map(()=>({basis:'independently-specified-synthetic-field'}));return p;};
// Original synthetic field with deeply chamfered four three-axis upper corners,
// retaining the same projected maximum extents on the orthogonal axes.
const actual=new Uint8Array(cells);
for(let x=0;x<n[0];x++)for(let y=0;y<n[1];y++)for(let z=0;z<n[2];z++){
 const xx=(x+.5)*.5,yy=(y+.5)*.5,zz=Math.abs((z+lo[2]+.5)*.5),end=Math.min(xx,36-xx);
 if(end<8&&yy>6&&zz>4&&(8-end)/8+(yy-6)/6+(zz-4)/6>1.55)actual[(x*n[1]+y)*n[2]+z]=0;
}
const before=new Uint8Array(cells),p=make(actual),r=H.refine(p,plan);
console.log('Synthetic envelope refinement:',r.report.status,r.report.trials.map(t=>[t.threshold,t.removedSamples,t.obliqueGain,t.reason]),r.report.preferred&&{weighted:r.report.preferred.weightedGain,oblique:r.report.preferred.obliqueGain});
assert.equal(r.report.status,'refined-estimate',r.report.reason);
assert.deepEqual(cells,before);assert(r.cells instanceof Uint8Array);assert(r.report.preferred.removedSamples>0&&r.report.preferred.weightedGain>=H.policy.minWeightedGain&&r.report.preferred.obliqueGain>=H.policy.minObliqueGain);
assert.equal(r.cells.reduce((s,v)=>s+v,0),r.report.preferred.occupiedSamples);
for(let x=0;x<n[0];x++)for(let y=0;y<n[1];y++)for(let z=0;z<n[2];z++){
 const i=(x*n[1]+y)*n[2]+z,j=(x*n[1]+y)*n[2]+(n[2]-1-z);assert.equal(r.cells[i],r.cells[j]);assert(r.cells[i]<=cells[i]);
 const xx=(x+.5)*.5,yy=(y+.5)*.5;if(yy<=H.policy.lowBodyHeight||plan.dimensions.axlesStuds.some(a=>Math.abs(xx-a)<=3+H.policy.wheelAllowance&&yy<=6+H.policy.wheelAllowance))assert.equal(r.cells[i],cells[i]);
}
const bits=Buffer.from(r.report.preferred.grid.bits,'base64');for(let i=0;i<r.cells.length;i++)assert.equal((bits[i>>3]>>(i&7))&1,r.cells[i]);
const restricted=Browser.materialiseRefinedTarget(target,r);
assert.equal(restricted.occupied,target.occupied-r.report.preferred.removedSamples);
assert.equal(restricted.summary.removedEnvelopeSamples,1244);
assert.equal(restricted.summary.closure.side.coveragePercent,100);
assert.deepEqual(restricted.sections.map(s=>s.samples),Array.from({length:n[0]},(_,x)=>r.cells.subarray(x*n[1]*n[2],(x+1)*n[1]*n[2]).reduce((a,b)=>a+b,0)));
assert.notEqual(restricted.grid.cells,r.cells);assert.deepEqual(restricted.grid.cells,r.cells);assert.deepEqual(target.grid.cells,before);
assert.throws(()=>T.restrict(target,new Uint8Array(cells)),/removal or longitudinal/);
const one=new Uint8Array(r.cells);one[0]=0;assert.throws(()=>T.restrict(target,one),/symmetric binary subset/);
const nonBinary=new Uint8Array(r.cells);nonBinary[0]=2;assert.throws(()=>T.restrict(target,nonBinary),/symmetric binary subset/);
const split=new Uint8Array(cells);split.fill(0,n[1]*n[2],2*n[1]*n[2]);assert.throws(()=>T.restrict(target,split),/retention budget/);
const island=new Uint8Array(cells),i=(1*n[1]+5)*n[2]+5,j=i+n[2]-1-2*(i%n[2]);for(const x of [i,j])for(const dx of [-n[1]*n[2],n[1]*n[2],-n[2],n[2],-1,1])island[x+dx]=0;assert.throws(()=>T.restrict(target,island),/connected estimated field/);
const wrong={...r,report:structuredClone(r.report)};wrong.report.preferred.grid.bits='A'+wrong.report.preferred.grid.bits.slice(1);assert.throws(()=>Browser.materialiseRefinedTarget(target,wrong),/identity/);
const wrongCount={...r,report:structuredClone(r.report)};wrongCount.report.preferred.removedSamples++;assert.throws(()=>Browser.materialiseRefinedTarget(target,wrongCount),/counts/);
assert.equal(r.report.physicalFitCertified,false);assert.equal(r.report.calibrated,false);
const exact=H.refine(make(cells),plan);assert.equal(exact.report.status,'withheld');assert.equal(exact.cells,null);
const missing=make(actual);missing.registered[1]=null;assert.equal(H.refine(missing,plan).report.status,'withheld');
assert.equal(H.refine(p,{...plan,source:{frontEnd:'right'}}).report.status,'withheld');
const asymmetric=new Uint8Array(cells);asymmetric[0]=0;assert.equal(H.refine({...p,target:{...target,grid:{...target.grid,cells:asymmetric},occupied:cells.length-1}},plan).report.status,'withheld');
console.log('PASS exact symmetric corroborated carve, fixed raw/weighted preservation, protected chassis/wheels, baseline immutability, connected grid, encoding and missing/asymmetric evidence withholding.');
const fixture=require('./scripts/cad-portfolio-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
for(const type of ['coupe','pickup','estate']){
 const {target,plan,pack}=fixture(type),exact=H.refine(Bench.syntheticPrepared(target),plan);assert.equal(exact.report.status,'withheld','No artificial cut on exact synthetic '+type);
 assert.equal(exact.cells,null);
 if(type==='estate'){
   const g=target.grid,[nx,ny,nz]=g.n,copy=new Uint8Array(g.cells),x=Math.floor(nx/2);let pair=null;
   for(let y=ny-1;y>=0&&!pair;y--)for(let z=0;z<Math.floor(nz/2);z++){const i=(x*ny+y)*nz+z,j=i+nz-1-2*z;if(g.cells[i]&&g.cells[j]){pair=[i,j];break;}}
   assert(pair);for(const i of pair)copy[i]=0;
   const alt=T.restrict(target,copy),fresh=Pack.generate(alt,plan);
   assert.equal(fresh.target,alt);assert.equal(fresh.summary.depthEvidenceAdequate,pack.summary.depthEvidenceAdequate);assert.equal(fresh.physicalFitCertified,undefined);assert.equal(fresh.summary.physicalFitCertified,false);assert.equal(alt.occupied,target.occupied-2);assert(target.grid.cells[pair[0]]);
 }
}
console.log('PASS exact coupe, pickup and estate target envelopes retain their original field.');

const mount=(role,sign)=>({role,sign,rimTyreSeated:true,offsetFromReferenceStuds:[.5,0,.25]});
const mech={physicalFitCertified:false,bearingContacts:8,mounts:['front','rear'].flatMap(r=>[-1,1].map(s=>mount(r,s))),consumedBays:[{id:'steering',partIds:['x']},{id:'rear-drive',partIds:['y']}],remainingZones:[{id:'transmission',box:{min:[1,0,0],max:[5,1,1]}}]};
assert(Browser.refinedMechanicalGate(mech,structuredClone(mech)).ok);
for(const mutate of [m=>m.bearingContacts--,m=>m.mounts[0].offsetFromReferenceStuds[1]=.5,m=>m.mounts[0].rimTyreSeated=false,m=>m.consumedBays.pop(),m=>m.remainingZones[0].box.max[0]--,m=>m.mounts[0].sign=1,m=>m.physicalFitCertified=true]){
 const bad=structuredClone(mech);mutate(bad);assert(!Browser.refinedMechanicalGate(mech,bad).ok);
}
const access=(parts,residual)=>({physicalFitCertified:false,independentCADAccepted:false,placementHash:'a'.repeat(64),placements:Array(parts).fill({}),report:{designHash:'a'.repeat(64),partCount:parts,staticValid:true,nativeMapped:true,stats:{residualParts:residual}}});
assert(Browser.refinedAccessGate(access(100,9),access(105,8)).ok);
assert(!Browser.refinedAccessGate(access(100,9),access(105,10)).ok);
assert(!Browser.refinedAccessGate(access(100,9),{...access(105,8),placementHash:'b'.repeat(64)}).ok);
console.log('PASS refined target exact materialisation and packaging, nonregressing mechanical and access evidence checks.');
