/* Research: use two exact unoccupied existing stud contacts for a native
 * 1x2 detail tile. No new unsupported carrier, no offset or pose fitting. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Body=require('./car-scale-bodywork'),Skin=require('./car-exterior-skin');
const key=p=>p.map(n=>Math.round(n*1e6)).join(','),add=(a,b,k=1)=>a.map((v,i)=>Math.round((v+k*b[i])*1e6)/1e6||0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]].map(v=>v||0),mirror=v=>[v[0],v[1],-v[2]||0],contactKey=(c,n)=>key(c)+'|'+key(n),pairKey=roots=>roots.map(r=>contactKey(r.centre,r.normal)).sort().join(';');
function proposals(l,tag){
 const v=C.validateAssembly(l.placements);if(!v.ok)throw Error('Valid assembled seed required.');
 const occupied=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),parts=l.placements.map(C.place),solid=Skin._solidIndex(parts.flatMap(p=>p.cells)),studs=new Map(),ambiguous=new Set();
 for(const p of parts)for(const t of p.studs){if(t.normal[1]||occupied.has(t.id))continue;const k=contactKey(t.center,t.normal);if(studs.has(k)){ambiguous.add(k);continue;}studs.set(k,{...t,owner:p.id});}
 for(const k of ambiguous)studs.delete(k);
 const choices=new Map();let serial=0;
 for(const a of studs.values()){
  const n=a.normal,along=n[2]?[1,0,0]:[0,0,1],b=studs.get(contactKey(add(a.center,along),n));if(!b||a.id===b.id)continue;
  const axis=cross(along,n),pos=add(a.center,n,.4),p={id:tag+'-'+serial++,part:'3069b',position:pos,axis,along,colour_key:'unspecified'},q=C.place(p);
  if(q.sockets.length!==2||q.sockets.some(s=>key(s.normal)!==key(n)))continue;
  const anchors=q.sockets.map(s=>studs.get(contactKey(s.center,s.normal)));if(anchors.some(x=>!x)||new Set(anchors.map(x=>x.id)).size!==2||anchors.some(t=>t.id!==a.id&&t.id!==b.id))continue;
  if(q.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||Skin._solidHit(c,solid))||!B.audit([p]).complete)continue;
  const roots=anchors.map((t,i)=>({type:'stud-clutch',shaft:t.owner,host:p.id,stud:t.id,socket:q.sockets[i].id,centre:t.center,normal:t.normal})),k=pairKey(roots);
  choices.set(k,{p,q,roots,k,mirrorKey:pairKey(roots.map(r=>({...r,centre:mirror(r.centre),normal:mirror(r.normal)})))});
 }
 const seen=new Set(),groups=[];
 for(const a of choices.values()){
  if(seen.has(a.k))continue;const b=choices.get(a.mirrorKey);if(!b)continue;seen.add(a.k);seen.add(b.k);
  const items=a.k===b.k?[a]:[a,b];if(items.length===2&&a.q.cells.some(x=>b.q.cells.some(y=>C.cellOverlap(x,y))))continue;
  const added=items.map(x=>x.p),roots=items.flatMap(x=>x.roots);if(new Set(roots.map(r=>r.stud)).size!==roots.length)continue;
  groups.push({added,roots,positions:added.map(p=>p.position),skins:added.map(p=>p.id),paired:items.length===2});
 }
 return groups;
}
function preview(l,o){
 const old=l.exteriorSkin??{},appearance={...old.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds=[...(old.partIds??[]),...o.skins],roots=o.roots.map(({centre,normal,...r})=>r);
 return {...l,placements:l.placements.concat(o.added),exteriorSkin:{...old,appearance,partIds,addedParts:partIds.length,groups:[...(old.groups??[]),{mode:'direct-existing-stud-detail-tile',partIds:o.skins,skinIds:o.skins,roots}]}};
}
function merge(l,o){
 const n=preview(l,o),old=C.validateAssembly(l.placements),v=C.validateAssembly(n.placements);if(!v.ok||!old.ok)return null;
 const keys=new Set(v.mates.map(m=>JSON.stringify(m)));if(old.mates.some(m=>!keys.has(JSON.stringify(m))))return null;
 if(o.roots.some(r=>!v.mates.some(m=>m.type===r.type&&m.shaft===r.shaft&&m.host===r.host&&m.stud===r.stud&&m.socket===r.socket&&key(m.center)===key(r.centre))))return null;
 if(o.skins.some(id=>v.mates.filter(m=>m.type==='stud-clutch'&&m.host===id).length!==2))return null;
 return {...n,validation:v,bom:C.billOfMaterials(n.placements)};
}
module.exports=Object.freeze({proposals,preview,merge});
