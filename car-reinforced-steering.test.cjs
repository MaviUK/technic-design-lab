const assert=require('node:assert/strict'),fixture=require('./car-mechanical-fixture.cjs'),S=require('./car-steering-integration'),ME=require('./car-mechanical-integration'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
const eq=(a,b)=>assert.deepEqual(a,b),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
const arm=C.place({id:'arm',part:'71708',position:[3,4,5],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});
eq(arm.ports.map(q=>q.type),['cross','round','round','round']);eq(arm.ports[2].center,[5,4,5]);assert(arm.cells.length>=6);assert.equal(P.byId['71708'].source,'https://library.ldraw.org/parts/26188');
const outcomes=[];
for(const settings of [{type:'van'},{type:'hatchback',frontEnd:'right'},{top:false}]){
 const {plan,pack}=fixture(settings),me=ME.generate(pack,plan),prior=S.generate(me),snapshot=JSON.stringify(prior),s=S.generateReinforced(me,prior);
 eq(JSON.stringify(prior),snapshot);assert(!s.summary.physicalFitCertified);assert.equal(s.candidates.length,2);
 if(!me.summary.preferredId){assert(!s.summary.preferredId);assert(s.candidates.every(c=>!c.placements.length));assert.throws(()=>S.exportReinforced(s,s.candidates[0].id),/Choose/);}
 for(const c of s.candidates){
  assert(c.summary.attempts<=s.summary.policy.maximumTrials);if(!c.placements.length)continue;
  const e=S.exportReinforced(s,c.id),old=ME.exportStudy(me,e.sourceCandidateId),at=id=>e.placements.find(p=>p.id===id);
  assert(e.validation.ok);assert.equal(e.validation.components.length,1);eq(e.bom,M.bom(e.placements));assert.equal(e.bom.reduce((n,p)=>n+p.quantity,0),e.placements.length);
  assert.equal(c.summary.frontKingpinBearings,4);assert.equal(c.summary.frontWheelBearings,2);assert.equal(e.kinematics.joints.length,6);assert.equal(e.braceMates.length,8);assert.equal(e.mounts.length,4);
  const fixed=C.validateAssembly(e.placements.filter(p=>!e.kinematics.groups[p.id]));assert(fixed.ok);assert.equal(fixed.components.length,1);
  for(const m of e.braceMates)assert(e.validation.mates.some(q=>q.shaft===m.shaft&&q.host===m.host&&q.port===m.port&&q.type==='pin-joint'&&q.friction));
  for(const k of e.kingpinSupports){
   assert.equal(k.contacts.length,2);assert.equal(k.separationStuds,1);assert.equal(at(k.shaftId).part,'32073');
   for(const h of k.contacts){assert(!e.kinematics.groups[h.host]);assert(e.validation.mates.some(m=>m.shaft===k.shaftId&&m.host===h.host&&m.port===h.port&&m.type==='free-rotation'));}
  }
  for(const m of old.mounts.filter(m=>m.role==='rear')){eq(e.mounts.find(q=>q.id===m.id),m);eq(e.validation.mates.filter(q=>q.shaft===m.shaftId),old.validation.mates.filter(q=>q.shaft===m.shaftId));}
  for(const m of e.mounts.filter(m=>m.role==='front'))eq(m.centre,old.mounts.find(q=>q.id===m.id).centre);
  eq(S.pose(c,0),c.placements);assert(e.motion.minDegrees<=-8&&e.motion.maxDegrees>=8);
  for(const angle of [e.motion.minDegrees,e.motion.maxDegrees]){
   const pose=S.pose(c,angle),find=id=>pose.find(p=>p.id===id);
   for(const side of ['left','right']){
    const a=at('steer-'+side+'-arm'),p=find(a.id),end=C.place(a).ports[Math.abs(c.config.lever)===2?2:0].center,theta=angle*Math.PI/180,offset=end.map((v,i)=>v-a.position[i]),rot=[offset[0]*Math.cos(theta)+offset[2]*Math.sin(theta),offset[1],-offset[0]*Math.sin(theta)+offset[2]*Math.cos(theta)],tip=rot.map((v,i)=>v+p.position[i]),pin=find('steer-'+side+'-tie-pin');
    assert(near([tip[0],tip[2]],[pin.position[0],pin.position[2]]));assert(near(find('steer-'+side+'-kingpin').position,at('steer-'+side+'-kingpin').position));
   }
   for(const p of pose.filter(p=>!e.kinematics.groups[p.id]))eq(p,at(p.id));
  }
  assert(!e.physicalFitCertified&&!e.completedVehicle&&!e.buildabilityPromoted);assert.throws(()=>S.exportStudy(s,c.id),/Choose/);
  const ps=c.placements;c.placements=ps.slice(0,-1);assert.throws(()=>S.exportReinforced(s,c.id),/changed/);c.placements=ps;
  const index=c.config.brace.index;c.config.brace.index=9999;assert.throws(()=>S.exportReinforced(s,c.id),/Choose/);c.config.brace.index=index;
 }
 outcomes.push({settings,candidates:s.candidates.map(c=>[c.summary.status,c.summary.parts,c.summary.motion?.minDegrees,c.summary.motion?.maxDegrees])});
}
assert(outcomes.some(o=>o.candidates.some(c=>c[0]==='nominal-dual-kingpin-study')));
console.log('PASS v0.97 independently pinned dual stationary kingpin supports, exact connected neutral BOM, moving crank closure, preserved rear contacts, export guards and withheld fallbacks',JSON.stringify(outcomes));
