'use strict';
const A=require('node:assert/strict'),C=require('./connections'),G=require('./car-component-bridge-research'),M=require('./car-mixed-seat-component-bridge-research');
const part=(id,part,position)=>({id,part,position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
const cases=[{name:'plate',raw:[part('a','3024',[0,0,0]),part('b','3024',[3,0,0])],kind:'plate-seat',expected:'plate-seat',parts:1},{name:'mixed',raw:[part('beam','32523',[0,0,0]),part('top','3024',[0,.9,1])],kind:'mixed-seat',expected:'mixed-seat',parts:2}];
const checks=[];
for(const x of cases){
 const v=C.validateAssembly(x.raw);A.equal(v.components.length,2);A(v.issues.every(y=>y.code==='DISCONNECTED'));const r=M.enumerate(x.raw,{mode:x.name,maxPoses:30000,maxOptions:4000,tag:'exact-'+x.name});
 const options=r.options.filter(o=>o.kind===x.kind),valid=options.map(o=>({o,v:G.validate(x.raw,o)})).filter(x=>x.v);
 A(valid.length>0,'No exact '+x.name+' bridge');for(const {o,v} of valid){A.equal(v.components,1);A.equal(o.added.length,x.parts);A.equal(v.newMates.length,o.roots.length);A(o.roots.some(m=>m.type==='stud-clutch'));if(x.name==='mixed'){A(o.roots.some(m=>m.type==='pin-joint'&&m.host==='beam'));A.equal(o.roots.filter(m=>m.type==='pin-joint').length,2);}}
 A.equal(G.validate(x.raw,{...valid[0].o,roots:valid[0].o.roots.slice(1)}),null);
 const self=r.groups.filter(g=>g.selfSymmetric).filter(g=>G.validate(x.raw,g));if(x.name==='plate')A(self.length>0,'No exact self-mirrored plate bridge');
 const cap=M.enumerate(x.raw,{mode:x.name,maxPoses:1,maxOptions:1,tag:'bound-'+x.name});A(cap.stats.limited&&cap.stats.poses===1);
 checks.push({name:x.name,valid:valid.length,options:options.length,mirrorSelf:self.length,parts:x.parts,physicalFitCertified:false});
}
console.log('MIXED_SEAT_BRIDGE_CONTROLS_PASS '+JSON.stringify({checks,sourceFitCertified:false,physicalFitCertified:false}));
