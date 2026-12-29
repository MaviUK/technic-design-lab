'use strict';
// Research-only continuous conservative envelope reservation for new static
// body groups. Never treats a nominal motion result as physical running fit.
const C=require('./connections'),Motion=require('./car-steering-motion');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b)));
function create(parent){
 const steered=parent?.researchSteering,k=steered?.kinematics,m=steered?.motion;
 if(!k||!m?.neutral||!Number.isFinite(m.minDegrees)||!Number.isFinite(m.maxDegrees)||m.physicalFitCertified!==false)throw Error('Exact retained steering witness required.');
 const limit=Math.min(-m.minDegrees,m.maxDegrees);if(limit<8||limit>30)throw Error('Insufficient steering range.');
 const moving=parent.placements.filter(p=>k.groups[p.id]&&k.groups[p.id]!=='fixed'),ids=new Set(moving.map(p=>p.id)),prior=new Set(parent.placements.map(p=>p.id)),original=C.validateAssembly(parent.placements);
 if(!original.ok||!moving.length)throw Error('Invalid retained moving group.');
 const keepMates=new Set(original.mates.map(key)),covers=q=>q.neutral&&q.minDegrees<=-limit&&q.maxDegrees>=limit;
 const boxes=p=>{const q=C.place(p);return q.rod?[q.rod.box]:q.cells.map(c=>c.box);},theta=limit*Math.PI/180,margin=1e-6;
 const swept=moving.flatMap(p=>{const g=k.groups[p.id],pivot=k.pivots[g];return boxes(p).map(b=>{const radius=g==='tie'?Math.abs(k.lever):Math.max(...[b.min[0],b.max[0]].flatMap(x=>[b.min[2],b.max[2]].map(z=>Math.hypot(x-pivot[0],z-pivot[2]))));if(!Number.isFinite(radius))throw Error('Missing exact moving pivot.');const d=radius*theta+margin;return {min:[b.min[0]-d,b.min[1]-margin,b.min[2]-d],max:[b.max[0]+d,b.max[1]+margin,b.max[2]+d]};});});
 const near=(a,b)=>a.min.every((x,i)=>x<=b.max[i]+margin&&a.max[i]>=b.min[i]-margin);
 const clear=adds=>{const touched=adds.filter(p=>boxes(p).some(b=>swept.some(a=>near(a,b))));return !touched.length||covers(Motion.sweep(moving.concat(touched),k,[],limit));};
 if(!covers(Motion.sweep(moving,k,[],limit)))throw Error('Moving-only nominal motion not fully covered.');
 function group(o){
  if(!Array.isArray(o?.added)||!o.added.length||o.added.some(p=>prior.has(p.id)||k.groups[p.id]&&k.groups[p.id]!=='fixed')||o.roots?.some(r=>ids.has(r.shaft)||ids.has(r.host)))return false;
  return clear(o.added);
 }
 function full(candidate){
  if(!same(candidate.placements.slice(0,parent.placements.length),parent.placements))return false;
  const v=C.validateAssembly(candidate.placements),adds=candidate.placements.slice(parent.placements.length);
  const after=new Set(v.mates.map(key));return v.ok&&[...keepMates].every(m=>after.has(m))&&v.mates.every(x=>keepMates.has(key(x))||!ids.has(x.host)&&!ids.has(x.shaft))&&clear(adds);
 }
 return Object.freeze({group,full,limit,physicalFitCertified:false});
}
// The surviving original chassis-prefix is an identity/support-root witness,
// NOT necessarily a valid standalone assembly after steering replacement.
// All whole-addition source screens use the independently checked complete
// steered seed, whose exact prefix is retained by every accepted stage.
function sourceBaseline(job,start){
 const base=job.steeringSourceBaseline;if(!Array.isArray(base)||!base.length||!same(start.placements.slice(0,base.length),base)||!C.validateAssembly(base).ok)throw Error('Invalid complete steering source baseline.');
 return base;
}
module.exports=Object.freeze({create,sourceBaseline});
