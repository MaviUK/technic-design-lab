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
 if(!covers(Motion.sweep(moving,k,[],limit)))throw Error('Moving-only nominal motion not fully covered.');
 function group(o){
  if(!Array.isArray(o?.added)||!o.added.length||o.added.some(p=>prior.has(p.id)||k.groups[p.id]&&k.groups[p.id]!=='fixed')||o.roots?.some(r=>ids.has(r.shaft)||ids.has(r.host)))return false;
  return covers(Motion.sweep(moving.concat(o.added),k,[],limit));
 }
 function full(candidate){
  if(!same(candidate.placements.slice(0,parent.placements.length),parent.placements))return false;
  const v=C.validateAssembly(candidate.placements),adds=candidate.placements.slice(parent.placements.length);
  const after=new Set(v.mates.map(key));return v.ok&&[...keepMates].every(m=>after.has(m))&&v.mates.every(x=>keepMates.has(key(x))||!ids.has(x.host)&&!ids.has(x.shaft))&&covers(Motion.sweep(moving.concat(adds),k,[],limit));
 }
 return Object.freeze({group,full,limit,physicalFitCertified:false});
}
module.exports=Object.freeze({create});
