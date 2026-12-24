const assert=require('node:assert/strict'),fixture=require('./car-mechanical-fixture.cjs'),S=require('./car-steering-integration'),Motion=require('./car-steering-motion'),ME=require('./car-mechanical-integration'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
const eq=(a,b)=>assert.deepEqual(a,b),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-8);
const p=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
const connector=C.place(p('carrier','6536',[4,3,2],[0,0,1],[-1,0,0]));
eq(connector.ports.map(q=>[q.center,q.axis,q.type]),[[[4,3,2],[0,-1,0],'cross'],[[3,3,2],[0,0,1],'round']]);
assert.equal(P.byId['6536'].source,'https://library.ldraw.org/parts/11777');assert.equal(P.byId['3743'].geometryStatus,'preview');
assert.equal(P.byId['32005b'].geometryStatus,'preview');
// A moving cell's initial and final positions are not sufficient evidence of
// continuous clearance. A stationary obstacle in its arc with clear neutral
// must truncate the admissible interval. Opposite travel remains available.
const raw=[p('arm','43857',[5,2,0])],k={groups:{arm:'left'},pivots:{left:[0,2,0]},lever:1,joints:[]};
const open=Motion.sweep(raw,k,[],25);eq([open.minDegrees,open.maxDegrees],[-25,25]);
// Far from the pivot so the small obstacle lies only within the arc,
// not at either endpoint (neutral near Z=0, +25 degrees near Z=-8.45).
const crossing=[p('arm','43857',[20,2,0])],blocked=Motion.sweep(crossing,k,[{id:'obstacle',box:{min:[19,1.5,-4.5],max:[20,2.5,-3.5]}}],25);
assert(blocked.neutral&&blocked.maxDegrees>0&&blocked.maxDegrees<25&&blocked.minDegrees===-25);
assert(blocked.positiveBlocker.parts.includes('reserved:obstacle'));assert(!blocked.physicalFitCertified);
const outcomes=[];
for(const settings of [{type:'van'},{type:'hatchback',frontEnd:'right'},{type:'van',wide:true},{top:false}]){
 const {plan,pack}=fixture(settings),me=ME.generate(pack,plan),snapshot=JSON.stringify(me.summary),s=S.generate(me);
 eq(JSON.stringify(me.summary),snapshot);assert(!s.summary.physicalFitCertified);assert.equal(s.candidates.length,2);
 if(!me.summary.preferredId){assert(!s.summary.preferredId);assert(s.candidates.every(c=>!c.placements.length));assert.throws(()=>S.exportStudy(s,s.candidates[0].id),/Choose/);}
 for(const c of s.candidates){
   assert(c.summary.attempts<=S.policy.maximumTrials);if(!c.placements.length)continue;
   const e=S.exportStudy(s,c.id),original=me.candidates.find(q=>q.id===e.sourceCandidateId),old=ME.exportStudy(me,original.id);
   assert(e.validation.ok);assert.equal(e.validation.components.length,1);eq(e.bom,M.bom(e.placements));assert.equal(e.placements.length,e.bom.reduce((n,p)=>n+p.quantity,0));
   assert.equal(e.bom.find(p=>p.id===plan.wheelProposal.tyre).quantity,4);assert.equal(e.bom.find(p=>p.id===plan.wheelProposal.rim).quantity,4);
   assert.equal(e.bom.find(p=>p.id==='6536').quantity,2);assert.equal(e.bom.find(p=>p.id==='3673').quantity,2);assert.equal(e.mounts.length,4);
   for(const m of old.mounts.filter(m=>m.role==='rear')){
     eq(e.mounts.find(q=>q.id===m.id),m);
     for(const id of [m.shaftId,m.rimId,m.tyreId,m.inboardId,m.outboardId,...m.spacerIds,m.frameId])eq(e.placements.find(q=>q.id===id),old.placements.find(q=>q.id===id));
     eq(e.validation.mates.filter(q=>q.shaft===m.shaftId),old.validation.mates.filter(q=>q.shaft===m.shaftId));
   }
   for(const m of e.mounts.filter(m=>m.role==='front')){assert.equal(m.station,settings.frontEnd==='right'?1:0);eq(m.centre,old.mounts.find(q=>q.id===m.id).centre);assert(m.rimTyreSeated);assert.equal(m.bearings,1);}
   assert.equal(e.kinematics.joints.length,4);assert(e.kinematics.joints.every(j=>e.validation.mates.some(m=>m.shaft===j.shaft&&m.host===j.host&&m.port===j.port&&m.type===j.type)));
   assert(e.motion.minDegrees<=-8&&e.motion.maxDegrees>=8&&e.motion.certifiedIntervals>0);
   eq(S.pose(c,0),c.placements);assert.throws(()=>S.pose(c,e.motion.maxDegrees+1),/outside/);
   for(const angle of [e.motion.minDegrees,e.motion.maxDegrees]){
     const pose=S.pose(c,angle),at=id=>pose.find(q=>q.id===id),originalAt=id=>e.placements.find(q=>q.id===id);
     for(const side of ['left','right']){
       const carrier=at('steer-'+side+'-carrier'),king=at('steer-'+side+'-kingpin'),pin=at('steer-'+side+'-tie-pin'),arm=at('steer-'+side+'-arm');
       assert(near(carrier.position,originalAt(carrier.id).position));assert(near(king.position,originalAt(king.id).position));
       assert(near([arm.position[0],0,arm.position[2]],[pin.position[0],0,pin.position[2]]));
       eq(carrier.axis,pose.find(q=>q.id===e.mounts.find(m=>m.role==='front'&&m.sign===(side==='left'?-1:1)).rimId).axis.map(n=>n*(side==='left'?-1:1)||0));
     }
     const l=at('steer-left-tie-pin'),r=at('steer-right-tie-pin'),lo=originalAt(l.id),ro=originalAt(r.id);
     assert(near(l.position.map((v,i)=>v-r.position[i]),lo.position.map((v,i)=>v-ro.position[i])));
     assert(pose.filter(q=>!e.kinematics.groups[q.id]).every(q=>near(q.position,originalAt(q.id).position)));
   }
   assert(!e.physicalFitCertified&&!e.completedVehicle&&!e.buildabilityPromoted);
   const ps=c.placements;c.placements=ps.slice(0,-1);assert.throws(()=>S.exportStudy(s,c.id),/changed/);c.placements=ps;
   const oldRange=c.summary.motion.maxDegrees;c.summary.motion.maxDegrees=99;assert.throws(()=>S.exportStudy(s,c.id),/changed/);c.summary.motion.maxDegrees=oldRange;
   assert(e.consumedBays.every(b=>e.remainingZones.find(z=>z.id===b.id).status==='occupied-by-steering'));
 }
 outcomes.push({settings,candidates:s.candidates.map(c=>[c.summary.status,c.summary.parts,c.summary.motion?.minDegrees,c.summary.motion?.maxDegrees])});
 if(settings.type==='van'&&!settings.wide&&settings.top!==false)eq(S.generate(me).summary,s.summary);
}
assert(outcomes.some(o=>o.candidates.some(c=>c[0]==='nominal-parallel-steering-study')));
console.log('PASS v0.96 exact perpendicular interfaces; interval clearance, four-bar closure, immutable rear mount, exact BOM, range/export guards, opposite orientation and withheld cases',JSON.stringify(outcomes));
