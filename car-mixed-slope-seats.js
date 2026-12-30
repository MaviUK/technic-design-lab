/* Original source body contour proposals with exact partial/mixed-level
 * native slope seats. A retained old stud, or one stock 1x1 plate riser,
 * supplies each credited attachment; no physical strength or fit claim. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicMixedSlopeSeats=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Body){'use strict';
const stock=[['3039',2,2,3],['3298',3,2,4],['3037',2,4,4],['15068',2,2,3],['11477',2,1,2]],protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],flags={physicalFitCertified:false,independentCADAccepted:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=v=>v.map(x=>Math.round(x*1e5)).join('/'),seatKey=(c,n)=>key(c)+'|'+key(n),mirror=v=>[v[0],v[1],-v[2]||0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1]||0,a[2]*b[0]-a[0]*b[2]||0,a[0]*b[1]-a[1]*b[0]||0],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),add=(a,b,k=1)=>a.map((x,i)=>Math.round((x+k*b[i])*1e6)/1e6||0),mk=(id,part,position,normal,along)=>({id,part,position,axis:cross(along,normal),along,colour_key:'unspecified'}),mateKey=m=>JSON.stringify(m);
function proposals(parent,tag,{limit=240}={}){
 if(!Number.isInteger(limit)||limit<1||limit>720)throw Error('Invalid mixed slope proposal budget');
 const old=C.validateAssembly(parent.placements);if(!old.ok||old.components.length!==1)throw Error('Connected incumbent required');
 const placed=parent.placements.map(C.place),used=new Set(old.mates.map(m=>m.stud).filter(Boolean)),appearance={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},protectedIds=new Set(parent.researchWindowInsert?.skinIds??[]),all=new Map(),free=new Map(),L=parent.dimensions.lengthStuds,g=parent.mount.groundPlaneStuds,solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),stats={freeSeats:0,origins:0,supported:0,mirrored:0,nominalFree:0,selected:0};
 const push=(m,k,q)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(q);},near=(c,n)=>{const [x,y,z]=c,s=parent.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return x>=-.5&&x<=L+.5&&y>=g+1&&n[1]>=0&&n[2]*z>=0&&s&&Number.isFinite(s.top)&&Number.isFinite(s.planWidth)&&!(n[1]===1&&y-g<s.top-3.8||n[2]&&Math.abs(z)<s.planWidth/2-2.8||n[0]&&Math.min(x,L-x)>4);};
 for(const p of placed)for(const t of p.studs){const k=seatKey(t.center,t.normal),q={owner:p.id,t};push(all,k,q);
  if(protectedIds.has(p.id)||protectedRoles.has(appearance[p.id])||!['plate','technic-brick','slope','stud-pin'].includes(p.def.kind)||used.has(t.id)||!near(t.center,t.normal))continue;
  push(free,k,q);
 }
 stats.freeSeats=free.size;const roots=[...free.values()].filter(a=>a.length===1&&all.get(seatKey(a[0].t.center,a[0].t.normal))?.length===1).map(a=>a[0]),out=[],visited=new Set(),seen=new Set(),prepared=new Map();
 const fits=p=>p.cells.every(c=>Body.reserveFits(parent,c.box)&&!Skin._solidHit(c,solid));
 const orient=(part,center,n,d)=>part+'|'+seatKey(center,n)+'|'+key(d);
 function inspect(spec,center,normal,along){
  const [part,n,w,min]=spec,k=orient(part,center,normal,along);if(prepared.has(k))return prepared.get(k);const set=q=>(prepared.set(k,q),q),axis=cross(along,normal),contacts=[];
  for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const cap=add(add(center,along,i),axis,j),qk=seatKey(cap,normal),direct=all.get(qk);if(!near(cap,normal))return set(null);
   if(direct){const a=free.get(qk);if(direct.length!==1||a?.length!==1||a[0].t.id!==direct[0].t.id)return set(null);contacts.push({...a[0],cap,i,j,steps:0});continue;}
   const below=add(cap,normal,-.4),bk=seatKey(below,normal),a=free.get(bk);if(a?.length!==1||all.get(bk)?.length!==1)continue;
   const p=C.place(mk('coupon-riser','3024',cap,normal,along));if(!fits(p)||p.sockets.length!==1||seatKey(p.sockets[0].center,p.sockets[0].normal)!==bk||p.studs.length!==1||seatKey(p.studs[0].center,p.studs[0].normal)!==qk)continue;
   contacts.push({...a[0],cap,i,j,steps:1});
  }
  const count=contacts.length,risers=contacts.filter(t=>t.steps).length,owners=new Set(contacts.map(t=>t.owner));if(count<min||risers>4||count===n*w&&risers===0||owners.size<2&&count<4||new Set(contacts.map(t=>t.t.id)).size!==count)return set(null);
  if(Math.min(...contacts.map(t=>t.i))!==0||Math.max(...contacts.map(t=>t.i))!==n-1||Math.min(...contacts.map(t=>t.j))!==0||Math.max(...contacts.map(t=>t.j))!==w-1)return set(null);
  const p=C.place(mk('coupon-slope',part,center,normal,along));if(!fits(p)||p.sockets.length!==n*w||contacts.some(t=>!p.sockets.some(s=>seatKey(s.center,s.normal)===seatKey(t.cap,normal))))return set(null);
  const rows=contacts.map(t=>({host:t.owner,stud:t.t.id,root:t.t.center,cap:t.cap,normal,steps:t.steps,i:t.i,j:t.j})),contactKey=rows.map(t=>key(t.cap)+'|'+t.steps).sort().join(';'),reflected=rows.map(t=>key(mirror(t.cap))+'|'+t.steps).sort().join(';');
  stats.supported++;return set({part,center,normal,along,rows,contactKey,reflected,count,risers,span:n*w});
 }
 function group(s,id){const added=[],roots=[],seats=[],slope=mk(id+'-slope',s.part,s.center,s.normal,s.along);
  for(const [i,t] of s.rows.entries()){
   let host=t.host,stud=t.stud;if(t.steps){const p=mk(id+'-riser-'+i,'3024',t.cap,s.normal,s.along),q=C.place(p);added.push(p);roots.push({type:'stud-clutch',shaft:host,host:p.id,stud});host=p.id;stud=q.studs[0].id;}
   roots.push({type:'stud-clutch',shaft:host,host:slope.id,stud});seats.push({...t,slopeId:slope.id,riserId:t.steps?host:null});
  }
  added.push(slope);return {added,roots,seats,slopeId:slope.id};
 }
 for(const r of roots){const normal=r.t.normal;for(const along of dirs.filter(d=>dot(d,normal)===0)){const axis=cross(along,normal);for(const spec of stock){const [part,n,w]=spec;
  for(let rise=0;rise<=1;rise++)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const center=add(add(add(r.t.center,normal,.4*rise),along,-i),axis,-j),k=orient(part,center,normal,along);if(visited.has(k))continue;visited.add(k);stats.origins++;
   const a=inspect(spec,center,normal,along);if(!a)continue;
   const mc=mirror(add(center,axis,w-1)),mn=mirror(normal),ma=mirror(along),mk2=orient(part,mc,mn,ma),b=inspect(spec,mc,mn,ma);if(!b||a.reflected!==b.contactKey)continue;
   const central=k===mk2;if(central&&(!same(normal,mn)||!same(along,ma)))continue;const canonical=[k,mk2].sort().join('||');if(seen.has(canonical))continue;seen.add(canonical);
   if(!central&&a.rows.some(x=>b.rows.some(y=>x.stud===y.stud)))continue;stats.mirrored++;
   const id=tag+'-'+out.length,q=group(a,id+'-a'),items=central?[q]:[q,group(b,id+'-b')],added=items.flatMap(x=>x.added),roots=items.flatMap(x=>x.roots),seats=items.flatMap(x=>x.seats),parts=added.map(C.place);
   if(added.length>10||parent.placements.length+added.length>C.LEGACY_GENERATION_MAX||!B.audit(added).complete||parts.some((p,i)=>parts.slice(i+1).some(h=>p.cells.some(c=>h.cells.some(t=>C.cellOverlap(c,t))))))continue;
   stats.nominalFree++;const p=a.center,s=parent.target.stations[Math.max(0,Math.min(L,Math.round(p[0])))],distance=normal[1]?Math.abs(p[1]-g-s.top):normal[2]?Math.abs(Math.abs(p[2])-s.planWidth/2):Math.min(p[0],L-p[0]);out.push({part,added,roots,seats,slopeIds:items.map(t=>t.slopeId),normal,central,weight:distance,region:Math.max(0,Math.min(3,Math.floor(4*p[0]/L))),axis:normal.findIndex(x=>x!==0),supported:(central?1:2)*a.count,footprint:(central?1:2)*a.span,risers:(central?1:2)*a.risers,...flags});
  }
 }}}
 const bins=new Map();for(const q of out.sort((a,b)=>a.weight-b.weight||a.risers-b.risers||b.supported-a.supported||a.added[0].id.localeCompare(b.added[0].id))){const k=[q.part,q.region,q.axis].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(q);}
 const chosen=[];for(const [part] of stock){const rows=[...bins.entries()].filter(([k])=>k.startsWith(part+'/')).sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v);for(let i=0,count=0;count<limit&&rows.some(r=>r.length>i);i++)for(const row of rows)if(row[i]&&count<limit){chosen.push(row[i]);count++;}}
 stats.selected=chosen.length;return {groups:chosen,stats};
}
function merge(parent,o,pass){
 const old=C.validateAssembly(parent.placements),placements=parent.placements.concat(o.added),v=C.validateAssembly(placements),m=new Set(v.mates.map(mateKey)),ids=new Set(o.added.map(p=>p.id)),actual=v.mates.filter(q=>ids.has(q.host)||ids.has(q.shaft)),model=stock.find(q=>q[0]===o.part);
 if(!model||!old.ok||!v.ok||v.components.length!==1||ids.size!==o.added.length||old.mates.some(q=>!m.has(mateKey(q)))||actual.length!==o.roots.length||new Set(o.roots.map(mateKey)).size!==o.roots.length||o.roots.some(r=>!actual.some(q=>Object.entries(r).every(([k,v])=>q[k]===v))))return null;
 if(o.slopeIds.some(id=>{const rows=o.seats.filter(t=>t.slopeId===id);return rows.length<model[3]||rows.length>model[1]*model[2]||rows.some(t=>!parent.placements.some(p=>p.id===t.host));}))return null;
 const e=parent.exteriorSkin??{},partIds=[...(e.partIds??[]),...ids],record={mode:'partial-or-mixed-level-native-slope-seats',part:o.part,pass,partIds:[...ids],slopeIds:o.slopeIds,roots:o.roots,seats:o.seats,supported:o.supported,footprint:o.footprint,risers:o.risers,...flags},appearance={...e.appearance,...Object.fromEntries(o.slopeIds.map(id=>[id,'body']))};
 return {...parent,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...e,partIds,groups:[...(e.groups??[]),record],appearance,addedParts:partIds.length},researchMixedSlopeSeats:{groups:[...(parent.researchMixedSlopeSeats?.groups??[]),record],...flags},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({stock,proposals,merge});
});
