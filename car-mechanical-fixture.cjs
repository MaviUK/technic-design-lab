const V=require('./car-vehicle-target'),Core=require('./car-photo-model'),Pack=require('./car-packaging'),P=require('./parts');
function fixture({type='van',frontEnd='left',top=true,wide=false,widthStuds=null}={}){
 const L=wide?48:36,W=widthStuds??(wide?23:17.5),h=wide?16:12,rim=P.byId[wide?'44772':'41896'],tyre=P.byId[wide?'2997':'41897'],r=tyre.radius,z=W/2-tyre.depth/2,axles=wide?[10.5,37.5]:[7.5,28.5];
 const stations=Array.from({length:L+1},(_,x)=>({x,top:type==='van'?h:5+(h-5)*Math.min(1,Math.max(0,(x-6)/6),Math.max(0,(L-2-x)/6)),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=r?r-Math.sqrt(r*r-(x-a)**2):Infinity)),planWidth:type==='van'?W:W-Math.max(0,2-Math.min(x,L-x))}));
 const plan={schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:top?{view:'top'}:null},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles,trackStuds:2*z},wheelProposal:{rim:rim.id,tyre:tyre.id,radiusStuds:r,widthStuds:tyre.depth,centres:axles.flatMap(x=>[-z,z].map(z=>[x,r,z]))},target:{stations}};
 const width=Math.round(W*10)+20,height=h*10+20,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),hit=Y>=0&&Y<=h&&Z<=W/2&&(Y>=2||Z>=W/2-2.5);
   data.set(hit?[90,110,125,255]:[255,255,255,255],(y*width+x)*4);
 }
 const target=V.reconstruct(plan,{primaryEnd:Core.analyse({width,height,data},{view:'front'})});
 return {plan,pack:Pack.generate(target,plan)};
}
module.exports=fixture;
