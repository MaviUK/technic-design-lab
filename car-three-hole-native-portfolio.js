/* Actual three-bore stock curved panels, using any exact two full-depth pin seats.
 * Optional carriers are themselves supported by two retained bore roots.
 * All additions are symmetric as a package; no physical fit certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','parts','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicThreeHoleNativePortfolio=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Skin,Body){'use strict';
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,n)=>a.map(x=>x*n||0),sub=(a,b)=>add(a,mul(b,-1)),mir=a=>[a[0],a[1],-a[2]||0],key=a=>a.map(x=>Math.round(x*1e6)).join('/'),axisKey=a=>a.findIndex(x=>Math.abs(x)===1),seatKey=(a,n)=>key(a)+'|'+axisKey(n),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),stock=['2438','2442','61070','61071'],beams=[[3,'32523'],[5,'32316'],[7,'32524'],[9,'40490']],flags={physicalFitCertified:false,independentCADAccepted:false},protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),shapeKey=p=>p.part+'|'+key(p.position)+'|'+key(p.axis)+'|'+key(p.along),cellKey=c=>key(c.box.min)+'|'+key(c.box.max);
function reflect(p){const def=P.byId[p.part];return raw(p.id,def.cadHandedMate||p.part,mir(p.position),def.cadHandedMate?mul(mir(p.axis),-1):mir(p.axis),def.cadHandedMate?mir(p.along):mul(mir(p.along),-1));}
function pin(id,a,b,axis){return raw(id,'2780',mul(add(a,b),.5),axis,dirs.find(d=>dot(d,axis)===0));}
const mat=(p,h)=>({type:'pin-joint',shaft:p.id,host:h.owner,port:h.index}),isOldHost=h=>['beam','frame','connector','technic-brick'].includes(h.def.kind);
function proposals(layout,tag,{limit=320,carrierLimit=360,carriers=true,focus=null}={}){
 if(!Number.isInteger(limit)||limit<1||limit>900||!Number.isInteger(carrierLimit)||carrierLimit<1||carrierLimit>600)throw Error('Invalid compact-panel search budget.');
 if(focus&&(typeof focus.points!=='function'||typeof focus.boxes!=='function'||!Number.isInteger(focus.total)||focus.total<1))throw Error('Invalid measured proposal focus.');
 const old=C.validateAssembly(layout.placements);if(!old.ok||old.components.length!==1)throw Error('Connected incumbent required.');
 const placed=layout.placements.map(C.place),by=new Map(placed.map(p=>[p.id,p])),used=new Set(old.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,neighbors=new Map(placed.map(p=>[p.id,new Set()])),stats={originalBores:0,carrierTrials:0,carriers:0,choices:0,shapeTrials:0,dualSeat:0,nominalFree:0,mirroredGroups:0,groups:0,byPart:{}};
 for(const m of old.mates){neighbors.get(m.host).add(m.shaft);neighbors.get(m.shaft).add(m.host);}
 const envelope=box=>{const [lo,hi]=[box.min[0],box.max[0]];return lo>=-.5&&hi<=L+.5&&box.min[1]>=g+.5&&[lo,(lo+hi)/2,hi].every(x=>{const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return s&&box.max[1]<=g+s.top+.5&&box.min[1]>=g+s.bottom-.5&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<=s.planWidth/2+.5;});};
 // Retain existing bore enumeration and deterministic serial allocation; reject only impossible new ordinary stock positions.
 const fits=p=>p.position.every(v=>Number.isSafeInteger(v*2))&&C.place(p).cells.every(c=>Body.reserveFits(layout,c.box)&&envelope(c.box)&&!Skin._solidHit(c,solid));
 const uniqueRoots=new Map(),original=new Map(),choice=new Map(),push=(map,k,v)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(v);};
 for(const h of placed)for(const p of h.ports)if(p.type==='round'&&p.depth===1)push(uniqueRoots,seatKey(p.center,p.axis),p);
 for(const [k,list] of uniqueRoots){if(list.length!==1)continue;const p=list[0],h=by.get(p.owner);if(!isOldHost(h)||protectedIds.has(h.id)||protectedRoles.has(appearance[h.id])||used.has(p.id)||p.center[1]<g+1)continue;const choiceRow={port:p,carrier:null,original:[p]};original.set(k,choiceRow);push(choice,k,choiceRow);stats.originalBores++;}
 const independent=(a,b)=>a.owner!==b.owner||neighbors.get(a.owner)?.size>=2;
 const trialCarriers=new Map();let serial=0;
 if(carriers){
  for(const {port:a} of original.values())for(const normal of dirs.filter(d=>Math.abs(dot(d,a.axis))===1))for(const along of dirs.filter(d=>dot(d,normal)===0&&d.some(n=>n===1)))for(const [n,part] of beams){
   for(let offset=0;offset<=Math.min(2,n-3);offset++){const origin=add(add(a.center,normal),mul(along,-offset)),keyBar=part+'|'+key(origin)+'|'+key(normal)+'|'+key(along);if(trialCarriers.has(keyBar))continue;
    const all=[];for(let k=0;k<n;k++){const b=original.get(seatKey(add(sub(origin,normal),mul(along,k)),normal))?.port;if(b)all.push({k,b});}
    if(all.length<2)continue;const u=all[0],v=all.at(-1);if(v.k-u.k<2||u.k>2||n-1-v.k>2||!independent(u.b,v.b))continue;stats.carrierTrials++;
    const bar=raw(tag+'-carrier-'+serial++,part,origin,normal,along);if(!fits(bar))continue;
    const ports=C.place(bar).ports,rootRows=[u,v],pins=rootRows.map((r,i)=>pin(bar.id+'-root-'+i,r.b.center,ports[r.k].center,normal)),roots=rootRows.flatMap((r,i)=>[mat(pins[i],r.b),mat(pins[i],ports[r.k])]),free=ports.filter((p,i)=>!rootRows.some(r=>r.k===i));
    if(!free.length)continue;trialCarriers.set(keyBar,{bar,pins,roots,original:rootRows.map(r=>r.b),free,normal});
   }
  }
 }
 // Deterministic stratification by part, axis and lengthwise region. Restrict
 // carrier variants without preferring a known vehicle or camera.
 const buckets=new Map();for(const a of trialCarriers.values()){const k=a.bar.part+'|'+axisKey(a.bar.axis)+'|'+Math.floor(a.bar.position[0]/Math.max(1,L/4));push(buckets,k,a);}
 const lists=[...buckets.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v.sort((a,b)=>a.bar.id.localeCompare(b.bar.id,undefined,{numeric:true})));let count=0;
 const retainCarrier=carrier=>{count++;for(const p of carrier.free)push(choice,seatKey(p.center,p.axis),{port:p,carrier,original:carrier.original});};
 if(focus){
   const priority=[...trialCarriers.values()].map((carrier,i)=>({carrier,i,d:focus.points(carrier.free.map(p=>p.center))}));
   priority.sort((a,b)=>a.d-b.d||a.i-b.i);
   for(const {carrier} of priority.slice(0,carrierLimit))retainCarrier(carrier);
 }else for(let i=0;count<carrierLimit&&lists.some(l=>l.length>i);i++)for(const list of lists){if(count>=carrierLimit||!list[i])continue;retainCarrier(list[i]);}
 stats.carriers=count;stats.choices=[...choice.values()].reduce((n,a)=>n+a.length,0);
 const all=new Map(),shapes=new Map();
 function compatible(a,b){return !a.some(c=>b.some(d=>C.cellOverlap(c,d)));}
 for(const part of stock){const def=P.byId[part];if(!def?.cadSkin||def.ports?.length!==3||def.ports.some(p=>p.type!=='round'||p.depth!==1||!same(p.axis,[0,0,1])))throw Error('No exact three-bore native stock definition '+part);stats.byPart[part]=0;
  for(const axis of dirs)for(const along of dirs.filter(d=>dot(d,axis)===0)){const across=cross(axis,along),vec=v=>add(add(mul(along,v[0]),mul(across,v[1])),mul(axis,v[2]));
  for(const pair of [[0,1],[0,2],[1,2]]){const [aIndex,bIndex]=pair,v0=vec(def.ports[aIndex].center),v1=vec(def.ports[bIndex].center);
   for(const rows of choice.values()){const p=rows[0].port;if(axisKey(p.axis)!==axisKey(axis))continue;
    for(const normal of [axis,mul(axis,-1)]){const origin=sub(add(p.center,normal),v0),id=tag+'-panel-'+serial++,panel=raw(id,part,origin,axis,along),k=shapeKey(panel);const trialKey=k+'|'+key(normal)+'|'+pair.join('/');if(shapes.has(trialKey))continue;shapes.set(trialKey,true);stats.shapeTrials++;
     const ports2=[add(origin,v0),add(origin,v1)],secondCenter=ports2[1],options=[...[-1,1].flatMap(n=>choice.get(seatKey(add(secondCenter,mul(axis,n)),axis))??[])];if(!options.length)continue;
     stats.dualSeat++;if(!origin.every(v=>Number.isSafeInteger(v*2))||!fits(panel))continue;const ps=C.place(panel).ports,panelCells=C.place(panel).cells,variants=[];
     for(const a of rows.slice(0,8))for(const b of options.slice(0,16)){
      if(a.port.id===b.port.id||a.carrier&&dot(normal,a.carrier.normal)!==1||b.carrier&&dot(sub(secondCenter,b.port.center),b.carrier.normal)!==1)continue;
      if(!a.original.some(u=>b.original.some(v=>u.id!==v.id&&independent(u,v))))continue;
      const cs=[...new Map([a.carrier,b.carrier].filter(Boolean).map(c=>[c.bar.id,c])).values()],rr=[...new Map(a.original.concat(b.original).map(q=>[q.id,q])).values()];
      if(cs.length===2&&(!compatible(C.place(cs[0].bar).cells,C.place(cs[1].bar).cells)||cs[0].original.some(q=>cs[1].original.some(r=>r.id===q.id))))continue;
      if(cs.some(c=>!compatible(panelCells,C.place(c.bar).cells)))continue;
      if([a,b].some(q=>!q.carrier&&cs.some(c=>c.original.some(r=>r.id===q.port.id))))continue;
      const pins=[pin(id+'-a',a.port.center,ps[aIndex].center,axis),pin(id+'-b',b.port.center,ps[bIndex].center,axis)],mates=[mat(pins[0],a.port),mat(pins[0],ps[aIndex]),mat(pins[1],b.port),mat(pins[1],ps[bIndex])],added=cs.flatMap(c=>c.pins.concat(c.bar)).concat(pins,panel),roots=cs.flatMap(c=>c.roots).concat(mates);
      if(!B.audit(added).complete)continue;variants.push({panel,added,roots,skinIds:[id],carrierIds:cs.map(c=>c.bar.id),originalHosts:[...new Set(rr.map(q=>q.owner))].sort(),rootIds:rr.map(q=>q.id).sort(),seats:pair.map(index=>ps[index]).map(t=>({panel:id,index:t.index,center:t.center})),cells:cs.flatMap(c=>C.place(c.bar).cells).concat(panelCells)});
     }
     if(variants.length){variants.sort((a,b)=>a.added.length-b.added.length||a.rootIds.join().localeCompare(b.rootIds.join()));const combined=(all.get(k)??[]).concat(variants).sort((a,b)=>a.added.length-b.added.length||a.rootIds.join().localeCompare(b.rootIds.join())),counts=new Map();all.set(k,combined.filter(v=>{const key=v.seats.map(x=>x.index).join('/'),n=counts.get(key)??0;counts.set(key,n+1);return n<8;}));stats.nominalFree+=variants.length;stats.byPart[part]+=variants.length;}
    }
   }
  }
  }
 }
 const groups=[],done=new Set(),mirrorCellKey=c=>key([c.box.min[0],c.box.min[1],-c.box.max[2]])+'|'+key([c.box.max[0],c.box.max[1],-c.box.min[2]]);
 for(const [k,vs] of all){for(const t of vs){const reflected=reflect(t.panel),m=shapeKey(reflected),mirrorCells=new Set(C.place(reflected).cells.map(cellKey)),central=!P.byId[t.panel.part].cadHandedMate&&t.panel.position[2]===0&&t.cells.length>=mirrorCells.size&&C.place(t.panel).cells.every(c=>mirrorCells.has(cellKey(c)))&&t.rootIds.every(id=>{const q=uniqueRoots.get(seatKey(mir(by.get(id.slice(0,id.lastIndexOf(':'))).ports[Number(id.slice(id.lastIndexOf(':')+1))].center),by.get(id.slice(0,id.lastIndexOf(':'))).ports[Number(id.slice(id.lastIndexOf(':')+1))].axis));return q?.length===1&&t.rootIds.includes(q[0].id);});
   if(central){if(t.carrierIds.length||done.has(k+'central'))continue;done.add(k+'central');groups.push({...t,part:t.panel.part,mirrored:false,skins:t.skinIds});break;}
   for(const u of all.get(m)??[]){if(k===m||done.has(m+'>'+k)||!compatible(t.cells,u.cells)||t.rootIds.some(id=>u.rootIds.includes(id)))continue;
    const added=t.added.concat(u.added),roots=t.roots.concat(u.roots);if(added.length>24||new Set(added.map(q=>q.id)).size!==added.length)continue;
    const expected=t.rootIds.map(id=>{const i=id.lastIndexOf(':'),p=by.get(id.slice(0,i)).ports[Number(id.slice(i+1))];return original.get(seatKey(mir(p.center),p.axis))?.port.id;}).sort();
    if(!same(expected,u.rootIds)||!same(t.cells.map(mirrorCellKey).sort(),u.cells.map(cellKey).sort()))continue;
    groups.push({part:[...new Set([t.panel.part,u.panel.part])].sort().join('+'),added,roots,skins:t.skinIds.concat(u.skinIds),carrierIds:t.carrierIds.concat(u.carrierIds),originalHosts:[...new Set(t.originalHosts.concat(u.originalHosts))].sort(),rootIds:t.rootIds.concat(u.rootIds),seats:t.seats.concat(u.seats),mirrored:true});done.add(k+'>'+m);stats.mirroredGroups++;break;
   }
  }
 }
 const bins=new Map();for(const q of groups.sort((a,b)=>a.added.length-b.added.length||a.part.localeCompare(b.part))){const p=q.added.find(p=>q.skins.includes(p.id)),k=q.part+'|'+axisKey(p.axis)+'|'+Math.floor(p.position[0]/Math.max(1,L/4));push(bins,k,q);}
 const pool=[...bins.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v),out=[];
 if(focus){
   // Only the actual outer stock panel cells determine the nominal proposal hint.
   // Carrier/pin cells still undergo every original exact structural check.
   const order=groups.map((q,i)=>({q,i,s:focus.boxes(q.added.filter(p=>q.skins.includes(p.id)).flatMap(p=>C.place(p).cells.map(c=>c.box)))}));
   order.sort((a,b)=>b.s.hits-a.s.hits||a.s.distance-b.s.distance||a.q.added.length-b.q.added.length||a.i-b.i);
   out.push(...order.slice(0,limit).map(x=>x.q));stats.focusedGroups=order.length;stats.focusedOverlapGroups=order.filter(x=>x.s.hits>0).length;
 }else for(let i=0;out.length<limit&&pool.some(l=>l.length>i);i++)for(const list of pool)if(list[i]&&out.length<limit)out.push(list[i]);
 stats.groups=out.length;return {groups:out,stats};
}
function merge(parent,o,pass){
 const rows=parent.placements.concat(o.added),v=C.validateAssembly(rows),old=C.validateAssembly(parent.placements),ids=new Set(o.added.map(p=>p.id)),oldIds=new Set(parent.placements.map(p=>p.id)),by=new Map(rows.map(p=>[p.id,p])),actual=v.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft)),keys=new Set(v.mates.map(m=>JSON.stringify(m)));
 if(!v.ok||v.components.length!==1||!old.ok||ids.size!==o.added.length||old.mates.some(q=>!keys.has(JSON.stringify(q)))||actual.length!==o.roots.length||new Set(o.roots.map(m=>JSON.stringify(m))).size!==o.roots.length||o.roots.some(q=>!actual.some(m=>Object.entries(q).every(([k,v])=>m[k]===v)))||!o.skins.length||o.skins.length>2||!o.skins.every(id=>ids.has(id)&&stock.includes(by.get(id)?.part)&&P.byId[by.get(id)?.part]?.cadSkin&&P.byId[by.get(id)?.part]?.ports?.length===3)||o.carrierIds.some(id=>!ids.has(id)||C.place(by.get(id)).def.kind!=='beam'))return null;
 const rootIds=actual.filter(m=>oldIds.has(m.host)&&ids.has(m.shaft)).map(m=>m.host+':'+m.port).sort(),hosts=[...new Set(actual.filter(m=>oldIds.has(m.host)&&ids.has(m.shaft)).map(m=>m.host))].sort();
 if(!same([...o.rootIds].sort(),rootIds)||!same(o.originalHosts,hosts)||rootIds.length<2)return null;
 for(const id of o.carrierIds.concat(o.skins)){const p=C.place(by.get(id)),mates=actual.filter(m=>m.host===id&&m.type==='pin-joint'),rootLinks=mates.filter(m=>actual.some(n=>n.shaft===m.shaft&&n.host!==id&&(oldIds.has(n.host)||o.carrierIds.includes(n.host))));if(rootLinks.length!==2||new Set(rootLinks.map(m=>m.port)).size!==2||rootLinks.some(m=>by.get(m.shaft)?.part!=='2780')||o.skins.includes(id)&&mates.length!==2)return null;if(o.carrierIds.includes(id)&&!rootLinks.every(m=>actual.some(n=>n.shaft===m.shaft&&oldIds.has(n.host))))return null;}
 const seats=o.skins.flatMap(id=>C.place(by.get(id)).ports.filter(t=>actual.some(m=>m.host===id&&m.type==='pin-joint'&&m.port===t.index)).map(t=>({panel:id,index:t.index,center:t.center})));if(!same(seats,o.seats))return null;
 if(o.mirrored!== (o.skins.length===2)||o.mirrored&&shapeKey(reflect(by.get(o.skins[0])))!==shapeKey(by.get(o.skins[1])))return null;
 const ext=parent.exteriorSkin??{},partIds=[...(ext.partIds??[]),...ids],record={mode:'alternate-two-of-three-bore-native-panel',part:o.part,pass,partIds:[...ids],skinIds:o.skins,carrierIds:o.carrierIds,originalHosts:o.originalHosts,rootIds:o.rootIds,roots:o.roots,seats:o.seats,mirrored:o.mirrored,...flags},appearance={...ext.appearance,...Object.fromEntries(o.skins.concat(o.carrierIds).map(id=>[id,'body']))};
 return {...parent,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...ext,partIds,groups:[...(ext.groups??[]),record],appearance,addedParts:partIds.length},researchThreeHoleNativePortfolio:{groups:[...(parent.researchThreeHoleNativePortfolio?.groups??[]),record],...flags},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({proposals,merge,reflect});
});