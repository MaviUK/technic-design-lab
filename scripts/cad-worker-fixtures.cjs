// Public synthetic designs only. No photo-derived or private vehicle data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Mount=require('../car-wheel-mount'),B=require('../cad-bridge'),Worker=require('./leocad-check.cjs');
function fixtures(){
 const cases=[];
 for(const [id,frontEnd,mode,realLengthMm,realWidthMm] of [['coupe','left','wheel-56',4600,1900],['van','right','wheel-81',5100,2200]]){
  const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<width*height;i++){
   const x=i%width,y=Math.floor(i/width),roof=id==='coupe'?x>=100&&x<=225&&y>=45&&y<=87:x>=58&&x<=274&&y>=29&&y<=87;
   const body=(x>=20&&x<=300&&y>=80&&y<=108)||roof,wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);
   data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);
  }
  const profile=Core.analyse({width,height,data});
  const base=Mount.attach(Scale.generate(profile,profile.wheels,{mode,frontEnd,realLengthMm,realWidthMm}));
  assert.equal(base.mount.status,'nominal-mounted');assert(base.validation.ok);assert(B.audit(base.placements).complete);
  cases.push({id,frontEnd,placements:base.placements});
 }
 const coupon=require('../mechanism-generator').generate({kind:'supported-axle'}).proposals[0].placements;
 cases.push({id:'supported-axle',placements:coupon,cadStepGroups:Worker.deriveSequence(coupon),frontEnd:'left'});
 cases.push(require('./cad-body-coupons.cjs').fixture());
 cases.push(require('./cad-topology-coupons.cjs').fixture());
 const swing=require('../car-geared-swing').generate();assert.equal(swing.summary.status,'nominal-coaxial-geared-carrier');cases.push({id:'geared-swing-carrier',placements:swing.placements,frontEnd:'left'});
 for(const wheelDiameterMm of [56,81.6]){
  const pair=require('../car-paired-swing').generate({wheelDiameterMm,shift:3});
  assert.equal(pair.summary.status,'nominal-paired-geared-carriers');
  cases.push({id:'paired-geared-'+(wheelDiameterMm===56?'56':'81'),placements:pair.placements,frontEnd:'left'});
 }
 return cases;
}
if(require.main===module){const out=process.argv[2];if(!out)throw Error('Supply output directory.');fs.mkdirSync(out,{recursive:true});for(const x of fixtures()){fs.writeFileSync(path.join(out,x.id+'.json'),JSON.stringify(x));console.log(x.id,x.placements.length,'parts',x.cadStepGroups?.length||1,'steps');}}
module.exports=fixtures;
