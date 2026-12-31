/* Exact native projected stud/socket and hybrid bridge enumeration. Browser and Node. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?["connections","cad-bridge","car-exterior-skin","cad-native-parts"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCadNativeParts ]));if(node)module.exports=api;else root.TechnicProjectedSeatBridge=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Native){'use strict';
const A=(v,m)=>{if(!v)throw Error(m||'Invalid projected bridge input');};
function predict(count,options){const p=Array.from({length:count},(_,i)=>i),find=i=>p[i]===i?i:(p[i]=find(p[i]));for(const o of options)for(const n of o.components.slice(1))p[find(n)]=find(o.components[0]);return new Set(p.map((_,i)=>find(i))).size;}
const flags={physicalFitCertified:false,independentCADAccepted:false,sourceRoleAccepted:false,releaseEligible:false};
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,add=(a,b,n=1)=>a.map((x,i)=>round(x+n*b[i])),axis=a=>a.findIndex(x=>Math.abs(x)>.999999),key=v=>v.map(round).join(','),orient=(p,n)=>key(p)+'/'+key(n),roundBore=q=>q.type==='round'&&q.depth===1&&axis(q.axis)>=0,ortho=a=>dirs.find(b=>dot(a,b)===0),ref=v=>[v[0],v[1],-v[2]||0],rawPart=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
const plates=['3023','3710','3021','3020','3666','78329','3034','3832','2445','4282','11212','3031','3032','3035','3958','3036'];
function signature(raw,hosts,mirror=false){
 const t=mirror?ref:x=>x,seat=(q,n)=>key(t(q.center))+'/'+key(t(n)),records=raw.map(p=>{const q=C.place(p);if(q.rod)return JSON.stringify([p.part,key(t(p.position)),axis(p.axis)]);
  const cells=q.cells.map(c=>{const a=t(c.box.min),b=t(c.box.max);return a.map((x,i)=>round(Math.min(x,b[i]))).concat(a.map((x,i)=>round(Math.max(x,b[i])))).join(',')}).sort();
  return JSON.stringify([q.part,cells,q.ports.map(r=>key(t(r.center))+'/'+axis(r.axis)).sort(),q.studs.map(r=>seat(r,r.normal)).sort(),q.sockets.map(r=>seat(r,r.normal)).sort()]);
 }).sort(),anchors=hosts.map(h=>h.kind+'/'+key(t(h.center))+'/'+(h.kind==='bore'?axis(h.axis):key(t(h.axis)))).sort();
 return JSON.stringify([records,anchors]);
}
function enumerate(raw,{near=()=>true,reserveFits=()=>true,maxPoses=30000,maxOptions=4000,mode='both',cutPartition=null,allowHost=()=>true,tag='mixed-seat-bridge'}={}){
 A(Array.isArray(raw)&&typeof near==='function'&&typeof reserveFits==='function'&&typeof allowHost==='function'&&['both','mixed','plate'].includes(mode)&&[maxPoses,maxOptions].every(n=>Number.isInteger(n)&&n>0&&n<=100000)&&/^[a-zA-Z0-9.-]{1,60}$/.test(tag));
 const v=C.validateAssembly(raw);A((cutPartition?v.ok&&cutPartition instanceof Map&&new Set(cutPartition.values()).size===2:v.components.length>1&&v.issues.every(x=>x.code==='DISCONNECTED'))&&B.verifyRoundTrip(raw).unchanged);
 const by=cutPartition??new Map(v.components.flatMap((a,i)=>a.map(id=>[id,i]))),componentCount=cutPartition?2:v.components.length,usedBore=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStud=new Set(v.mates.map(m=>m.stud).filter(Boolean)),usedSocket=new Set(v.mates.map(m=>m.socket).filter(Boolean)),placed=raw.map(C.place),solid=Skin._solidIndex(placed.filter(p=>!p.rod).flatMap(p=>p.cells)),studs=new Map(),sockets=new Map(),bores=[],ids=new Set(raw.map(p=>p.id)),poses=new Set(),options=new Map(),stats={components:componentCount,freeBores:0,freeStuds:0,freeSockets:0,poses:0,mixed:0,plate:0,ambiguous:0,colliding:0,limited:false};
 const put=(map,q,kind,owner)=>{const z={...q,kind,owner,component:by.get(owner),axis:q.normal},k=orient(q.center,q.normal),list=map.get(k)??[];list.push(z);map.set(k,list);};
 for(const p of (cutPartition?placed.filter(p=>by.has(p.id)&&allowHost(p.id)).sort((a,b)=>by.get(b.id)-by.get(a.id)):placed.filter(p=>allowHost(p.id)))){
  for(const q of p.ports)if(roundBore(q)&&!usedBore.has(q.id)&&near(q.center))bores.push({...q,kind:'bore',component:by.get(p.id)});
  for(const q of p.studs)if(!usedStud.has(q.id)&&near(q.center)){put(studs,q,'stud',p.id);stats.freeStuds++;}
  for(const q of p.sockets)if(!usedSocket.has(q.id)&&near(q.center)){put(sockets,q,'socket',p.id);stats.freeSockets++;}
 }
 stats.freeBores=bores.length;let serial=0;const id=()=>{let x;do{x=tag+'-'+serial++}while(ids.has(x));ids.add(x);return x;};
 const templates=parts=>parts.filter(p=>Native.parts[p]).flatMap(p=>dirs.flatMap(a=>dirs.filter(l=>dot(a,l)===0).map(l=>{const raw=rawPart('template',p,[0,0,0],a,l);return {raw,placed:C.place(raw)}})));
 function seatContacts(p){
  const roots=[],hosts=[],oldIds=new Set();
  const collect=(q,map,inverse)=>{const hits=map.get(orient(q.center,q.normal))??[];if(hits.length>1){stats.ambiguous++;return false;}if(!hits.length)return true;const h=hits[0];if(oldIds.has(h.id)){stats.ambiguous++;return false;}oldIds.add(h.id);hosts.push(h);roots.push(inverse?{type:'stud-clutch',shaft:h.owner,host:p.id,stud:h.id,socket:q.id}:{type:'stud-clutch',shaft:p.id,host:h.owner,stud:q.id,socket:h.id});return true;};
  for(const q of p.studs)if(!collect(q,sockets,false))return null;for(const q of p.sockets)if(!collect(q,studs,true))return null;
  return {roots,hosts};
 }
 function candidate(t,position,anchor=null){
  if(stats.limited)return;const pose=JSON.stringify([t.raw.part,position,t.raw.axis,t.raw.along,anchor?.host.id??null,anchor?.port.index??null]);if(poses.has(pose))return;if(stats.poses>=maxPoses||options.size>=maxOptions){stats.limited=true;return;}poses.add(pose);stats.poses++;
  const r=rawPart(id(),t.raw.part,position,t.raw.axis,t.raw.along);let p;try{p=C.place(r);}catch{return;}
  if(p.cells.some(c=>Skin._solidHit(c,solid)||!reserveFits(c.box))){stats.colliding++;return;}
  const contacts=seatContacts(p);if(!contacts)return;const roots=contacts.roots,hosts=contacts.hosts,added=[r];
  if(anchor){const h=anchor.host,q=p.ports[anchor.port.index];if(!q||key(q.center)!==key(add(h.center,anchor.direction))||axis(q.axis)!==axis(h.axis))return;const pin=id();added.push(rawPart(pin,'2780',add(h.center,anchor.direction,.5),anchor.direction,ortho(anchor.direction)));hosts.push(h);roots.push({shaft:pin,host:h.owner,port:h.index,type:'pin-joint'},{shaft:pin,host:r.id,port:q.index,type:'pin-joint'});}
  if(!contacts.hosts.length||new Set(hosts.map(h=>h.id)).size!==hosts.length||raw.length+added.length>C.MAX||!B.audit(added).complete)return;
  const components=[...new Set(hosts.map(h=>h.component))].sort((a,b)=>a-b);if(components.length<2)return;
  const sig=signature(added,hosts),mir=signature(added,hosts,true);if(options.has(sig))return;
  const kind=anchor?'mixed-seat':'plate-seat';options.set(sig,{kind,added,roots,hosts,components,sig,mirror:mir});stats[anchor?'mixed':'plate']++;
 }
 if(mode!=='plate'){
  const ts=templates(['32000']);outer:for(const h of bores)for(const d of dirs.filter(d=>Math.abs(dot(d,h.axis))===1))for(const t of ts)for(const q of t.placed.ports.filter(r=>roundBore(r)&&axis(r.axis)===axis(h.axis))){candidate(t,add(add(h.center,d),q.center,-1),{host:h,direction:d,port:q});if(stats.limited)break outer;}
 }
 if(mode!=='mixed'&&!stats.limited){
  const ts=templates(plates);
  outer:for(const [map,kind] of [[studs,'socket'],[sockets,'stud']])for(const list of map.values())for(const h of list)for(const t of ts)for(const q of t.placed[kind+'s'].filter(r=>dot(r.normal,h.axis)===1)){candidate(t,add(h.center,q.center,-1));if(stats.limited)break outer;}
 }
 const groups=[],seen=new Set();for(const a of options.values()){if(seen.has(a.sig))continue;const b=options.get(a.mirror);if(!b)continue;const self=a.sig===a.mirror,p=self?[a]:[a,b],added=p.flatMap(x=>x.added),hosts=p.flatMap(x=>x.hosts),roots=p.flatMap(x=>x.roots);if(raw.length+added.length>C.MAX||new Set(added.map(q=>q.id)).size!==added.length||new Set(hosts.map(q=>q.id)).size!==hosts.length)continue;seen.add(a.sig);seen.add(b.sig);groups.push({kind:a.kind,added,hosts,roots,componentSets:p.map(o=>o.components),predictedComponents:predict(componentCount,p),selfSymmetric:self,signature:a.sig});}
 return {schema:'mixed-seat-component-bridge-research-v1',options:[...options.values()],groups,stats:{...stats,groups:groups.length},...flags};
}
return Object.freeze({enumerate,signature,plates});

});
