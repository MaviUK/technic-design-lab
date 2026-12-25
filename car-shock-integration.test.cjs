const assert=require('node:assert/strict'),S=require('./car-shock-integration'),C=require('./connections'),M=require('./editor-model'),R=require('./car-suspension-motion'),ME=require('./car-mechanical-integration'),SU=require('./car-suspension-integration'),fixture=require('./car-mechanical-fixture.cjs');
const part=(id,part,position,along=[1,0,0])=>({id,part,position,axis:[0,0,1],along,colour_key:'unspecified'}),eq=(a,b)=>assert.deepEqual(a,b),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
assert.equal(S.evidence.reportedStrokeStuds,1);assert.equal(S.evidence.derivedNominalCompressedEyeSpanStuds,4.5);assert(!S.evidence.physicalStrokeVerified);
const low=part('arm','11478',[0,0,3.25]),upper=part('tower','32523',[1,5,3]),a={...C.place(low).ports[1],host:'arm'},b={...C.place(upper).ports[0],host:'tower'},p=S.mountPair(a,b,4,'test');
assert(p);assert.equal(p.shock.shockSpanStuds,5);assert.equal(p.shock.part,'73129');assert(!S.mountPair(a,b,3.5,'impossible'));assert(!S.mountPair(a,{...b,center:[1,4,3]},4,'short'));assert(!S.mountPair(a,{...b,center:[1,6,3]},4,'long'));
const raw=M.validate([low,upper,...p.moving,...p.fixed,p.shock]),v=C.validateAssembly(raw);assert(v.ok&&v.components.length===1);assert.equal(v.mates.length,8);assert(p.expected.every(j=>v.mates.some(m=>m.shaft===j.shaft&&m.host===j.host&&m.port===j.port&&m.type===j.type)));assert.equal(M.bom(raw).find(x=>x.id==='73129').quantity,1);
const placed=C.place(p.shock);eq(placed.ports.map(q=>q.center),[p.lower.centre,p.upper.centre]);eq(M.clean(p.shock),p.shock);
const diagonal={...p.shock,along:[1/Math.sqrt(26),5/Math.sqrt(26),0],shockSpanStuds:Math.sqrt(26)};assert(near(C.place(diagonal).ports[1].center,[2,5,4]));assert.throws(()=>C.place({...p.shock,shockSpanStuds:4.25}),/span/);assert.throws(()=>C.place({...p.shock,along:[.5,.5,0]}),/direction/);assert.throws(()=>C.place({...low,shockSpanStuds:5}),/span/);assert.throws(()=>C.place({...p.shock,shockSpanStuds:5.01}),/anchor/);
const kin={groups:{arm:'left',...Object.fromEntries(p.moving.map(q=>[q.id,'left']))},pivots:{left:[0,0,3.25]},wheelCentres:{left:[2,0,3.25]}},without=raw.filter(q=>q.id!==p.id),s=S.screen(without,kin,'left',p,[],-20,20);
assert(s.ok);assert.equal(s.minDegrees,-20);assert.equal(s.maxDegrees,20);assert(s.minSpanStuds>=4.625&&s.maxSpanStuds<=5.375);assert(s.bumpStuds>=.25&&s.droopStuds<=-.25);
const sourceProfile=require('./car-shock-source-profiles')['73129'],sourceOptions={radialEnvelopeStuds:sourceProfile.rigidRadiusStuds,halfWidthStuds:sourceProfile.rigidHalfWidthStuds,analyticPlane:true};
const sourceSweep=S.screen(without,kin,'left',p,[],-20,20,sourceOptions);
assert(require('./car-shock-source').audit(sourceProfile,s,sourceSweep,p.shock.shockSpanStuds).rangeRetained);
// This obstacle is exactly tangent to the nominal eye capsule at neutral.
// The slightly larger verified rigid source envelope cannot accept it.
const tangent={id:'source-tangency',box:{min:[1.5,2,3.75],max:[2,3,4.25]}};
const nominalTangent=S.screen(without,kin,'left',p,[tangent],0,0,{analyticPlane:true}),sourceTangent=S.screen(without,kin,'left',p,[tangent],0,0,sourceOptions);
assert(!nominalTangent.positiveBlocker);assert.equal(sourceTangent.positiveBlocker?.part,'reserved:source-tangency');
const obstruction={id:'shock-obstacle',box:{min:[.3,-.1,3.5],max:[.48,.15,4.5]}},blocked=S.screen(without,kin,'left',p,[obstruction],-20,20);assert(blocked.maxDegrees<20||blocked.minDegrees>-20);assert([blocked.positiveBlocker,blocked.negativeBlocker].some(q=>q?.part==='reserved:shock-obstacle'));
const longArm={...kin,pivots:{left:[-1,0,3.25]},wheelCentres:{left:[3,0,3.25]}},limited=S.screen(without,longArm,'left',p,[],-20,20);assert(limited.maxDegrees<20&&limited.minDegrees>-20);assert([limited.positiveBlocker,limited.negativeBlocker].some(q=>q?.reason==='Reported stroke end margin'));
// The visible telescoping orientation follows both actual eyes, while
// the neutral JSON retains the exact grid-anchored span and inventory.
const c={placements:raw,kinematics:kin,pairs:[p],summary:{motion:{sides:{left:s}}}},motion=S.pose(c,{left:20}),spring=motion.find(q=>q.id===p.id);
assert(spring.shockSpanStuds<5);assert(near(spring.position,R.point(p.lower.centre,kin.pivots.left,20*Math.PI/180)));assert(near(spring.position.map((n,i)=>n+spring.along[i]*spring.shockSpanStuds),p.upper.centre));eq(S.pose(c,{left:0}),raw);
assert.throws(()=>S.pose(c,{left:25}),/outside/);assert.equal(S.segmentBox([0,0],[4,4],{min:[1,1],max:[2,2]}),0);
const outcomes=[];for(const settings of [{type:'van'},{type:'hatchback',frontEnd:'right'},{top:false}]){
 const {plan,pack}=fixture(settings),me=ME.generate(pack,plan),r=SU.generate(me),snap=JSON.stringify(r.summary),x=S.generate(r);eq(JSON.stringify(r.summary),snap);assert(!x.summary.physicalFitCertified);
 for(const q of x.candidates){if(!q.placements.length){assert.equal(q.summary.installedShocks,0);assert.throws(()=>S.exportStudy(x,q.id),/Choose/);}else{const e=S.exportStudy(x,q.id);assert(e.validation.ok&&e.validation.components.length===1);assert.equal(e.placements.filter(p=>p.part==='73129').length,2);eq(e.bom,M.bom(e.placements));assert(!e.physicalFitCertified);}}
 outcomes.push({settings,candidates:x.candidates.map(q=>[q.summary.status,q.summary.installedShocks,q.summary.results.map(r=>[r.geometricPairs,r.axialPlans,r.trials])])});
}
console.log('PASS v0.99 source-bounded actual two-eye shock coupon, exact retained 3L axle contacts and BOM, telescoping pose, interior swept obstruction, source stroke truncation and honest vehicle withholding',JSON.stringify(outcomes));
