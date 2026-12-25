const assert=require('node:assert/strict'),D=require('./car-differential-diagnostic'),P=require('./car-differential-source-profile'),C=require('./connections'),B=require('./cad-bridge'),W=require('./scripts/cad-differential-diagnostic.cjs');
assert.equal(P.release,'2026-11');assert.equal(P.sourceShortcut,'65414c01');assert.equal(P.records.length,7);
assert.deepEqual(P.outputSockets.map(s=>s.sampledBlindStopLdu),[9.5,8]);assert(P.outputSockets.every(s=>s.interiorRays===29&&s.offKeyRays===4&&s.interiorRayHitsAtNominal===0));
assert.equal(P.records.filter(p=>p.modelId==='6589').length,5);
for(const wheelDiameterMm of [56,81.6]){
 const d=D.generate({wheelDiameterMm}),s=d.summary;assert.equal(d.status,'neutral-source-key-access-diagnostic');
 assert.equal(d.regularPlacements.length,110);assert.equal(d.sourceComponents.length,7);assert.equal(d.records.length,117);
 assert(C.validateAssembly(d.regularPlacements).ok);assert(B.audit(d.regularPlacements).complete);assert.equal(s.sourceCarrierZSeparated,true);assert.deepEqual(s.nonOutputSourceBoundsBlockers,[]);
 assert.equal(d.ldr.split('\n').filter(l=>l.startsWith('1 ')).length,117);assert(!d.ldr.split('\n').some(l=>l.startsWith('1 ')&&l.includes('65414c01.dat')));
 assert.equal(s.caseOffsetNativeLdu,1);assert.deepEqual(s.seat.map(x=>x.nominalKeyOverlapLdu),[7,5.5]);assert.deepEqual(s.seat.map(x=>x.sampledBlindStopGapLdu),[1.5,2]);
 assert.deepEqual(s.seat.map(x=>x.hardStopTipRangeLdu),[[8.5,12.5],[10.5,14.5]]);
 assert.deepEqual(s.seat.map(x=>x.hardStopMinimumKeyOverlapLdu),[4.5,2.5]);assert.equal(s.fullHardStopKeyRangePassesPolicy,false);
 assert(s.seat.every(q=>q.diagnosticSubset.passesSampledInterface&&q.diagnosticSubset.minimumAxialFaceGapLdu===.2));
 for(const side of ['left','right']){assert.equal(s.motion.sides[side].minDegrees,-20);assert.equal(s.motion.sides[side].maxDegrees,20);}
 for(const k of ['fullNominalAxialRangeAccepted','sourceRunningClearanceVerified','sourceInternalMeshVerified','differentialDriveVerified','pinionInstalled','physicalFitCertified'])assert.equal(s[k],false);
 assert.equal(d.independentCADAccepted,false);
 const w=W.prepare('/tmp/differential-test-not-executed',wheelDiameterMm);assert.equal(w.jobs.length,9);assert.equal(w.expected.length,117);assert.equal(w.inventory.reduce((n,r)=>n+r.quantity,0),117);assert.equal(w.inventory.find(r=>r.modelId==='6589').quantity,5);assert.equal(w.inventory.find(r=>r.modelId==='65413').quantity,1);assert.equal(w.inventory.find(r=>r.modelId==='65414').quantity,1);
 assert(w.expected.every(r=>r.box.length===6&&r.box.every(Number.isFinite)));
}
console.log('Two 117-component exact split-source neutral diagnostics, retained 110-piece cradle, sampled keyed insertion on both output axles, distinct blind-stop gaps, hard-stop rejection, nine-view source artifact preparation, no full drive or physical certification.');
