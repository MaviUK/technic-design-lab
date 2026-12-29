/* Research-only replacement of a terminal exterior plate by shorter native
 * plates. This preserves the exact nominal cell footprint, every mate at its
 * original contact coordinate, and independent double-stud support.
 * It does not establish retained mechanical stiffness or material availability. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./parts'):root.TechnicParts);if(local)module.exports=api;else root.TechnicTerminalPlatePartition=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,P){
'use strict';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cellKeys=p=>C.place(p).cells.map(v=>JSON.stringify(v.box)).sort(),mateKey=m=>JSON.stringify(m),contact=m=>JSON.stringify([m.type,m.shaft,m.stud,m.center]),scope='Exact nominal terminal skin decomposition with original contact positions and independent retained roots; source triangles, access, appearance and rigidity require separate acceptance.';
function options(p){
 const d=C.place(p).def;if(d.kind!=='plate'||!Number.isInteger(d.length)||d.length<6)return [];
 const lengths=[...new Set(P.catalog.filter(q=>q.kind==='plate'&&q.width===d.width&&q.length<d.length).map(q=>q.length))].sort((a,b)=>a-b),out=[];
 function walk(left,arr){if(!left){if(arr.length>=2)out.push(arr);return;}if(arr.length>=3)return;for(const n of lengths)if(n<=left)walk(left-n,arr.concat(n));}
 walk(d.length,[]);return out;
}
function replace(l,id,lengths){
 const old=l.placements.find(p=>p.id===id),v=C.validateAssembly(l.placements),skin=l.exteriorSkin;if(!old||!v.ok||!skin?.partIds?.includes(id)||skin.appearance?.[id]!=='body'||!skin.groups?.some(g=>g.skinIds?.includes(id)))return null;
 const d=C.place(old).def;if(d.kind!=='plate'||!options(old).some(q=>same(q,lengths)))return null;
 const oldMates=v.mates.filter(m=>m.shaft===id||m.host===id);
 // Never split a beam, a mechanical member, a bridging skin or a plate
 // with dependent parts mounted to its exposed studs.
 if(oldMates.length<4||oldMates.some(m=>m.type!=='stud-clutch'||m.host!==id||!m.stud||!m.center))return null;
 const remaining=l.placements.filter(p=>p.id!==id);if(!C.validateAssembly(remaining).ok)return null;
 // Do not silently rewrite other subsystems or their placement identities.
 const {placements,validation,exteriorSkin,bom,...other}=l;if(JSON.stringify(other).includes('"'+id+'"')||JSON.stringify(other).includes('"'+id+':'))return null;
 let offset=0;const added=lengths.map((len,i)=>{const q=P.catalog.find(x=>x.kind==='plate'&&x.width===d.width&&x.length===len),p={...old,id:id+'-partition-'+i,part:q.id,position:old.position.map((v,k)=>v+old.along[k]*offset)};offset+=len;return p;});
 if(added.some(p=>remaining.some(x=>x.id===p.id))||!same(cellKeys(old),added.flatMap(cellKeys).sort()))return null;
 const ids=new Set(added.map(p=>p.id)),candidate=l.placements.flatMap(p=>p.id===id?added:[p]);if(candidate.length>C.MAX)return null;
 const check=C.validateAssembly(candidate);if(!check.ok)return null;
 const unchanged=v.mates.filter(m=>m.shaft!==id&&m.host!==id).map(mateKey).sort(),unchangedNew=check.mates.filter(m=>!ids.has(m.shaft)&&!ids.has(m.host)).map(mateKey).sort();
 const newMates=check.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft));if(!same(unchanged,unchangedNew)||!same(oldMates.map(contact).sort(),newMates.map(contact).sort())||newMates.some(m=>!ids.has(m.host)||ids.has(m.shaft)))return null;
 const roots=added.map(p=>({id:p.id,contacts:newMates.filter(m=>m.host===p.id).map(m=>({shaft:m.shaft,stud:m.stud,centre:m.center}))}));if(roots.some(r=>new Set(r.contacts.map(q=>q.shaft)).size<2))return null;
 const replaceIds=a=>a?.flatMap(x=>x===id?added.map(p=>p.id):[x]),appearance={...skin.appearance};delete appearance[id];for(const p of added)appearance[p.id]='body';
 const groups=skin.groups.map(g=>({...g,partIds:replaceIds(g.partIds),skinIds:replaceIds(g.skinIds),roots:g.roots?.map(m=>{if(m.host!==id)return m;const q=newMates.find(x=>x.type===m.type&&x.shaft===m.shaft&&x.stud===m.stud);if(!q)throw Error('Unmatched original skin root');return {...m,host:q.host,...(m.socket?{socket:q.socket}:{})};})}));
 const partIds=replaceIds(skin.partIds),out={...l,placements:candidate,validation:check,bom:C.billOfMaterials(candidate),exteriorSkin:{...skin,partIds,appearance,groups,addedParts:partIds.length}};
 // The old placement must disappear from every active field, not just the BOM.
 if(JSON.stringify(out).includes('"'+id+'"')||JSON.stringify(out).includes('"'+id+':'))return null;
 return {candidate:out,old,added,remaining,lengths:[...lengths],roots,preservedMates:oldMates.length,identicalNominalCells:true,retainedAssemblyConnected:true,scope,physicalFitCertified:false};
}
return Object.freeze({options,replace,scope});
});
