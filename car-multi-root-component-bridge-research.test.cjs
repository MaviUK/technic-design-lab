'use strict';
const A=require('node:assert/strict'),C=require('./connections'),G=require('./car-component-bridge-research'),M=require('./car-multi-root-component-bridge-research');
const p=(id,y)=>({id,part:'32523',position:[4,y,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
const even=[p('a',2),p('b',4),p('c',6),p('d',8)];
const checks=[];
for(const count of [3,4]){
 const raw=even.slice(0,count),v=C.validateAssembly(raw);A.equal(v.components.length,count);A(v.issues.every(x=>x.code==='DISCONNECTED'));
 const pair=G.enumerate(raw,{near:q=>q[0]>=2&&q[0]<=6,maxPoses:40000,maxOptions:12000,tag:'pairs-'+count});A(pair.options.some(x=>x.kind==='stock'));
 const m=M.extend(raw,pair.options,{maxRoots:count,maxPairs:12000,maxOptions:18000,maxExplored:60000,tag:'multi-'+count});
 const types=m.options.filter(x=>x.components.length===count),valid=types.map(o=>({o,v:G.validate(raw,o)})).filter(x=>x.v);A(valid.length>0,'No complete exact multi-seat bridge for '+count+' components');
 for(const {o,v} of valid){A.equal(v.components,1);A.equal(v.newMates.length,count*2);A.equal(o.added.length,count+1);A.equal(new Set(o.hosts.map(h=>h.component)).size,count);A.equal(M.predict(count,[o]),1);}
 const forged={...valid[0].o,roots:valid[0].o.roots.slice(1)};A.equal(G.validate(raw,forged),null);
 const bounded=M.extend(raw,pair.options,{maxOptions:1,maxRoots:count,tag:'bound-'+count});A(bounded.options.length<=1&&bounded.stats.limit);
 checks.push({count,valid:valid.length,options:m.options.length,groups:m.groups.length,exactAddedParts:valid[0].o.added.length,physicalFitCertified:false});
}
console.log('MULTI_ROOT_COMPONENT_BRIDGE_CONTROLS_PASS '+JSON.stringify({checks,sourceFitCertified:false,physicalFitCertified:false}));

const mirrored=[-3,3].flatMap((z,k)=>[2,4,6].map((y,i)=>({...p('mirror-'+k+'-'+i,y),position:[4,y,z]})));
const mv=C.validateAssembly(mirrored);A.equal(mv.components.length,6);A(mv.issues.every(x=>x.code==='DISCONNECTED'));
const mp=G.enumerate(mirrored,{near:q=>q[0]>=2&&q[0]<=6,maxPoses:80000,maxOptions:30000,tag:'mirror-pairs'}),mm=M.extend(mirrored,mp.options,{maxRoots:3,maxPairs:30000,maxOptions:30000,maxExplored:90000,tag:'mirror-multi'});
const groups=mm.groups.filter(g=>g.predictedComponents===2),verified=groups.map(g=>({g,v:G.validate(mirrored,g,{allowDisconnected:true})})).filter(r=>r.v?.components===2&&r.v.newMates.length===12);
A(verified.length>0,'No exact mirrored pair of triple-root stock bridges');
for(const {g,v} of verified){A.equal(g.added.length,8);A.equal(g.hosts.length,6);A.equal(v.retainedMates,0);A.equal(g.selfSymmetric,false);A.equal(new Set(g.hosts.map(x=>x.id)).size,6);}
A.equal(G.validate(mirrored,{...verified[0].g,roots:verified[0].g.roots.slice(1)},{allowDisconnected:true}),null);
console.log('MULTI_ROOT_MIRRORED_GROUP_CONTROLS_PASS '+JSON.stringify({originalComponents:6,groups:verified.length,componentsAfter:2,addedParts:8,physicalFitCertified:false}));
