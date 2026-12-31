'use strict';
/* Research-only connection-graph redundancy analysis. Graph articulation is
 * not mechanical rigidity or load capacity. Only exact nominal pin seats are
 * searched, then checked by the full existing connection validator. */
const C=require('./connections');
function graph(raw,mates){
 const ids=raw.map(p=>p.id),size=ids.length,map=new Map(ids.map(id=>[id,new Set()]));
 if(!size||map.size!==size)throw Error('Graph requires unique nonempty placements');
 for(const m of mates){if(!map.has(m.shaft)||!map.has(m.host)||m.shaft===m.host)throw Error('Invalid connection graph edge');map.get(m.shaft).add(m.host);map.get(m.host).add(m.shaft);}
 let clock=0;const seen=new Map,low=new Map,subtree=new Map,articulation=[],bridges=[];
 function dfs(u,parent){seen.set(u,++clock);low.set(u,clock);subtree.set(u,1);const separated=[];let children=0;
  for(const v of map.get(u)){if(!seen.has(v)){children++;dfs(v,u);const n=subtree.get(v);subtree.set(u,subtree.get(u)+n);low.set(u,Math.min(low.get(u),low.get(v)));
   if(low.get(v)>seen.get(u))bridges.push({a:u,b:v,small:Math.min(n,size-n)});
   if(parent===null||low.get(v)>=seen.get(u))separated.push(n);
  }else if(v!==parent)low.set(u,Math.min(low.get(u),seen.get(v)));}
  if(parent!==null){const remain=size-1-separated.reduce((a,b)=>a+b,0);if(remain>0)separated.push(remain);}
  if((parent===null&&children>1)||(parent!==null&&separated.length>1)){if(separated.reduce((a,b)=>a+b,0)!==size-1)throw Error('Articulation component accounting mismatch');articulation.push({id:u,segments:separated.sort((a,b)=>a-b)});}
 }
 dfs(ids[0],null);if(seen.size!==size)throw Error('Graph requires a connected incumbent');
 return {edgeCount:[...map.values()].reduce((a,b)=>a+b.size,0)/2,bridges,articulation};
}
const fixedKinds=new Set(['beam','panel','frame','connector','thin-beam']),axisIndex=a=>{const nz=a.map((x,i)=>Math.abs(x)===1?i:-1).filter(i=>i>=0);return nz.length===1&&a.every((x,i)=>i===nz[0]||x===0)?nz[0]:-1;},key=(i,p)=>i+':'+p.map(x=>Math.round(x*1e6)).join(',');
function propose(raw,{includeHost,maxPairs=4000}={}){
 if(typeof includeHost!=='function')throw Error('Explicit fixed-host scope required');
 if(!Number.isSafeInteger(maxPairs)||maxPairs<1||maxPairs>20000)throw Error('Bounded search required');
 if(raw.length>=C.MAX)throw Error('Part capacity exceeded');
 const base=C.validateAssembly(raw);if(!base.ok||base.components.length!==1)throw Error('Valid connected incumbent required');
 const prior=graph(raw,base.mates),occupied=new Set(base.mates.filter(x=>Number.isInteger(x.port)).map(x=>x.host+':'+x.port)),free=raw.flatMap(p=>{const q=C.place(p);return fixedKinds.has(q.def.kind)&&includeHost(p,q)?q.ports.filter(t=>t.type==='round'&&t.depth===1&&axisIndex(t.axis)>=0&&!occupied.has(t.id)):[];});
 const buckets=new Map;for(const p of free){const k=key(axisIndex(p.axis),p.center);(buckets.get(k)||buckets.set(k,[]).get(k)).push(p);}
 const pairs=[],ranked=[],ids=new Set(raw.map(p=>p.id));
 outer:for(const p of free){const i=axisIndex(p.axis),target=p.center.slice();target[i]++;for(const q of buckets.get(key(i,target))||[]){if(p.owner===q.owner)continue;if(pairs.length>=maxPairs)break outer;const axis=[0,0,0],along=[0,0,0];axis[i]=1;along[(i+1)%3]=1;const id='nominal-redundancy-pin-'+pairs.length;if(ids.has(id))throw Error('Research ID collision');const added={id,part:'2780',position:p.center.map((x,j)=>(x+q.center[j])/2),axis,along,colour_key:'unspecified'},pair={p:p.id,q:q.id,owners:[p.owner,q.owner],raw:added};pairs.push(pair);
  const next=graph([...raw,added],[...base.mates,...pair.owners.map(host=>({shaft:id,host}))]),bridgeDelta=prior.bridges.length-next.bridges.length,articulationDelta=prior.articulation.length-next.articulation.length;
  if(bridgeDelta>0||articulationDelta>0){const left=new Set(next.articulation.map(x=>x.id));ranked.push({...pair,bridgeDelta,articulationDelta,removedArt:prior.articulation.map(x=>x.id).filter(x=>!left.has(x)),removedBridges:prior.bridges.filter(e=>!next.bridges.some(q=>q.a===e.a&&q.b===e.b||q.a===e.b&&q.b===e.a))});}
 }}
 ranked.sort((a,b)=>b.bridgeDelta-a.bridgeDelta||b.articulationDelta-a.articulationDelta||a.raw.id.localeCompare(b.raw.id));
 return {parts:raw.length,mates:base.mates.length,edges:prior.edgeCount,bridges:prior.bridges,articulation:prior.articulation,freePorts:free.length,pairCount:pairs.length,searchBound:maxPairs,possiblyLimited:pairs.length===maxPairs,ranked,physicalFitCertified:false,sourceRoleAccepted:false,releaseEligible:false};
}
function verify(raw,selected){
 if(!Array.isArray(selected)||!selected.length||raw.length+selected.length>C.MAX)throw Error('Invalid bounded additions');
 const base=C.validateAssembly(raw);if(!base.ok||base.components.length!==1)throw Error('Valid connected incumbent required');const prior=graph(raw,base.mates),placements=raw.concat(selected.map(x=>x.raw)),now=C.validateAssembly(placements);
 if(!now.ok||now.components.length!==1)return {eligible:false,issues:now.issues,physicalFitCertified:false};
 const g=graph(placements,now.mates),keep=new Set(now.mates.map(x=>JSON.stringify(x))),newMat=now.mates.filter(x=>selected.some(y=>y.raw.id===x.shaft)),oldMatesRetained=base.mates.every(x=>keep.has(JSON.stringify(x))),newCount=newMat.length;
 const exactSeats=selected.every(s=>{const rows=newMat.filter(x=>x.shaft===s.raw.id),seats=new Set(rows.map(x=>x.host+':'+x.port));return s.owners.length===2&&rows.length===2&&rows.every(x=>s.owners.includes(x.host)&&x.type==='pin-joint')&&seats.has(s.p)&&seats.has(s.q)&&s.p!==s.q;})&&newCount===selected.length*2;
 const articulationDelta=prior.articulation.length-g.articulation.length,bridgeDelta=prior.bridges.length-g.bridges.length;
 return {eligible:oldMatesRetained&&exactSeats&&bridgeDelta>=0&&articulationDelta>=0&&(bridgeDelta>0||articulationDelta>0),oldMatesRetained,exactSeats,parts:placements.length,mates:now.mates.length,bridges:g.bridges.length,articulation:g.articulation.length,bridgeDelta,articulationDelta,newMat,placements,physicalFitCertified:false,sourceRoleAccepted:false,independentCADAccepted:false,releaseEligible:false};
}
module.exports=Object.freeze({graph,propose,verify});
