/* Research-only mirror-paired terminal faces. Exact native stud/port roots,
 * no approximate mesh, no paint applied until fixed photo evidence concurs. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],mul=(p,k)=>p.map(x=>x*k||0),add=(p,q,k=1)=>p.map((x,i)=>Math.round((x+q[i]*k)*1e6)/1e6||0),key=p=>p.map(x=>Math.round(x*1e6)).join(','),same=(a,b)=>key(a)===key(b),mirror=p=>[p[0],p[1],-p[2]],raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),skey=xs=>xs.map(key).sort().join(';');
function proposals(l,view,tag){
 const sign=(l.source.frontEnd==='right'?1:-1)*(view==='front'?1:-1),normal=mul(X,sign),L=l.dimensions.lengthStuds,near=p=>Math.abs(p[0]-(sign>0?L:0))<=Math.min(10,L*.22),placed=l.placements.map(C.place),v=C.validateAssembly(l.placements),usedPorts=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),roots=new Map(),seen=new Set(),options=new Map();
 if(!['front','rear'].includes(view)||!v.ok)throw Error('Exact terminal view and valid baseline required');
 for(const p of placed)for(const t of p.ports)if(t.type==='round'&&t.depth===1&&Math.abs(t.axis[0])===1&&near(t.center)&&!usedPorts.has(t.id)){const c=add(t.center,normal,.5);if(!roots.has(key(c)))roots.set(key(c),{type:'pin',t,c,owner:p.id});}
 for(const p of placed)for(const t of p.studs)if(same(t.normal,normal)&&near(t.center)&&!usedStuds.has(t.id))roots.set(key(t.center),{type:'stud',t,c:t.center,owner:p.id});
 // Every terminal face uses every native socket. One-stud tiles are
 // explicitly cosmetic; never insert them into a structural load path.
 let serial=0,stats={view,roots:roots.size,trials:0,faces:0,pairs:0};
 for(const [axis,along] of [[Y,mul(Z,sign)],[mul(Z,-sign),Y]])for(const r of roots.values())for(const [part,len] of [['3069b',2],['3070b',1],['98138',1]])for(let i=0;i<len;i++){
  const position=add(add(r.c,normal,.4),along,-i),k=part+'|'+key(position)+'|'+key(along);if(seen.has(k)||Math.abs(position[2])<.51)continue;seen.add(k);stats.trials++;
  const id=tag+'-'+serial++,face=raw(id+'-face',part,position,axis,along),p=C.place(face),anchors=p.sockets.map(s=>roots.get(key(s.center)));
  if(anchors.length!==len||anchors.some(a=>!a)||p.sockets.some(s=>!same(s.normal,normal))||p.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||Skin._solidHit(c,solid)))continue;
  const pins=[],mates=[];for(const a of anchors){
   if(a.type==='stud')mates.push({type:'stud-clutch',shaft:a.owner,host:face.id,stud:a.t.id});
   else{const pin=raw(id+'-pin-'+pins.length,'4274',a.t.center,normal,along);pins.push(pin);mates.push({type:'stud-pin-joint',shaft:pin.id,host:a.owner,port:a.t.index},{type:'stud-clutch',shaft:pin.id,host:face.id,stud:pin.id+':stud:0'});}
  }
  if(!B.audit(pins.concat(face)).complete)continue;
  const ks=skey(p.sockets.map(s=>s.center)),ms=skey(p.sockets.map(s=>mirror(s.center)));if(ks===ms)continue;options.set(part+'|'+ks,{p,part,face,ks,ms,added:pins.concat(face),mates,contacts:anchors.length});stats.faces++;
 }
 const groups=[],paired=new Set();
 for(const a of options.values()){const k=a.part+'|'+a.ks,b=options.get(a.part+'|'+a.ms);if(!b||paired.has(k)||a.p.cells.some(x=>b.p.cells.some(y=>C.cellOverlap(x,y))))continue;paired.add(k);paired.add(b.part+'|'+b.ks);const both=[a,b],added=both.flatMap(p=>p.added),roots=both.flatMap(p=>p.mates),skins=both.map(p=>p.face.id);if(new Set(added.map(p=>p.id)).size!==added.length)continue;
  groups.push({view,part:a.part,added,roots,skins,rootCount:a.contacts+b.contacts,positions:both.map(p=>p.face.position),cosmeticOnly:true});
 }
 stats.pairs=groups.length;return {groups,stats};
}
/* Bounded lateral/vertical relay from existing rooted native surfaces. The
 * terminal face is cosmetic, but the carrier must have >=2 exact roots and
 * no socket farther than 3.01 studs from a root in its own plate plane. */
