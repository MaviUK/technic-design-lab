'use strict';
const A=require('node:assert/strict'),C=require('./connections'),J=require('./car-nominal-body-articulation-audit'),R=require('./car-nominal-rotation-reinforcement');
const p=(id,part,y)=>({id,part,position:[2,y,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),layout={placements:[p('root','3023',0),p('riser','3024',.4),p('cover','3023',.8)],mount:{staticArchReservations:[]}},roots=['root'];
A(C.validateAssembly(layout.placements).ok);const a=J.audit(layout.placements,roots);A(a.summary.possibleIdealisedRotationTargets.includes('riser'));
const q=R.proposals(layout,roots,a,'coupon');A(q.groups.length>0,'actual native second seat must be proposed');
const successes=q.groups.map(x=>R.merge(layout,x)).filter(Boolean).map(n=>({n,r:J.compare(a,J.audit(n.placements,roots))}));const selected=successes.find(x=>x.r.clearedRetainedTargets.includes('riser')&&x.r.clearedRetainedTargets.includes('cover'));A(selected,'actual stock plate second stud at both exact retained interfaces must constrain local rotation');A(selected.r.nonRegressionOnRetainedTargets&&selected.r.newTargetsWithPossibleIdealisedRotation.length===0);
const protectedLayout={...layout,featureBodywork:{appearance:{riser:'glass'}}};A.equal(R.proposals(protectedLayout,roots,a,'protected').groups.length,0);
const changed=q.groups[0].map(x=>({...x,required:[...x.required,{type:'stud-clutch',host:'forged',shaft:'forged'}]}));A.equal(R.merge(layout,changed),null);
console.log('NATIVE_ROTATION_RESTRAINT_REPAIR_COUPON '+JSON.stringify({proposals:q.stats,cleared:selected.r.clearedRetainedTargets,retainedPlacementCount:selected.n.placements.length,physicalFitCertified:false}));
