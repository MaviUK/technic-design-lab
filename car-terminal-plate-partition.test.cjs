'use strict';const A=require('node:assert/strict'),C=require('./connections'),T=require('./car-terminal-plate-partition'),B=require('./cad-bridge');
const p=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
const make=parts=>{const v=C.validateAssembly(parts);A(v.ok);return {placements:parts,validation:v,exteriorSkin:{partIds:['terminal'],appearance:{terminal:'body'},groups:[{skinIds:['terminal'],partIds:['terminal'],roots:v.mates.filter(m=>m.host==='terminal').map(m=>({type:m.type,shaft:m.shaft,host:m.host,stud:m.stud}))}],addedParts:1}};};
const parts=[p('base','4282',0,0,0)];for(let x=0;x<16;x+=2)for(let z=0;z<2;z++)parts.push(p('root-'+x+'-'+z,'3023',x,.4,z));parts.push(p('terminal','4282',0,.8,0));
const l=make(parts),original=JSON.stringify(l),r=T.replace(l,'terminal',[4,8,4]);
A(r&&r.identicalNominalCells&&r.retainedAssemblyConnected);A.equal(r.preservedMates,32);A.equal(r.added.length,3);A.equal(r.candidate.placements.length,l.placements.length+2);A.deepEqual(r.candidate.placements.slice(0,-3),l.placements.slice(0,-1));
A.deepEqual(r.roots.map(v=>v.contacts.length),[8,16,8]);A(C.validateAssembly(r.candidate.placements).ok&&B.audit(r.candidate.placements).complete&&B.verifyRoundTrip(r.candidate.placements).unchanged);A.equal(JSON.stringify(l),original);
A(!r.candidate.exteriorSkin.partIds.includes('terminal'));A.equal(r.candidate.exteriorSkin.groups[0].roots.length,32);A(r.candidate.exteriorSkin.groups[0].roots.every(m=>r.added.some(p=>p.id===m.host)));
A.equal(T.replace(l,'terminal',[8,4,3]),null);A.equal(T.replace({...l,other:{partId:'terminal'}},'terminal',[4,8,4]),null);A.equal(T.replace(make(parts.concat(p('dependent','3023',2,1.2,0))),'terminal',[4,8,4]),null);
// A single parent plate gives multiple socket contacts but not independent
// roots; a bridge or sparsely supported strip may not be partitioned.
A.equal(T.replace(make([p('base','4282',0,0,0),p('terminal','4282',0,.4,0)]),'terminal',[4,8,4]),null);
console.log('PASS terminal native plate partition; exact nominal cells, retained contacts, double independent roots, invalid lengths and dependent part rejection.');
