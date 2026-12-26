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
return Object.freeze({policy,exactGroups});
});
