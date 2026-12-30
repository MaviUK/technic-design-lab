'use strict';
/* Research: extract blocked retained beams from the exact provisional access
 * report and search native two-seat carriers on independent retained chassis
 * hosts. No vehicle/profile labels, fixture coordinates, or hidden views. */
const C=require('./connections'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),Body=require('./car-scale-bodywork'),Skin=require('./car-exterior-skin');
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,r=a=>a.map(round),abs=a=>a.map(Math.abs),add=(a,b,s=1)=>a.map((x,i)=>round(x+s*b[i])),mir=a=>[a[0],a[1],-a[2]||0],key=JSON.stringify,bore=(c,axis)=>key([r(c),abs(axis)]),roundPort=p=>p.type==='round'&&p.depth===1,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),same=(a,b)=>key(a)===key(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),ortho=a=>dirs.find(d=>dot(d,a)===0),flags={physicalFitCertified:false,releaseEligible:false};
const stock=['32140','32526','32348','32009','32271','6629','71708','6536','43857','32523','32316','32524','40490','32525','64179'].filter(x=>Native.parts[x]);
const mkSig=(carrier,root,target,reflect=false)=>{const t=reflect?mir:x=>x;return key([carrier.def.id,carrier.cells.map(c=>{const a=t(c.box.min),b=t(c.box.max);return key([a.map((v,i)=>round(Math.min(v,b[i]))),a.map((v,i)=>round(Math.max(v,b[i])))]);}).sort(),carrier.ports.filter(roundPort).map(p=>key([t(p.center),abs(t(p.axis))])).sort(),t(root.center),t(target.center)]);};
function targets(layout,report,chassis){
 const residual=new Set(report.blockedCore.flatMap(g=>g.partIds)),v=C.validateAssembly(layout.placements),by=new Map(layout.placements.map(p=>[p.id,p])),root=new Set(chassis);
 if(!v.ok||!residual.size||root.size===0)return [];
 return layout.placements.filter(p=>residual.has(p.id)&&!root.has(p.id)&&C.place(p).def.kind==='beam').flatMap(p=>{
  const m=v.mates.filter(m=>m.host===p.id&&residual.has(m.shaft)),pins=[...new Set(m.map(x=>x.shaft))];
  if(m.length!==2||pins.length!==2||m.some(q=>q.type!=='pin-joint')||pins.some(id=>!residual.has(id)||by.get(id)?.part!=='2780'||v.mates.filter(q=>q.shaft===id).length!==2))return [];
  const owner=['endBodywork','fascia'].find(k=>layout[k]?.partIds?.includes(p.id)&&pins.every(id=>layout[k].partIds.includes(id)));
  return owner?[{id:p.id,removed:pins,owner}]:[];
 });
}
function createTemplates(){const out=[];for(const part of stock)for(const axis of dirs)for(const along of dirs){if(dot(axis,along)!==0)continue;try{const p=raw('template',part,[0,0,0],axis,along),q=C.place(p);for(const port of q.ports.filter(roundPort))out.push({p,q,port});}catch{}}return out;}
function atlas(layout,report,chassis,{maxDistance=8,limit=2000,tag='rooted-core'}={}){
 const ts=targets(layout,report,chassis),v=C.validateAssembly(layout.placements),rootIds=new Set(chassis),templates=createTemplates(),stats=[],plans=[];
 for(const t of ts){
  const removed=new Set(t.removed),kept=layout.placements.filter(p=>!removed.has(p.id)),placed=kept.map(C.place),old=v.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)),used=new Set(old.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),all=new Map(),target=placed.find(p=>p.id===t.id),solid=Skin._solidIndex(placed.filter(p=>!p.rod).flatMap(p=>p.cells)),row={target:t.id,owner:t.owner,rootPorts:0,targetPorts:0,poses:0,seatMatches:0,nominalFree:0,paired:0,validated:0},paths=new Map();
  for(const p of placed)for(const q of p.ports.filter(roundPort)){const k=bore(q.center,q.axis),a=all.get(k)||[];a.push(q);all.set(k,a);}
  const free=[...all.values()].filter(a=>a.length===1&&!used.has(a[0].id)).map(a=>a[0]),root=free.filter(p=>rootIds.has(p.owner)&&target.ports.some(u=>dist(u.center,p.center)<=maxDistance)),end=free.filter(p=>p.owner===t.id);
  row.rootPorts=root.length;row.targetPorts=end.length;const need=new Map();
  for(const p of end)for(const n of dirs.filter(n=>Math.abs(dot(n,p.axis))===1)){const k=bore(add(p.center,n),p.axis),list=need.get(k)||[];list.push({p,n});need.set(k,list);}
  let serial=0;
  for(const a of root)for(const n of dirs.filter(n=>Math.abs(dot(n,a.axis))===1))for(const tem of templates.filter(q=>Math.abs(dot(q.port.axis,a.axis))===1)){
   const position=add(add(a.center,n),tem.port.center,-1),poses=tem.q.ports.filter(roundPort).map(q=>({q,center:add(position,q.center)})),matches=poses.flatMap(q=>(need.get(bore(q.center,q.q.axis))||[]).map(b=>({...b,center:q.center}))).filter(b=>!same(b.center,add(a.center,n)));
   if(!matches.length)continue;row.poses++;row.seatMatches+=matches.length;
   const p=raw('lower-crossbeam-anchor-'+tag+'-'+t.id+'-'+serial++,tem.p.part,position,tem.p.axis,tem.p.along),q=C.place(p);
   if(q.cells.some(c=>Skin._solidHit(c,solid)||!Body.reserveFits(layout,c.box)))continue;row.nominalFree++;
   for(const b of matches){const sig=mkSig(q,a,b.p);if(paths.has(sig))continue;const rp=raw(p.id+'-root-pin','2780',add(a.center,n,.5),n,ortho(n)),tp=raw(p.id+'-beam-pin','2780',add(b.p.center,b.n,.5),b.n,ortho(b.n)),parts=[p,rp,tp];if(!B.audit(parts).complete)continue;paths.set(sig,{sig,mirror:mkSig(q,a,b.p,true),root:a,target:b.p,parts,cells:q.cells,distance:dist(a.center,b.p.center)});}
  }
  const pairs=[],seen=new Set();
  for(const p of paths.values()){const q=paths.get(p.mirror);if(!q||p.sig===q.sig||seen.has(p.sig)||p.root.owner===q.root.owner||p.root.id===q.root.id||p.target.id===q.target.id||p.cells.some(x=>q.cells.some(y=>C.cellOverlap(x,y))))continue;seen.add(p.sig);seen.add(q.sig);pairs.push({parts:p.parts.concat(q.parts),target:t,rootHosts:[p.root.owner,q.root.owner],rootPorts:[p.root.id,q.root.id],beamPorts:[p.target.id,q.target.id],distance:p.distance+q.distance});}
  row.paired=pairs.length;const fam=new Map();
  for(const p of pairs.sort((a,b)=>a.distance-b.distance||key(a.parts.map(p=>p.part)).localeCompare(key(b.parts.map(p=>p.part))))){const k=key(p.rootHosts.slice().sort()),a=fam.get(k)||[];a.push(p);fam.set(k,a);}
  const order=[];for(let i=0;order.length<limit;i++){let found=false;for(const list of fam.values())if(list[i]&&order.length<limit){order.push(list[i]);found=true;}if(!found)break;}
  for(const p of order){const raw=kept.concat(p.parts),check=C.validateAssembly(raw),pins=p.parts.filter(x=>x.part==='2780');if(!check.ok||check.components.length!==1||!old.every(m=>check.mates.some(n=>same(m,n)))||check.mates.length!==old.length+pins.length*2||pins.some(q=>check.mates.filter(m=>m.shaft===q.id&&m.type==='pin-joint').length!==2)||!B.verifyRoundTrip(raw).unchanged)continue;row.validated++;plans.push(p);}
  stats.push(row);
 }
 return {targets:ts,plans,stats,...flags};
}
function merge(layout,plans){
 const rem=new Set(plans.flatMap(p=>p.target.removed)),added=plans.flatMap(p=>p.parts),placements=layout.placements.filter(p=>!rem.has(p.id)).concat(added),before=C.validateAssembly(layout.placements),validation=C.validateAssembly(placements),old=before.mates.filter(m=>!rem.has(m.host)&&!rem.has(m.shaft));
 if(!before.ok||!validation.ok||validation.components.length!==1||!old.every(m=>validation.mates.some(n=>same(m,n)))||validation.mates.length!==old.length+added.filter(p=>p.part==='2780').length*2||!B.verifyRoundTrip(placements).unchanged)return null;
 const out={...layout,placements,validation,bom:C.billOfMaterials(placements),genericCoreRootRepair:{removed:[...rem],added:added.map(p=>p.id),targets:plans.map(p=>p.target.id),...flags},...flags};
 for(const p of plans){const key=p.target.owner,o=out[key],removed=new Set(p.target.removed),partIds=o.partIds.filter(id=>!removed.has(id)).concat(p.parts.map(q=>q.id)),appearance={...o.appearance};for(const id of removed)delete appearance[id];for(const q of p.parts)appearance[q.id]=q.part==='2780'?'pin':'support';const delta=p.parts.length-removed.size;
  if(key==='fascia'){const groups=o.groups.map(g=>g.visibleIds.includes(p.target.id)?{...g,partIds:g.partIds.filter(id=>!removed.has(id)).concat(p.parts.map(q=>q.id))}:g);out[key]={...o,partIds,appearance,groups,addedParts:partIds.length,netAddedParts:o.netAddedParts+delta};}
  else{const t=layout.placements.find(x=>x.id===p.target.id),side=t.position[0]<layout.dimensions.lengthStuds/2?'front':'rear';out[key]={...o,partIds,appearance,addedParts:partIds.length,roles:o.roles.map(q=>q.role===side?{...q,addedParts:q.addedParts+delta}:q)};}
 }
 return out;
}
module.exports=Object.freeze({targets,atlas,merge});
