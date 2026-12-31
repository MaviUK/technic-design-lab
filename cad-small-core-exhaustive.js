/* Research-only exhaustive bounded cardinal rigid assembly search.
 * Enumerates every proper subset of <=10 groups, using the existing exact
 * path, subgroup static, partial-seat and replay rules. No geometry exemption. */
'use strict';
const labels=['+X','-X','+Y','-Y','+Z','-Z'],key=set=>[...set].sort().join('\0'),equal=(a,b)=>String(a)===String(b),LIMIT_GROUPS=10,LIMIT_PARTS=24;
function legacySolve(ctx,initial){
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

/*
 * Extended exact blocker-closed subset search. For a fixed active set and
 * direction a removable rigid subset is necessarily closed under every active
 * blocker. The closure of each included group is contained in the subset.
 * Conversely, a union of valid directed closures has no external blockers.
 * Thus enumerating unions of individual closures is complete for the same
 * finite cardinal path model. Static connectedness, internal construction,
 * boundary mates and replay remain delegated to the existing context.
 *
 * The deterministic work budget is not evidence of impossibility. A completed
 * sequence always has all the usual independent replay/native gates.
 */
const LEGACY_LIMIT_GROUPS=10,EXTENDED_LIMIT_GROUPS=16,DEFAULT_BUDGET=Object.freeze({unions:3000000,states:20000,clusters:6000});
function solveExtended(ctx,initial,budget=DEFAULT_BUDGET){
 const ids=[...initial].sort(),N=ids.length,stats={groups:N,parts:ctx.parts(initial),states:0,subsets:0,pathTests:0,clusters:0,memoHits:0,closureUnions:0,closedSubsets:0,budgetLimited:false,exhausted:false,scopeLimit:N>EXTENDED_LIMIT_GROUPS||ctx.parts(initial)>LIMIT_PARTS,complete:false,method:'exact-directed-blocker-closure-unions-v1',budget:{...budget}};
 if(stats.scopeLimit)return {removals:null,stats};
 if(!['unions','states','clusters'].every(k=>Number.isInteger(budget[k])&&budget[k]>=1&&budget[k]<=DEFAULT_BUDGET[k]))throw Error('Invalid deterministic exact subset budget.');
 const positions=new Map(ids.map((id,i)=>[id,i])),full=(1<<N)-1,bit=i=>1<<i,index=x=>31-Math.clz32(x),members=mask=>{const s=new Set();for(let m=mask;m;m&=m-1)s.add(ids[index(m&-m)]);return s;},size=mask=>{let n=0;for(let m=mask;m;m&=m-1)n++;return n;};
 const pathMasks=labels.map(dir=>ids.map(id=>{const p=ctx.path(id,dir);if(!p)return null;return {blockers:p.blockers.reduce((m,b)=>positions.has(b.groupId)?m|bit(positions.get(b.groupId)):m,0),single:ctx.singleDirections(id).some(a=>equal(a,p.direction))};})),memo=new Map([[0,[]]]),clusterMemo=new Map();
 function limited(kind){const field=kind==='unions'?'closureUnions':kind;if(stats[field]>=budget[kind]){stats.budgetLimited=true;return true;}return false;}
 function cluster(mask,set){if(clusterMemo.has(mask))return clusterMemo.get(mask);if(limited('clusters'))return null;stats.clusters++;const c=ctx.clusterCheck(set);clusterMemo.set(mask,c);return c;}
 function closure(seed,active,dir){let result=seed,queue=seed;while(queue){const b=queue&-queue;queue^=b;const p=pathMasks[dir][index(b)];stats.pathTests++;if(!p)return null;const add=p.blockers&active&~result;result|=add;queue|=add;}return result;}
 function candidates(active){
   const map=new Map();
   for(let d=0;d<labels.length;d++){
     let atoms=new Set();for(let q=active;q;q&=q-1){const c=closure(q&-q,active,d);if(c!==null&&c!==active)atoms.add(c);}
     const unions=new Set([0]);
     for(const a of [...atoms].sort((x,y)=>size(x)-size(y)||x-y)){
       // A snapshot is essential: iterate previous unions only.
       const previous=[...unions];
       for(const b of previous){
         if(limited('unions'))return null;stats.closureUnions++;const u=a|b;
         if(u===active||unions.has(u))continue;unions.add(u);
       }
     }
     for(const u of unions)if(size(u)>1&&!map.has(u)){map.set(u,d);stats.closedSubsets++;}
   }
   return [...map].sort((a,b)=>size(a[0])-size(b[0])||a[0]-b[0]);
 }
 function go(active){
   if(memo.has(active)){stats.memoHits++;return memo.get(active);}
   if(limited('states'))return null;stats.states++;
   const current=members(active);
   // Singletons precede clusters as in the original finite search. A
   // singleton may be postponed; search every legal singleton if needed.
   for(let q=active;q;q&=q-1){const b=q&-q,i=index(b),d=pathMasks.findIndex(list=>{const p=list[i];stats.pathTests++;return p?.single&&!(p.blockers&active&~b);});
     if(d<0)continue;stats.subsets++;const tail=go(active&~b);if(stats.budgetLimited)return null;if(tail===null)continue;
     const answer=[ctx.move(new Set([ids[i]]),current,labels[d],null,null),...tail];memo.set(active,answer);return answer;
   }
   // Cardinal moves of a proper multi-group cluster also require an
   // independent complete internal removal sequence.
   const todo=candidates(active);if(todo===null)return null;
   for(const [mask,d] of todo){
     stats.subsets++;const set=members(mask),check=cluster(mask,set);if(stats.budgetLimited)return null;if(!check)continue;
     const inner=go(mask);if(stats.budgetLimited)return null;if(inner===null||!inner.length)continue;
     const tail=go(active&~mask);if(stats.budgetLimited)return null;if(tail===null)continue;
     const answer=[ctx.move(set,current,labels[d],inner,check),...tail];memo.set(active,answer);return answer;
   }
   memo.set(active,null);return null;
 }
 const removals=go(full);stats.complete=removals!==null;stats.exhausted=removals===null&&!stats.budgetLimited;return {removals,stats};
}
function solve(ctx,initial){return initial.size<=LEGACY_LIMIT_GROUPS?legacySolve(ctx,initial):solveExtended(ctx,initial);}
module.exports={solve,legacySolve,solveExtended,LIMIT_GROUPS:EXTENDED_LIMIT_GROUPS,LIMIT_PARTS,LEGACY_LIMIT_GROUPS,DEFAULT_BUDGET};

