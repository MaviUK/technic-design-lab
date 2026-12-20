/* Browser-only visual region hinting for instruction-page images.
 * A colour-connected patch is NOT a recognised part, pose or instruction.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicImageAssist=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const round=n=>Math.round(n*1000000)/1000000;
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 function region(image,x,y,{tolerance=44,maxPixels=100000}={}){
   if(!image||!Number.isInteger(image.width)||!Number.isInteger(image.height)||
     image.width<1||image.height<1||image.width>2048||image.height>2048||
     !image.data||image.data.length!==image.width*image.height*4)
     throw Error('Invalid or oversized image pixel buffer.');
   if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Choose a point on the image.');
   if(!Number.isInteger(tolerance)||tolerance<8||tolerance>100||
     !Number.isInteger(maxPixels)||maxPixels<100||maxPixels>150000)
     throw Error('Invalid region sensitivity.');
   const w=image.width,h=image.height,px=clamp(Math.floor(x),0,w-1),py=clamp(Math.floor(y),0,h-1);
   const offset=(py*w+px)*4,c=image.data,seed=[c[offset],c[offset+1],c[offset+2]];
   const spread=Math.max(...seed)-Math.min(...seed),lum=(seed[0]+seed[1]+seed[2])/3;
   // Reject likely paper backgrounds and dark outlines: those giant regions
   // are not reliable LEGO part silhouettes.
   if(c[offset+3]<180||lum>239||lum<24||(spread<13&&lum>215))return null;
   const width=w,height=h,visited=new Uint8Array(w*h);
   const limit=Math.min(maxPixels,Math.max(100,Math.floor(w*h*.16)));
   const queue=new Int32Array(limit+1),start=py*w+px;
   visited[start]=1;queue[0]=start;let head=0,tail=1,count=0;
   let minX=px,maxX=px,minY=py,maxY=py,tot=[0,0,0];
   const within=p=>{
     const j=p*4,d0=c[j]-seed[0],d1=c[j+1]-seed[1],d2=c[j+2]-seed[2];
     return c[j+3]>=180&&d0*d0+d1*d1+d2*d2<=tolerance*tolerance;
   };
   while(head<tail){
     const index=queue[head++],cx=index%width,cy=Math.floor(index/width);
     count++;tot[0]+=c[index*4];tot[1]+=c[index*4+1];tot[2]+=c[index*4+2];
     minX=Math.min(minX,cx);maxX=Math.max(maxX,cx);
     minY=Math.min(minY,cy);maxY=Math.max(maxY,cy);
     if(count>=limit)return null;
     const neighbors=[cx?index-1:-1,cx<width-1?index+1:-1,cy?index-width:-1,cy<height-1?index+width:-1];
     for(const j of neighbors){
       if(j<0||visited[j])continue;
       visited[j]=1;
       if(within(j)){if(tail>=queue.length)return null;queue[tail++]=j;}
     }
   }
   if(count<10)return null;
   const rw=maxX-minX+1,rh=maxY-minY+1;
   if(rw<=1||rh<=1||rw*rh>width*height*.35)return null;
   // A tiny, non-exported silhouette occupancy grid. Coordinates come from
   // the actual connected pixels, not merely the bounding rectangle.
   const maskSize=28,mask=new Uint8Array(maskSize*maskSize);
   const longer=Math.max(rw,rh),maskW=(maskSize-2.5)*rw/longer,
     maskH=(maskSize-2.5)*rh/longer;
   const offX=(maskSize-maskW)/2,offY=(maskSize-maskH)/2;
   for(let k=0;k<head;k++){
     const index=queue[k],cx=index%width,cy=Math.floor(index/width);
     const mx=Math.max(0,Math.min(maskSize-1,Math.floor(offX+(cx-minX+.5)/rw*maskW)));
     const my=Math.max(0,Math.min(maskSize-1,Math.floor(offY+(cy-minY+.5)/rh*maskH)));
     mask[my*maskSize+mx]=1;
   }
   return {
     mask,maskSize,coverage:round(count/(rw*rh)),
     rect:[round(minX/w),round(minY/h),round(rw/w),round(rh/h)],
     center:[round((minX+maxX+1)/(2*w)),round((minY+maxY+1)/(2*h))],
     colour:tot.map(n=>Math.round(n/count)),
     pixels:count,status:'colour-region-candidate',
     caution:'Colour-connected image area only. Does not identify a LEGO part, quantity, orientation or 3D coordinates.'
   };
 }
 function pointBox(x,y,width,height){
   if(![x,y,width,height].every(Number.isFinite)||width<1||height<1)
     throw Error('Invalid image marker.');
   const cx=clamp(x/width,0,1),cy=clamp(y/height,0,1),r=.015;
   return [round(clamp(cx-r,0,1)),round(clamp(cy-r,0,1)),
     round(Math.min(r*2,1-clamp(cx-r,0,1))),round(Math.min(r*2,1-clamp(cy-r,0,1)))];
 }
 return Object.freeze({region,pointBox});
});