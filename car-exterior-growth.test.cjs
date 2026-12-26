// Original nominal fastback, not a copied commercial set or private photo.
const assert=require('node:assert/strict'),B=require('./car-registered-body-research'),F=require('./scripts/cad-rear-architecture-fixture.cjs'),P=require('./car-registered-front-steering-source-observations'),O=require('./car-registered-body-local-optimiser'),Body=require('./car-coordinated-body'),C=require('./connections'),CAD=require('./cad-bridge'),fs=require('node:fs');
const entry=P.cases[0],{target,plan,pack}=F(entry.kind),c=B.context(target,plan,pack,entry.rowId,entry.shift,0);
const initial=B.generate(c,0,12,{modes:['balanced']}).alternatives[0],seed=O.endCandidate(c,initial,'ladders').candidate;
assert(seed);const legacy=O.endCandidate(c,seed,'panels').candidate,x=O.endCandidate(c,seed,'exterior').candidate;
assert(legacy&&x,'Both real mapped exterior paths should be available for this fixture');
assert.equal(x.mode,'local-whole-exterior');assert(x.score>legacy.score);
assert(x.review.zones[2].nearSurfacePercent>legacy.review.zones[2].nearSurfacePercent);
assert(x.review.zones[1].nearSurfacePercent>legacy.review.zones[1].nearSurfacePercent);
assert(x.sourceRecords<=300&&x.extraModules<=Body.exteriorGrowthPolicy.maxSteps&&x.extraParts<=Body.exteriorGrowthPolicy.maxAddedRecords);
assert.equal(x.sourceRecords,seed.sourceRecords+x.extraParts);assert.deepEqual(x.modules.slice(0,seed.modules.length),seed.modules);
assert.deepEqual(x.bodyRaw.slice(0,seed.bodyRaw.length),seed.bodyRaw);assert.deepEqual(x.bodySource.slice(0,seed.bodySource.length),seed.bodySource);
const a=C.validateAssembly(c.original.concat(x.bodyRaw));assert(a.ok&&a.components.length===1);assert.deepEqual(a.mates,x.allNominalMates);
assert(seed.allNominalMates.every(m=>a.mates.some(n=>JSON.stringify(m)===JSON.stringify(n))));
assert(CAD.audit(x.bodyRaw).complete);assert(x.search.fullAudits<=Body.exteriorGrowthPolicy.maxSteps*Body.exteriorGrowthPolicy.auditsPerStep);
assert(x.search.proposals<=Body.exteriorGrowthPolicy.maxSteps*Body.exteriorGrowthPolicy.proposalsPerStep);
assert(x.search.steps.some(s=>s.targetRegion===2&&s.reachGain>0));assert.equal(x.physicalFitCertified,false);
assert.equal(x.independentCADAccepted,false);assert.equal(x.fullVehicleAccepted,false);
const noRoom=Body.growMountedExterior(c.designTarget,c.reserved,c.base,seed.modules,c.verify,c.canUse,1,0);assert.equal(noRoom.extraModules,0);assert.deepEqual(noRoom.modules,seed.modules);
console.log('PASS original connected fastback: legacy nominal score '+legacy.score.toFixed(2)+' → '+x.score.toFixed(2)+'; middle '+legacy.review.zones[1].nearSurfacePercent+'% → '+x.review.zones[1].nearSurfacePercent+'%; rear '+legacy.review.zones[2].nearSurfacePercent+'% → '+x.review.zones[2].nearSurfacePercent+'%; exact geometry, seated mates, source record budget and zero-room fallback retained.');
// Controls for actual source result ranking. A high proxy score or high
// visual score alone must not admit a rejected finite-source candidate.
const trial=(choice,ok,io,records)=>({choice,decision:{ok},next:{visual:{weightedIoUPercent:io},sourceRecords:records}});
const old=trial('panels',true,46,209),failing=trial('exterior',false,80,235),lower=trial('exterior',true,45,235),better=trial('exterior',true,48,235),tie=trial('exterior',true,46,235);
assert.equal(O.chooseRefinement([old,failing]),old);assert.equal(O.chooseRefinement([old,lower]),old);assert.equal(O.chooseRefinement([old,better]),better);assert.equal(O.chooseRefinement([old,tie]),old);assert.equal(O.chooseRefinement([]),null);
assert(fs.readFileSync('car-registered-whole-vehicle-local.js','utf8').includes('wholeExterior:branchingFrontier'));assert(fs.readFileSync('car-registered-whole-vehicle-local.js','utf8').includes('wholeExterior:true'));
console.log('PASS source-gated selection controls: successful old trial preserved on failed, lower-scoring or equal-output larger exterior trial; strictly better source-screened exterior preferred.');
