const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),N=require('./car-nine-view-evaluation'),B=require('./cad-bridge'),R=require('./cad-native-raster'),V=require('./car-fixed-view-visuals'),A=require('./car-candidate-access'),I=require('./car-instruction-illustrator'),Asset=require('./car-browser-native-assets'),F=require('./scripts/cad-fixed-frame.cjs'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
(async()=>{
 const frozen=require('./scripts/fixtures/access-projected-coupe-synthetic.json'),removed=new Set(frozen.removedIds),placements=[...frozen.parent.filter(p=>!removed.has(p.id)),...frozen.added],design={id:'original-coupe-190',ground:0,placements};
 const prepared=Bench.syntheticPrepared(fixture('coupe').target),reference=F.pack(prepared),meshes=await Asset.load(async url=>new Response(fs.readFileSync(url))),source=R.createRasters(prepared,meshes).raster(placements),visuals=V.pack(prepared.frames,source,source),access=await A.review(design);
 assert.equal(access.report.status,A.complete);
 const input={design,access,reference,visuals},session=await I.prepare(input,meshes);
 assert.equal(session.summary.operations.filter(o=>o.scope==='vehicle').length,186);assert.equal(session.summary.independentCADAccepted,false);assert.equal(session.summary.physicalFitCertified,false);
 const keys=session.summary.operations.map(o=>o.key),first=session.render(keys[0]),last=session.render(keys.at(-1)),middle=session.render(keys[Math.floor(keys.length/2)]);
 assert.equal(last.prefixIds.length,190);assert.equal(new Set(last.prefixIds).size,190);assert.equal(first.prefixIds.length,first.addedIds.length);
 for(const r of [first,middle,last]){
   assert.equal(r.placementHash,access.placementHash);assert(r.addedIds.every(id=>r.prefixIds.includes(id)));assert.deepEqual(r.inventory,B.exportModel(r.addedIds.map(id=>placements.find(p=>p.id===id))).inventory);assert.equal(r.views.length,4);assert.equal(r.independentCADAccepted,false);assert.equal(r.physicalFitCertified,false);
   for(const v of r.views){assert.equal(v.image.width,384);assert.equal(v.image.height,256);assert(v.image.data.length===384*256*4);}
   assert(r.views[2].visibleNewPixels>0,'The isolated new components must be visible.');
 }
 const steps=access.report.steps,withSeat=steps.find(s=>s.finalBoundaryMates?.some(m=>['pin-joint','stud-pin-joint','free-rotation','keyed','stud-clutch'].includes(m.type)));
 assert(withSeat);const connection=session.render(String(withSeat.number)),rawById=new Map(placements.map(p=>[p.id,p]));
 assert(connection.attachmentSeats.length&&connection.views[3].label.includes('Attachment close-up'));
 assert.deepEqual(connection.attachmentSeats,I.attachmentSeats(withSeat,connection.prefixIds,new Set(connection.addedIds),rawById,0));
 assert(connection.attachmentSeats.every(s=>connection.prefixIds.includes(s.shaft)&&connection.prefixIds.includes(s.host)&&connection.addedIds.includes(s.shaft)!==connection.addedIds.includes(s.host)));
 assert(connection.attachmentPartIds.every(id=>connection.addedIds.includes(id)||connection.attachmentSeats.some(s=>s.shaft===id||s.host===id)));
 assert(connection.views[3].image.data.some((v,i,a)=>i%4===0&&v===24&&a[i+1]===89&&a[i+2]===147));
 assert.throws(()=>session.render('missing'),/Unknown replayed/);
 const corrupted=structuredClone(input);corrupted.access.report.steps[0].placementIds.pop();await assert.rejects(I.prepare(corrupted,meshes),/sequence changed/);
 const incomplete={id:'blocked-52',placements:require('./scripts/fixtures/rigid-access-synthetic.json')},blocked=await A.review(incomplete);assert.equal(blocked.chaptersLdr,null);await assert.rejects(I.prepare({design:incomplete,access:blocked},meshes),/complete exact/);
 const wrongMask=structuredClone(input);wrongMask.visuals.source[0].bits=V.packMask(new Uint8Array(N.WIDTH*N.HEIGHT));await assert.rejects(I.prepare(wrongMask,meshes),/does not match/);
 // The worker prepares a single real verified session and transfers only
 // the four requested diagrams, not a pre-rendered hundreds-step booklet.
 const messages=[],fetched=[],ctx=vm.createContext({console,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),crypto:require('node:crypto').webcrypto,Response,TextEncoder,TextDecoder,DecompressionStream,postMessage:(m,transfer)=>messages.push({m:structuredClone(m),transfer}),fetch:async url=>{assert(/^cad-native-bundles\/(manifest\.json|source-\d\d\.json\.gz)$/.test(url));fetched.push(url);return new Response(fs.readFileSync(url));}});
 ctx.self=ctx;ctx.importScripts=(...names)=>names.forEach(n=>vm.runInContext(fs.readFileSync(path.join(__dirname,n),'utf8'),ctx,{filename:n}));
 vm.runInContext(fs.readFileSync('car-instruction-illustrator-worker.js','utf8'),ctx);
 ctx.job=JSON.stringify(input);await vm.runInContext("self.onmessage({data:{type:'prepare',input:JSON.parse(job)}})",ctx);const ready=messages.at(-1).m;assert.equal(ready.type,'ready',ready.message);assert.deepEqual(ready.result,session.summary);assert.deepEqual(fetched,['cad-native-bundles/manifest.json',...require('./cad-native-bundles/manifest.json').chunks.map(c=>'cad-native-bundles/'+c.file)]);
 ctx.key=keys.at(-1);await vm.runInContext("self.onmessage({data:{type:'render',key}})",ctx);const {m,transfer}=messages.at(-1);assert.equal(m.type,'operation',m.message);assert.equal(transfer.length,4);assert.deepEqual(m.result,last);assert.deepEqual(fetched,['cad-native-bundles/manifest.json',...require('./cad-native-bundles/manifest.json').chunks.map(c=>'cad-native-bundles/'+c.file)]);
 console.log('PASS 190-placement exact complete nominal sequence, cumulative first/middle/final operations, isolated added parts, exact native inventory, high-resolution shaded diagrams, source mask and altered/incomplete withholding, dedicated worker and no private network transfer.');
})().catch(e=>{console.error(e);process.exitCode=1});
