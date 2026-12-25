const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),H=require('./car-multiview-hull');
const n=[72,24,40],lo=[0,0,-20],hi=n.map((v,i)=>v+lo[i]),cells=new Uint8Array(n.reduce((a,b)=>a*b,1)).fill(1),target={schema:'technic-vehicle-target-v1',grid:{n,lo,hi,cells},dimensions:{lengthStuds:36,widthStuds:20,heightStuds:12},frontEnd:'left',occupied:cells.length,physicalFitCertified:false};
const plan={source:{frontEnd:'left'},dimensions:{lengthStuds:36,overallWidthStuds:20,heightStuds:12,axlesStuds:[9,27]},wheelProposal:{radiusStuds:3}};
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
assert.equal(r.report.physicalFitCertified,false);assert.equal(r.report.calibrated,false);
const exact=H.refine(make(cells),plan);assert.equal(exact.report.status,'withheld');assert.equal(exact.cells,null);
const missing=make(actual);missing.registered[1]=null;assert.equal(H.refine(missing,plan).report.status,'withheld');
assert.equal(H.refine(p,{...plan,source:{frontEnd:'right'}}).report.status,'withheld');
const asymmetric=new Uint8Array(cells);asymmetric[0]=0;assert.equal(H.refine({...p,target:{...target,grid:{...target.grid,cells:asymmetric},occupied:cells.length-1}},plan).report.status,'withheld');
console.log('PASS exact symmetric corroborated carve, fixed raw/weighted preservation, protected chassis/wheels, baseline immutability, connected grid, encoding and missing/asymmetric evidence withholding.');
const fixture=require('./scripts/cad-portfolio-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
for(const type of ['coupe','pickup','estate']){
 const {target,plan}=fixture(type),exact=H.refine(Bench.syntheticPrepared(target),plan);assert.equal(exact.report.status,'withheld','No artificial cut on exact synthetic '+type);
 assert.equal(exact.cells,null);
}
console.log('PASS exact coupe, pickup and estate target envelopes retain their original field.');
