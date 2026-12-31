/* Research only. Deterministic spatially diverse search of the same real
 * multi-rooted stock additions; no change to source/role/access gates. */
(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.TechnicBalancedCladdingPortfolio=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';const A=(v)=>{if(!v)throw Error('Invalid cladding portfolio');};
function family(g,dimensions){
  const p=g.added.find(p=>g.skins.includes(p.id));A(p&&Array.isArray(p.position)&&p.position.length===3&&g.normal?.length===3&&Number.isFinite(dimensions.lengthStuds)&&dimensions.lengthStuds>0&&Number.isFinite(dimensions.heightStuds)&&dimensions.heightStuds>0);
  const bucket=(n,span,count)=>Math.max(0,Math.min(count-1,Math.floor(count*n/span)));
  const longitudinal=bucket(p.position[0],dimensions.lengthStuds,6),height=bucket(p.position[1],dimensions.heightStuds,3),plane=g.face??(g.normal[1]?'upper':g.normal[2]?'side':'end'),direction=p.along.map(Math.abs).join(',');
  return [plane,longitudinal,height,direction,g.part].join('|');
}
function select(ranked,{cap,head,identity,family}){
  A(Array.isArray(ranked)&&Number.isInteger(cap)&&cap>0&&Number.isInteger(head)&&head>=0&&head<=cap);
  const result=[],seen=new Set(),before=new Map(),queues=new Map();
  for(const item of ranked){const key=identity(item);if(before.has(key))continue;before.set(key,item);const f=family(item);if(!queues.has(f))queues.set(f,[]);queues.get(f).push(item);}
  const put=item=>{const key=identity(item);if(seen.has(key)||result.length>=cap)return false;seen.add(key);result.push(item);return true;};
  for(const item of before.values()){if(result.length>=head)break;put(item)}
  // Prefer families not already represented by the head; then equalize
  // coverage with one group per family per round, preserving source order.
  const counts=new Map([...queues.keys()].map(k=>[k,0]));for(const item of result)counts.set(family(item),counts.get(family(item))+1);
  const cursor=new Map([...queues.keys()].map(k=>[k,0])),order=[...queues.keys()];
  while(result.length<Math.min(cap,before.size)){
    const active=order.filter(f=>{const q=queues.get(f);let i=cursor.get(f);while(i<q.length&&seen.has(identity(q[i])))i++;cursor.set(f,i);return i<q.length;});if(!active.length)break;
    active.sort((a,b)=>counts.get(a)-counts.get(b));
    for(const f of active){if(result.length>=cap)break;const i=cursor.get(f);if(put(queues.get(f)[i]))counts.set(f,counts.get(f)+1);cursor.set(f,i+1);}
  }
  return result;
}
const groupIdentity=g=>g.skins.join('|'),stats=(rows,d)=>({options:rows.length,families:new Set(rows.map(g=>family(g,d))).size,planes:[...new Set(rows.map(g=>g.face??(g.normal[1]?'upper':g.normal[2]?'side':'end')))].sort(),parts:[...new Set(rows.map(g=>g.part))].sort()});
return Object.freeze({family,select,groupIdentity,stats});});
