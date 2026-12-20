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
 // Try a few nearby pixels because rendered instruction pages have heavy
 // antialiasing and shadows; one click may land on a 2px grey fragment.
 // All trials are locally bounded and none constitutes identity recognition.
 function regionStable(image,x,y,options={}){
   const offsets=[[0,0],[-3,0],[3,0],[0,-3],[0,3],[-6,0],[6,0],[0,-6],[0,6]];
   let winner=null,best=-Infinity;
   for(const [dx,dy] of offsets){
     const found=region(image,x+dx,y+dy,options);
     if(!found)continue;
     const cx=found.center[0]*image.width,cy=found.center[1]*image.height;
     const centreDistance=Math.hypot(cx-x,cy-y);
     // Reject fragments smaller than 40 pixels when a better region exists,
     // but still allow a legitimate tiny pin to be reviewed manually.
     const score=Math.log(1+found.pixels)*4
       -Math.min(centreDistance,80)*.24
       -Math.max(0,found.coverage-.94)*20;
     if(score>best){best=score;winner=found;}
   }
   return winner&&{...winner,origin:'seeded-colour',
     selectionNote:'Best of nine nearby local colour regions; still requires human review.'};
 }
 // A human may explicitly mark the FULL object with two corner taps, rather
 // than selecting a tiny shaded colour fragment. This uses border-median
 // contrast and does not infer a modelled part number or mask quality.
 function regionBox(image,x0,y0,x1,y1){
   if(!image||!Number.isInteger(image.width)||!Number.isInteger(image.height)||
     image.width<1||image.height<1||image.width>2048||image.height>2048||
     !image.data||image.data.length!==image.width*image.height*4||
     ![x0,y0,x1,y1].every(Number.isFinite))
     throw Error('Invalid local image or crop coordinates.');
   const w=image.width,h=image.height;
   const left=clamp(Math.floor(Math.min(x0,x1)),0,w-1),
     top=clamp(Math.floor(Math.min(y0,y1)),0,h-1),
     right=clamp(Math.floor(Math.max(x0,x1)),0,w-1),
     bottom=clamp(Math.floor(Math.max(y0,y1)),0,h-1);
   const rw=right-left+1,rh=bottom-top+1,area=rw*rh;
   if(rw<8||rh<8||area>Math.max(100,w*h*.35))
     throw Error('Select a focused rectangle at least 8px wide and high, no larger than 35% of the page.');
   const data=image.data,edges=[[],[],[]];
   const sample=(x,y)=>{
     const i=(y*w+x)*4;
     if(data[i+3]<180)return;
     for(let k=0;k<3;k++)edges[k].push(data[i+k]);
   };
   const stride=Math.max(1,Math.floor(Math.max(rw,rh)/70));
   for(let x=left;x<=right;x+=stride){sample(x,top);sample(x,bottom);}
   for(let y=top;y<=bottom;y+=stride){sample(left,y);sample(right,y);}
   if(edges.some(x=>x.length<4))return null;
   const bg=edges.map(channel=>{
     channel.sort((a,b)=>a-b);
     return channel[Math.floor(channel.length/2)];
   });
   const maskSize=28,mask=new Uint8Array(maskSize*maskSize);
   const longer=Math.max(rw,rh),mxSize=(maskSize-2.5)*rw/longer,
     mySize=(maskSize-2.5)*rh/longer,
     offX=(maskSize-mxSize)/2,offY=(maskSize-mySize)/2;
   let pixels=0;
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
     const i=(y*w+x)*4;
     if(data[i+3]<180)continue;
     const delta=Math.hypot(data[i]-bg[0],data[i+1]-bg[1],data[i+2]-bg[2]);
     if(delta<55)continue;
     pixels++;
     const mx=clamp(Math.floor(offX+(x-left+.5)/rw*mxSize),0,maskSize-1),
       my=clamp(Math.floor(offY+(y-top+.5)/rh*mySize),0,maskSize-1);
     mask[my*maskSize+mx]=1;
   }
   const coverage=round(pixels/area);
   if(pixels<20||coverage<.015||coverage>.94)return null;
   return {mask,maskSize,pixels,coverage,
     rect:[round(left/w),round(top/h),round(rw/w),round(rh/h)],
     center:[round((left+right+1)/(2*w)),round((top+bottom+1)/(2*h))],
     origin:'manual-box',status:'manual-box-candidate',
     caution:'Human-chosen rectangle with background-contrast pixels only. Exact LEGO part, orientation and quantity remain unknown.'};
 }

 function pointBox(x,y,width,height){
   if(![x,y,width,height].every(Number.isFinite)||width<1||height<1)
     throw Error('Invalid image marker.');
   const cx=clamp(x/width,0,1),cy=clamp(y/height,0,1),r=.015;
   return [round(clamp(cx-r,0,1)),round(clamp(cy-r,0,1)),
     round(Math.min(r*2,1-clamp(cx-r,0,1))),round(Math.min(r*2,1-clamp(cy-r,0,1)))];
 }
 return Object.freeze({region,regionStable,regionBox,pointBox});
});