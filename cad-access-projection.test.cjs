const assert=require('node:assert/strict'),P=require('./scripts/cad-access-projection.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),V=require('./car-visual-feedback'),N=require('./car-nine-view-evaluation'),fixture=require('./car-mechanical-fixture.cjs'),{syntheticPrepared}=require('./scripts/cad-feedback-benchmark.cjs');
for(const frontEnd of ['left','right']){
 const p=F.unpack(F.pack(syntheticPrepared(fixture({type:'hatchback',frontEnd}).pack.target))),{WIDTH:W,HEIGHT:H}=N;
 const masks=()=>p.registered.map(r=>({mask:new Uint8Array(r?.mask??W*H),clipped:false})),before={sourceMasks:masks(),nominalMasks:masks()},current=structuredClone(before),f=p.frames[8],ground=2,
  pos=[p.target.dimensions.lengthStuds/2,ground+5,0],dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),px=Math.floor(f.ox+dot(pos,f.u)*f.scale),py=Math.floor(f.oy-dot([pos[0],pos[1]-ground,pos[2]],f.v)*f.scale);
 let lost=0;for(let y=py-3;y<=py+3;y++)for(let x=px-3;x<=px+3;x++){const j=y*W+x;if(before.sourceMasks[8].mask[j]){current.sourceMasks[8].mask[j]=0;current.nominalMasks[8].mask[j]=0;lost++;}}
 assert(lost>0);
 const q={rows:[{id:'actual:overhead',excess:2},{id:'actual:raw:overhead',excess:2},{id:'nominal:overhead',excess:.5}]},
  demand=P.prepare(p,before,current,q,ground),box={min:pos.map(n=>n-1),max:pos.map(n=>n+1)},off={min:[0,ground,0],max:[.25,ground+.25,.25]};
 assert(demand.active&&demand.report.manifest.length===2);
 assert(demand.report.manifest.every(r=>r.id==='overhead'&&r.lostPixels===lost));
 assert(demand.report.manifest[0].weight>demand.report.manifest[1].weight);
 assert(demand.rank([box])>demand.rank([off]));
 assert.equal(demand.rank([box]),demand.rank([box,box]));
 assert.equal(demand.measure(current).score,0);assert.equal(demand.measure(before).score,1);
 assert.deepEqual(demand.report,P.prepare(p,before,current,q,ground).report);
 const half=structuredClone(current);let i=current.sourceMasks[8].mask.findIndex((v,j)=>!v&&before.sourceMasks[8].mask[j]);half.sourceMasks[8].mask[i]=1;
 assert(demand.measure(half).score>0&&demand.measure(half).score<1);
 const unavailable={...p,registered:p.registered.map((r,i)=>i===8?null:r)};assert(!P.prepare(unavailable,before,current,q,ground).active);
 const empty=P.prepare(p,before,before,q,ground);assert(!empty.active);assert.equal(empty.rank([box]),0);
 const bad=structuredClone(current);bad.sourceMasks[8].mask[0]=2;assert.throws(()=>P.prepare(p,before,bad,q,ground),/projection masks/);
 const clipped=structuredClone(before);clipped.sourceMasks[8].clipped=true;assert.throws(()=>demand.measure(clipped),/exact projected recovery measurement/);
}
console.log('PASS fixed cut-specific lost observed pixels; source/nominal separated, measured deficit weighting, mirrored cameras, union not double counted, exact regained-pixel measurement, clipped/invalid evidence withheld.');

// Preserve the first complete local nominal whole-vehicle sequence as an
// original synthetic checkpoint, separate from source/LeoCAD acceptance.
const Rigid=require('./scripts/cad-rigid-sequence.cjs'),Access=require('./scripts/cad-access-repair.cjs'),C=require('./connections'),B=require('./cad-bridge'),coupe=require('./scripts/fixtures/access-projected-coupe-synthetic.json'),removed=new Set(coupe.removedIds),after=[...coupe.parent.filter(p=>!removed.has(p.id)),...coupe.added];
assert.equal(coupe.physicalFitCertified,false);assert.equal(coupe.parent.length,coupe.expected.parentCount);assert.equal(after.length,coupe.expected.finalCount);
assert(C.validateAssembly(coupe.parent).ok&&C.validateAssembly(after).ok&&B.audit(after).complete);
const oldReport=Rigid.analyse(coupe.parent),newReport=Rigid.analyse(after),access=Access.accessDecision(coupe.parent,after,oldReport,newReport,coupe.added.map(p=>p.id));
assert.equal(oldReport.stats.residualParts,coupe.expected.previousResidual);assert.equal(newReport.stats.residualParts,coupe.expected.finalResidual);
assert(access.ok&&access.gain===5&&access.releasedRetainedIds.length===2);assert.deepEqual(access.releasedRetainedIds,coupe.expected.releasedRetainedIds);
assert.deepEqual(Rigid.verify(after,newReport),newReport);assert.equal(newReport.chapters.length,coupe.expected.chapters);assert.equal(newReport.steps.length,coupe.expected.steps);
assert.equal(newReport.physicalFitCertified,false);assert.equal(new Set(newReport.chapters.flat()).size,after.length);
assert(B.verifyRoundTrip(after).unchanged);
console.log('PASS first original 190-placement synthetic coupe: exact 5→0 unresolved nominal sequence, two retained releases, 186 replayed operations, eight indivisible native chapters; physical fit untested.');
