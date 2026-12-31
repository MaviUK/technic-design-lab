/* Research-only exhaustive bounded cardinal rigid assembly search.
 * Enumerates every proper subset of <=10 groups, using the existing exact
 * path, subgroup static, partial-seat and replay rules. No geometry exemption. */
'use strict';
const labels=['+X','-X','+Y','-Y','+Z','-Z'],key=set=>[...set].sort().join('\0'),equal=(a,b)=>String(a)===String(b),LIMIT_GROUPS=10,LIMIT_PARTS=24;
function solve(ctx,initial){
 const stats={groups:initial.size,parts:ctx.parts(initial),states:0,subsets:0,pathTests:0,clusters:0,memoHits:0,scopeLimit:initial.size>LIMIT_GROUPS||ctx.parts(initial)>LIMIT_PARTS,complete:false};if(stats.scopeLimit)return {removals:null,stats};
 const memo=new Map(),clusterMemo=new Map();
 const clear=(set,active,dir)=>{stats.pathTests++;return [...set].every(id=>{const q=ctx.path(id,dir);return q&&q.blockers.every(b=>!active.has(b.groupId)||set.has(b.groupId));});};
 const getCluster=set=>{const k=key(set);if(clusterMemo.has(k))return clusterMemo.get(k);stats.clusters++;const c=ctx.clusterCheck(set);clusterMemo.set(k,c);return c;};
 function go(active){
   if(!active.size)return [];const k=key(active);
   if(memo.has(k)){stats.memoHits++;return memo.get(k);}
   stats.states++;const ids=[...active].sort(),N=ids.length,todo=[];
   for(let mask=1;mask<(1<<N);mask++){if(N>1&&mask===(1<<N)-1)continue;const set=new Set(ids.filter((_,i)=>mask&(1<<i)));todo.push(set);}
   todo.sort((a,b)=>a.size-b.size||key(a).localeCompare(key(b)));
   for(const set of todo){stats.subsets++;let check=null,inner=null,dir=null;
     if(set.size===1){const id=[...set][0];dir=labels.find(d=>{const q=ctx.path(id,d);return q&&ctx.singleDirections(id).some(a=>equal(a,q.direction))&&clear(set,active,d);});if(!dir)continue;}
     else {dir=labels.find(d=>clear(set,active,d));if(!dir)continue;check=getCluster(set);if(!check)continue;inner=go(set);if(inner===null||!inner.length)continue;}
     const rest=new Set([...active].filter(id=>!set.has(id))),tail=go(rest);if(tail===null)continue;
     const step=ctx.move(set,active,dir,inner,check),answer=[step,...tail];memo.set(k,answer);return answer;
   }
   memo.set(k,null);return null;
 }
 const removals=go(initial);stats.complete=removals!==null;return {removals,stats};
}
module.exports={solve,LIMIT_GROUPS,LIMIT_PARTS};
