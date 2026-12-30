/* Two-level native panel carriers. Every bridge has two distinct independently
 * rooted primary carriers. Each skin uses two separated full-depth pin seats
 * on that bridge. Source and access acceptance are separate from this search. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','parts','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(local)module.exports=api;else root.TechnicBentNativeCornerCarriers=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Skin,Body){'use strict';
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,n)=>a.map(x=>x*n||0),sub=(a,b)=>add(a,mul(b,-1)),mir=a=>[a[0],a[1],-a[2]||0],key=a=>a.map(x=>Math.round(x*1e6)).join('/'),axisKey=a=>a.findIndex(x=>Math.abs(x)===1),seat=(a,n)=>key(a)+'|'+axisKey(n),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),stock=['2438','2442','61070','61071','2459','80267','80268','4527','5426','67142','68196','24119','4500','5427','42531','2509','42545','11954'],beams=[[3,'32523'],[5,'32316'],[7,'32524'],[9,'40490']],bentStock=['32526','32140','71708','32009'],flags={physicalFitCertified:false,independentCADAccepted:false,releaseEligible:false},roles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),shape=p=>[p.part,key(p.position),key(p.axis),key(p.along)].join('|'),cellKey=c=>key(c.box.min)+'|'+key(c.box.max),mirrorCell=c=>key([c.box.min[0],c.box.min[1],-c.box.max[2]])+'|'+key([c.box.max[0],c.box.max[1],-c.box.min[2]]),mat=(pin,host)=>({type:'pin-joint',shaft:pin.id,host:host.owner,port:host.index}),mk=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),compatible=(a,b)=>!a.some(c=>b.some(d=>C.cellOverlap(c,d))),pin=(id,a,b,n)=>raw(id,'2780',mul(add(a,b),.5),n,dirs.find(d=>dot(d,n)===0)),distinct=a=>new Set(a).size===a.length;
function reflect(p){const d=P.byId[p.part];return raw(p.id,d.cadHandedMate||p.part,mir(p.position),d.cadHandedMate?mul(mir(p.axis),-1):mir(p.axis),d.cadHandedMate?mir(p.along):mul(mir(p.along),-1));}
// Construct the counterpart directly from exact nominal cells and ports.
 // A reflected 90-degree liftarm may need a different cardinal orientation
 // and anchor; requiring an independently enumerated counterpart before
 // the beam/bridge caps can systematically starve mirror pairs.
const mirrorCache=new Map(),sigGeom=(g,reflecting=false,delta=[0,0,0])=>{
 const p=v=>add(reflecting?mir(v):v,delta),c=g.cells.map(x=>{const a=x.box.min,b=x.box.max,mn=reflecting?[a[0],a[1],-b[2]]:a,mx=reflecting?[b[0],b[1],-a[2]]:b;return key(add(mn,delta))+'|'+key(add(mx,delta))+'|'+(x.port?.type??'body');}).sort(),ports=g.ports.map(x=>seat(p(x.center),reflecting?mir(x.axis):x.axis)+'|'+x.type+'|'+x.depth).sort();
 return JSON.stringify([c,ports]);
};
function mirrorPart(p,id=p.id){
 if(p.part==='2780')return {...reflect(p),id};
 const k=[p.part,key(p.axis),key(p.along)].join('|');
 if(!mirrorCache.has(k)){
  const src=C.place({...p,id:'template',position:[0,0,0]}),part=P.byId[p.part].cadHandedMate||p.part;
  const bounds=g=>[0,1,2].map(i=>Math.min(...g.cells.map(c=>c.box.min[i]))),targetMin=[Math.min(...src.cells.map(c=>c.box.min[0])),Math.min(...src.cells.map(c=>c.box.min[1])),-Math.max(...src.cells.map(c=>c.box.max[2]))],target=sigGeom(src,true);
  let found=null;const wanted=reflect({...p,position:[0,0,0]});const variants=[{axis:wanted.axis,along:wanted.along},...dirs.flatMap(axis=>dirs.filter(along=>dot(axis,along)===0).map(along=>({axis,along})))];
  for(const {axis,along} of variants){const g=C.place(raw('template',part,[0,0,0],axis,along)),offset=sub(targetMin,bounds(g));if(offset.some(v=>!Number.isFinite(v)||Math.abs(v*2-Math.round(v*2))>1e-8))continue;if(sigGeom(g,false,offset)===target){found={part,axis,along,offset};break;}}
  mirrorCache.set(k,found);
 }
 const o=mirrorCache.get(k);return o?raw(id,o.part,add(mir(p.position),o.offset),o.axis,o.along):null;
}
function stratified(rows,limit,group,sort){const bins=new Map();for(const a of rows){const k=group(a),l=bins.get(k)??[];l.push(a);bins.set(k,l);}const lists=[...bins.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v.sort(sort)),out=[];for(let i=0;out.length<limit&&lists.some(l=>l.length>i);i++)for(const l of lists)if(out.length<limit&&l[i])out.push(l[i]);return out;}
function proposals(layout,tag,{primaryLimit=500,bridgeLimit=1200,groupLimit=480}={}){
 const old=C.validateAssembly(layout.placements);if(!old.ok||old.components.length!==1)throw Error('Connected incumbent required');
 const placed=layout.placements.map(C.place),by=new Map(placed.map(p=>[p.id,p])),used=new Set(old.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,stats={originalBores:0,primaryTrials:0,bentPrimaryTrials:0,bentPrimary:0,primary:0,bridgeTrials:0,bentBridgeTrials:0,bentBridges:0,bridges:0,panelTrials:0,panels:0,mirrored:0,groups:0};
 const envelope=b=>b.min[0]>=-.5&&b.max[0]<=L+.5&&b.min[1]>=g+.5&&[b.min[0],(b.min[0]+b.max[0])/2,b.max[0]].every(x=>{const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return s&&b.max[1]<=g+s.top+.5&&b.min[1]>=g+s.bottom-.5&&Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<=s.planWidth/2+.5;});
 const fit=geom=>geom.cells.every(c=>Body.reserveFits(layout,c.box)&&envelope(c.box)&&!Skin._solidHit(c,solid));
 const halfGrid=p=>p.every(v=>Number.isFinite(v)&&Math.abs(v*2-Math.round(v*2))<1e-7),cardinal=a=>dirs.some(n=>same(n,a));
 const rawSeats=new Map();for(const h of placed)for(const p of h.ports)if(p.type==='round'&&p.depth===1&&halfGrid(p.center)&&cardinal(p.axis)){const k=seat(p.center,p.axis),l=rawSeats.get(k)??[];l.push(p);rawSeats.set(k,l);}
 const original=new Map();for(const [k,l] of rawSeats)if(l.length===1){const p=l[0],h=by.get(p.owner);if(['beam','frame','connector','technic-brick'].includes(h.def.kind)&&!protectedIds.has(h.id)&&!roles.has(appearance[h.id])&&!used.has(p.id)&&p.center[1]>=g+1)original.set(k,p);}
 stats.originalBores=original.size;const primary=new Map();let serial=0;
 const supported=(id,bar,parents,rootRows,normal,depth)=>{const geom=C.place(bar),ports=geom.ports,pins=rootRows.map((r,i)=>pin(id+'-root-'+i,r.port.center,ports[r.k].center,normal)),links=rootRows.flatMap((r,i)=>[mat(pins[i],r.port),mat(pins[i],ports[r.k])]);return {bar,geom,pins,links,normal,free:ports.filter((p,i)=>p.type==='round'&&p.depth===1&&!rootRows.some(r=>r.k===i)),layer:{id,depth,parents:rootRows.map(r=>r.port.owner),pinIds:pins.map(p=>p.id),ports:rootRows.map(r=>r.port.id),childPorts:rootRows.map(r=>r.k)},original:parents.flatMap(x=>x.original??[x.port]),components:parents.flatMap(x=>x.components??[]).concat(pins,bar),mates:parents.flatMap(x=>x.mates??[]).concat(links),layers:parents.flatMap(x=>x.layers??[]).concat([{id,depth,parents:rootRows.map(r=>r.port.owner),pinIds:pins.map(p=>p.id),ports:rootRows.map(r=>r.port.id),childPorts:rootRows.map(r=>r.k)}]),cells:parents.flatMap(x=>x.cells??[]).concat(geom.cells)};};
 for(const a of original.values())for(const n of dirs.filter(n=>axisKey(n)===axisKey(a.axis)))for(const along of dirs.filter(d=>dot(d,n)===0&&d.some(x=>x===1)))for(const [len,part] of beams)for(let off=0;off<=Math.min(2,len-3);off++){
  const pos=add(add(a.center,n),mul(along,-off)),bar=raw(tag+'-primary-'+serial++,part,pos,n,along),k=shape(bar);if(primary.has(k))continue;
  const found=[];for(let i=0;i<len;i++){const port=original.get(seat(add(sub(pos,n),mul(along,i)),n));if(port)found.push({k:i,port});}
  if(found.length<2)continue;const x=found[0],y=found.at(-1);if(y.k-x.k<2||x.k>2||len-1-y.k>2||x.port.owner===y.port.owner&&old.mates.filter(m=>m.host===x.port.owner||m.shaft===x.port.owner).length<2)continue;stats.primaryTrials++;const geom=C.place(bar);if(!fit(geom))continue;const q=supported(bar.id,bar,[{port:x.port},{port:y.port}],[x,y],n,1);if(q.free.length)primary.set(k,q);
 }
 // Native bend ports are read from the exact mapped nominal geometry,
 // never inferred from the part name or the ideal outline. All placements
 // stay cardinal; no frictional single-pin cantilever is accepted.
 const localBent=bentStock.map(part=>({part,ports:C.place(raw('template',part,[0,0,0],[0,0,1],[1,0,0])).ports.filter(p=>p.type==='round'&&p.depth===1&&axisKey(p.axis)===2)}));
 const length=(a,b)=>Math.hypot(...sub(a,b)),axes=n=>dirs.filter(d=>dot(d,n)===0),vector=(n,along,p)=>add(add(mul(along,p[0]),mul(cross(n,along),p[1])),mul(n,p[2])),posFor=(p,n,along,t)=>sub(add(p,n),vector(n,along,t)),nominalRound=(bar)=>C.place(bar).ports.filter(p=>p.type==='round'&&p.depth===1&&axisKey(p.axis)===axisKey(bar.axis)),pairs=(a)=>a.flatMap((x,i)=>a.slice(i+1).map(y=>({x,y,d:length(x.p.center,y.p.center)}))).filter(z=>z.d>=2).sort((a,b)=>b.d-a.d||a.x.p.index-b.x.p.index||a.y.p.index-b.y.p.index);
 const bentPrimarySeen=new Set();
 for(const seed of original.values())for(const n of dirs.filter(n=>axisKey(n)===axisKey(seed.axis)))for(const along of axes(n))for(const t of localBent)for(const h of t.ports){
  const pos=posFor(seed.center,n,along,h.center),bar=raw(tag+'-bent-primary-'+serial++,t.part,pos,n,along),id=shape(bar);if(!halfGrid(pos)||bentPrimarySeen.has(id))continue;bentPrimarySeen.add(id);
  const found=nominalRound(bar).flatMap(p=>{const port=original.get(seat(sub(p.center,n),n));return port?[{p,port,k:p.index}]:[];});if(found.length<2)continue;
  const rootPair=pairs(found).find(({x,y})=>x.port.owner!==y.port.owner||old.mates.filter(m=>m.host===x.port.owner||m.shaft===x.port.owner).length>=2);if(!rootPair)continue;stats.bentPrimaryTrials++;
  const geom=C.place(bar);if(!fit(geom))continue;const {x,y}=rootPair,q=supported(bar.id,bar,[{port:x.port},{port:y.port}],[x,y],n,1);if(q.free.length){primary.set(id,q);stats.bentPrimary++;}
 }
 const first=stratified([...primary.values()],primaryLimit,q=>q.bar.part+'|'+axisKey(q.normal)+'|'+Math.floor(q.bar.position[0]/Math.max(1,L/4)),(a,b)=>a.bar.id.localeCompare(b.bar.id,undefined,{numeric:true}));stats.primary=first.length;
 const choices=new Map(),push=(map,k,v)=>{const l=map.get(k)??[];l.push(v);map.set(k,l);};for(const a of first)for(const port of a.free)push(choices,seat(port.center,port.axis)+'|'+key(a.normal),{carrier:a,port});
 const bridges=new Map(),tried=new Set();for(const l of choices.values()){const seed=l[0],n=seed.carrier.normal;for(const along of dirs.filter(d=>dot(d,n)===0&&d.some(x=>x===1)))for(const [len,part] of beams)for(let off=0;off<=Math.min(2,len-3);off++){
  const pos=add(add(seed.port.center,n),mul(along,-off)),bar=raw(tag+'-bridge-'+serial++,part,pos,n,along),id=shape(bar);if(!halfGrid(pos)||tried.has(id))continue;tried.add(id);
  const available=[];for(let k=0;k<len;k++){const opts=choices.get(seat(add(sub(pos,n),mul(along,k)),n)+'|'+key(n));if(opts?.length)available.push({k,opts:opts.slice(0,8)});}
  if(available.length<2)continue;const geom=C.place(bar);if(!fit(geom))continue;stats.bridgeTrials++;const out=[];
  for(let i=0;i<available.length;i++)for(let j=i+1;j<available.length;j++){const a=available[i],b=available[j];if(b.k-a.k<2||a.k>2||len-1-b.k>2)continue;
   for(const x of a.opts)for(const y of b.opts){const u=x.carrier,v=y.carrier;if(u===v||u.original.some(p=>v.original.some(q=>q.id===p.id))||!u.original.some(p=>v.original.some(q=>q.owner!==p.owner))||!compatible(u.cells,v.cells)||!compatible(geom.cells,u.cells)||!compatible(geom.cells,v.cells))continue;
    const q=supported(bar.id,bar,[u,v],[{k:a.k,port:x.port},{k:b.k,port:y.port}],n,2);if(q.free.length<2||!distinct(q.components.map(p=>p.id)))continue;out.push(q);if(out.length>=6)break;
   }
   if(out.length>=6)break;
  }
  if(out.length)bridges.set(id,out.slice(0,6));
 }}
 // Two independently rooted primary carriers can now be joined by a
 // mapped bent native beam, reaching offsets that a straight bridge cannot.
 for(const l of choices.values()){const seed=l[0],n=seed.carrier.normal;for(const along of axes(n))for(const t of localBent)for(const h of t.ports){
  const pos=posFor(seed.port.center,n,along,h.center),bar=raw(tag+'-bent-bridge-'+serial++,t.part,pos,n,along),id=shape(bar);if(!halfGrid(pos)||tried.has(id))continue;tried.add(id);
  const available=nominalRound(bar).flatMap(p=>{const opts=choices.get(seat(sub(p.center,n),n)+'|'+key(n));return opts?.length?[{p,k:p.index,opts:opts.slice(0,8)}]:[];});if(available.length<2)continue;const geom=C.place(bar);if(!fit(geom))continue;stats.bentBridgeTrials++;const out=[];
  pairLoop:for(const {x:a,y:b} of pairs(available))for(const x of a.opts)for(const y of b.opts){const u=x.carrier,v=y.carrier;if(u===v||u.original.some(p=>v.original.some(q=>q.id===p.id))||!u.original.some(p=>v.original.some(q=>q.owner!==p.owner))||!compatible(u.cells,v.cells)||!compatible(geom.cells,u.cells)||!compatible(geom.cells,v.cells))continue;
    const q=supported(bar.id,bar,[u,v],[{k:a.k,port:x.port},{k:b.k,port:y.port}],n,2);if(q.free.length<2||!distinct(q.components.map(p=>p.id)))continue;out.push(q);if(out.length>=6)break pairLoop;
  }
  if(out.length){bridges.set(id,out);stats.bentBridges++;}
 }}
 const second=stratified([...bridges.values()].flat(),bridgeLimit,q=>q.bar.part+'|'+axisKey(q.normal)+'|'+Math.floor(q.bar.position[0]/Math.max(1,L/4)),(a,b)=>a.bar.id.localeCompare(b.bar.id,undefined,{numeric:true}));stats.bridges=second.length;
 const panels=new Map();for(const bridge of second){const n=bridge.normal,portMap=new Map(bridge.free.map(p=>[seat(p.center,p.axis),p]));for(const part of stock){const def=P.byId[part];if(!def?.cadSkin||!def.ports?.length)continue;
  for(const along of dirs.filter(d=>dot(d,n)===0)){const across=cross(n,along),vec=v=>add(add(mul(along,v[0]),mul(across,v[1])),mul(n,v[2]));
   for(let i=0;i<def.ports.length;i++)for(let j=i+1;j<def.ports.length;j++){const a=def.ports[i],b=def.ports[j];if(a.type!=='round'||b.type!=='round'||a.depth!==1||b.depth!==1||!same(a.axis,[0,0,1])||!same(b.axis,[0,0,1])||Math.hypot(...sub(a.center,b.center))<2)continue;
    for(const p of bridge.free){const pos=sub(add(p.center,n),vec(a.center)),o=raw(tag+'-skin-'+serial++,part,pos,n,along),secondPort=portMap.get(seat(sub(add(pos,vec(b.center)),n),n));if(!secondPort||secondPort.id===p.id||!pos.every(v=>Math.abs(v*2-Math.round(v*2))<1e-6))continue;stats.panelTrials++;
     const geom=C.place(o);if(!fit(geom)||!compatible(geom.cells,bridge.cells))continue;const q=supported(o.id,o,[bridge],[{k:i,port:p},{k:j,port:secondPort}],n,3);const rootIds=q.original.map(p=>p.id).sort(),record={panel:o,added:q.components,roots:q.mates,layer:q.layers,cells:q.cells,rootIds,originalHosts:[...new Set(q.original.map(p=>p.owner))].sort(),skins:[o.id],mirrored:false};
     if(!distinct(record.added.map(p=>p.id))||!distinct(rootIds)||rootIds.length!==4||!B.audit(record.added).complete)continue;const id=shape(o)+'|'+q.cells.map(cellKey).sort().join(';'),variants=panels.get(id)??[];variants.push(record);panels.set(id,variants.slice(0,6));stats.panels++;
    }
   }
  }
 }}
 const groups=[],seen=new Set(),mirrorPartCandidates=[...panels.values()].flat(),mirrors=new Map(),hasBend=a=>a.added.some(p=>bentStock.includes(p.part));
 const records=stratified(mirrorPartCandidates.filter(hasBend),Math.min(mirrorPartCandidates.length,6000),a=>a.panel.part+'|'+axisKey(a.panel.axis)+'|'+Math.floor(a.panel.position[0]/Math.max(1,L/4)),(a,b)=>a.added.length-b.added.length||a.panel.id.localeCompare(b.panel.id));
 function counterpart(a){
  const addMap=new Map(),portMap=new Map(),newRows=[],sourceRows=new Map(a.added.map(p=>[p.id,p]));
  for(const p of a.added){const m=mirrorPart(p,p.id+'-reflected');if(!m)return null;addMap.set(p.id,m.id);newRows.push(m);const g=C.place(m);if(m.part!=='2780'&&!fit(g))return null;for(const old of C.place(p).ports){const q=g.ports.find(x=>seat(x.center,x.axis)===seat(mir(old.center),mir(old.axis))&&x.type===old.type&&x.depth===old.depth);if(!q)return null;portMap.set(old.id,q);}}
  for(const id of a.rootIds){const j=id.lastIndexOf(':'),p=by.get(id.slice(0,j)).ports[Number(id.slice(j+1))],q=original.get(seat(mir(p.center),mir(p.axis)));if(!q)return null;portMap.set(id,q);}
  const roots=a.roots.map(m=>{const p=portMap.get(m.host+':'+m.port);return p&&{type:m.type,shaft:addMap.get(m.shaft),host:p.owner,port:p.index};});if(roots.some(x=>!x||!x.shaft))return null;
  const layers=a.layer.map(l=>{const child=l.childPorts.map(k=>portMap.get(l.id+':'+k)),parent=l.ports.map(k=>portMap.get(k));return child.every(Boolean)&&parent.every(Boolean)?{id:addMap.get(l.id),depth:l.depth,parents:parent.map(p=>p.owner),pinIds:l.pinIds.map(id=>addMap.get(id)),ports:parent.map(p=>p.id),childPorts:child.map(p=>p.index)}:null;});if(layers.some(x=>!x))return null;
  const rootIds=a.rootIds.map(id=>portMap.get(id).id).sort(),cells=newRows.flatMap(p=>C.place(p).cells),panel=newRows.find(p=>p.id===addMap.get(a.panel.id));
  if(!B.audit(newRows).complete||!distinct(rootIds)||rootIds.length!==4)return null;
  return {panel,added:newRows,roots,layer:layers,cells,rootIds,originalHosts:[...new Set(rootIds.map(id=>id.slice(0,id.lastIndexOf(':'))))].sort(),skins:[panel.id],mirrored:false};
 }
 for(const a of records){const b=counterpart(a);if(!b)continue;const sig=r=>r.panel.part+'|'+r.cells.map(cellKey).sort().join(';')+'|'+r.rootIds.join(';'),id=sig(a),mid=sig(b),gid=[id,mid].sort().join('>');if(seen.has(gid))continue;
  if(id===mid){groups.push({...a,part:a.panel.part});seen.add(gid);continue;}
  if(a.rootIds.some(id=>b.rootIds.includes(id))||!compatible(a.cells,b.cells)||!distinct(a.added.concat(b.added).map(p=>p.id)))continue;
  groups.push({part:[...new Set([a.panel.part,b.panel.part])].sort().join('+'),added:a.added.concat(b.added),roots:a.roots.concat(b.roots),layer:a.layer.concat(b.layer),rootIds:a.rootIds.concat(b.rootIds),originalHosts:[...new Set(a.originalHosts.concat(b.originalHosts))].sort(),skins:a.skins.concat(b.skins),mirrored:true});seen.add(gid);stats.mirrored++;
 }
 const hasBent=o=>o.added.some(p=>bentStock.includes(p.part));stats.bentGroups=groups.filter(hasBent).length;const result=stratified(groups.filter(hasBent),groupLimit,q=>q.part+'|'+axisKey(q.added.find(p=>q.skins.includes(p.id)).axis)+'|'+Math.floor(q.added.find(p=>q.skins.includes(p.id)).position[0]/Math.max(1,L/4)),(a,b)=>a.added.length-b.added.length);stats.groups=result.length;return {groups:result,stats};
}
function merge(parent,o,pass){
 const rows=parent.placements.concat(o.added),v=C.validateAssembly(rows),prior=C.validateAssembly(parent.placements),ids=new Set(o.added.map(p=>p.id)),oldIds=new Set(parent.placements.map(p=>p.id)),by=new Map(rows.map(p=>[p.id,p])),actual=v.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft)),keys=new Set(v.mates.map(mk));
 if(!o.added.some(p=>bentStock.includes(p.part))||!prior.ok||!v.ok||v.components.length!==1||ids.size!==o.added.length||!prior.mates.every(m=>keys.has(mk(m)))||actual.length!==o.roots.length||!distinct(o.roots.map(mk))||!o.roots.every(m=>actual.some(q=>Object.entries(m).every(([k,v])=>q[k]===v)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const rootIds=actual.filter(m=>oldIds.has(m.host)&&ids.has(m.shaft)).map(m=>m.host+':'+m.port).sort(),hosts=[...new Set(actual.filter(m=>oldIds.has(m.host)&&ids.has(m.shaft)).map(m=>m.host))].sort();
 if(!same([...o.rootIds].sort(),rootIds)||!same(o.originalHosts,hosts)||rootIds.length!==4*o.skins.length||o.layer.length!==4*o.skins.length||!distinct(o.layer.map(x=>x.id))||o.mirrored!==(o.skins.length===2))return null;
 const layers=new Map(o.layer.map(x=>[x.id,x])),pinUse=new Set();for(const l of o.layer){const part=by.get(l.id);if(!part)return null;const child=C.place(part);if(!ids.has(l.id)||l.depth<1||l.depth>3||l.parents.length!==2||l.pinIds.length!==2||l.ports.length!==2||!distinct(l.childPorts)||l.depth<3&&child.def.kind!=='beam'&&!bentStock.includes(part.part)||l.depth===3&&(!stock.includes(part.part)||!o.skins.includes(l.id)))return null;
  if(l.depth===2&&l.parents[0]===l.parents[1]||l.depth===3&&l.parents[0]!==l.parents[1])return null;
  for(let i=0;i<2;i++){const p=l.pinIds[i],parent=l.parents[i],portId=l.ports[i],k=Number(portId.slice(portId.lastIndexOf(':')+1));if(pinUse.has(p)||by.get(p)?.part!=='2780'||!ids.has(p)||portId!==parent+':'+k||(l.depth===1?!oldIds.has(parent):layers.get(parent)?.depth!==l.depth-1))return null;
   pinUse.add(p);const m=actual.filter(m=>m.shaft===p);if(m.length!==2||!m.some(m=>m.host===l.id&&m.port===l.childPorts[i]&&m.type==='pin-joint')||!m.some(m=>m.host===parent&&m.port===k&&m.type==='pin-joint'))return null;
  }
 }
 if(pinUse.size+layers.size!==ids.size||o.mirrored&&(!mirrorPart(by.get(o.skins[0]))||sigGeom(C.place(mirrorPart(by.get(o.skins[0]))))!==sigGeom(C.place(by.get(o.skins[1])))))return null;
 const ext=parent.exteriorSkin??{},partIds=[...(ext.partIds??[]),...ids],record={mode:'two-layer-bent-native-corner-carriers',part:o.part,pass,partIds:[...ids],skinIds:o.skins,carrierIds:o.layer.filter(l=>l.depth<3).map(l=>l.id),originalHosts:o.originalHosts,rootIds:o.rootIds,roots:o.roots,layers:o.layer,mirrored:o.mirrored,...flags};
 return {...parent,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...ext,partIds,groups:[...(ext.groups??[]),record],appearance:{...ext.appearance,...Object.fromEntries(o.layer.map(x=>[x.id,'body']))},addedParts:partIds.length},researchBentNativeCornerCarrier:{groups:[...(parent.researchBentNativeCornerCarrier?.groups??[]),record],...flags},...flags};
}
return Object.freeze({proposals,merge,reflect,mirrorPart,sigGeom});
});
