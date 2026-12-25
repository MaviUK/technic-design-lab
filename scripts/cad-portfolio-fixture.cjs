const V=require('../car-vehicle-target'),Core=require('../car-photo-model'),Pack=require('../car-packaging'),P=require('../parts');
const specs={
 coupe:{L:36,W:17.5,h:10,axles:[7.5,28.5],frontEnd:'left',points:[[0,5.5],[4,7],[10,7],[16,10],[22,10],[29,6.5],[34,6],[36,5]],width:[[0,13],[4,17.5],[31,17.5],[36,14]]},
 pickup:{L:40,W:17.5,h:13,axles:[7.5,31.5],frontEnd:'right',points:[[0,6],[8,7],[13,7],[14,13],[23,13],[28,7],[36,7],[40,6]],width:[[0,15],[4,17.5],[36,17.5],[40,15]]},
 estate:{L:40,W:18.5,h:12,axles:[7.5,31.5],frontEnd:'left',points:[[0,6],[4,7],[10,7],[16,12],[32,12],[38,9],[40,6]],width:[[0,15],[6,18.5],[36,18.5],[40,15]]},
};
function interp(points,x){let i=points.findIndex(p=>p[0]>=x);if(i===0)return points[0][1];if(i<0)return points.at(-1)[1];let [a,b]=points[i-1],[c,d]=points[i];return b+(d-b)*(x-a)/(c-a);}
function fixture(type){
 const {L,W,h,axles,frontEnd,points,width:widths}=specs[type],rim=P.byId['41896'],tyre=P.byId['41897'],r=tyre.radius,z=W/2-tyre.depth/2;
 const stations=Array.from({length:L+1},(_,x)=>({x,top:interp(points,x),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=r?r-Math.sqrt(r*r-(x-a)**2):Infinity)),planWidth:interp(widths,x)}));
 const plan={schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:{view:'top'}},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles,trackStuds:2*z},wheelProposal:{rim:rim.id,tyre:tyre.id,radiusStuds:r,widthStuds:tyre.depth,centres:axles.flatMap(x=>[-z,z].map(z=>[x,r,z]))},target:{stations}};
 const width=Math.round(W*10)+20,height=h*10+20,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),hit=Y>=0&&Y<=h&&Z<=W/2-(Y>h-2?(Y-h+2)*.4:0)&&(Y>=2||Z>=W/2-2.5);data.set(hit?[90,110,125,255]:[255,255,255,255],(y*width+x)*4);}
 const reconstruction={primaryEnd:Core.analyse({width,height,data},{view:'front'})};
 const target=V.reconstruct(plan,reconstruction);
 return {plan,target,pack:Pack.generate(target,plan),reconstruction};
}
module.exports=fixture;
