'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),W=require('./car-observed-window-mask');
const width=80,height=60,paint=[180,85,35],glass=[29,45,55],data=new Uint8Array(width*height*4),foregroundMask=new Uint8Array(width*height);
const bounds={left:10,right:69,top:10,bottom:49,width:60,height:40};
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const inside=x>=10&&x<70&&y>=10&&y<50,t=inside&&((x>=25&&x<45&&y>=12&&y<25)||(x>=50&&x<53&&y>=13&&y<16));
 foregroundMask[y*width+x]=Number(inside);data.set([...(inside?(t?glass:paint):[255,255,255]),255],(y*width+x)*4);
}
const profile=Core.foregroundRuns.attach({bounds,imageSize:[width,height],top:Array(60).fill(10),bottom:Array(60).fill(49),foregroundMask}),pixels={width,height,data},cue={role:'side-window',view:'side',box:{left:.3,top:.1,width:.2,height:.2}};
const args={pixels,profile,paint,cue,view:'side'},r=W.expand(args);
A(r.accepted);A.equal(r.count,260);A.equal(r.mask[14*width+51],0,'Disconnected same-colour distractor must stay absent');A.equal(r.mask[14*width+30],1);
A.equal(W.expand({...args,cue:null}).accepted,false);
A.equal(W.expand({...args,paint:glass}).reason,'seed-too-close-to-paint');
A.equal(W.expand({...args,paint:glass.map(v=>v*2)}).reason,'seed-compatible-with-paint-shading');
const broken=structuredClone(profile);broken.foregroundRuns.count--;A.equal(W.expand({...args,profile:broken}).reason,'missing-exact-foreground');
const changed=new Uint8Array(data);for(let y=14;y<19;y++)for(let x=28;x<34;x++)changed.set([...paint,255],(y*width+x)*4);
A.equal(W.expand({...args,pixels:{width,height,data:changed}}).accepted,false);
console.log('PASS exact observed foreground, connected window colour and near-paint/invalid-cue controls');
