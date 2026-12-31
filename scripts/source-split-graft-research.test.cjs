'use strict';
const A=require('node:assert/strict'),Q=require('../car-source-split-graft-research');
const graph=(edges,connectors,groups)=>{const adj=new Map();for(const [a,b] of edges){if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a);}return {adj,connectors:new Set(connectors),groups};};
const d=graph([['panel','bad-pin'],['bad-pin','anchor'],['bad-pin','blocked'],['panel','safe-pin'],['safe-pin','support'],['support','root-pin'],['root-pin','anchor'],['root-pin','extra']],[ 'bad-pin','safe-pin','root-pin'],[{name:'end',ids:['panel','blocked','bad-pin','support','panel']},{name:'side',ids:['panel','support']}]);
const shared=new Map([['anchor','retained-anchor']]),forbidden=new Set(['blocked']);
const a=Q.safeClosure(d,{ids:['panel']},shared,forbidden);A.deepEqual([...a].sort(),['extra','panel','root-pin','safe-pin','support']);
A.equal(Q.safeClosure(d,{ids:['panel','blocked']},shared,forbidden),null);
A.equal(Q.safeClosure(d,{ids:['panel']},shared,forbidden,4),null);
A.equal(Q.safeClosure(d,{ids:['panel']},new Map(),forbidden),null);
A(Q.groupSeeds(d,shared,forbidden).every(g=>!g.ids.includes('blocked')));A.equal(new Set(Q.groupSeeds(d,shared,forbidden).map(g=>g.ids.join('|'))).size,Q.groupSeeds(d,shared,forbidden).length);
const u=Q.safeClosure(d,{ids:['panel']},shared,new Set());A.deepEqual([...u].sort(),['bad-pin','blocked','panel']);
console.log('SAFE_SPLIT_GRAFT_CONTROLS_PASS: blocked shorter path avoided; all connector mates closed; missing anchor and over-budget withheld; safe groups deduplicated.');

// Previously the thirty highest-ranked impossible rows exhausted every trial.
const feasible=require('../car-source-split-graft-research').feasibleTrials,rows=Array.from({length:35},(_,i)=>i),counters={nominalExamined:0,fullTrials:0},bad=[];
const checked=[...feasible(rows,i=>i<30?{reason:'BODY_OVERLAP'}:{next:{id:i}},2,counters,r=>bad.push(r))];
require('node:assert/strict').deepEqual(checked.map(x=>x.row),[30,31]);require('node:assert/strict').deepEqual(counters,{nominalExamined:32,fullTrials:2});require('node:assert/strict').equal(bad.length,30);
console.log('FEASIBLE_TRIAL_BUDGET_PASS',JSON.stringify({overlaps:bad.length,...counters,physicalFitCertified:false}));
