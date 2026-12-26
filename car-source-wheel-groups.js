/* Only exact source-corresponding, one-to-one nominal rim/tyre pairs can
 * become a fixed neutral withdrawal group. No internal seating, attachment,
 * deformation, torque, tyre mounting or physical assembly is accepted. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./connections'):root.TechnicConnections,l?require('./car-direct-rear-axle'):root.TechnicDirectRearAxle);if(l)module.exports=p;else root.TechnicSourceWheelGroups=p;})(typeof globalThis!=='undefined'?globalThis:this,function(CAD,C,D){'use strict';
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
// Exact residual of the existing original supported-input direct axle.
// The four phase-adjusted records are deliberately unresolved; the other
// ten must still match nominal. Three original retainers must be absent.
const inputIds=Object.freeze(['input-root','input-station-a','station-a-pin--2','station-a-pin-2','input-middle','middle-pin--1','middle-pin-3','input-station-b','station-b-pin-2','station-b-pin-4','input-shaft','input-pinion','input-pinion-stop','input-front-stop']),inputAdjusted=Object.freeze(inputIds.slice(10)),inputDeparted=Object.freeze(['root-pin--1','root-pin-1','input-rear-stop']);
let inputReference=null;
function exactInputModule(raw,records,unresolved){
 const src=new Map(records.map(r=>[r.id,r])),excluded=new Set(unresolved),placed=new Map(raw.map(r=>[r.id,r]));
 if(src.size!==records.length||placed.size!==raw.length||excluded.size!==unresolved.length||unresolved.some(id=>!src.has(id)))throw Error('Exact retained input module identities required.');
 if(inputIds.some(id=>!src.has(id)||!placed.has(id)||excluded.has(id)!==inputAdjusted.includes(id))||inputDeparted.some(id=>src.has(id)||!placed.has(id)))return null;
 if(!inputReference){const q=D.assess({wheelDiameterMm:56,trackStuds:14}).alternatives.find(a=>a.id==='direct-frame-4-60485-60485');if(!q)throw Error('Original supported input reference unavailable.');const all=new Set([...inputIds,...inputDeparted]),v=C.validateAssembly(q.raw),a=CAD.audit(q.raw),nom=new Map(a.records.map(r=>[r.id,r])),source=new Map(q.records.map(r=>[r.id,r]));if(!v.ok||!a.complete||[...all].some(id=>!nom.has(id)||!source.has(id)))throw Error('Original supported input reference changed.');inputReference={nom,source,all,mates:v.mates.filter(m=>all.has(m.host)&&all.has(m.shaft))};}
 const a=CAD.audit(raw),v=C.validateAssembly(raw);if(!a.complete||!v.ok||v.components.length!==1)throw Error('Exact connected nominal input graph required.');
 const nominal=new Map(a.records.map(r=>[r.id,r])),ref=inputReference;
 if([...ref.all].some(id=>!nominal.has(id)||key(nominal.get(id))!==key(ref.nom.get(id)))||inputIds.some(id=>key(src.get(id))!==key(ref.source.get(id))||((key(src.get(id))!==key(nominal.get(id)))!==inputAdjusted.includes(id))))return null;
 const mateKey=m=>JSON.stringify([m.shaft,m.host,m.port,m.type,m.friction??null]),actual=v.mates.filter(m=>ref.all.has(m.host)&&ref.all.has(m.shaft)).map(mateKey).sort(),expected=ref.mates.map(mateKey).sort();if(JSON.stringify(actual)!==JSON.stringify(expected))return null;
 return {ids:inputIds.slice(),adjusted:inputAdjusted.slice()};
}
return Object.freeze({policy,exactGroups,structuralPolicy,exactStructuralGroups,exactSteeringLink,exactInputModule});
});
