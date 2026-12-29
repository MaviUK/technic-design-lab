/* Source-qualified reversible research re-centering: enumerate mapped
 * plate/tile footprints on the same exact seat set, allowing lateral shifts. Preserve
 * every engaged clutch seat in world coordinates. No assumed fit. */
'use strict';
const C=require('./connections'),Parts=require('./parts'),Native=require('./cad-native-parts');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*1e6)/1e6||0,neg=v=>v.map(n=>-n||0),mir=v=>[v[0],v[1],-v[2]||0],key=p=>p.map(round).join('/'),poseKey=s=>key(s.center)+'|'+key(s.normal);
const stock=Parts.catalog.filter(p=>['plate','tile'].includes(p.kind)&&!p.roundFace&&!p.grilleFace&&Number.isInteger(p.length)&&Number.isInteger(p.width)&&Native.parts[p.id]);
function signature(p,mirror=false){const f=v=>mirror?mir(v):v,boxes=p.cells.map(c=>{const a=f(c.box.min),b=f(c.box.max);return a.map((x,i)=>round(Math.min(x,b[i]))).concat(a.map((x,i)=>round(Math.max(x,b[i])))).join('/');}).sort(),studs=p.studs.map(s=>key(f(s.center))+'|'+key(f(s.normal))).sort(),sockets=p.sockets.map(s=>key(f(s.center))+'|'+key(f(s.normal))).sort();return p.part+'|'+boxes.join(';')+'|'+studs.join(';')+'|'+sockets.join(';');}
// Re-centre a skin on exactly the same existing seat pattern. Unlike
// contained-oblong trimming, a stock replacement may gain foreground
// outside its original footprint; never grow its area or maximal
// unsupported nominal socket distance, and never move a root.
function variants(raw,mates){
 const p=C.place(raw),d=p.def;if(!stock.some(q=>q.id===p.part)||!Array.isArray(mates)||!mates.length||mates.some(m=>m.host!==raw.id||m.type!=='stud-clutch'||!m.stud||!m.socket||!Array.isArray(m.center)))return [];
 const engaged=mates.map(m=>p.sockets.find(s=>s.id===m.socket&&key(s.center)===key(m.center)));if(engaged.some(s=>!s)||new Set(engaged.map(s=>s.id)).size!==mates.length)return [];
 const dist=(a,b)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0),reach=q=>Math.max(...q.sockets.map(s=>Math.min(...engaged.map(x=>dist(s.center,x.center))))),oldReach=reach(p),oldCells=new Set(p.sockets.map(poseKey)),oldSignature=signature(p),lo=[0,1,2].map(i=>Math.min(...p.sockets.map(t=>t.center[i]))),hi=[0,1,2].map(i=>Math.max(...p.sockets.map(t=>t.center[i]))),rows=[],seen=new Set();
 const frames=[[p.axis,p.along],[neg(p.along),p.axis],[neg(p.axis),neg(p.along)],[p.along,neg(p.axis)]];
 for(const j of stock){if(j.kind!==d.kind||j.length*j.width>d.length*d.width)continue;for(const [axis,along] of frames){
   const guess={...raw,part:j.id,position:p.position.slice(),axis:axis.slice(),along:along.slice()},q0=C.place(guess);
   for(const anchor of q0.sockets){if(key(anchor.normal)!==key(engaged[0].normal))continue;
    const position=guess.position.map((v,i)=>round(v+engaged[0].center[i]-anchor.center[i])),next={...guess,position},q=C.place(next),by=new Map(q.sockets.map(s=>[poseKey(s),s]));
    const seats=engaged.map(old=>({old:old.id,next:by.get(poseKey(old))?.id,centre:old.center}));if(seats.some(s=>!s.next)||new Set(seats.map(s=>s.next)).size!==seats.length)continue;
    const addedCells=q.sockets.filter(s=>!oldCells.has(poseKey(s))).length;if(!addedCells||reach(q)>oldReach+1e-7||q.sockets.some(s=>s.center.some((v,i)=>v<lo[i]-2-1e-7||v>hi[i]+2+1e-7)))continue;
    const sig=signature(q);if(sig===oldSignature||seen.has(sig))continue;seen.add(sig);rows.push({raw:next,signature:sig,mirror:signature(q,true),seats,removedStudFootprint:d.length*d.width-j.length*j.width,shiftedFootprint:addedCells,oldRootReach:oldReach,newRootReach:reach(q)});
   }
 }}
 return rows.sort((a,b)=>b.shiftedFootprint-a.shiftedFootprint||b.removedStudFootprint-a.removedStudFootprint||a.signature.localeCompare(b.signature));
}
function paired(a,b,central=false){
 const x=variants(a.raw,a.contacts),y=central?x:variants(b.raw,b.contacts),by=new Map(y.map(v=>[v.signature,v])),out=[];
 for(const one of x){const two=by.get(one.mirror);if(!two||central&&one.signature!==two.signature)continue;
  const chosen=central?[one]:[one,two];out.push({ids:chosen.map(q=>q.raw.id),added:chosen.map(q=>q.raw),seats:chosen.flatMap(q=>q.seats),removedStudFootprint:chosen.reduce((n,q)=>n+q.removedStudFootprint,0),shiftedFootprint:chosen.reduce((n,q)=>n+q.shiftedFootprint,0),rootReach:chosen.map(q=>[q.oldRootReach,q.newRootReach])});
 }
 return out;
}
function remap(value,mapping){
 if(typeof value==='string')return mapping.get(value)??value;
 if(Array.isArray(value))return value.map(x=>remap(x,mapping));
 if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)return Object.fromEntries(Object.entries(value).map(([k,v])=>[mapping.get(k)??k,remap(v,mapping)]));return value;
}
function replace(layout,o){
 const removed=new Set(o.ids),before=C.validateAssembly(layout.placements),retained=layout.placements.filter(p=>!removed.has(p.id)),by=new Map(o.added.map(p=>[p.id,p])),placements=layout.placements.map(p=>by.get(p.id)??p),after=C.validateAssembly(placements),mapping=new Map(o.seats.map(s=>[s.old,s.next]));
 if(!before.ok||!after.ok||after.components.length!==1||!C.validateAssembly(retained).ok||by.size!==removed.size||o.seats.length!==mapping.size)return null;
 const old=before.mates.map(m=>JSON.stringify(remap(m,mapping))).sort(),now=after.mates.map(m=>JSON.stringify(m)).sort();if(!same(old,now)||!before.mates.every(m=>!removed.has(m.shaft)))return null;
 const result={...layout};for(const [k,value] of Object.entries(layout))if(!['placements','validation','bom','target','source','dimensions','mount','wheelProposal','featureCues'].includes(k))result[k]=remap(value,mapping);
 const record={ids:o.ids,original:layout.placements.filter(p=>removed.has(p.id)),replacement:o.added,seats:o.seats,unchangedMatingContactLocations:true,removedStudFootprint:o.removedStudFootprint,shiftedFootprint:o.shiftedFootprint,rootReach:o.rootReach};
 Object.assign(result,{placements,validation:after,bom:C.billOfMaterials(placements),researchRecenterLeaf:{records:[...(layout.researchRecenterLeaf?.records??[]),record],priorShellGroupMetadataDescribesOriginalProposal:true,physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false});
 return {candidate:result,retained,record};
}
module.exports=Object.freeze({stock,signature,variants,paired,replace});
