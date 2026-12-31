/* Deterministic topology-diverse bounded proposal portfolio (research).
 * It changes which nominal candidates are searched, not any geometry,
 * source, connection, access or independent acceptance condition. */
'use strict';
const A=require('node:assert/strict');
const uniq=a=>[...new Set(a)],lex=(a,b)=>a.localeCompare(b),sorted=a=>a.slice().sort(lex);
function partition(count,group){
 A(Number.isInteger(count)&&count>0&&group);
 const p=Array.from({length:count},(_,i)=>i),find=i=>p[i]===i?i:(p[i]=find(p[i])),sets=group.componentSets??group.pairs;
 A(Array.isArray(sets)&&sets.length>0);
 for(const set of sets){A(Array.isArray(set)&&set.length>=2&&set.every(x=>Number.isInteger(x)&&x>=0&&x<count));for(const x of set.slice(1))p[find(x)]=find(set[0]);}
 const bins=new Map();for(let i=0;i<count;i++){const r=find(i),row=bins.get(r)??[];row.push(i);bins.set(r,row);}const rows=[...bins.values()].sort((a,b)=>a[0]-b[0]);A(rows.length===group.predictedComponents);
 return rows.map(a=>a.join(',')).join('|');
}
function key(count,group,restoreKeys){
 const restored=sorted(uniq(group.hosts.map(h=>h.id).filter(x=>restoreKeys.has(x))));
 return partition(count,group)+'/'+restored.join(',')+'/'+(group.kind??'pair');
}
function choose(ranked,{cap,head,identity,family}){
 A(Array.isArray(ranked)&&Number.isInteger(cap)&&cap>0&&Number.isInteger(head)&&head>=0&&head<=cap&&typeof identity==='function'&&typeof family==='function');
 const rows=[],seen=new Set(),families=new Set(),deferred=[];
 const put=r=>{const id=identity(r);A(typeof id==='string'&&id.length>0);if(seen.has(id))return false;seen.add(id);families.add(family(r));rows.push(r);return true;};
 let i=0;for(;i<ranked.length&&rows.length<head;i++)put(ranked[i]);
 for(;i<ranked.length&&rows.length<cap;i++){const r=ranked[i],id=identity(r);if(seen.has(id))continue;const f=family(r);if(families.has(f)){deferred.push(r);continue;}put(r);}
 for(const r of deferred){if(rows.length>=cap)break;put(r);}
 // If we filled capacity in the diversity pass, we intentionally stop.
 // Otherwise all ranked rows were visited and the remaining best repeats
 // are the deferred ones. No item outside the input may be introduced.
 return rows.slice(0,cap);
}
function actualFamily(validation,originalIds,mates,restoration,kind){
 A(validation&&Array.isArray(validation.components)&&originalIds instanceof Set&&restoration instanceof Set);
 const seen=new Set(),rows=validation.components.map(g=>sorted(g.filter(id=>originalIds.has(id)))).filter(g=>g.length).map(g=>{for(const id of g){A(!seen.has(id));seen.add(id);}return g.join(',');}).sort(lex);
 A(seen.size===originalIds.size);
 const restored=sorted(uniq(mates.map(m=>m.host+':'+m.port).filter(k=>restoration.has(k))));
 return rows.join('|')+'/'+restored.join(',')+'/'+kind;
}
module.exports=Object.freeze({partition,key,choose,actualFamily});
