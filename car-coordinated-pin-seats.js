/* Coordinated exact original pin-seat changes. Research-only, no relaxed
 * pin engagement, disconnected body acceptance or inferred physical fit. */
'use strict';
const C=require('./connections');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b)=>Math.abs(a-b)<1e-7,dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),mid=(a,b)=>a.map((x,i)=>(x+b[i])/2),axes=[[1,0,0],[0,1,0],[0,0,1]],eq=(a,b)=>same(a.slice().sort(),b.slice().sort()),links=(v,id)=>v.mates.filter(m=>m.shaft===id&&m.type==='pin-joint'),hostIds=m=>m.map(x=>x.host).sort(),sig=m=>[m.shaft,m.host,m.port,m.type,m.friction??null,m.stud??null].join('|'),pose=p=>JSON.stringify([p.part,p.position,p.axis.map(Math.abs)]),portKey=(h,i)=>h+'/'+i;
function options(raw,eligible,locked=new Set(),impact=new Map()){
 const v=C.validateAssembly(raw);if(!v.ok)throw Error('Initial exact assembly must remain valid');
 const by=new Map(raw.map(p=>[p.id,p])),placed=new Map(raw.map(p=>[p.id,C.place(p)])),occupied=new Map(),out=[],seen=new Set();
 for(const m of v.mates)if(Number.isInteger(m.port)){const k=portKey(m.host,m.port);if(!occupied.has(k))occupied.set(k,[]);occupied.get(k).push(m.shaft);}
 const movable=new Set([...eligible].filter(id=>!locked.has(id)&&by.get(id)?.part==='2780'&&links(v,id).length===2&&new Set(hostIds(links(v,id))).size===2));
 for(const id of movable){
  const p=by.get(id),[a,b]=links(v,id).map(m=>placed.get(m.host));if(!a?.ports||!b?.ports)continue;
  for(const u of a.ports)for(const w of b.ports){
   if(u.type!=='round'||w.type!=='round'||!near(u.depth,1)||!near(w.depth,1)||!near(Math.abs(dot(u.axis,w.axis)),1))continue;
   const d=sub(u.center,w.center);if(!near(Math.hypot(...d),1)||!near(Math.abs(dot(d,u.axis)),1))continue;
   const seats=[portKey(a.id,u.index),portKey(b.id,w.index)],requires=[...new Set(seats.flatMap(k=>occupied.get(k)||[]).filter(k=>k!==id))].sort();if(requires.some(k=>!movable.has(k)))continue;
   const position=mid(u.center,w.center),axis=near(Math.abs(dot(p.axis,u.axis)),1)?p.axis.slice():u.axis.slice(),along=near(dot(p.along,axis),0)?p.along.slice():axes.find(x=>near(dot(x,axis),0)).slice(),q={...p,position,axis,along};
   if(pose(p)===pose(q))continue;const key=JSON.stringify([id,position,axis.map(Math.abs)]);if(seen.has(key))continue;seen.add(key);
   out.push({id,from:p,to:q,hosts:[a.id,b.id].sort(),seats,requires,key,impact:impact.get(id)||0,distance:Math.hypot(...sub(p.position,position))});
  }
 }
 return out.sort((a,b)=>b.impact-a.impact||a.distance-b.distance||a.key.localeCompare(b.key));
}
function mirrored(a,b){const p=a.from,q=b.from,u=a.to,v=b.to;return p.position[0]===q.position[0]&&p.position[1]===q.position[1]&&p.position[2]===-q.position[2]&&p.position[2]!==0&&u.position[0]===v.position[0]&&u.position[1]===v.position[1]&&u.position[2]===-v.position[2]&&same(p.axis.map(Math.abs),q.axis.map(Math.abs))&&same(u.axis.map(Math.abs),v.axis.map(Math.abs));}
function groupOK(group){
 const ids=new Set(group.map(x=>x.id)),seats=group.flatMap(x=>x.seats);
 return ids.size===group.length&&new Set(seats).size===seats.length&&group.every(x=>x.requires.every(id=>ids.has(id)))&&!eq(group.map(x=>pose(x.from)),group.map(x=>pose(x.to)));
}
function plans(rows,{pairLimit=72,singleLimit=24}={}){
 const single=rows.filter(x=>groupOK([x])).slice(0,singleLimit).map(x=>[x]),pairs=[];
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=rows[i],b=rows[j],g=[a,b];if(!groupOK(g))continue;
   const coupled=a.requires.includes(b.id)||b.requires.includes(a.id),mirror=mirrored(a,b),common=a.hosts.some(h=>b.hosts.includes(h));
   pairs.push({g,coupled,mirror,common,impact:a.impact+b.impact,distance:a.distance+b.distance});
 }
 pairs.sort((a,b)=>Number(b.coupled)-Number(a.coupled)||Number(b.mirror)-Number(a.mirror)||Number(b.common)-Number(a.common)||b.impact-a.impact||a.distance-b.distance||JSON.stringify(a.g.map(x=>x.key)).localeCompare(JSON.stringify(b.g.map(x=>x.key))));
 return [...pairs.slice(0,pairLimit).map(x=>x.g),...single];
}
// Keep every original non-moved placement byte-identical and all exact
// original pin hosts/mate records. A connected retained backbone is required
// for the source triangle clash gate; no component or static policy waived.
function apply(original,moves){
 const v0=C.validateAssembly(original);if(!v0.ok)throw Error('Invalid original geometry');
 const retained=original.filter(p=>!moves.has(p.id)),raw=original.map(p=>moves.get(p.id)??p),v=C.validateAssembly(raw);
 if(!v.ok||v.components.length!==1||!C.validateAssembly(retained).ok||moves.size===0)return null;
 if([...moves].some(([id,q])=>q.id!==id||q.part!=='2780'||original.find(p=>p.id===id)?.part!==q.part))return null;
 if(!eq(v.mates.filter(m=>!moves.has(m.shaft)).map(sig),v0.mates.filter(m=>!moves.has(m.shaft)).map(sig)))return null;
 for(const id of moves.keys()){const a=links(v,id),b=links(v0,id);if(a.length!==2||b.length!==2||!same(hostIds(a),hostIds(b)))return null;}
 return {raw,retained,validation:v};
}
function metrics(report){
 const groups=report.blockedCore??[];let minBlocked=0,mandatory=0;
 for(const g of groups){const paths=g.paths??[];if(!paths.length)continue;const ids=paths.map(p=>new Set(p.blockers.map(b=>b.groupId)));minBlocked+=Math.min(...ids.map(s=>s.size));mandatory+=[...ids[0]].filter(id=>ids.every(s=>s.has(id))).length;}
 return {residual:report.stats.residualParts,minBlocked,mandatory};
}
module.exports=Object.freeze({options,plans,apply,metrics,mirrored,groupOK});