function relayProposals(l,view,tag,zone){
 const sign=(l.source.frontEnd==='right'?1:-1)*(view==='front'?1:-1),normal=mul(X,sign),L=l.dimensions.lengthStuds,near=p=>Math.abs(p[0]-(sign>0?L:0))<=Math.min(10,L*.22),placed=l.placements.map(C.place),v=C.validateAssembly(l.placements),usedPorts=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),roots=new Map(),seen=new Set(),options=new Map(),stats={view,roots:0,trials:0,carriers:0,terminalTrials:0,faces:0,pairs:0};
 if(!v.ok||!['front','rear'].includes(view)||!zone||![zone.yMin,zone.yMax,zone.zMin,zone.zMax].every(Number.isFinite))throw Error('Valid fixed source search zone required');
 const at=p=>p[1]>=zone.yMin-.6&&p[1]<=zone.yMax+.6&&Math.abs(p[2])>=zone.zMin-.6&&Math.abs(p[2])<=zone.zMax+.6;
 for(const p of placed)for(const t of p.ports)if(t.type==='round'&&t.depth===1&&Math.abs(t.axis[0])===1&&near(t.center)&&!usedPorts.has(t.id)){const c=add(t.center,normal,.5);if(!roots.has(key(c)))roots.set(key(c),{type:'pin',t,c,owner:p.id});}
 for(const p of placed)for(const t of p.studs)if(same(t.normal,normal)&&near(t.center)&&!usedStuds.has(t.id))roots.set(key(t.center),{type:'stud',t,c:t.center,owner:p.id});
 stats.roots=roots.size;stats.rejected={};const reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;let serial=0;
 for(const [axis,along] of [[Y,mul(Z,sign)],[mul(Z,-sign),Y]])for(const r of roots.values())for(const [part,len,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['11212',3,3],['3034',8,2],['3666',6,1]])for(let i=0;i<len;i++)for(let j=0;j<w;j++){
  const pos=add(add(add(r.c,normal,.4),along,-i),axis,-j),k=part+'|'+key(pos)+'|'+key(along);if(seen.has(k))continue;seen.add(k);stats.trials++;
  const id=tag+'-carrier-'+serial++,carrier=raw(id,part,pos,axis,along),p=C.place(carrier),a=p.sockets.map(s=>roots.get(key(s.center))).filter(Boolean);
  if(a.length<(len>=6?3:2)){reject('root count');continue;}if(!p.studs.some(s=>at(s.center))){reject('outside source zone');continue;}if(p.sockets.some(s=>!same(s.normal,normal)||Math.min(...a.map(q=>Math.max(Math.abs(s.center[1]-q.c[1]),Math.abs(s.center[2]-q.c[2]))))>3.01)){reject('unrooted reach');continue;}if(p.cells.some(c=>!Body.boxFits(l,c.box,true))){reject('target bounds');continue;}if(p.cells.some(c=>!Body.reserveFits(l,c.box))){reject('mechanical reserve');continue;}if(p.cells.some(c=>Skin._solidHit(c,solid))){reject('existing geometry overlap');continue;}
  const pins=[],mates=[];for(const q of a){if(q.type==='stud')mates.push({type:'stud-clutch',shaft:q.owner,host:carrier.id,stud:q.t.id});else{const pin=raw(id+'-pin-'+pins.length,'4274',q.t.center,normal,along);pins.push(pin);mates.push({type:'stud-pin-joint',shaft:pin.id,host:q.owner,port:q.t.index},{type:'stud-clutch',shaft:pin.id,host:carrier.id,stud:pin.id+':stud:0'});}}
  if(!B.audit(pins.concat(carrier)).complete)continue;stats.carriers++;
  const studs=new Map(p.studs.map(s=>[key(s.center),s])),terminalSeen=new Set();
  for(const [fa,fl] of [[Y,mul(Z,sign)],[mul(Z,-sign),Y]])for(const t of p.studs.filter(s=>at(s.center)))for(const [fp,n] of [['3069b',2],['3070b',1],['98138',1]])for(let k=0;k<n;k++){
   const where=add(add(t.center,normal,.4),fl,-k),tk=fp+'|'+key(where)+'|'+key(fl);if(terminalSeen.has(tk))continue;terminalSeen.add(tk);stats.terminalTrials++;
   const face=raw(id+'-face-'+stats.terminalTrials,fp,where,fa,fl),g=C.place(face),contacts=g.sockets.map(s=>studs.get(key(s.center)));if(contacts.length!==n||contacts.some(q=>!q)||g.sockets.some(s=>!same(s.normal,normal))||g.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||Skin._solidHit(c,solid)||p.cells.some(d=>C.cellOverlap(c,d)))||!B.audit([face]).complete)continue;
   const ks=skey(g.sockets.map(s=>s.center)),ms=skey(g.sockets.map(s=>mirror(s.center))),cs=skey(p.sockets.map(s=>s.center)),cms=skey(p.sockets.map(s=>mirror(s.center)));
   if(ks===ms||cs===cms)continue;
   const all=pins.concat(carrier,face),r=mates.concat(contacts.map(s=>({type:'stud-clutch',shaft:carrier.id,host:face.id,stud:s.id}))),k=part+'|'+cs+'|'+fp+'|'+ks;
   options.set(k,{part:fp,carrierPart:part,p,g,face,ks,ms,cs,cms,added:all,mates:r,contacts:n,carrierRoots:a.length});stats.faces++;
  }
 }
 const groups=[],paired=new Set();
 for(const a of options.values()){const k=a.carrierPart+'|'+a.cs+'|'+a.part+'|'+a.ks,m=a.carrierPart+'|'+a.cms+'|'+a.part+'|'+a.ms,b=options.get(m);if(!b||paired.has(k)||a.p.cells.some(x=>b.p.cells.some(y=>C.cellOverlap(x,y)))||a.g.cells.some(x=>b.g.cells.some(y=>C.cellOverlap(x,y))))continue;paired.add(k);paired.add(m);const both=[a,b],added=both.flatMap(p=>p.added),roots=both.flatMap(p=>p.mates),skins=both.map(p=>p.face.id);if(new Set(added.map(p=>p.id)).size!==added.length)continue;groups.push({view,part:a.part,carrierPart:a.carrierPart,added,roots,skins,rootCount:a.contacts+b.contacts,carrierRoots:a.carrierRoots+b.carrierRoots,positions:both.map(p=>p.face.position),cosmeticOnly:true});
 }
 stats.pairs=groups.length;return {groups,stats};
}
module.exports=Object.freeze({proposals,relayProposals});
