const assert=require('node:assert/strict'),Arch=require('./cad-wheel-arch'),N=require('./car-nine-view-evaluation'),F=require('./scripts/cad-fixed-frame.cjs'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs'),API=require('./car-browser-portfolio'),I=require('./car-part-portfolio'),B=require('./cad-bridge'),{coupons}=require('./scripts/cad-body-coupons.cjs');
(async()=>{
 for(const type of ['coupe','pickup','estate']){
   const {target,plan}=fixture(type),prepared=F.unpack(F.pack(Bench.syntheticPrepared(target))),node=Arch.prepare(prepared,plan),browser=await Arch.prepareAsync(prepared,plan),full=prepared.registered.map(r=>({mask:new Uint8Array(r.mask),clipped:false})),empty=full.map(r=>({mask:new Uint8Array(r.mask.length),clipped:false}));
   assert.equal(browser.specHash,node.specHash);assert.deepEqual(browser.manifest,node.manifest);
   const v={sourceMasks:full,nominalMasks:empty};assert.deepEqual(browser.assess(v),node.assess(v));assert.deepEqual((await browser.demandAsync(target,v,true)).report,node.demand(target,v,true).report);
   const before=browser.assess({sourceMasks:full,nominalMasks:full});assert(Arch.preserve(before,before).ok);
   const sourceLoss=browser.assess({sourceMasks:empty,nominalMasks:full}),nominalLoss=browser.assess({sourceMasks:full,nominalMasks:empty});assert(!Arch.preserve(before,sourceLoss).ok);assert(!Arch.preserve(before,nominalLoss).ok);
   const clipped=structuredClone(full);clipped[prepared.frames.findIndex(f=>f.pose.id==='left')].clipped=true;assert(!Arch.preserve(before,browser.assess({sourceMasks:clipped,nominalMasks:full})).ok);
 }
 assert.deepEqual([...API.shapePolicy.palette].sort(),I.find('cad-skin-v124').map(e=>e.id).sort());
 const parts=coupons().find(c=>c.part==='24119').placements,base={placements:[parts[1]]},parent={id:'parent',placements:base.placements,bodyModules:[]},family={designs:[base]},fresh=[parts[0],...parts.slice(2)],design={revisionKind:'portfolio-shaped-skin',placements:[...base.placements,...fresh],bodyModules:[{id:'fresh',added:fresh}],moduleCount:1,removedModules:[]};
 API.verifyShapedIdentity(parent,design,family);assert(B.verifyRoundTrip(design.placements).unchanged);
 assert.throws(()=>API.verifyShapedIdentity(parent,{...design,revisionKind:'portfolio-expanded-palette'},family),/identity/);
 assert.throws(()=>API.verifyShapedIdentity(parent,{...design,placements:design.placements.slice(1)},family),/identity/);
 const noShape={...design,bodyModules:[{id:'fresh',added:[parts[1]]}],placements:[...base.placements,parts[1]]};assert.throws(()=>API.verifyShapedIdentity(parent,noShape,family),/identity/);
 const oldModule={id:'old',added:[parts[1]]},oldParent={...parent,bodyModules:[oldModule]},mutated={...design,bodyModules:[{...oldModule,id:'changed'},...design.bodyModules],moduleCount:2,placements:[...base.placements,parts[1],...fresh]};assert.throws(()=>API.verifyShapedIdentity(oldParent,mutated,family),/identity/);
 console.log('PASS exact Node/WebCrypto arch manifests, source/nominal/clipped loss withholding, real six-part shaped palette, exact new module and retained membership gates.');
})().catch(e=>{console.error(e);process.exitCode=1});
