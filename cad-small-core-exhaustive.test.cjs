'use strict';const A=require('node:assert/strict'),X=require('./cad-small-core-exhaustive');
const dirs={'+X':[1,0,0],'-X':[-1,0,0],'+Y':[0,1,0],'-Y':[0,-1,0],'+Z':[0,0,1],'-Z':[0,0,-1]},ids=['a','b','c','d'],key=s=>[...s].sort().join('');
function make({allowCluster=true,allBlocked=false}={}){
 return {parts:s=>s.size,path(id,dir){let blocked=allBlocked?ids.filter(q=>q!==id):dir==='+X'?({a:['b'],b:['a'],c:[],d:['a']})[id]:dir==='+Z'?(id==='d'?['a']:['d']):ids.filter(q=>q!==id);return {direction:dirs[dir],blockers:blocked.map(groupId=>({groupId}))};},singleDirections:()=>[dirs['+Z']],clusterCheck:set=>allowCluster&&key(set)==='abc'?{exact:true}:null,move:(set,active,dir,inner,check)=>({ids:[...set].sort(),dir,inner,check})};
}
const a=X.solve(make(),new Set(ids));A(a.stats.complete);A.equal(key(a.removals[0].ids),'abc');A.equal(a.removals[0].inner.length,3);A.equal(key(a.removals[1].ids),'d');A.deepEqual(X.solve(make(),new Set(ids)),a);
A.equal(X.solve(make({allowCluster:false}),new Set(ids)).removals,null);A.equal(X.solve(make({allBlocked:true}),new Set(ids)).removals,null);
A.equal(X.solve(make(),new Set(Array.from({length:11},(_,i)=>'x'+i))).stats.scopeLimit,true);console.log('SMALL_CORE_EXHAUSTIVE_SUPERSET_AND_NEGATIVE_CONTROLS_PASS');
