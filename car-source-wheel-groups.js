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
return Object.freeze({policy,exactGroups,structuralPolicy,exactStructuralGroups});
});
