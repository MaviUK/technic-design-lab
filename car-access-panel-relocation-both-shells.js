/* Original native panel re-seating: derive a paired, blocked leaf module
 * from the exact provisional disassembly evidence and search new free
 * native round seats. No benchmark IDs, hidden reference views or fit claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicAccessPanelRelocation=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,H){
'use strict';
const E=1e-7,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),abs=a=>a.map(Math.abs),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=a=>Math.hypot(...a),eq=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<E),round=x=>Math.round(x*1e6)/1e6||0,hash=a=>H.hash(JSON.stringify(a)),key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),has=(v,m)=>v.mates.some(x=>key(x)===key(m)),axes=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]],raw=(id,part,position,axis,along,colour_key='unspecified')=>({id,part,position,axis,along,colour_key}),flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
function groups(parent,access,base){
 if(access?.placementHash!==hash(parent.placements)||access.report?.designHash!==access.placementHash||access.report.status!=='nominal-rigid-sequence-incomplete'||!access.report.stats.residualParts||!Array.isArray(access.report.blockedCore)||!['regionalBodywork','shellBodywork'].some(k=>Array.isArray(parent[k]?.panels)))return [];
 const blocked=new Set(access.report.blockedCore.flatMap(x=>x.partIds??[])),protectedIds=new Set([...base.map(p=>p.id),...Object.keys({...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance})]),by=new Map(parent.placements.map(p=>[p.id,p])),v=C.validateAssembly(parent.placements),g=new Map();
 if(!v.ok||!B.audit(parent.placements).complete)return [];
 for(const field of ['regionalBodywork','shellBodywork'])for(const row of parent[field]?.panels??[]){
  const panel=by.get(row.id),pins=row.pins?.map(id=>by.get(id));
  if(!panel||!Array.isArray(pins)||pins.length!==2||pins.some(p=>p?.part!=='2780')||row.part!==panel.part||parent[field].appearance?.[row.id]!=='body'||pins.some(p=>parent[field].appearance?.[p.id]!=='pin'))continue;
  const ids=[panel.id,...pins.map(p=>p.id)],set=new Set(ids);
  if(ids.some(id=>!blocked.has(id)||protectedIds.has(id)))continue;
  const incident=v.mates.filter(m=>set.has(m.host)||set.has(m.shaft));
  if(incident.length!==4||incident.some(m=>m.type!=='pin-joint'||!m.friction||!pins.some(p=>p.id===m.shaft))||pins.some(p=>incident.filter(m=>m.shaft===p.id&&m.host===panel.id).length!==1||incident.filter(m=>m.shaft===p.id&&!set.has(m.host)).length!==1))continue;
  const k=field+':'+row.group,a=g.get(k)??[];a.push({field,row,panel,pins,ids});g.set(k,a);
 }
 return [...g.values()].filter(a=>a.length===2&&a[0].panel.part===a[1].panel.part&&a[0].row.region===a[1].row.region&&a[0].panel.position[2]!==0&&eq(a[0].panel.position,[a[1].panel.position[0],a[1].panel.position[1],-a[1].panel.position[2]])&&same(abs(a[0].panel.axis),abs(a[1].panel.axis))&&same(abs(a[0].panel.along),abs(a[1].panel.along))).map(a=>a.sort((x,y)=>x.panel.position[2]-y.panel.position[2]));
}
function sideRows(kept,validation,old,index){
 const occupied=new Set(validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),id='access-panel-relocation-'+index,centre=old.position,sign=Math.sign(centre[2]),near=pos=>Math.abs(pos[0]-centre[0])<=7&&Math.abs(pos[1]-centre[1])<=6&&Math.abs(pos[2]-centre[2])<=7&&Math.sign(pos[2])===sign;
 const ports=kept.flatMap(p=>C.place(p).ports.filter(t=>t.type==='round'&&Math.abs(t.depth-1)<E&&near(t.center)&&!occupied.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center,axis:t.axis,depth:t.depth}))),by=new Map();
 const portKey=(centre,axis)=>JSON.stringify([centre.map(round),abs(axis)]);
 for(const p of ports){const k=portKey(p.center,p.axis),a=by.get(k)??[];a.push(p);by.set(k,a);}
 const poses=new Map(),sameFacing=axes.filter(a=>same(abs(a),abs(old.axis))),sameAlong=axes.filter(a=>same(abs(a),abs(old.along)));
 for(const axis of sameFacing)for(const along of sameAlong.filter(a=>dot(a,axis)===0)){
  const tpl=raw(id,old.part,[0,0,0],axis,along,old.colour_key),p=C.place(tpl);
  for(const hp of ports)for(const pp of p.ports.filter(t=>t.type==='round'&&t.depth===1&&same(abs(t.axis),abs(hp.axis))))for(const d of [-1,1]){
   const pos=hp.center.map((x,i)=>round(x+hp.axis[i]*d-pp.center[i]));
   if(Math.abs(pos[0]-centre[0])>5||Math.abs(pos[1]-centre[1])>3||Math.abs(pos[2]-centre[2])>3||Math.sign(pos[2])!==sign)continue;
   const sig=JSON.stringify([pos,axis,along]);if(!poses.has(sig))poses.set(sig,{...tpl,position:pos});
  }
 }
 const rows=[],seen=new Set();
 for(const panel of poses.values()){
  const p=C.place(panel),matches=[];
  for(const pp of p.ports.filter(t=>t.type==='round'&&t.depth===1))for(const d of [-1,1]){
   const v=pp.axis.map(x=>x*d),point=pp.center.map((x,i)=>round(x+v[i]));
   for(const hp of by.get(portKey(point,pp.axis))??[])matches.push({pp,hp,delta:v,point:pp.center.map((x,i)=>round((x+hp.center[i])/2))});
  }
  for(let i=0;i<matches.length;i++)for(let j=i+1;j<matches.length;j++){
   const a=matches[i],b=matches[j];
   // Both pins seat on the same side, separated transversely and supported
   // by two different retained pieces; avoid recreating the opposing trap.
   if(a.pp.index===b.pp.index||a.hp.host===b.hp.host||!eq(a.delta,b.delta)||norm(sub(a.point,b.point))<2-E||norm(sub(a.point,b.point))>7+E)continue;
   const pair=[a,b].sort((a,b)=>a.point[0]-b.point[0]||a.point[1]-b.point[1]||a.point[2]-b.point[2]||a.hp.host.localeCompare(b.hp.host)),pinAxis=abs(a.pp.axis),along=axes.find(x=>dot(x,pinAxis)===0),pins=pair.map((m,k)=>raw(id+'-pin-'+k,'2780',m.point,pinAxis,along)),expected=pair.flatMap((m,k)=>[{shaft:pins[k].id,host:m.hp.host,port:m.hp.port,type:'pin-joint',friction:true},{shaft:pins[k].id,host:id,port:m.pp.index,type:'pin-joint',friction:true}]),signature=JSON.stringify([panel,pins]);
   if(seen.has(signature))continue;seen.add(signature);
   const mirror=JSON.stringify([panel.position[0],panel.position[1],Math.abs(panel.position[2]),abs(panel.axis),abs(panel.along),pair.map(m=>[m.point[0],m.point[1],Math.abs(m.point[2])]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])]);
   rows.push({panel,pins,expected,signature,mirror,delta:norm(sub(panel.position,centre)),facing:same(panel.axis,old.axis)&&same(panel.along,old.along),separation:norm(sub(a.point,b.point))});
  }
 }
 return {ports:ports.length,poses:poses.size,rows};
}
function atlas(parent,access,base){
 const all=groups(parent,access,base),out=[];
 for(const group of all.slice(0,3)){
  const removed=group.flatMap(x=>x.ids),gone=new Set(removed),kept=parent.placements.filter(p=>!gone.has(p.id)),v=C.validateAssembly(kept),old=C.validateAssembly(parent.placements);
  if(!v.ok||v.components.length!==1||!old.mates.filter(m=>!gone.has(m.host)&&!gone.has(m.shaft)).every(m=>has(v,m)))continue;
  const sides=group.map((r,i)=>sideRows(kept,v,r.panel,i)),matching=new Map();
  for(const row of sides[1].rows){const a=matching.get(row.mirror)??[];a.push(row);matching.set(row.mirror,a);}
  const pairs=[];for(const a of sides[0].rows)for(const b of matching.get(a.mirror)??[]){
   const extra=[a.panel,...a.pins,b.panel,...b.pins],expected=a.expected.concat(b.expected);pairs.push({extra,expected,delta:a.delta+b.delta,facing:Number(a.facing)+Number(b.facing),separation:a.separation,mirror:a.mirror});
  }
  pairs.sort((a,b)=>b.facing-a.facing||a.delta-b.delta||b.separation-a.separation||a.mirror.localeCompare(b.mirror));
  out.push({field:group[0].field,group:group.map(x=>x.row),removed,kept,validation:v,stats:sides.map(x=>({ports:x.ports,poses:x.poses,rows:x.rows.length})),pairs});
 }
 return out;
}
return Object.freeze({groups,atlas,flags});
});
