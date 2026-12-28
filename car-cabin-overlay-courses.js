/* Research-only, two-layer cabin window candidates. Every outer plate must
 * have each socket seated to an explicit carrier stud, and every carrier
 * keeps the original multi-root native connection evidence. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Body=require('./car-scale-bodywork'),Skin=require('./car-exterior-skin');
const add=(p,q,k=1)=>p.map((x,i)=>Math.round((x+k*q[i])*1e6)/1e6||0),mul=(p,k)=>p.map(x=>x*k||0),key=p=>p.map(x=>Math.round(x*1e6)).join(','),same=(a,b)=>key(a)===key(b),mirror=p=>[p[0],p[1],-p[2]],socketKey=a=>a.map(key).sort().join(';'),specs=[['3023',2,1],['3021',3,2],['3020',4,2],['11212',3,3],['78329',5,1],['3666',6,1]],raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
function overlays(l,carrier,tag,{smoothTilesOnly=false}={}){
 const carried=carrier.added.filter(p=>carrier.skins.includes(p.id)),placed=carried.map(C.place),solid=Skin._solidIndex(l.placements.concat(carrier.added).flatMap(p=>C.place(p).cells)),choices=new Map(),seen=new Set();
 let serial=0;
 for(const [i,cp] of placed.entries()){
  const p0=carried[i],n=cp.studs[0]?.normal;if(!n||n[1]||cp.studs.length<3)continue;
  const studs=new Map(cp.studs.map(s=>[key(s.center),s])),pairs=[[p0.axis,p0.along],[p0.along,mul(p0.axis,-1)]];
  const checked=new Set();
  for(const [axis,along] of pairs)for(const origin of cp.studs)for(const [part,len,w] of (smoothTilesOnly?[['3069b',2,1]]:specs))for(let a=0;a<len;a++)for(let b=0;b<w;b++){
   if(len*w>=cp.studs.length)continue; // A smaller visible surface, not stacking for its own sake.
   const pos=add(add(add(origin.center,n,.4),along,-a),axis,-b),k=part+'|'+key(pos)+'|'+key(axis)+'|'+key(along);
   if(checked.has(k))continue;checked.add(k);
   const plate=raw(tag+'-'+serial+++'-window',part,pos,axis,along);let q;try{q=C.place(plate);}catch{continue;}
   if(!q.sockets.length||q.sockets.length<2||q.sockets.some(s=>!same(s.normal,n)))continue;
   const anchors=q.sockets.map(s=>studs.get(key(s.center)));if(anchors.some((v,i)=>!v||!same(v.center,q.sockets[i].center)))continue;
   if(q.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||Skin._solidHit(c,solid)))continue;
   if(!B.audit([plate]).complete)continue;
   const roots=anchors.map(t=>({type:'stud-clutch',shaft:cp.id,host:plate.id,stud:t.id})),coords=q.sockets.map(s=>s.center),ks=socketKey(coords),ms=socketKey(coords.map(mirror));
   choices.set(part+'|'+ks,{plate,p:q,roots,ks,ms,part,num:anchors.length});
  }
 }
 const groups=[];
 for(const a of choices.values()){
  const k=a.part+'|'+a.ks;if(seen.has(k))continue;const b=choices.get(a.part+'|'+a.ms);if(!b)continue;
  seen.add(k);seen.add(b.part+'|'+b.ks);
  const one=a.ks===b.ks;if(!one&&a.p.cells.some(x=>b.p.cells.some(y=>C.cellOverlap(x,y))))continue;
  const q=one?[a]:[a,b],ids=q.map(v=>v.plate.id);
  if(new Set(q.flatMap(v=>v.roots.map(r=>r.stud))).size!==q.reduce((n,v)=>n+v.roots.length,0))continue;
  groups.push({view:carrier.view,part:a.part,carrierPart:carrier.part,carrierPlateIds:carrier.skins,added:carrier.added.concat(q.map(v=>v.plate)),skins:ids,roots:carrier.roots.concat(q.flatMap(v=>v.roots)),rootCount:carrier.rootCount,overlayContacts:q.reduce((n,v)=>n+v.num,0),positions:q.map(v=>v.plate.position),carrierPositions:carrier.positions,span:q.reduce((n,v)=>n+v.num,0)});
 }
 return groups.sort((a,b)=>b.span-a.span||a.skins[0].localeCompare(b.skins[0]));
}
module.exports=Object.freeze({overlays});
