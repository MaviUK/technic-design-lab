/* Research: body-coloured end-facing edge cap on the SAME native carrier that
 * supports the vertical window tile. Keeps side surface appearance separate
 * from false end-facing window pixels. Every cap uses all of its exact
 * sockets (one-stud cosmetic tile permitted only on a multi-root carrier); no masking, projection trick, role threshold change or fit claim. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Body=require('./car-scale-bodywork'),Skin=require('./car-exterior-skin');
const key=p=>p.map(x=>Math.round(x*1e6)).join(','),same=(a,b)=>key(a)===key(b),mirror=p=>[p[0],p[1],-p[2]],add=(a,b,k=1)=>a.map((v,i)=>Math.round((v+b[i]*k)*1e6)/1e6||0),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
function caps(l,o,tag){
 if(o.view!=='side'||o.rootCount<4||o.skins.length!==2||!Array.isArray(o.carrierPlateIds))return [];
 const all=l.placements.concat(o.added),placed=all.map(C.place),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),windows=o.skins.map(id=>o.added.find(p=>p.id===id)),carrier=o.carrierPlateIds.map(id=>C.place(o.added.find(p=>p.id===id))),occupied=new Set(o.roots.filter(r=>r.type==='stud-clutch').map(r=>r.stud)),front=l.source.frontEnd==='right'?1:-1,rows=[];
 if(windows.some(p=>!p)||carrier.some(p=>!p))return [];
 for(const [i,w] of windows.entries()){
  const target=C.place(w),normal=target.sockets[0]?.normal;if(!normal||Math.abs(normal[2])!==1||Math.abs(w.along[0])!==1||w.part!=='3069b'||target.sockets.length!==2)return [];
  const carriers=carrier.filter(p=>target.sockets.every(s=>p.studs.some(t=>same(t.center,s.center)&&same(t.normal,s.normal))));
  if(carriers.length!==1)return [];const c=carriers[0],studs=new Map(c.studs.filter(s=>!occupied.has(s.id)).map(s=>[key(s.center),s])),edge=Math.max(...target.sockets.map(s=>front*s.center[0])),y=target.sockets[0].center[1],z=target.sockets[0].center[2],q=[];
  for(const t of studs.values())for(const part of ['3069b','3070b']){
   // At least one adjacent, noseward edge and two continuous supporting studs.
   if(t.center[1]!==y||Math.abs(t.center[2]-z)>1e-7)continue;
   const pos=add(t.center,normal,.4),p={id:tag+'-cap-'+i+'-'+q.length,part,position:pos,axis:w.axis,along:w.along,colour_key:'unspecified'},n=C.place(p),ss=n.sockets.map(s=>studs.get(key(s.center)));
   if(ss.length!==(part==='3069b'?2:1)||ss.some(s=>!s)||n.sockets.some(s=>!same(s.normal,normal))||Math.min(...n.sockets.map(s=>front*s.center[0]))!==edge+1)continue;
   if(n.cells.some(x=>!Body.boxFits(l,x.box,true)||!Body.reserveFits(l,x.box)||Skin._solidHit(x,solid)))continue;
   q.push({p,n,roots:ss.map(t=>({type:'stud-clutch',shaft:c.id,host:p.id,stud:t.id})),centres:n.sockets.map(s=>s.center).map(key).sort()});
  }
  rows.push(q);
 }
 const out=[];
 for(const a of rows[0])for(const b of rows[1]){
  if(a.p.part!==b.p.part||a.n.sockets.map(s=>key(mirror(s.center))).sort().join(';')!==b.centres.join(';')||a.n.cells.some(x=>b.n.cells.some(y=>C.cellOverlap(x,y)))||!B.audit([a.p,b.p]).complete)continue;
  const caps=[a.p,b.p];out.push({...o,added:o.added.concat(caps),roots:o.roots.concat(a.roots,b.roots),capIds:caps.map(p=>p.id),capPositions:caps.map(p=>p.position),capContacts:a.roots.length+b.roots.length,capPart:a.p.part,cosmeticOnly:true,mode:'fully-seated-body-edge-caps'});
 }
 return out;
}
module.exports=Object.freeze({caps});
