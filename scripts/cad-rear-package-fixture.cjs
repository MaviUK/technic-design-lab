// Original synthetic public targets; never includes reference photos.
const V=require('../car-vehicle-target'),Core=require('../car-photo-model'),Pack=require('../car-packaging'),Base=require('./cad-portfolio-fixture.cjs');
function fixture(kind){
 if(['coupe','pickup','estate'].includes(kind)){const f=Base(kind);f.plan.wheelProposal.diameterMm=56;return f;}
 if(kind!=='wide-utility')throw Error('Unknown public rear packaging fixture.');
 const L=48,W=31,H=16,axles=[9,35],r=3.5,track=25,stations=Array.from({length:L+1},(_,x)=>({x,top:H,bottom:0,planWidth:W})),
  plan={schema:'technic-car-scale-plan-v1',source:{frontEnd:'left',topView:{view:'top'}},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:H,axlesStuds:axles,trackStuds:track},
   wheelProposal:{rim:'41896',tyre:'41897',diameterMm:56,radiusStuds:r,widthStuds:3.5,centres:axles.flatMap(x=>[-track/2,track/2].map(z=>[x,r,z]))},target:{stations}};
 const width=330,height=180,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const hit=x>=10&&x<320&&y>=10&&y<170;data.set(hit?[110,70,50,255]:[255,255,255,255],(y*width+x)*4);}
 const target=V.reconstruct(plan,{primaryEnd:Core.analyse({width,height,data},{view:'front'})});
 return {plan,target,pack:Pack.generate(target,plan)};
}
module.exports=fixture;
