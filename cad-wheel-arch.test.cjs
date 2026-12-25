const assert=require('node:assert/strict'),Arch=require('./scripts/cad-wheel-arch.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),{syntheticPrepared}=require('./scripts/cad-feedback-benchmark.cjs'),Priv=require('./scripts/cad-private-portfolio.cjs'),path=require('node:path');
for(const type of ['coupe','pickup']){
 const {target,plan}=fixture(type),prepared=F.unpack(F.pack(syntheticPrepared(target))),arch=Arch.prepare(prepared,plan),reference=prepared.registered.map(r=>({mask:new Uint8Array(r.mask),clipped:false})),empty=reference.map(r=>({mask:new Uint8Array(r.mask.length),clipped:false})),r=plan.wheelProposal.radiusStuds;
 const tyre=prepared.frames.map(f=>{
   const mask=new Uint8Array(N.WIDTH*N.HEIGHT);
   if(['left','right'].includes(f.pose.id))for(let j=0;j<mask.length;j++){
     const x=(j%N.WIDTH+.5-f.ox)/(f.scale*f.u[0]),y=(f.oy-Math.floor(j/N.WIDTH)-.5)/f.scale;
     if(plan.dimensions.axlesStuds.some(a=>Math.hypot(x-a,y-r)<=r+.8))mask[j]=1;
   }
   return {mask,clipped:false};
 });
 const tyreScores=arch.assess({sourceMasks:tyre,nominalMasks:tyre});
 assert(tyreScores.sectors.filter(s=>s.source).length>=4);
 assert(tyreScores.sectors.filter(s=>s.source).every(s=>s.source.iou===0&&s.nominal.iou===0),'Tyre footprint must not count as arch/body overlap.');
 assert(arch.manifest.some(s=>s.status==='withheld'),'Synthetic low deck should withhold unsupported crown.');
 const before=arch.assess({sourceMasks:empty,nominalMasks:empty}),after=arch.assess({sourceMasks:reference,nominalMasks:reference}),focus=arch.demand(target,{sourceMasks:empty,nominalMasks:empty}),ids=focus.report.targets.map(t=>t.id);
 assert.equal(ids.length,2);assert.deepEqual(focus.report.targets.map(t=>t.role),['front','rear']);
 assert.deepEqual(arch.demand(target,{sourceMasks:empty,nominalMasks:empty}).report,focus.report);
 const expanded=arch.demand(target,{sourceMasks:empty,nominalMasks:empty},true);assert.equal(expanded.report.schema,'technic-arch-segment-demand-v1');assert(expanded.report.targets.length>=4&&expanded.report.targets.length<=6&&ids.every(id=>expanded.report.targets.some(t=>t.id===id)));assert.deepEqual(arch.demand(target,{sourceMasks:empty,nominalMasks:empty},true).report,expanded.report);assert(expanded.check({sourceMasks:empty,nominalMasks:empty},{sourceMasks:reference,nominalMasks:reference},ids).ok);
 for(const t of focus.report.targets){assert(t.stations.length>0&&t.stations.length<=5);
   const world=target.frontEnd==='left'?plan.dimensions.axlesStuds:plan.dimensions.axlesStuds.slice().reverse(),axle=world[t.role==='front'?0:1];
   assert(t.stations.every(s=>s.position[2]>0&&Math.hypot(s.position[0]-axle,s.position[1]-r)>=r+Arch.policy.innerClearanceStuds-1e-7));
 }
 assert(Arch.decision(before,after,ids).ok);assert(!Arch.decision(before,before,ids).ok);
 const clipped=structuredClone(reference);clipped[prepared.frames.findIndex(f=>f.pose.id==='left')].clipped=true;assert(!Arch.decision(before,arch.assess({sourceMasks:clipped,nominalMasks:reference}),ids).ok);
 const bad=structuredClone(after);bad.sectors[0].source&&bad.sectors[0].source.views.pop();assert.throws(()=>Arch.decision(before,bad,ids),/membership changed/);
 const low=structuredClone(after),sector=low.sectors.find(s=>s.id===ids[0]);sector.nominal.iou=0;assert(!Arch.decision(before,low,ids).ok);
 const b2=structuredClone(before),a2=structuredClone(after),old=b2.sectors.find(s=>s.id===ids[0]);old.source.views[0].iou=50;a2.sectors.find(s=>s.id===ids[0]).source.views[0].iou=20;assert(!Arch.decision(b2,a2,ids).ok);
 const design={id:'candidate',arch:{targetIds:ids,repairHash:focus.report.repairHash}},choice={parentId:'parent',candidates:[{id:'candidate',actual:{weightedIoUPercent:70},status:'external-cad-feature-improved-revision'}]},measurement={id:'candidate',parentId:'parent',repairHash:focus.report.repairHash,targetIds:ids,basis:'verified-leocad-fixed-arch-sectors-and-nominal',after};
 assert.equal(Arch.select(choice,[design],[measurement],focus.report,before).preferredId,'candidate');
 assert.equal(Arch.select({...choice,candidates:[{...choice.candidates[0],status:'withheld',reason:'Global view gate'}]},[design],[measurement],focus.report,before).preferredId,'parent');
 assert.equal(Arch.select(choice,[design],[{...measurement,after:low}],focus.report,before).preferredId,'parent');
 assert.throws(()=>Arch.select(choice,[design],[{...measurement,basis:'checked-ldraw-source-not-leocad'}],focus.report,before),/Mismatched/);
 assert.throws(()=>Arch.select(choice,[design],[{...measurement,repairHash:'altered'}],focus.report,before),/Mismatched/);
 console.log('PASS',type,'fixed tyre-excluding arc sectors, distinct front/rear demand, mirrored reverse-end identity, clipped/missing evidence, per-sector and per-side no-regression.');
}
assert.throws(()=>Priv.privateOutput(path.join(__dirname,'private-output')),/outside the repository|cannot run in CI/);
console.log('PASS private output boundary and independent arch selection gate.');
