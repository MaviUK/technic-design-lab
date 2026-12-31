/* Research-only composition of disjoint symmetric bridge groups to restore
 * all explicit missing retained seats before any connected candidate is ranked.
 * No source or physical acceptance; exact nominal validation still required. */
'use strict';
const A=require('node:assert/strict'),Portfolio=require('./car-component-repair-portfolio-research');
const flags={physicalFitCertified:false,sourceRoleAccepted:false,independentCADAccepted:false,releaseEligible:false};
function compose(count,groups,required,{limit=128,pairLimit=30000,maxGroups=240}={}){
 A(Number.isInteger(count)&&count>1&&Array.isArray(groups)&&Array.isArray(required)&&new Set(required).size===required.length&&required.length>0&&Number.isInteger(limit)&&limit>=1&&Number.isInteger(pairLimit)&&pairLimit>=1&&Number.isInteger(maxGroups)&&maxGroups>=2);
 const need=new Set(required),coverage=g=>new Set(g.hosts.map(h=>h.id).filter(k=>need.has(k))),ranked=groups.map(g=>({g,cover:coverage(g)})).filter(x=>x.cover.size&&x.cover.size<need.size).sort((a,b)=>b.cover.size-a.cover.size||a.g.added.length-b.g.added.length||a.g.signature.localeCompare(b.g.signature)),pairs=[],seen=new Set(),stats={input:groups.length,partialCoverageGroups:ranked.length,examined:0,disjoint:0,fullCoverage:0,limited:false};
 const rows=Portfolio.choose(ranked,{cap:maxGroups,head:Math.min(48,maxGroups),identity:x=>(x.g.kind??'pair')+'/'+x.g.signature,family:x=>Portfolio.key(count,x.g,need)});
 outer:for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){if(stats.examined++>=pairLimit){stats.limited=true;break outer;}const a=rows[i],b=rows[j],cover=new Set([...a.cover,...b.cover]);if(cover.size!==need.size)continue;stats.fullCoverage++;if(![...a.cover].some(x=>!b.cover.has(x))||![...b.cover].some(x=>!a.cover.has(x)))continue;
 const parts=a.g.added.concat(b.g.added),hosts=a.g.hosts.concat(b.g.hosts),roots=a.g.roots.concat(b.g.roots);if(new Set(parts.map(p=>p.id)).size!==parts.length||new Set(hosts.map(h=>h.id)).size!==hosts.length||new Set(roots.map(r=>JSON.stringify(r))).size!==roots.length)continue;stats.disjoint++;
 const sets=(a.g.componentSets??a.g.pairs).concat(b.g.componentSets??b.g.pairs),parent=Array.from({length:count},(_,i)=>i),find=i=>parent[i]===i?i:find(parent[i]);for(const set of sets){A(set.every(x=>Number.isInteger(x)&&x>=0&&x<count));for(const x of set.slice(1))parent[find(x)]=find(set[0]);}const predictedComponents=new Set(parent.map((_,i)=>find(i))).size;if(predictedComponents>=count)continue;
 const signature=JSON.stringify([a.g.signature,b.g.signature].sort());if(seen.has(signature))continue;seen.add(signature);pairs.push({kind:'restoration-compound',added:parts,hosts,roots,componentSets:sets,predictedComponents,selfSymmetric:a.g.selfSymmetric&&b.g.selfSymmetric,signature,restored:[...cover].sort(),...flags});if(pairs.length>=limit){stats.limited=true;break outer;}
 }
 return {groups:pairs,stats,...flags};
}
module.exports=Object.freeze({compose});