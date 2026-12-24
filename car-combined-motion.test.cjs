const assert=require('node:assert/strict'),fixture=require('./car-mechanical-fixture.cjs'),ME=require('./car-mechanical-integration'),ST=require('./car-steering-integration'),SU=require('./car-suspension-integration'),CO=require('./car-combined-motion'),C=require('./connections'),M=require('./editor-model'),F=require('./car-steering-motion'),R=require('./car-suspension-motion');
const eq=(a,b)=>assert.deepEqual(a,b),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
eq(CO.trigRange(2,0,-30,30).map(n=>Math.round(n*1000)),[1732,2000]);const extrema=CO.trigRange(1,1,-20,30);assert(extrema[1]>1.36);
const part=(id,position)=>({id,part:'32523',position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),raw=[part('front',[0,0,0]),part('left',[6,0,-3]),part('right',[6,0,3])],kin={front:{groups:{front:'left'},pivots:{left:[0,0,0]},lever:1},rear:{groups:{left:'left',right:'right'},pivots:{left:[6,0,-3],right:[6,0,3]}}},m={front:{minDegrees:-20,maxDegrees:20},rear:{sides:{left:{minDegrees:-20,maxDegrees:20},right:{minDegrees:-20,maxDegrees:20}}}};
assert(CO.separation(raw,kin,m).ok);assert(!CO.separation(raw.map(p=>p.id==='left'?{...p,position:[2,0,-3]}:p),kin,m).ok);
const outcomes=[];
for(const settings of [{type:'van'},{type:'hatchback',frontEnd:'right'},{top:false}]){
 const {plan,pack}=fixture(settings),me=ME.generate(pack,plan),s=ST.generate(me),r=ST.generateReinforced(me,s),u=SU.generate(me),before=JSON.stringify([s.summary,r.summary,u.summary]),c=CO.generate(me,s,r,u);eq(JSON.stringify([s.summary,r.summary,u.summary]),before);assert(!c.summary.physicalFitCertified);assert.equal(c.candidates.length,2);
 for(const v of c.candidates){
  if(!v.placements.length){assert.throws(()=>CO.exportStudy(c,v.id),/Choose/);continue;}
  const e=CO.exportStudy(c,v.id),at=id=>e.placements.find(p=>p.id===id),k=e.kinematics;
  assert(e.validation.ok&&e.validation.components.length===1);assert.equal(e.mounts.length,4);assert(e.separation.ok&&e.separation.gapStuds>0);eq(e.bom,M.bom(e.placements));assert.equal(e.bom.reduce((n,p)=>n+p.quantity,0),e.placements.length);
  const fixed=C.validateAssembly(e.placements.filter(p=>!k.front.groups[p.id]&&!k.rear.groups[p.id]));assert(fixed.ok&&fixed.components.length===1);assert(e.frontKingpinSupports.length===2);assert.equal(e.rearHinges.length,2);
  for(const j of [...k.front.joints,...k.rear.joints])assert(e.validation.mates.some(q=>q.shaft===j.shaft&&q.host===j.host&&q.port===j.port&&q.type===j.type));
  eq(CO.pose(v,{front:0,left:0,right:0}),v.placements);
  const set={front:e.motion.front.maxDegrees,left:e.motion.rear.sides.left.minDegrees,right:e.motion.rear.sides.right.maxDegrees},pose=CO.pose(v,set),f=F.pose(v.placements,k.front,set.front),rear=R.pose(v.placements,k.rear,{left:set.left,right:set.right});
  for(const p of pose){if(k.front.groups[p.id])eq(p,f.find(q=>q.id===p.id));else if(k.rear.groups[p.id])eq(p,rear.find(q=>q.id===p.id));else eq(p,at(p.id));}
  // Every independent range corner stays inside the proven disjoint
  // longitudinal intervals (part origins; the proof uses complete cells).
  for(const front of [e.motion.front.minDegrees,e.motion.front.maxDegrees])for(const left of [e.motion.rear.sides.left.minDegrees,e.motion.rear.sides.left.maxDegrees])for(const right of [e.motion.rear.sides.right.minDegrees,e.motion.rear.sides.right.maxDegrees]){
   for(const p of CO.pose(v,{front,left,right})){const b=k.front.groups[p.id]?e.separation.front:k.rear.groups[p.id]?e.separation.rear:null;if(b)assert(p.position[0]>=b.minStuds-1e-6&&p.position[0]<=b.maxStuds+1e-6);}
  }
  assert.throws(()=>CO.pose(v,{front:e.motion.front.maxDegrees+1}),/outside/);assert.throws(()=>CO.pose(v,{left:NaN}),/outside/);
  assert(!e.physicalFitCertified&&!e.completedVehicle&&!e.buildabilityPromoted);
  const ps=v.placements;v.placements=ps.slice(0,-1);assert.throws(()=>CO.exportStudy(c,v.id),/changed/);v.placements=ps;
  const gap=v.summary.separation.gapStuds;v.summary.separation.gapStuds=gap+1;assert.throws(()=>CO.exportStudy(c,v.id),/changed/);v.summary.separation.gapStuds=gap;
 }outcomes.push({settings,results:c.candidates.map(v=>[v.summary.status,v.summary.parts,v.summary.motion?.front.maxDegrees,v.summary.motion?.rear.sides.left.bumpStuds,v.summary.separation?.gapStuds])});
}
assert(outcomes.some(o=>o.results.some(r=>r[0]==='nominal-coordinated-motion-study')));assert(outcomes.some(o=>o.results.some(r=>r[0]==='withheld')));
console.log('PASS v0.99 three independent controls, exact reconstructed parent contacts/BOM, continuous longitudinal separation, front reversal, neutral-only export and fallback',JSON.stringify(outcomes));
