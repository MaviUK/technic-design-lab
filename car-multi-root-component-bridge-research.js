/* Research only: add exact extra root pins to existing two-root stock
 * bridge poses. No source suitability, assembly access, load or physical
 * fit inference. Pair enumeration and its original controls remain intact. */
'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),G=require('./car-component-bridge-research');
const flags={physicalFitCertified:false,independentCADAccepted:false,sourceRoleAccepted:false,releaseEligible:false};
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,add=(a,b,n=1)=>a.map((x,i)=>round(x+n*b[i])),axis=a=>a.findIndex(x=>Math.abs(x)>.999999),key=(p,a)=>p.map(round).join(',')+'/'+axis(a),isRound=q=>q.type==='round'&&q.depth===1&&axis(q.axis)>=0,ortho=a=>dirs.find(b=>dot(a,b)===0);
function predict(count,options){const p=Array.from({length:count},(_,i)=>i),find=i=>p[i]===i?i:(p[i]=find(p[i]));for(const o of options)for(const n of o.components.slice(1))p[find(n)]=find(o.components[0]);return new Set(p.map((_,i)=>find(i))).size;}
function extend(raw,pairs,{near=()=>true,maxRoots=4,maxPairs=10000,maxOptions=15000,maxExplored=50000,tag='multi-bridge'}={}){
 A(Array.isArray(raw)&&Array.isArray(pairs)&&typeof near==='function'&&Number.isInteger(maxRoots)&&maxRoots>=3&&maxRoots<=4&&[maxPairs,maxOptions,maxExplored].every(n=>Number.isInteger(n)&&n>0&&n<=100000)&&/^[a-zA-Z0-9.-]{1,60}$/.test(tag));
 const v=C.validateAssembly(raw);A(v.components.length>1&&v.issues.every(x=>x.code==='DISCONNECTED')&&B.verifyRoundTrip(raw).unchanged);
 const component=new Map(v.components.flatMap((a,i)=>a.map(id=>[id,i]))),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),rawIds=new Set(raw.map(r=>r.id)),free=new Map(),options=new Map(),seenPair=new Set(),stats={components:v.components.length,seedPairs:0,explored:0,three:0,four:0,duplicate:0,limit:false};
 if(v.components.length<3)return {options:[],groups:[],stats,...flags};
 for(const r of raw){const p=C.place(r);for(const q of p.ports){if(!isRound(q)||used.has(q.id)||!near(q.center))continue;const k=key(q.center,q.axis),list=free.get(k)??[];list.push({...q,component:component.get(p.id)});free.set(k,list);}}
 let serial=0;const id=()=>{let s;do{s=tag+'-'+serial++}while(rawIds.has(s));return s;};
 function emit(o,extra){
  if(options.size>=maxOptions){stats.limit=true;return;}
  const beam=o.added.find(p=>!C.place(p).rod),map=new Map(o.added.map(p=>[p.id,id()])),added=o.added.map(p=>({...p,id:map.get(p.id)})),roots=o.roots.map(r=>({shaft:map.get(r.shaft),host:map.get(r.host)??r.host,port:r.port})),hosts=o.hosts.map(x=>({...x}));
  for(const x of extra){const pin=id(),dir=x.direction;added.push({id:pin,part:'2780',position:add(x.host.center,dir,.5),axis:dir,along:ortho(dir),colour_key:'unspecified'});roots.push({shaft:pin,host:x.host.owner,port:x.host.index},{shaft:pin,host:map.get(beam.id),port:x.port.index});hosts.push(x.host);}
  if(raw.length+added.length>C.MAX||!B.audit(added).complete)return;
  const comps=[...new Set(hosts.map(h=>h.component))].sort((a,b)=>a-b);A(comps.length===hosts.length&&roots.length===hosts.length*2);
  const sig=G.signature(added,hosts);if(options.has(sig)){stats.duplicate++;return;}
  const mir=G.signature(added,hosts,true);options.set(sig,{kind:'multi-stock',added,roots,hosts:hosts.map(q=>({id:q.id,owner:q.owner,index:q.index,center:q.center,axis:q.axis,component:q.component})),components:comps,sig,mirror:mir});stats[comps.length===3?'three':'four']++;
 }
 outer:for(const o of pairs){
  if(o.kind!=='stock')continue;
  A(o.hosts.length===2&&o.roots.length===4&&o.added.length===3&&new Set(o.hosts.map(h=>component.get(h.owner))).size===2&&o.hosts.every(h=>component.get(h.owner)===h.component));
  if(seenPair.has(o.sig))continue;seenPair.add(o.sig);if(stats.seedPairs>=maxPairs||stats.limit){stats.limit=true;break;}stats.seedPairs++;
  const beam=o.added.find(p=>!C.place(p).rod);A(beam);
  const originalComps=new Set(o.hosts.map(h=>h.component)),originalOwners=new Set(o.hosts.map(h=>h.owner)),seatedPorts=new Set(o.roots.filter(r=>r.host===beam.id).map(r=>r.port)),candidates=[];
  for(const q of C.place(beam).ports){if(!isRound(q)||seatedPorts.has(q.index))continue;for(const d of dirs.filter(a=>Math.abs(dot(a,q.axis))===1)){const list=free.get(key(add(q.center,d,-1),q.axis))??[];for(const h of list){if(originalComps.has(h.component)||originalOwners.has(h.owner))continue;candidates.push({port:q,host:h,direction:d});}}}
  for(let i=0;i<candidates.length;i++){const x=candidates[i];if(stats.explored++>=maxExplored){stats.limit=true;break outer;}emit(o,[x]);if(stats.limit)break outer;
   if(maxRoots<4||v.components.length<4)continue;for(let j=i+1;j<candidates.length;j++){const y=candidates[j];if(x.port.index===y.port.index||x.host.component===y.host.component||x.host.owner===y.host.owner)continue;if(stats.explored++>=maxExplored){stats.limit=true;break outer;}emit(o,[x,y]);if(stats.limit)break outer;}
  }
 }
 const groups=[],seen=new Set();
 for(const a of options.values()){if(seen.has(a.sig))continue;const b=options.get(a.mirror);if(!b)continue;const self=a.sig===a.mirror,o=self?[a]:[a,b],added=o.flatMap(q=>q.added),hosts=o.flatMap(q=>q.hosts);
  if(raw.length+added.length>C.MAX||new Set(added.map(p=>p.id)).size!==added.length||new Set(hosts.map(h=>h.id)).size!==hosts.length)continue;
  seen.add(a.sig);seen.add(b.sig);groups.push({kind:'multi-stock',added,roots:o.flatMap(q=>q.roots),hosts,componentSets:o.map(q=>q.components),predictedComponents:predict(v.components.length,o),selfSymmetric:self,signature:a.sig});
 }
 return {schema:'multi-root-component-bridge-research-v1',options:[...options.values()],groups,stats:{...stats,groups:groups.length},...flags};
}
module.exports=Object.freeze({extend,predict});
