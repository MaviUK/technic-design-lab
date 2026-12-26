// Original synthetic vehicles at exact retained Mustang track references; no private photographs.
const V=require('../car-vehicle-target'),Core=require('../car-photo-model'),Pack=require('../car-packaging'),P=require('../parts');
const specs={
 'narrow-coupe':{wheel:56,track:11.5,L:32,W:15,H:10,axles:[6.5,25.5],frontEnd:'left',tops:[[0,5.5],[4,7],[11,7],[15,10],[21,9],[28,6.5],[32,5]]},
 'fastback':{wheel:56,track:14,L:36,W:17.5,H:12,axles:[7.5,28.5],frontEnd:'left',tops:[[0,6],[6,8],[13,8],[18,12],[24,10],[33,7],[36,6]]},
 'pickup':{wheel:81.6,track:17.75,L:45,W:22,H:16,axles:[9.5,34.5],frontEnd:'right',tops:[[0,8],[8,9],[17,9],[18,16],[29,16],[34,10],[45,8]]},
 'estate':{wheel:81.6,track:21.25,L:49,W:25.5,H:15,axles:[10.5,38.5],frontEnd:'left',tops:[[0,7],[8,9],[14,9],[19,15],[39,15],[46,11],[49,7]]}
};
function interp(ps,x){let i=ps.findIndex(p=>p[0]>=x);if(i===0)return ps[0][1];if(i<0)return ps.at(-1)[1];const [a,b]=ps[i-1],[c,d]=ps[i];return b+(d-b)*(x-a)/(c-a);}
function fixture(kind){const s=specs[kind];if(!s)throw Error('Unknown original target');const {wheel,track,L,W,H,frontEnd,axles,tops}=s,rim=P.byId[wheel===56?'41896':'44772'],tyre=P.byId[wheel===56?'41897':'2997'],r=tyre.radius,stations=Array.from({length:L+1},(_,x)=>({x,top:interp(tops,x),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=r?r-Math.sqrt(r*r-(x-a)**2):Infinity)),planWidth:interp([[0,W-2],[4,W],[L-4,W],[L,W-2]],x)}));
 const plan={schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:{view:'top'}},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:H,axlesStuds:axles,trackStuds:track},wheelProposal:{rim:rim.id,tyre:tyre.id,diameterMm:wheel,radiusStuds:r,widthStuds:tyre.depth,centres:axles.flatMap(x=>[-track/2,track/2].map(z=>[x,r,z]))},target:{stations}};
 const width=Math.round(W*10)+20,height=H*10+20,data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),hit=Y>=0&&Y<=H&&Z<=W/2-(Y>H-2?(Y-H+2)*.4:0)&&(Y>=2||Z>=W/2-2.5);data.set(hit?[90,110,125,255]:[255,255,255,255],(y*width+x)*4);}
 const reconstruction={primaryEnd:Core.analyse({width,height,data},{view:'front'})},target=V.reconstruct(plan,reconstruction);return {plan,target,pack:Pack.generate(target,plan),reconstruction};
}
module.exports=fixture;module.exports.specs=specs;