/* Browser-local, manually bounded image foreground extraction.
 * Real LEGO instruction pages often use many shades of dark grey around one
 * piece: a single-colour flood fill incorrectly isolates only one small face.
 * A human-drawn rectangle, with a little background margin, can preserve the
 * complete silhouette while keeping PDF images local.
 *
 * This is NOT a part detector, image-to-3D reconstruction, or verified label.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicForegroundCrop=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const N=28,MAX_AREA=1200000;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const round=n=>Math.round(n*1000000)/1000000;
 const median=v=>{v.sort((a,b)=>a-b);return v[Math.floor(v.length/2)];};
 function crop(image,x0,y0,x1,y1,{threshold=34}={}){
   if(!image||!Number.isInteger(image.width)||!Number.isInteger(image.height)||
     image.width<1||image.height<1||image.width>2048||image.height>2048||
     !image.data||image.data.length!==4*image.width*image.height||
     ![x0,y0,x1,y1].every(Number.isFinite)||!Number.isInteger(threshold)||
     threshold<12||threshold>120)
     throw Error('Invalid local image or crop settings.');
   const w=image.width,h=image.height,
     l=clamp(Math.floor(Math.min(x0,x1)),0,w-1),
     r=clamp(Math.ceil(Math.max(x0,x1)),1,w),
     top=clamp(Math.floor(Math.min(y0,y1)),0,h-1),
     bottom=clamp(Math.ceil(Math.max(y0,y1)),1,h);
   const rw=r-l,rh=bottom-top;
   if(rw<8||rh<8||rw*rh>MAX_AREA)
     throw Error('Draw a crop at least 8 × 8 pixels and no larger than 1.2 million pixels.');
   // Robust local page background: median of 4 channels sampled on
   // the perimeter. A slightly loose rectangle is more reliable.
   const rgba=image.data,px=(x,y)=>4*(y*w+x);
   const channels=[[],[],[]],stride=Math.max(1,Math.floor((rw+rh)/240));
   for(let x=l;x<r;x+=stride){
     for(const y of [top,bottom-1]){
       const i=px(x,y);if(rgba[i+3]<190)continue;
       for(let c=0;c<3;c++)channels[c].push(rgba[i+c]);
     }
   }
   for(let y=top;y<bottom;y+=stride){
     for(const x of [l,r-1]){
       const i=px(x,y);if(rgba[i+3]<190)continue;
       for(let c=0;c<3;c++)channels[c].push(rgba[i+c]);
     }
   }
   if(channels.some(c=>!c.length))return null;
   const background=channels.map(median),occupied=[],diffs=[];
   let lx=r,rx=-1,ty=bottom,by=-1,sumContrast=0;
   const squared=threshold*threshold*3;
   for(let y=top;y<bottom;y++)for(let x=l;x<r;x++){
     const i=px(x,y);if(rgba[i+3]<190)continue;
     const d0=rgba[i]-background[0],
       d1=rgba[i+1]-background[1],
       d2=rgba[i+2]-background[2];
     const delta=d0*d0+d1*d1+d2*d2;
     if(delta<squared)continue;
     const flat=y*w+x;occupied.push(flat);
     lx=Math.min(lx,x);rx=Math.max(rx,x);ty=Math.min(ty,y);by=Math.max(by,y);
     sumContrast+=Math.sqrt(delta/3);
   }
   if(occupied.length<16||occupied.length/(rw*rh)>.82)return null;
   const fw=rx-lx+1,fh=by-ty+1,longer=Math.max(fw,fh),
     drawW=(N-2.5)*fw/longer,drawH=(N-2.5)*fh/longer,
     offX=(N-drawW)/2,offY=(N-drawH)/2;
   const mask=new Uint8Array(N*N);
   for(const i of occupied){
     const x=i%w,y=Math.floor(i/w);
     const mx=clamp(Math.floor(offX+(x-lx+.5)/fw*drawW),0,N-1),
       my=clamp(Math.floor(offY+(y-ty+.5)/fh*drawH),0,N-1);
     mask[my*N+mx]=1;
   }
   const borderContrast=[...channels[0]].map((v,i)=>Math.abs(v-background[0]))
     .sort((a,b)=>a-b);
   const noisyBorder=borderContrast[Math.floor(borderContrast.length*.75)]>threshold*1.4;
   const fraction=occupied.length/(rw*rh);
   return {
     mask,maskSize:N,pixels:occupied.length,
     rect:[round(lx/w),round(ty/h),round(fw/w),round(fh/h)],
     cropRect:[round(l/w),round(top/h),round(rw/w),round(rh/h)],
     origin:'manual-foreground',status:'unverified-foreground-candidate',
     coverage:round(fraction),contrast:Math.round(sumContrast/occupied.length),
     background,quality:noisyBorder||fraction<.025?'review-needed':'candidate-only',
     caution:'Manual rectangle and background-based foreground only. The mask can include multiple parts, printed labels, shadows or arrows; no LEGO part has been identified.'
   };
 }
 return Object.freeze({crop,method:'Human crop with local background contrast; heuristic silhouette only, no ID or pose inference.'});
});