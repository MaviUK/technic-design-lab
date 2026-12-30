/* Research-only two-dimensional native stud/round-bore bridge portfolio.
 * It crosses a retained cut through a plate plane, not a parallel beam.
 * All candidates require the existing exact graph, source and access gates. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork'),Support=require('./car-nominal-support-paths');
const axes=[[1,0,0],[0,1,0],[0,0,1]],neg=a=>a.map(x=>-x||0),mirror=a=>[a[0],a[1],-a[2]||0],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],key=a=>a.map(x=>Math.round(x*1e6)).join(','),same=(a,b)=>key(a)===key(b),add=(a,b,t=1)=>a.map((x,i)=>Math.round((x+b[i]*t)*1e6)/1e6||0),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),specs=[['3021',3,2],['3020',4,2],['11212',3,3]],protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
function cutRelevance(g,hosts,critical){const pairs=new Set();for(let a=0;a<hosts.length;a++)for(let b=a+1;b<hosts.length;b++){const u=hosts[a],v=hosts[b];if(u===v)continue;const A=g.membership.get(u),D=g.membership.get(v);if(!A||!D)continue;for(const k of new Set([...A,...D])){if(!critical.has(k)||A.has(k)===D.has(k))continue;const cut=g.cuts[k];if(cut.skipPart===u||cut.skipPart===v)continue;pairs.add(k);}}return [...pairs].reduce((n,k)=>n+g.cuts[k].count,0);}
function proposals(l,g,tag,critical,{limit=180}={}){
 const stats={freeSeats:0,footprints:0,criticalFootprints:0,nativeClear:0,mirrored:0},oldRoles={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},protectedIds=new Set(l.researchWindowInsert?.skinIds??[]),usedPorts=new Set(g.validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(g.validation.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(g.placed.flatMap(p=>p.cells)),ground=l.mount.groundPlaneStuds??0,L=l.dimensions.lengthStuds,found=[];
 const nearHull=box=>box.min[0]>=-.5&&box.max[0]<=L+.5&&[box.min[0],(box.min[0]+box.max[0])/2,box.max[0]].every(x=>{const s=l.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return s&&[s.top,s.bottom,s.planWidth].every(Number.isFinite)&&box.max[1]<=ground+s.top+.5&&box.min[1]>=ground+s.bottom-.5&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<=s.planWidth/2+.5;});
 let serial=0;for(const direction of axes)for(const sign of [-1,1]){
  const normal=direction.map(v=>v*sign),along=axes.find(x=>dot(x,normal)===0),axis=cross(along,normal),roots=new Map(),push=(p,r)=>{const k=key(p),a=roots.get(k)??[];a.push({...r,c:p});roots.set(k,a);},seat=p=>{const a=roots.get(key(p));return a?.length===1?a[0]:null;};
  for(const h of g.placed){if(protectedRoles.has(oldRoles[h.id])||protectedIds.has(h.id))continue;for(const t of h.ports)if(t.type==='round'&&t.depth===1&&!usedPorts.has(t.id)&&Math.abs(dot(t.axis,normal))>.99)push(add(t.center,normal,.5),{mode:'pin',t,host:h.id});for(const t of h.studs??[])if(!usedStuds.has(t.id)&&same(t.normal,normal))push(t.center,{mode:'stud',t,host:h.id});}
  const available=[...roots.values()].filter(r=>r.length===1).map(r=>r[0]);stats.freeSeats+=available.length;const footprints=new Set();
  for(const root of available)for(const [part,n,w] of specs)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
    const pos=add(add(add(root.c,normal,.4),along,-i),axis,-j),sig=part+'|'+key(pos);if(footprints.has(sig))continue;footprints.add(sig);stats.footprints++;
    const base=add(pos,normal,-.4),quick=[];for(let x=0;x<n;x++)for(let y=0;y<w;y++){const a=seat(add(add(base,along,x),axis,y));if(a)quick.push(a);}const hosts=[...new Set(quick.map(q=>q.host))],risk=cutRelevance(g,hosts,critical);if(quick.length<2||hosts.length<2||!risk)continue;stats.criticalFootprints++;
    const id=tag+'-plate-'+serial++,plate=raw(id,part,pos,axis,along);let p;try{p=C.place(plate);}catch{continue;}const anchors=p.sockets.map(t=>seat(t.center)).filter(Boolean);
    if(anchors.length!==quick.length||anchors.length<2||new Set(anchors.map(a=>a.host)).size<2||!cutRelevance(g,anchors.map(a=>a.host),critical))continue;
    // Do not bridge to a mere corner root. Both dimensions must be
    // supported across the footprint or be within one stud of a root.
    const b=[along,axis].map(a=>p.sockets.map(t=>dot(a,t.center))),a=[along,axis].map(v=>anchors.map(t=>dot(v,t.c)));if(b.some((q,i)=>Math.min(...a[i])-Math.min(...q)>1.01||Math.max(...q)-Math.max(...a[i])>1.01)||Math.max(...a[0])-Math.min(...a[0])<1||Math.max(...a[1])-Math.min(...a[1])<1)continue;
    if(!p.cells.every(c=>nearHull(c.box)&&Body.reserveFits(l,c.box)&&!Skin._solidHit(c,solid)))continue;
    const pins=anchors.filter(a=>a.mode==='pin'),addPins=pins.map((a,i)=>raw(id+'-pin-'+i,'4274',a.t.center,normal,along)),mates=anchors.filter(a=>a.mode==='stud').map(a=>({type:'stud-clutch',shaft:a.host,host:plate.id,stud:a.t.id})).concat(pins.flatMap((a,i)=>[{type:'stud-pin-joint',shaft:addPins[i].id,host:a.host,port:a.t.index},{type:'stud-clutch',shaft:addPins[i].id,host:plate.id,stud:addPins[i].id+':stud:0'}])),added=addPins.concat(plate),sock=cs=>cs.map(key).sort().join(';');
    if(!B.audit(added).complete||new Set(added.map(q=>q.id)).size!==added.length)continue;stats.nativeClear++;found.push({part,normal,p,plate,added,roots:mates,hosts:anchors.map(a=>a.host),risk,ks:sock(p.sockets.map(t=>t.center)),ms:sock(p.sockets.map(t=>mirror(t.center)))});
  }
 }
 const pk=(part,n,s)=>part+'|'+key(n)+'|'+s,map=new Map(found.map(x=>[pk(x.part,x.normal,x.ks),x])),seen=new Set(),output=[];
 for(const a of found){const k=pk(a.part,a.normal,a.ks),mk=pk(a.part,mirror(a.normal),a.ms);if(seen.has(k))continue;const b=map.get(mk);if(!b)continue;seen.add(k);seen.add(mk);const self=k===mk,group=self?[a]:[a,b],added=group.flatMap(x=>x.added),roots=group.flatMap(x=>x.roots),hosts=group.flatMap(x=>x.hosts),risk=cutRelevance(g,hosts,critical);
  if(!risk||!self&&a.p.cells.some(c=>b.p.cells.some(d=>C.cellOverlap(c,d)))||l.placements.length+added.length>C.LEGACY_GENERATION_MAX||new Set(added.map(x=>x.id)).size!==added.length||new Set(roots.filter(r=>r.type==='stud-pin-joint').map(r=>r.host+':'+r.port)).size!==roots.filter(r=>r.type==='stud-pin-joint').length)continue;
  stats.mirrored++;output.push({added,roots,hosts,braces:group.map(x=>x.plate.id),risk:{count:risk,part:risk,mate:0},part:a.part,plateBridge:true});
 }
 output.sort((a,b)=>b.risk.count-a.risk.count||a.added.length-b.added.length);return {groups:output.slice(0,limit),stats};
}
module.exports=Object.freeze({proposals,cutRelevance});
