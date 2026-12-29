/* The existing original image control plus the exact original mesh-photo
 * fixture cameras used by the independent four-view source benchmark. */
'use strict';
const Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),F=require('./scripts/original-mesh-vehicle-fixtures');
function control({mode='1:8',realLengthMm=4600,realWidthMm=1900,frontEnd='left'}={}){
 const width=320,height=150,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),b=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),w=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(w?[20,20,20,255]:b?[200,24,30,255]:[255,255,255,255],i*4);}
 const p=Core.analyse({width,height,data});return Mount.attach(Scale.generate(p,p.wheels,{mode,realLengthMm,realWidthMm,frontEnd}));
}
function original(name){
 const g=F.mesh(name),conf=g.config,p={};
 for(const [v,key,view] of [['left','side','side'],['front','front','front'],['top','top','top']]){
  const r=F.render(g,v,{background:'studio'});p[key]=Core.foregroundRuns.attach(Core.analyse({width:r.width,height:r.height,data:r.data},{view,includeMask:true}));
 }
 const plan=Scale.plan(p.side,p.side.wheels,{mode:'1:8',frontEnd:'left',realLengthMm:Math.round(conf.length*1000),realWidthMm:Math.round(conf.width*1000),topView:p.top,frontView:p.front});
 return Mount.attach(Scale.build(plan));
}
module.exports={control,original};
