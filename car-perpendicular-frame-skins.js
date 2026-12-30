/* Research only: a real open-centre frame carries an outward plate on
 * its broad face while two separated retained roots act in the frame plane.
 * This changes mounting direction without invented perpendicular connectors.
 * Source screening, retained mates and provisional sequence are mandatory. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','parts','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicPerpendicularFrameSkins=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Skin,Body){'use strict';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],dirs=[X,Y,Z,[-1,0,0],[0,-1,0],[0,0,-1]],outward=[X,Y,Z,[-1,0,0],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],round=x=>Math.round(x*1e6)/1e6||0,add=(a,b,n=1)=>a.map((x,i)=>round(x+b[i]*n)),key=a=>a.map(x=>Math.round(x*1e6)).join(','),axisKey=a=>a.findIndex(x=>Math.abs(x)===1),seat=(a,n)=>key(a)+'|'+axisKey(n),mirror=a=>[a[0],a[1],-a[2]||0],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),mate=(pin,port)=>({type:'pin-joint',shaft:pin.id,host:port.owner,port:port.index}),flags={physicalFitCertified:false,independentCADAccepted:false},protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),stock=[['3031',4,4],['3032',6,4],['3035',8,4],['3958',6,6],['3036',8,6],['3832',10,2],['2445',12,2]];
const eq=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v),cellKey=(c,reflect=false)=>{const a=c.box.min,b=c.box.max;return reflect?key([a[0],a[1],-b[2]])+'|'+key([b[0],b[1],-a[2]]):key(a)+'|'+key(b);};
function signature(parts,reflect=false){return parts.map(p=>{const q=C.place(p),position=reflect?mirror(p.position):p.position,axis=reflect?mirror(p.axis):p.axis;return p.part+':'+(['pin','stud-pin'].includes(q.def.kind)?key(position)+'|'+(p.part==='4274'?key(axis):axisKey(axis)):q.cells.map(c=>cellKey(c,reflect)).sort().join(';'));}).sort().join('~');}
function proposals(layout,tag,{limit=360,frameLimit=240}={}){
 if(!Number.isInteger(limit)||limit<1||limit>900||!Number.isInteger(frameLimit)||frameLimit<1||frameLimit>600)throw Error('Invalid perpendicular frame budget.');
 const v=C.validateAssembly(layout.placements);if(!v.ok||v.components.length!==1)throw Error('Connected incumbent required.');
 const old=layout.placements.map(C.place),solid=Skin._solidIndex(old.flatMap(p=>p.cells)),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,stats={originalBores:0,frameSeeds:0,twoRootFrames:0,freeFrames:0,frameCapTrials:0,fourCapSeats:0,singleGroups:0,mirroredGroups:0,centralGroups:0,groups:0,byNormal:{}},all=new Map(),roots=new Map(),push=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v);};
 for(const h of old)for(const t of h.ports)if(t.type==='round'&&t.depth===1)push(all,seat(t.center,t.axis),{h,t});
 for(const [k,rows] of all){if(rows.length!==1)continue;const {h,t}=rows[0];if(!['beam','frame','connector','technic-brick'].includes(h.def.kind)||protectedIds.has(h.id)||protectedRoles.has(appearance[h.id])||used.has(t.id)||t.center[1]<g+1)continue;roots.set(k,t);stats.originalBores++;}
 const envelope=box=>{const a=box.min,b=box.max;if(a[0]<-.5||b[0]>L+.5||a[1]<g+.5)return false;return [a[0],(a[0]+b[0])/2,b[0]].every(x=>{const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return s&&b[1]<=g+s.top+.5&&a[1]>=g+s.bottom-.5&&Math.max(Math.abs(a[2]),Math.abs(b[2]))<=s.planWidth/2+.5;});};
 const fits=p=>C.place(p).cells.every(c=>Body.reserveFits(layout,c.box)&&envelope(c.box)&&!Skin._solidHit(c,solid));
 const compat=(a,b)=>!a.some(c=>b.some(d=>C.cellOverlap(c,d)));
 const frames=[],seen=new Set();let serial=0;
 for(const part of ['64179','39794'])for(const n of outward)for(const along of dirs.filter(d=>dot(d,n)===0&&d.some(x=>x===1))){
  const model=C.place(raw('test',part,[0,0,0],n,along)),side=model.ports.filter(p=>Math.abs(dot(p.axis,n))<.01);
  for(const oldPort of roots.values()){if(Math.abs(dot(oldPort.axis,n))>.01)continue;
   for(const s of side){if(axisKey(s.axis)!==axisKey(oldPort.axis))continue;
    for(const dir of dirs.filter(d=>axisKey(d)===axisKey(s.axis))){
     const pos=add(add(oldPort.center,dir),s.center,-1),k=part+'|'+key(pos)+'|'+key(n)+'|'+key(along);if(seen.has(k)||pos.some(x=>Math.abs(x*2-Math.round(x*2))>1e-6))continue;seen.add(k);stats.frameSeeds++;
     const possible=[];for(const u of side){const at=add(pos,u.center);for(const dn of dirs.filter(d=>axisKey(d)===axisKey(u.axis))){const t=roots.get(seat(add(at,dn,-1),dn));if(t)possible.push({t,index:u.index,center:at,dn});}}
     const pairs=[];for(let i=0;i<possible.length;i++)for(let j=i+1;j<possible.length;j++){const a=possible[i],b=possible[j];if(a.index===b.index||a.t.id===b.t.id||a.t.owner===b.t.owner||Math.hypot(...add(a.center,b.center,-1))<2)continue;pairs.push([a,b]);}
     if(!pairs.length)continue;stats.twoRootFrames++;
     const frame=raw(tag+'-frame-'+serial++,part,pos,n,along);if(!fits(frame))continue;
     const placed=C.place(frame),free=placed.ports.filter(t=>Math.abs(dot(t.axis,n))===1);
     if(free.length<4)continue;stats.freeFrames++;
     // Prefer the widest pair of independent stored roots, then fewer
     // weak alignment uncertainties; the actual full mate set is screened.
     pairs.sort((a,b)=>Math.hypot(...add(b[0].center,b[1].center,-1))-Math.hypot(...add(a[0].center,a[1].center,-1))||a[0].t.id.localeCompare(b[0].t.id));
     for(const pair of pairs.slice(0,2)){const pins=pair.map((q,i)=>raw(frame.id+'-root-'+i, '2780',add(q.t.center,q.dn,.5),q.dn,dirs.find(d=>dot(d,q.dn)===0))),mates=pair.flatMap((q,i)=>[mate(pins[i],q.t),mate(pins[i],placed.ports[q.index])]);frames.push({frame,n,along,pins,mates,free,original:pair.map(q=>q.t),cells:placed.cells});}
    }
   }
  }
 }
 const bins=new Map();for(const f of frames){const k=f.frame.part+'|'+key(f.n)+'|'+Math.floor(4*f.frame.position[0]/Math.max(1,L));push(bins,k,f);}const lists=[...bins.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,a])=>a),limited=[];for(let i=0;limited.length<frameLimit&&lists.some(l=>l.length>i);i++)for(const a of lists)if(a[i]&&limited.length<frameLimit)limited.push(a[i]);
 const singles=new Map();
 for(const f of limited){const {frame,n}=f,free=new Map(f.free.map(t=>[key(t.center),t]));for(const along of dirs.filter(d=>dot(d,n)===0&&d.some(x=>x===1))){const axis=cross(along,n);
  for(const [part,len,w] of stock){if(!P.byId[part])continue;const visited=new Set();
   for(const t of free.values())for(let i=0;i<=1;i++)for(let j=0;j<=1;j++){
    const base=add(add(t.center,along,-i),axis,-j),pos=add(base,n,.9),k=key(pos);if(visited.has(k))continue;visited.add(k);stats.frameCapTrials++;
    const points=[];for(let a=0;a<len;a++)for(let b=0;b<w;b++){const port=free.get(key(add(add(base,along,a),axis,b)));if(port)points.push({a,b,port});}
    const cs=[[0,0],[len-1,0],[0,w-1],[len-1,w-1]].map(([a,b])=>points.filter(q=>Math.abs(a-q.a)<=1&&Math.abs(b-q.b)<=1).sort((p,q)=>Math.abs(a-p.a)+Math.abs(b-p.b)-Math.abs(a-q.a)-Math.abs(b-q.b)));
    if(cs.some(q=>!q.length))continue;let picked=null;
    for(const a of cs[0])for(const b of cs[1])for(const c of cs[2])for(const d of cs[3])if(!picked){const pp=[a,b,c,d],as=pp.map(x=>x.a),bs=pp.map(x=>x.b);if(new Set(pp.map(q=>q.port.id)).size===4&&Math.max(...as)-Math.min(...as)>=len-3&&Math.max(...bs)-Math.min(...bs)>=Math.max(1,w-3))picked=pp;}
    if(!picked)continue;stats.fourCapSeats++;
    const id=tag+'-cap-'+serial++,cap=raw(id,part,pos,axis,along),placed=C.place(cap);if(!fits(cap)||!compat(f.cells,placed.cells))continue;
    const sockets=new Set(placed.sockets.map(s=>key(s.center))),pins=[],mates=[];let ok=true;for(const [i,q] of picked.entries()){const t=q.port,pin=raw(id+'-seat-'+i,'4274',t.center,n,along);if(!sockets.has(key(add(t.center,n,.5)))){ok=false;break;}pins.push(pin);mates.push({type:'stud-pin-joint',shaft:pin.id,host:frame.id,port:t.index},{type:'stud-clutch',shaft:pin.id,host:id,stud:pin.id+':stud:0'});}
    if(!ok)continue;const added=f.pins.concat(frame,pins,cap),roots=f.mates.concat(mates);if(!B.audit(added).complete)continue;
    const group={part:frame.part+'+'+part,added,roots,skins:[id],carrierIds:[frame.id],originalHosts:f.original.map(t=>t.owner).sort(),rootIds:f.original.map(t=>t.id).sort(),seats:picked.map(q=>({frame:frame.id,port:q.port.index,center:q.port.center})),normal:n,cells:f.cells.concat(placed.cells),rootPorts:f.original.map(t=>({id:t.id,center:t.center,axis:t.axis})),mirrored:false,...flags};const sig=signature(added);push(singles,sig,group);stats.singleGroups++;
   }
  }
 }}
 const groups=[],done=new Set();for(const [k,variants] of singles){for(const t of variants){const m=signature(t.added,true);if(done.has(k+'>'+m)||done.has(m+'>'+k))continue;
  if(k===m){const expected=t.rootPorts.map(q=>roots.get(seat(mirror(q.center),q.axis))?.id).sort();if(!same(expected,t.rootIds))continue;groups.push(t);done.add(k+'>'+m);stats.centralGroups++;continue;}
  for(const u of singles.get(m)??[]){if(!compat(t.cells,u.cells)||t.rootIds.some(id=>u.rootIds.includes(id))||new Set(t.added.concat(u.added).map(x=>x.id)).size!==t.added.length+u.added.length)continue;
   const expected=t.rootPorts.map(q=>roots.get(seat(mirror(q.center),q.axis))?.id).sort();if(!same(expected,u.rootIds))continue;groups.push({...t,added:t.added.concat(u.added),roots:t.roots.concat(u.roots),skins:t.skins.concat(u.skins),carrierIds:t.carrierIds.concat(u.carrierIds),originalHosts:[...new Set(t.originalHosts.concat(u.originalHosts))].sort(),rootIds:t.rootIds.concat(u.rootIds).sort(),seats:t.seats.concat(u.seats),mirrored:true});done.add(k+'>'+m);stats.mirroredGroups++;break;
  }
 }}
 const selectedBins=new Map();for(const q of groups){if(q.added.length+layout.placements.length>C.LEGACY_GENERATION_MAX)continue;const k=q.part+'|'+key(q.normal)+'|'+Math.floor(4*q.added.find(p=>q.skins.includes(p.id)).position[0]/Math.max(1,L));push(selectedBins,k,q);}
 const pool=[...selectedBins.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v),out=[];for(let i=0;out.length<limit&&pool.some(l=>l.length>i);i++)for(const a of pool)if(a[i]&&out.length<limit)out.push(a[i]);stats.groups=out.length;for(const q of out)stats.byNormal[key(q.normal)]=(stats.byNormal[key(q.normal)]??0)+1;return {groups:out,stats};
}
function merge(parent,o,pass){
 const rows=parent.placements.concat(o.added),v=C.validateAssembly(rows),old=C.validateAssembly(parent.placements),ids=new Set(o.added.map(p=>p.id)),oldIds=new Set(parent.placements.map(p=>p.id)),by=new Map(rows.map(p=>[p.id,p])),actual=v.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft)),keys=new Set(v.mates.map(m=>JSON.stringify(m)));
 if(!v.ok||v.components.length!==1||!old.ok||ids.size!==o.added.length||old.mates.some(q=>!keys.has(JSON.stringify(q)))||actual.length!==o.roots.length||new Set(o.roots.map(m=>JSON.stringify(m))).size!==o.roots.length||o.roots.some(q=>!actual.some(m=>eq(q,m)))||!o.skins.length||o.skins.length!==o.carrierIds.length||o.skins.length>2)return null;
 const rootIds=actual.filter(m=>oldIds.has(m.host)&&ids.has(m.shaft)).map(m=>m.host+':'+m.port).sort(),hosts=[...new Set(actual.filter(m=>oldIds.has(m.host)&&ids.has(m.shaft)).map(m=>m.host))].sort();
 if(!same(o.rootIds,rootIds)||!same(o.originalHosts,hosts)||rootIds.length!==2*o.carrierIds.length)return null;
 for(const id of o.carrierIds){const f=C.place(by.get(id));if(f.def.kind!=='frame')return null;const m=actual.filter(m=>m.host===id&&m.type==='pin-joint'),s=actual.filter(m=>m.host===id&&m.type==='stud-pin-joint');if(m.length!==2||s.length!==4||m.some(q=>Math.abs(dot(f.ports[q.port].axis,f.axis))>.01||by.get(q.shaft)?.part!=='2780'||!actual.some(r=>r.shaft===q.shaft&&oldIds.has(r.host)))||s.some(q=>Math.abs(dot(f.ports[q.port].axis,f.axis))!==1||by.get(q.shaft)?.part!=='4274'||!actual.some(r=>r.shaft===q.shaft&&o.skins.includes(r.host))))return null;
  if(new Set(m.map(q=>q.port)).size!==2||new Set(s.map(q=>q.port)).size!==4)return null;
 }
 for(const id of o.skins)if(!stock.some(q=>q[0]===by.get(id)?.part)||actual.filter(m=>m.host===id&&m.type==='stud-clutch').length!==4)return null;
 if(o.mirrored!==(o.skins.length===2)||signature(o.added)!==signature(o.added,true))return null;
 const ext=parent.exteriorSkin??{},partIds=[...(ext.partIds??[]),...ids],record={mode:'perpendicular-root-stock-frame',part:o.part,pass,partIds:[...ids],skinIds:o.skins,carrierIds:o.carrierIds,originalHosts:o.originalHosts,rootIds:o.rootIds,roots:o.roots,seats:o.seats,mirrored:o.mirrored,...flags},appearance={...ext.appearance,...Object.fromEntries(o.skins.concat(o.carrierIds).map(id=>[id,'body']))};
 return {...parent,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...ext,partIds,groups:[...(ext.groups??[]),record],appearance,addedParts:partIds.length},researchPerpendicularFrame:{groups:[...(parent.researchPerpendicularFrame?.groups??[]),record],...flags},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({proposals,merge,signature});
});