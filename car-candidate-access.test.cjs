const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto'),B=require('./cad-bridge'),C=require('./connections'),R=require('./scripts/cad-rigid-sequence.cjs'),API=require('./car-candidate-access');
(async()=>{
 const messages=[],ctx=vm.createContext({console,crypto:crypto.webcrypto,TextEncoder,postMessage:m=>messages.push(structuredClone(m)),fetch:()=>{throw Error('Unexpected network use');}});
 ctx.self=ctx;ctx.importScripts=(...names)=>names.forEach(n=>vm.runInContext(fs.readFileSync(path.join(__dirname,n),'utf8'),ctx,{filename:n}));
 vm.runInContext(fs.readFileSync('car-candidate-access-worker.js','utf8'),ctx,{filename:'car-candidate-access-worker.js'});
 async function run(design){
   messages.length=0;ctx.job=JSON.stringify(design);await vm.runInContext('self.onmessage({data:JSON.parse(job)})',ctx);
   const m=messages.at(-1);assert.equal(m.type,'result',m.message);assert(messages.some(x=>x.type==='progress'));const r=m.result;
   assert.equal(r.schema,API.schema);assert.equal(r.candidateId,design.id);assert.equal(r.physicalFitCertified,false);assert.equal(r.independentCADAccepted,false);
   assert.deepEqual(r.placements,design.placements);assert.equal(r.placementHash,crypto.createHash('sha256').update(JSON.stringify(design.placements)).digest('hex'));
   assert.deepEqual(r.report,R.analyse(design.placements));return r;
 }
 const coupon={id:'beam',placements:C.beamCoupon({}).placements},beam=await run(coupon);
 assert.equal(beam.report.status,API.complete);assert.equal(beam.report.stats.residualParts,0);assert.deepEqual(B.parseLdr(beam.chaptersLdr).inventory,beam.report.nativeInventory);
 const locked={id:'original-52-piece',placements:require('./scripts/fixtures/rigid-access-synthetic.json')},incomplete=await run(locked);
 assert.equal(incomplete.report.stats.singletonResidualParts,52);assert.equal(incomplete.report.stats.residualParts,26);assert.equal(incomplete.chaptersLdr,null);assert.deepEqual(incomplete.report.chapters,[]);assert.deepEqual(incomplete.report.steps,[]);assert(incomplete.report.subassemblyWitnesses.length);
 const mixed=await run({id:'mapped-mixed-axle',placements:C.axleCoupon({}).placements});assert.equal(mixed.report.status,API.complete);assert.deepEqual(B.parseLdr(mixed.chaptersLdr).inventory,mixed.report.nativeInventory);
 const invalid=await run({id:'nominal-only-brick',placements:[{id:'brick',part:'3700',position:[0,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}]});assert.equal(invalid.report.status,'static-or-native-rejected');assert.equal(invalid.chaptersLdr,null);
 ctx.job=JSON.stringify({id:'unknown-model',placements:[{...coupon.placements[0],part:'invalid'}]});await vm.runInContext('self.onmessage({data:JSON.parse(job)})',ctx);
 assert.equal(messages.at(-1).type,'error');assert(/Unsupported connection geometry/.test(messages.at(-1).message));
 const fixture=require('./scripts/fixtures/access-projected-coupe-synthetic.json'),removed=new Set(fixture.removedIds),placements=[...fixture.parent.filter(p=>!removed.has(p.id)),...fixture.added],full=await run({id:'original-coupe-190',placements});
 assert.equal(full.report.status,API.complete);assert.equal(full.report.partCount,190);assert.equal(full.report.steps.length,186);assert.equal(full.report.chapters.length,8);assert.equal(full.report.stats.residualParts,0);
 assert.deepEqual(B.parseLdr(full.chaptersLdr).records.map(r=>r.id),full.report.chapters.flat());assert.deepEqual(B.parseLdr(full.chaptersLdr).inventory,full.report.nativeInventory);
 const raw=(id,part,position)=>({id,part,position,axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'}),large=Array.from({length:251},(_,i)=>raw('large-beam-'+i,'43857',[i,i%2,0])).concat(Array.from({length:250},(_,i)=>raw('large-pin-'+i,'2780',[i+1,.5,0])));
 const largeResult=await run({id:'original-capacity-chain-501',placements:large});
 assert.equal(largeResult.report.partCount,501);assert.equal(largeResult.report.status,API.complete);assert.equal(largeResult.report.stats.residualParts,0);assert.equal(new Set(largeResult.report.chapters.flat()).size,501);assert.deepEqual(B.parseLdr(largeResult.chaptersLdr).inventory,largeResult.report.nativeInventory);
 await assert.rejects(API.review({id:'invalid',placements:[]}),/1–1300/);
 await assert.rejects(API.review({id:'too-large',placements:Array.from({length:1301},()=>({}))}),/1–1300/);
 const shared=require('./cad-rigid-access'),bound=JSON.stringify(coupon.placements),scope=shared.create(s=>{if(s!==bound)throw Error('wrong identity');return beam.placementHash;});
 assert.throws(()=>scope.analyse(locked.placements),/wrong identity/);
 const modified=structuredClone(beam.report);modified.chapters[0].pop();assert.throws(()=>scope.verify(coupon.placements,modified),/differs/);
 console.log('PASS browser/Node exact access parity, bound SHA-256, 52→26 unresolved subassembly witness, 190-placement original coupe complete provisional sequence, 186 operations, eight native chapters, exact inventory, invalid/changed/incomplete withholding and no network.');
})().catch(e=>{console.error(e);process.exitCode=1});
