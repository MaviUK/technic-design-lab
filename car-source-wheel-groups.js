/* Only exact source-corresponding, one-to-one nominal rim/tyre pairs can
 * become a fixed neutral withdrawal group. No internal seating, attachment,
 * deformation, torque, tyre mounting or physical assembly is accepted. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./connections'):root.TechnicConnections);if(l)module.exports=p;else root.TechnicSourceWheelGroups=p;})(typeof globalThis!=='undefined'?globalThis:this,function(CAD,C){'use strict';
const policy=Object.freeze({maxGroups:16}),key=r=>JSON.stringify([r.modelId,Number(r.colour),r.position.map(x=>x||0),r.matrix.map(x=>x||0)]);
function exactGroups(raw,records){
 const a=CAD.audit(raw),v=C.validateAssembly(raw),src=new Map(records.map(r=>[r.id,r])),placed=new Map(raw.map(r=>[r.id,C.place(r)]));
 if(!a.complete||!v.ok||v.components.length!==1||src.size!==records.length)throw Error('Exact connected nominal/source wheel identities required.');
 const exact=new Set(a.records.filter(r=>src.has(r.id)&&key(r)===key(src.get(r.id))).map(r=>r.id)),mates=v.mates.filter(m=>m.type==='rim-tyre'),counts=new Map();
 for(const m of mates)for(const id of [m.shaft,m.host])counts.set(id,(counts.get(id)||0)+1);
 const groups=[];
 for(const m of mates){const ids=[m.shaft,m.host];if(ids.some(id=>!exact.has(id)||counts.get(id)!==1))continue;const rim=ids.find(id=>placed.get(id)?.def.kind==='wheel'),tyre=ids.find(id=>placed.get(id)?.def.kind==='tyre');if(!rim||!tyre)continue;groups.push({rimId:rim,tyreId:tyre,ids:[rim,tyre]});}
 if(groups.length>policy.maxGroups)throw Error('Exact wheel group limit exceeded.');
 return groups.sort((a,b)=>a.rimId.localeCompare(b.rimId));
}
// Maximal fixed-neutral candidate components: exact nominal identities only,
// joined by nominal friction pin interfaces, never gear, free-rotation or
// unresolved source-only records. Connectivity is not a physical rigidity test.
const structuralPolicy=Object.freeze({maxGroupRecords:80});
function exactStructuralGroups(raw,records,unresolved){
 const a=CAD.audit(raw),v=C.validateAssembly(raw),src=new Map(records.map(r=>[r.id,r])),excluded=new Set(unresolved);
 if(!a.complete||!v.ok||v.components.length!==1||src.size!==records.length||excluded.size!==unresolved.length||unresolved.some(id=>!src.has(id)))throw Error('Exact connected nominal/source structural identities required.');
 const exact=new Set(a.records.filter(r=>src.has(r.id)&&!excluded.has(r.id)&&key(r)===key(src.get(r.id))).map(r=>r.id));
 if(records.some(r=>!exact.has(r.id)&&!excluded.has(r.id)))throw Error('Unresolved structural source identity omitted.');
 const edges=new Map([...exact].map(id=>[id,new Set()]));
 for(const m of v.mates)if(m.type==='pin-joint'&&m.friction===true&&edges.has(m.shaft)&&edges.has(m.host)){edges.get(m.shaft).add(m.host);edges.get(m.host).add(m.shaft);}
 const assigned=new Set(),groups=[],oversized=[];let isolated=0;
 for(const r of records){if(!exact.has(r.id)||assigned.has(r.id))continue;const ids=[r.id];assigned.add(r.id);
  for(const id of ids)for(const next of edges.get(id))if(!assigned.has(next)){assigned.add(next);ids.push(next);}
  const memberSet=new Set(ids),ordered=records.filter(x=>memberSet.has(x.id)).map(x=>x.id);
  if(ordered.length===1)isolated++;else if(ordered.length>structuralPolicy.maxGroupRecords)oversized.push(ordered);else groups.push(ordered);
 }
 return {groups,oversized,isolated,exactRecords:exact.size};
}
// Registered direct steering tie and two arms only. Require the generator's
// exact neutral identities plus original part mappings, mirrored endpoints,
// two free pins and exactly their four seated round-joint relations.
const linkIds=Object.freeze(['front-tie','front-left-arm','front-left-tie-pin','front-right-arm','front-right-tie-pin']),tieParts=new Set(['32523','32316','32524','40490','32525','41239','32278']);
function exactSteeringLink(raw,records,unresolved){
 const src=new Map(records.map(r=>[r.id,r])),excluded=new Set(unresolved),placed=new Map(raw.map(r=>[r.id,r]));
 if(src.size!==records.length||placed.size!==raw.length||excluded.size!==unresolved.length||unresolved.some(id=>!src.has(id)))throw Error('Exact steering source identities required.');
 if(linkIds.some(id=>!src.has(id)||!placed.has(id)||excluded.has(id)))return null;
 const a=CAD.audit(raw),v=C.validateAssembly(raw);if(!a.complete||!v.ok||v.components.length!==1)throw Error('Exact connected nominal steering graph required.');
 const nominal=new Map(a.records.map(r=>[r.id,r]));if(linkIds.some(id=>!nominal.has(id)||key(nominal.get(id))!==key(src.get(id))))return null;
 const tie=placed.get(linkIds[0]),arms=[placed.get(linkIds[1]),placed.get(linkIds[3])],pins=[placed.get(linkIds[2]),placed.get(linkIds[4])],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),y=[0,1,0],z=[0,0,1],x=tie.position[0],ty=tie.position[1],half=-tie.position[2],h=C.place(tie).def.holes;
 if(!tieParts.has(tie.part)||!same(tie.axis,y)||!same(tie.along,z)||!Number.isInteger(half)||half<1||h!==2*half+1||arms.some(r=>r.part!=='60483'||!same(r.axis,y))||pins.some(r=>r.part!=='3673'||!same(r.axis,y))||!same(arms[0].along,arms[1].along)||![[1,0,0],[-1,0,0]].some(r=>same(r,arms[0].along)))return null;
 const ay=arms[0].position[1];if(Math.abs(ty-ay)!==1||arms[1].position[1]!==ay)return null;
 for(let i=0;i<2;i++){const zz=i===0?-half:half,arm=arms[i],pin=pins[i];if(!same(arm.position,[x,ay,zz])||!same(pin.position,[x,(ay+ty)/2,zz]))return null;
  const mates=v.mates.filter(m=>m.shaft===pin.id||m.host===pin.id);if(mates.length!==2||!mates.some(m=>m.shaft===pin.id&&m.host===arm.id&&m.port===0&&m.type==='pin-joint'&&m.friction===false)||!mates.some(m=>m.shaft===pin.id&&m.host===tie.id&&m.port===(i===0?0:2*half)&&m.type==='pin-joint'&&m.friction===false))return null;}
 return linkIds.slice();
}
return Object.freeze({policy,exactGroups,structuralPolicy,exactStructuralGroups,exactSteeringLink});
});
