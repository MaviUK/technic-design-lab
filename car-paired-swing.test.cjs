const assert=require('node:assert/strict'),S=require('./car-paired-swing'),C=require('./connections'),B=require('./cad-bridge'),W=require('./car-geared-swing');
let widths=[];
for(const wheelDiameterMm of [56,81.6])for(const shift of [2,3,4]){
 const options={wheelDiameterMm,shift},d=S.generate(options),s=d.summary,p=d.placements;
 assert.equal(s.status,'nominal-paired-geared-carriers');assert.equal(s.partCount,108);assert.equal(p.length,108);
 const v=C.validateAssembly(p);assert(v.ok);assert.equal(v.components.length,1);assert.equal(B.audit(p).transferable,108);
 assert(B.verifyRoundTrip(p).unchanged);
 assert.equal(s.carrierTies,8);assert.equal(s.commonCradlePins,8);
 assert.equal(s.centralBayStuds[2],2*shift-3);
 assert.deepEqual(s.inputShaftEndsStuds,[-shift+1.5,shift-1.5]);
 assert.equal(s.centralBayNominalEmpty,true);assert.equal(s.centralBayNativeBoundsEmpty,true);assert.equal(s.centralBayMovingSourceZSeparated,true);
 assert(s.motion.independentLateralEnvelopes);for(const side of ['left','right']){
   assert.equal(s.motion.sides[side].minDegrees,-20);assert.equal(s.motion.sides[side].maxDegrees,20);
   assert.equal(s.motion.sides[side].bumpStuds,.684);assert.equal(s.motion.sides[side].droopStuds,-.684);
   assert.equal(v.mates.filter(m=>m.shaft===side+'-input'&&m.type==='free-rotation').length,4);
   assert.equal(v.mates.filter(m=>m.shaft===side+'-output'&&m.type==='free-rotation').length,2);
 }
 assert.equal(s.phase.overlapFrames,0);assert.equal(s.phase.framesTested,97);
 for(const k of ['sourceRigidSweepCertified','independentAxialFloatCertified','differentialInstalled','springsInstalled','completeVehicleInstalled','physicalFitCertified'])assert.equal(s[k],false);
 assert.equal(d.physicalFitCertified,false);
 widths.push(s.widthStuds);assert.equal(s.widthStuds,(wheelDiameterMm===56?21:21.75)+2*shift);
 assert.equal(s.wheelCentreTrackStuds,(wheelDiameterMm===56?17:17.5)+2*shift);
 assert(s.sourceBoundsWidthStuds<=s.widthStuds);
 assert.equal(S.screen(p.map(x=>x.id==='right-wheel-tyre'?{...x,position:[2,0,100]}:x),options).status,'withheld');
}
assert.deepEqual(widths,[25,27,29,25.75,27.75,29.75]);
assert(W.generate().summary.minimumDisjointMirroredWidthStuds>widths[4]);
const fit=(widthStuds,wheelCentreTrackStuds,extra={})=>S.search({wheelDiameterMm:56,widthStuds,wheelCentreTrackStuds,...extra});
const f=fit(27.5,23);assert.equal(f.status,'packaging-option-only');assert.equal(f.selected,3);assert.equal(f.candidates[1].fit.status,'packaging-only');
assert.equal(fit(26,21).status,'withheld');assert.equal(fit(26,21,{minimumBayStuds:1}).selected,2);
assert.equal(fit(30,19).status,'withheld');assert.equal(fit(26.99,23).status,'withheld');assert.equal(fit(28,23.6).status,'withheld');
assert.equal(S.search({wheelDiameterMm:49.5,widthStuds:26,wheelCentreTrackStuds:21}).status,'unavailable');
assert.throws(()=>S.generate({shift:1}));assert.throws(()=>S.generate({wheelDiameterMm:49.5}));assert.throws(()=>S.generate({limit:31}));
assert.equal(S.generate({limit:12}).summary.motion.sides.left.maxDegrees,12);
console.log('Six paired compact carrier variants, 108 mapped pieces each, native round trips, both independent continuous ±20° sweeps, source-AABB empty bay, track/width/bay rejection; no physical or complete vehicle claims.');
