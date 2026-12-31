'use strict';const A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),S=require('../car-mixed-slope-seats');
const raw=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),p=raw('base','3031',0,4,-1.5),extra=[0,1].flatMap(x=>[-1.5,1.5].map(z=>raw('raised-'+x+'-'+z,'3024',x,4.4,z))).concat([-.5,.5].map(z=>raw('tile-'+z,'3070b',0,4.4,z))),layout={placements:[p,...extra],target:{stations:Array.from({length:5},()=>({top:6,bottom:0,planWidth:5}))},dimensions:{lengthStuds:4},mount:{groundPlaneStuds:0,staticArchReservations:[]}};
A(C.validateAssembly(layout.placements).ok);
const r=S.proposals(layout,'coupon');A(r.groups.some(x=>x.supported<x.footprint&&x.risers>0));
for(const [part,n,w,min] of S.stock){
 const options=r.groups.filter(q=>q.part===part);A(options.length>0,'No supported stock candidate '+part);let valid=0;
 for(const o of options){A(o.supported>=min*o.slopeIds.length&&o.supported<=o.footprint&&o.footprint===n*w*o.slopeIds.length);A(o.risers>0||o.supported<o.footprint);A(o.roots.length===o.supported+o.risers);A(new Set(o.seats.map(t=>t.stud)).size===o.seats.length);A(o.slopeIds.every(id=>{const z=o.seats.filter(t=>t.slopeId===id);return Math.min(...z.map(t=>t.i))===0&&Math.max(...z.map(t=>t.i))===n-1&&Math.min(...z.map(t=>t.j))===0&&Math.max(...z.map(t=>t.j))===w-1;}));
   const q=S.merge(layout,o,0);if(q){valid++;A(C.validateAssembly(q.placements).ok&&B.audit(q.placements).complete&&B.verifyRoundTrip(q.placements).unchanged);A.equal(S.merge(layout,{...o,roots:o.roots.slice(1)},0),null);}
 }
 A(valid>0);console.log('MIXED_SLOPE_COUPON '+part+' '+valid+'/'+options.length);
}
const protectedLayout={...layout,featureBodywork:{appearance:{'raised-0--1.5':'headlight','raised-0-1.5':'headlight'}}};A(S.proposals(protectedLayout,'protected').groups.every(o=>o.seats.every(t=>!['raised-0--1.5','raised-0-1.5'].includes(t.host))));
