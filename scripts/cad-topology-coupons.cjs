// Independent original paired support coupons. The same generator, not a
// hand-authored substitute, creates each layout. The combined fixture has
// ten separate groups, deliberately spaced apart, not a finished vehicle.
const assert=require('node:assert/strict'),C=require('../connections'),Body=require('../car-coordinated-body'),B=require('../cad-bridge');
function base(){return [-3,3].map((z,i)=>({id:'host-frame-'+i,part:'64179',position:[10,7,z],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}));}
function coupons(){
 const all=Body.topologyCoupons(base(),{dimensions:{lengthStuds:36}});
 assert.deepEqual(all.map(q=>q.type).sort(),['offset-panel-or-frame','orthogonal-carrier','parallel-carrier','return-carrier','staggered-carrier']);
 for(const {module:m,placements:p} of all){
  const r=C.validateAssembly(p);
  assert.equal(r.components.length,2);assert(r.issues.every(q=>q.code==='DISCONNECTED'));
  assert.equal(r.mates.length,2*m.expected.length);
  assert(m.expected.every(e=>r.mates.filter(q=>q.shaft===e.pin).length===2));
  Body.verifyTopologyModule(m,base().map(C.place));assert(B.audit(p).complete);assert(B.verifyRoundTrip(p).unchanged);
 }
 return all;
}
function fixture(){
 const placements=coupons().flatMap((q,i)=>q.placements.map(p=>({...p,id:q.type+'-'+p.id,position:p.position.map((n,j)=>n+(j===0?i*25:0))})));
 const r=C.validateAssembly(placements);assert.equal(r.components.length,10);assert(r.issues.every(q=>q.code==='DISCONNECTED'));
 return {id:'topology-coupons',frontEnd:'left',placements};
}
module.exports={base,coupons,fixture};
