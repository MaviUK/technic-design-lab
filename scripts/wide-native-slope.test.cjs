'use strict';
const A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),S=require('../car-wide-native-slopes');
const p={id:'stock-base',part:'3031',position:[0,4,-1.5],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},layout={placements:[p],target:{stations:Array.from({length:5},()=>({top:5.8,bottom:0,planWidth:5}))},dimensions:{lengthStuds:4},mount:{groundPlaneStuds:0,staticArchReservations:[]}};
const r=S.proposals(layout,'coupon');
for(const [part,n,w] of S.stock){
 const options=r.groups.filter(q=>q.part===part);A(options.length>0,'No exact stock candidate '+part);let valid=0;
 for(const o of options){
   A(o.roots.length===n*w*o.added.length);A(new Set(o.roots.map(t=>t.stud)).size===o.roots.length);
   const a=o.added.map(C.place);
   for(const q of a)A(q.sockets.length===n*w);
   if(o.central){A.equal(a.length,1);A.equal(o.added[0].along[2],0);}
   else{const reflect=q=>q.center.map((v,i)=>i===2?-v||0:v).join('/'),other=new Set(a[1].sockets.map(q=>q.center.join('/')));A(a[0].sockets.every(q=>other.has(reflect(q))));}
   const merged=S.merge(layout,o,0);if(merged){valid++;A(C.validateAssembly(merged.placements).ok&&B.audit(merged.placements).complete&&B.verifyRoundTrip(merged.placements).unchanged);const tamper={...o,roots:o.roots.slice(1)};A.equal(S.merge(layout,tamper,0),null);}
 }
 A(valid,'No exact assembled stock candidate '+part);console.log('SLOPE_COUPON '+part+' '+valid+'/'+options.length);
}
const blocked={...layout,placements:[p,{id:'occupied',part:'3024',position:[0,4.4,-1.5],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}]},v=C.validateAssembly(blocked.placements);A(v.ok);
const used=new Set(v.mates.map(m=>m.stud));A(S.proposals(blocked,'blocked').groups.every(q=>q.roots.every(t=>!used.has(t.stud))));
