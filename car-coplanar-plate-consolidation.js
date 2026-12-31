'use strict';
/* Research-only coplanar rectangular plate consolidation.
 * Whole original leaf footprints and all seated original contacts must be
 * identical; no relaxed port tolerance, overlap or invented stock part. */
const C=require('./connections'),Parts=require('./parts'),flags={physicalFitCertified:false,releaseEligible:false,colourStockVerified:false};
const q=v=>Math.round(v*1e8)/1e8||0,key=b=>b.min.concat(b.max).map(q).join(','),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),uniq=a=>[...new Set(a)],sort=a=>a.slice().sort(),setEq=(a,b)=>a.size===b.size&&[...a].every(x=>b.has(x));
const catalog=Parts.catalog.filter(p=>p.kind==='plate'&&p.geometryStatus==='nominal'&&!p.roundFace&&!p.grilleFace).sort((a,b)=>b.length*b.width-a.length*a.width||a.id.localeCompare(b.id));
const faceKeys=p=>p.cells.map(c=>key(c.box)),contactKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.center?.map(q)]);
function enumerate(raw,allowedIds,{maxOwners=5,maxResults=200}={}){
 const v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)throw Error('Connected nominal source assembly required.');
 const allowed=new Set(allowedIds),groups=new Map(),by=new Map(raw.map(p=>[p.id,p])),places=new Map(raw.map(p=>[p.id,C.place(p)])),stats={eligible:0,groups:0,templates:0,poses:0,exactFootprints:0,duplicate:0,withheld:0},seen=new Set(),result=[];
 for(const p of raw){
   const a=places.get(p.id);
   if(!allowed.has(p.id)||a.def.kind!=='plate'||a.def.geometryStatus!=='nominal'||v.mates.some(m=>m.shaft===p.id))continue;
   const contacts=v.mates.filter(m=>m.host===p.id);
   if(contacts.length<2||contacts.some(m=>m.type!=='stud-clutch'||!m.center))continue;
   const gkey=JSON.stringify([a.axis,a.along,p.colour_key??null,p.colour??null]);
   const g=groups.get(gkey)??{parts:[],cellOwners:new Map(),axis:a.axis,along:a.along,representative:p};
   let overlap=false;for(const k of faceKeys(a))if(g.cellOwners.has(k)){overlap=true;break;}if(overlap)throw Error('Unexpected overlapping eligible plate cells.');
   for(const c of a.cells)g.cellOwners.set(key(c.box),{id:p.id,box:c.box});g.parts.push(p.id);groups.set(gkey,g);stats.eligible++;
 }
 stats.groups=groups.size;
 for(const g of groups.values()){
   if(g.parts.length<2)continue;
   for(const tpl of catalog){
     const area=tpl.length*tpl.width;if(area<2||area>g.cellOwners.size)continue;
     let t;try{t=C.place({...g.representative,id:'plate-template',part:tpl.id,position:[0,0,0],axis:g.axis,along:g.along});}catch{continue;}
     if(t.cells.length!==area)continue;stats.templates++;
     const origin=t.cells[0].box.min;
     for(const cell of g.cellOwners.values()){
       stats.poses++;
       const pos=cell.box.min.map((v,i)=>q(v-origin[i]));let p;
       try{p=C.place({...g.representative,id:'plate-template',part:tpl.id,position:pos,axis:g.axis,along:g.along});}catch{continue;}
       const keys=faceKeys(p),owners=sort(uniq(keys.map(k=>g.cellOwners.get(k)?.id).filter(Boolean)));
       if(keys.some(k=>!g.cellOwners.has(k))||owners.length<2||owners.length>maxOwners)continue;
       const originalKeys=owners.flatMap(id=>faceKeys(places.get(id)));
       if(originalKeys.length!==keys.length||!setEq(new Set(keys),new Set(originalKeys)))continue;stats.exactFootprints++;
       const id=owners[0],k=JSON.stringify([owners,tpl.id,pos,g.axis,g.along]);if(seen.has(k)){stats.duplicate++;continue;}seen.add(k);
       const next={...by.get(id),part:tpl.id,position:pos,axis:g.axis,along:g.along};
       result.push({ids:owners,id,next,removed:owners.slice(1),saved:owners.length-1,contacts:v.mates.filter(m=>owners.includes(m.host)).map(m=>({shaft:m.shaft,center:m.center})),...flags});
     }
   }
 }
 result.sort((a,b)=>b.saved-a.saved||b.contacts.length-a.contacts.length||a.ids.join('|').localeCompare(b.ids.join('|'))||a.next.part.localeCompare(b.next.part));stats.withheld=Math.max(0,result.length-maxResults);
 return {options:result.slice(0,maxResults),stats,...flags};
}
function check(raw,proposal){
 const old=C.validateAssembly(raw),ids=new Set(proposal.ids);if(!old.ok||ids.size!==proposal.ids.length||ids.size<2||!ids.has(proposal.id))return null;
 const originals=raw.filter(p=>ids.has(p.id)),p=C.place(proposal.next);
 if(originals.length!==ids.size||p.id!==proposal.id||p.def.kind!=='plate'||originals.some(r=>C.place(r).def.kind!=='plate'||r.colour_key!==proposal.next.colour_key||r.colour!==proposal.next.colour)||!setEq(new Set(originals.flatMap(r=>faceKeys(C.place(r)))),new Set(faceKeys(p))))return null;
 if(old.mates.some(m=>ids.has(m.shaft)||ids.has(m.host)&&(m.type!=='stud-clutch'||!m.center)))return null;
 const placements=raw.filter(r=>!ids.has(r.id)||r.id===proposal.id).map(r=>r.id===proposal.id?proposal.next:r),v=C.validateAssembly(placements);if(!v.ok||v.components.length!==1||placements.length!==raw.length-ids.size+1)return null;
 const unaffected=old.mates.filter(m=>!ids.has(m.host)&&!ids.has(m.shaft)),beforeExternal=old.mates.filter(m=>ids.has(m.host)).map(m=>({...m,host:proposal.id})),afterExternal=v.mates.filter(m=>m.host===proposal.id);
 if(v.mates.some(m=>m.shaft===proposal.id)||!setEq(new Set(unaffected.map(m=>JSON.stringify(m))),new Set(v.mates.filter(m=>m.host!==proposal.id&&m.shaft!==proposal.id).map(m=>JSON.stringify(m))))||!setEq(new Set(beforeExternal.map(contactKey)),new Set(afterExternal.map(contactKey)))||afterExternal.length!==beforeExternal.length)return null;
 return {placements,validation:v,merged:{id:proposal.id,original:proposal.ids,replacement:proposal.next.part,position:proposal.next.position,exactContacts:afterExternal.map(m=>({shaft:m.shaft,center:m.center})),saved:ids.size-1},...flags};
}
module.exports={enumerate,check,flags};
