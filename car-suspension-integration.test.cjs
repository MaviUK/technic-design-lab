const assert=require('node:assert/strict'),fixture=require('./car-mechanical-fixture.cjs'),S=require('./car-suspension-integration'),Motion=require('./car-suspension-motion'),ME=require('./car-mechanical-integration'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
const eq=(a,b)=>assert.deepEqual(a,b),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
const part=(id,part,position)=>({id,part,position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
const arm=C.place(part('arm','11478',[1,2,3.25]));eq(arm.ports.map(q=>q.type),['cross','round','round','round','cross']);assert(arm.ports.every(q=>q.depth===.5));eq(arm.ports[2].center,[3,2,3.25]);assert.equal(C.place(part('tower','32526',[0,0,0])).ports.length,7);
assert.throws(()=>C.place(part('thick','32526',[1,2,3.25])));assert.equal(P.byId['11478'].source,'https://library.ldraw.org/parts/461');
const coupon=[part('left','11478',[20,0,-3.25]),part('right','11478',[20,0,3.25])],kin={groups:{left:'left',right:'right'},pivots:{left:[0,0,-3.25],right:[0,0,3.25]},wheelCentres:{left:[20,0,-3.25],right:[20,0,3.25]},joints:[]};
const unrestricted=Motion.sweep(coupon,kin,[],20);assert.equal(unrestricted.sides.left.maxDegrees,20);
const obstruction={id:'interior-sweep',box:{min:[19.25,3,2.75],max:[20.75,4,3.75]}},limited=Motion.sweep(coupon,kin,[obstruction],20);
assert.equal(limited.sides.left.maxDegrees,20);assert.equal(limited.sides.right.minDegrees,-20);assert(limited.sides.right.maxDegrees<10);assert(limited.sides.right.positiveBlocker.parts.includes('reserved:interior-sweep'));assert.equal(Motion.sweep([coupon[0],{...coupon[1],position:coupon[0].position}],kin,[],20).ok,false);
const outcomes=[];
for(const settings of [{type:'van'},{type:'hatchback',frontEnd:'right'},{top:false},{wide:true}]){
 const {plan,pack}=fixture(settings),me=ME.generate(pack,plan),snapshot=JSON.stringify(me),s=S.generate(me);eq(JSON.stringify(me),snapshot);assert.equal(s.candidates.length,2);assert(!s.summary.physicalFitCertified);
 for(const c of s.candidates){
  assert(c.summary.attempts<=S.policy.maximumTrials);if(!c.placements.length){assert.throws(()=>S.exportStudy(s,c.id),/Choose/);continue;}
  const e=S.exportStudy(s,c.id),old=ME.exportStudy(me,e.sourceCandidateId),at=id=>e.placements.find(p=>p.id===id);
  assert(e.validation.ok);assert.equal(e.validation.components.length,1);eq(e.bom,M.bom(e.placements));assert.equal(e.bom.reduce((n,p)=>n+p.quantity,0),e.placements.length);
  assert.equal(e.hinges.length,2);assert.equal(e.kinematics.joints.length,2);assert.equal(e.mounts.length,4);
  const fixed=C.validateAssembly(e.placements.filter(p=>!e.kinematics.groups[p.id]));assert(fixed.ok);assert.equal(fixed.components.length,1);
  for(const h of e.hinges){assert.equal(at(h.arm).part,'11478');const contacts=e.validation.mates.filter(q=>q.shaft===h.hinge);assert.equal(contacts.filter(q=>q.type==='free-rotation').length,1);assert.equal(contacts.filter(q=>q.type==='keyed').length,4);assert(contacts.some(q=>q.host===h.stationaryHost&&q.port===h.stationaryPort));}
  for(const m of old.mounts.filter(m=>m.role==='front')){eq(e.mounts.find(q=>q.id===m.id),m);eq(e.validation.mates.filter(q=>q.shaft===m.shaftId),old.validation.mates.filter(q=>q.shaft===m.shaftId));}
  for(const m of e.mounts.filter(m=>m.role==='rear')){const prev=old.mounts.find(q=>q.id===m.id);eq(m.centre.slice(0,2),prev.centre.slice(0,2));assert(Math.abs(m.offsetFromReferenceStuds[2])<=.5);assert.equal(m.bearings,1);assert.equal(m.rimTyreSeated,true);}
  eq(S.pose(c,{left:0,right:0}),c.placements);
  for(const g of ['left','right']){const o=g==='left'?'right':'left',r=e.motion.sides[g],angle=r.maxDegrees;assert(r.bumpStuds>=.25&&r.droopStuds<=-.25);const moved=S.pose(c,{[g]:angle,[o]:0}),wheel=e.mounts.find(m=>m.role==='rear'&&m.sign===(g==='left'?-1:1));assert(near(moved.find(p=>p.id===wheel.tyreId).position,Motion.point(at(wheel.tyreId).position,e.kinematics.pivots[g],angle*Math.PI/180)));for(const p of moved.filter(p=>e.kinematics.groups[p.id]!==g))eq(p,at(p.id));assert.throws(()=>S.pose(c,{[g]:r.maxDegrees+1}),/outside/);}
  assert.equal(e.shockReview.status,'not-installed');assert.equal(e.shockReview.verifiedCompressedEyeSpanStuds,null);assert(e.remainingZones.filter(z=>z.id.startsWith('rear-suspension-')).every(z=>z.status==='reserved-for-rear-motion'));
  for(const z of old.remainingZones.filter(z=>z.id==='steering'||z.id.startsWith('front-suspension-')))assert.equal(e.remainingZones.find(q=>q.id===z.id).status,z.status);
  assert(!e.physicalFitCertified&&!e.buildabilityPromoted&&!e.completedVehicle);
  const ps=c.placements;c.placements=ps.slice(0,-1);assert.throws(()=>S.exportStudy(s,c.id),/changed/);c.placements=ps;
  const cfg=c.config.trackShift;c.config.trackShift=.5;assert.throws(()=>S.exportStudy(s,c.id),/Choose/);c.config.trackShift=cfg;
  const a=c.summary.motion.sides.left.maxDegrees;c.summary.motion.sides.left.maxDegrees+=1;assert.throws(()=>S.exportStudy(s,c.id),/changed/);c.summary.motion.sides.left.maxDegrees=a;
 }
 outcomes.push({settings,candidates:s.candidates.map(c=>[c.summary.status,c.summary.parts,c.summary.motion?.sides.left.bumpStuds,c.summary.motion?.sides.left.droopStuds])});
}
assert(outcomes.some(o=>o.candidates.some(c=>c[0]==='nominal-independent-rear-arm-study')));assert(outcomes.some(o=>o.candidates.some(c=>c[0]==='withheld')));
console.log('PASS v0.98 independent rear wheel articulation, bounded interior sweep obstruction, preserved front stacks, source-linked arms, exact neutral joints and BOM, export guards and withheld fallbacks',JSON.stringify(outcomes));
