/* Source-qualified split leaf footprint research. Two smaller native
 * rectangles can retain the original root-seat set while creating a
 * non-rectangular exterior outline. No extra/deleted mates are allowed. */
'use strict';
const C=require('./connections'),Trim=require('./car-leaf-native-trim'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*1e6)/1e6||0,neg=v=>v.map(n=>-n||0),key=p=>p.map(round).join('/'),poseKey=s=>key(s.center)+'|'+key(s.normal),flags={physicalFitCertified:false,buildabilityPromoted:false};
function splitVariants(raw,mates){
 const p=C.place(raw),d=p.def;if(!Trim.stock.some(q=>q.id===p.part)||!Array.isArray(mates)||mates.length<2||mates.length>64||mates.some(m=>m.host!==raw.id||m.type!=='stud-clutch'||!m.stud||!m.socket||!m.center))return [];
 const roots=mates.map(m=>p.sockets.find(s=>s.id===m.socket&&key(s.center)===key(m.center)));if(roots.some(s=>!s)||new Set(roots.map(s=>s.id)).size!==roots.length)return [];
 const allRoots=(1n<<BigInt(roots.length))-1n,parts=[],seen=new Set(),oldArea=d.length*d.width;
 for(const j of Trim.stock){if(j.kind!==d.kind||j.length*j.width>=oldArea)continue;
  for(const rotation of [0,1]){const dx=rotation?j.width:j.length,dz=rotation?j.length:j.width;if(dx>d.length||dz>d.width)continue;
   for(let x=0;x<=d.length-dx;x++)for(let z=0;z<=d.width-dz;z++){
    const position=p.position.map((v,i)=>round(v+(x+(rotation?dx-1:0))*p.along[i]+z*p.axis[i])),next={...raw,part:j.id,position,axis:rotation?neg(p.along):p.axis.slice(),along:rotation?p.axis.slice():p.along.slice()},q=C.place(next),by=new Map(q.sockets.map(s=>[poseKey(s),s]));
    let rootMask=0n,cellMask=0n;const seats=[];for(const [i,old] of roots.entries()){const s=by.get(poseKey(old));if(s){rootMask|=1n<<BigInt(i);seats.push({old:old.id,next:s.id,centre:old.center,stud:mates[i].stud,oldHost:raw.id,nextHost:raw.id});}}
    if(rootMask===0n||rootMask===allRoots)continue;
    for(let i=x;i<x+dx;i++)for(let k=z;k<z+dz;k++)cellMask|=1n<<BigInt(i*d.width+k);
    const signature=Trim.signature(q);if(seen.has(signature))continue;seen.add(signature);parts.push({raw:next,signature,mirror:Trim.signature(q,true),rootMask,cellMask,seats,area:j.length*j.width});
   }
  }
 }
 const groups=[],keys=new Set();
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
  const a=parts[i],b=parts[j],area=a.area+b.area;if(area>=oldArea||(a.rootMask&b.rootMask)!==0n||(a.rootMask|b.rootMask)!==allRoots||(a.cellMask&b.cellMask)!==0n)continue;
  const pair=[a,b].sort((a,b)=>a.signature.localeCompare(b.signature)),signature=pair.map(p=>p.signature).join('||'),mirror=pair.map(p=>p.mirror).sort().join('||');
  if(keys.has(signature))continue;keys.add(signature);
  const added=pair.map((p,i)=>({...p.raw,id:i?raw.id+'-split-detail':raw.id})),seats=pair.flatMap((p,i)=>p.seats.map(s=>({...s,next:s.next.replace(raw.id+':socket:',added[i].id+':socket:'),nextHost:added[i].id})));
  groups.push({signature,mirror,added,seats,removedStudFootprint:oldArea-area});
 }
 // Keep proposals across different degrees of trimming rather than spending
 // the entire work budget on minimal but overly aggressive cover shapes.
 const bins=new Map();for(const g of groups.sort((a,b)=>b.removedStudFootprint-a.removedStudFootprint||a.signature.localeCompare(b.signature))){const k=g.removedStudFootprint;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(g);}
 const lists=[...bins.values()],out=[];for(let i=0;out.length<1024&&lists.some(l=>l.length>i);i++)for(const l of lists)if(l[i]&&out.length<1024)out.push(l[i]);return out;
}
function paired(a,b,central=false){
 const x=splitVariants(a.raw,a.contacts),y=central?x:splitVariants(b.raw,b.contacts),by=new Map(y.map(v=>[v.signature,v])),out=[];
 for(const one of x){const two=by.get(one.mirror);if(!two||central&&one.signature!==two.signature)continue;const chosen=central?[one]:[one,two];out.push({ids:central?[a.raw.id]:[a.raw.id,b.raw.id],added:chosen.flatMap(q=>q.added),seats:chosen.flatMap(q=>q.seats),removedStudFootprint:chosen.reduce((n,q)=>n+q.removedStudFootprint,0)});}
 return out;
}
function replace(layout,o){
 const removed=new Set(o.ids),old=C.validateAssembly(layout.placements),retained=layout.placements.filter(p=>!removed.has(p.id)),mapping=new Map(o.seats.map(s=>[s.old,s])),addedIds=o.added.map(p=>p.id),slots=new Map(o.ids.map(id=>[id,o.added.filter(p=>p.id===id||p.id===id+'-split-detail')]));
 if(!old.ok||!C.validateAssembly(retained).ok||old.mates.some(m=>removed.has(m.shaft))||new Set(addedIds).size!==addedIds.length||mapping.size!==o.seats.length||[...slots.values()].some(x=>x.length!==2)||o.added.length!==2*removed.size||retained.some(p=>addedIds.includes(p.id)))return null;
 const mapped=old.mates.map(m=>{if(!removed.has(m.host))return m;const root=mapping.get(m.socket);if(!root||m.stud!==root.stud||root.oldHost!==m.host||key(m.center)!==key(root.centre))return null;return {...m,host:root.nextHost,socket:root.next};});
 if(mapped.some(x=>x===null)||mapped.filter(m=>addedIds.includes(m.host)).length!==o.seats.length)return null;
 const placements=layout.placements.flatMap(p=>slots.get(p.id)??[p]),v=C.validateAssembly(placements);
 if(!v.ok||v.components.length!==1||!same(mapped.map(JSON.stringify).sort(),v.mates.map(JSON.stringify).sort()))return null;
 function remap(value,k=null){
  if(typeof value==='string')return mapping.get(value)?.next??value;
  if(Array.isArray(value))return ['partIds','skinIds'].includes(k)?value.flatMap(x=>typeof x==='string'&&slots.has(x)?slots.get(x).map(p=>p.id):[remap(x)]):value.map(x=>remap(x));
  if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype){const seat=mapping.get(value.socket),out=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,remap(v,k)]));if(seat&&value.host===seat.oldHost)out.host=seat.nextHost;
   if(k==='appearance')for(const [id,p] of slots)if(Object.hasOwn(value,id))for(const x of p)out[x.id]=value[id];return out;}
  return value;
 }
 const c={...layout};for(const [k,val] of Object.entries(layout))if(!['placements','validation','bom','target','source','dimensions','mount','wheelProposal','featureCues'].includes(k))c[k]=remap(val,k);
 const record={ids:o.ids,original:layout.placements.filter(p=>removed.has(p.id)),replacement:o.added,seats:o.seats,unchangedMatingContactLocations:true,removedStudFootprint:o.removedStudFootprint};
 Object.assign(c,{placements,validation:v,bom:C.billOfMaterials(placements),researchSplitLeafTrim:{records:[...(layout.researchSplitLeafTrim?.records??[]),record],priorShellGroupMetadataDescribesOriginalProposal:true,...flags},...flags});
 return {candidate:c,retained,record};
}
module.exports=Object.freeze({splitVariants,paired,replace});
