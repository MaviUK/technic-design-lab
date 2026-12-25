const assert=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),manifest=require('./ldraw-cad-body.json');
const cases=[['71709',-2,-1,'32316',4],['15458',-4,-1,'40490',8],['64782',-4,-2,'40490',8],['11954',-3,0,'32523',2],['32271',1,0,'32523',2],['6629',1,0,'32523',2],['32009',1,0,'32523',2],['32140',1,0,'32523',2],['32348',1,0,'32523',2],['24119',-2,2,'32316',4,-1,-1],['4500',-2,2,'32316',4,1,-1],['5427',-4,0,'40490',8,0,-1],['42531',-3,2,'32524',6,-1,-1],['2509',-4,4,'40490',8,-1,-1],['42545',-4,4,'40490',8,-1,-1],['2438',-3,0,'32523',2,0,-1],['2442',-3,0,'32523',2,0,1],['61071',-1,0,'32523',2,0,-1],['61070',-1,0,'32523',2,0,1],['4527',-6,0,'41239',12,0,1],['5426',-6,0,'41239',12,0,-1],['67142',-6,0,'41239',12,0,1],['68196',-6,0,'41239',12,0,-1]];
const raw=(id,part,position)=>({id,part,position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
function coupons(){
 return cases.map(([part,x,y,beam,span,z=0,sign=1],i)=>{
  const o=[i%3*16,Math.floor(i/3)*10,0],p=(a,b,c)=>[a+o[0],b+o[1],c+o[2]],id='coupon-'+part;
  const placements=[raw(id,part,o),raw(id+'-host',beam,p(x,y,z+sign)),raw(id+'-pin-a','2780',p(x,y,z+sign*.5)),raw(id+'-pin-b','2780',p(x+span,y,z+sign*.5))],a=C.validateAssembly(placements);
  assert(a.ok,part+' '+JSON.stringify(a.issues));assert.equal(a.components.length,1);assert.equal(a.mates.length,4);
  assert(a.mates.every(m=>m.type==='pin-joint'));assert(B.audit(placements).complete);
  return {part,placements};
 });
}
// Twenty-three independent coupons, intentionally spaced apart; not a single assembly.
function fixture(){const x=coupons();assert.deepEqual(x.map(c=>c.part),manifest.models);return {id:'body-coupons',frontEnd:'left',placements:x.flatMap(c=>c.placements)};}
module.exports={coupons,fixture};
