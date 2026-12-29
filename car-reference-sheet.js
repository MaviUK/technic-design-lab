/* Nine-angle sheet layout contract. Original + generated images are distinct.
 * The centre grid cells are hypotheses, not a calibrated 3D reconstruction. */
(function(root,factory){const out=factory();if(typeof module==='object'&&module.exports)module.exports=out;else root.TechnicCarReferenceSheet=out;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const views=Object.freeze(['Front','Front three-quarter (left)','Left side','Rear three-quarter (left)','Rear','Rear three-quarter (right)','Right side','Front three-quarter (right)','Overhead']);
 const orthogonal=Object.freeze({side:2,front:0,top:8});
 function validate(p){if(!Number.isInteger(p?.width)||!Number.isInteger(p?.height)||p.width<450||p.height<300||p.width>4096||p.height>4096||p.width/p.height<1.35||p.width/p.height>1.65||p.data?.length!==p.width*p.height*4)throw Error('Use a landscape 3 × 3 reference sheet, ideally 3:2, at least 450 × 300 pixels.');}
 function crop(p,index){
   validate(p);if(!Number.isInteger(index)||index<0||index>8)throw Error('Unknown reference view.');
   const c=index%3,r=Math.floor(index/3),x0=Math.round(c*p.width/3),x1=Math.round((c+1)*p.width/3),y0=Math.round(r*p.height/3),y1=Math.round((r+1)*p.height/3);
   // Trim only the grid separator, then preserve a plain background margin.
   const pad=Math.max(2,Math.round(Math.min(x1-x0,y1-y0)*.012)),w=x1-x0-2*pad,h=y1-y0-2*pad;
   const factor=Math.min(1,800/Math.max(w,h)),width=Math.round(w*factor),height=Math.round(h*factor),data=new Uint8ClampedArray(width*height*4);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){const src=((y0+pad+Math.floor(y/factor))*p.width+x0+pad+Math.floor(x/factor))*4;data.set(p.data.subarray(src,src+4),(y*width+x)*4);}
   return {width,height,data};
 }
 function split(p){validate(p);return views.map((label,i)=>({label,pixels:crop(p,i)}));}
 // Row-local backdrop estimates handle gradients in imported studio sheets.
 // Only this intentionally approximate sheet path uses the shadow heuristic.
 function rowMask(p,threshold,wheels=null){
   const {width:w,height:h}=p,d=new Uint8ClampedArray(p.data);
   const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
   for(let y=0;y<h;y++){
     const bg=[0,1,2].map(c=>median(Array.from({length:4},(_,i)=>[d[(y*w+i)*4+c],d[(y*w+w-1-i)*4+c]]).flat()));
     for(let x=0;x<w;x++){const i=(y*w+x)*4,delta=Math.hypot(...bg.map((v,k)=>d[i+k]-v));
       const plausible=!wheels||y<=Math.max(...wheels.map(a=>a.y+a.r*.25))||wheels.some(a=>Math.hypot(x-a.x,y-a.y)<=a.r*1.04);
       d[i+3]=d[i+3]>=32&&delta>=threshold&&plausible?255:0;
     }
   }
   return {...p,data:d};
 }
 function wheelPair(p,b){
   const {width:w,height:h,data:d}=p,samples=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]),lum=(x,y)=>{const i=(Math.round(y)*w+Math.round(x))*4;return(d[i]+d[i+1]+d[i+2])/3;};
   const step=Math.max(2,Math.round(b.width/160)),radStep=Math.max(2,Math.round(b.width/240)),found=[];
   for(const [lo,hi] of [[.07,.40],[.60,.91]]){
     let best=null;
     for(let x=b.left+b.width*lo;x<b.left+b.width*hi;x+=step)for(let y=b.top+b.height*.60;y<b.bottom-b.height*.04;y+=step)for(let r=b.width*.052;r<b.width*.12;r+=radStep){
       if(x-r*1.12<1||x+r*1.12>w-2||y-r*1.12<1||y+r*1.12>h-2)continue;
       let ring=0,inside=0,outside=0,dark=0,n=0;
       for(const [cx,cy] of samples){
         const v=lum(x+cx*r*.82,y+cy*r*.82);ring+=v;inside+=lum(x+cx*r*.38,y+cy*r*.38);if(v<85)dark++;
         if(cy<.45){outside+=lum(x+cx*r*1.12,y+cy*r*1.12);n++;}
       }
       const score=outside/n-ring/24+(inside/24-ring/24)*.7+dark*2.4-Math.abs(r/w-.075)*40;
       if(dark>=15&&score>75&&(!best||score>best.score))best={x:Math.round(x),y:Math.round(y),r:Math.round(r),score};
     }
     if(!best)return null;found.push(best);
   }
   const [a,b2]=found;
   if(Math.abs(a.y-b2.y)>b.height*.12||Math.max(a.r,b2.r)/Math.min(a.r,b2.r)>1.4||b2.x-a.x<b.width*.37||b2.x-a.x>b.width*.88)return null;
   return found;
 }
 // Generated grids can contain a residual separator, a thin frame or
 // uneven padding. Try small centred insets, retaining the original
 // pixel coordinate system. Core still requires a *complete* silhouette
 // clear of the inset edge, so this never invents a cut-off car end.
 function hasSeparator(p){
   const {width:w,height:h,data:d}=p,med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
   const line=(vertical,at)=>{
     const n=vertical?h:w,pixels=[];
     for(let i=1;i<=48;i++){const x=vertical?at:Math.round((n-1)*(.005+i*.99/49)),y=vertical?Math.round((n-1)*(.005+i*.99/49)):at,k=(y*w+x)*4;pixels.push([d[k],d[k+1],d[k+2]]);}
     const middle=[0,1,2].map(c=>med(pixels.map(a=>a[c]))),agreement=pixels.filter(a=>Math.hypot(...a.map((v,i)=>v-middle[i]))<=18).length/pixels.length;
     return {middle,agreement};
   };
   for(const vertical of [true,false])for(const fromFar of [false,true]){
     const n=vertical?w:h,at=i=>fromFar?n-1-i:i,a=line(vertical,at(0));
     if(a.agreement<.93)continue;
     const max=Math.round(n*(vertical?.05:.08));
     for(let i=1;i<=max;i++){
       const b=line(vertical,at(i));
       if(b.agreement>=.91&&Math.hypot(...b.middle.map((v,k)=>v-a.middle[k]))>45)return true;
     }
   }
   return false;
 }
 function hasVariation(p){
   // Exact/uniform blank images otherwise exhaust every recovery candidate.
   const d=p.data;for(let i=4;i<d.length;i+=4)if(Math.abs(d[i]-d[0])+Math.abs(d[i+1]-d[1])+Math.abs(d[i+2]-d[2])+Math.abs(d[i+3]-d[3])>12)return true;
   return false;
 }
 function* regions(p){
   if(!hasVariation(p))return;
   // Do not let a white separator or contrasting frame become the
   // 'background' for an entire grey interior.
   if(!hasSeparator(p))yield {pixels:p,x:0,y:0};
   for(const [fx,fy] of [[.015,.025],[.025,.045],[.025,.08],[.04,.04],[.045,.065]]){
     const x=Math.max(2,Math.round(p.width*fx)),y=Math.max(2,Math.round(p.height*fy)),width=p.width-2*x,height=p.height-2*y;
     if(width<40||height<30)continue;
     const data=new Uint8ClampedArray(width*height*4);
     for(let j=0;j<height;j++){const from=((j+y)*p.width+x)*4;data.set(p.data.subarray(from,from+4*width),j*width*4);}
     const pixels={width,height,data};if(!hasSeparator(pixels))yield {pixels,x,y};
   }
 }
 function restore(profile,region,original){
   const {x,y}=region;if(!x&&!y)return profile;
   const b=profile.bounds,out={...profile,imageSize:[original.width,original.height],bounds:{...b,left:b.left+x,right:b.right+x,top:b.top+y,bottom:b.bottom+y}};
   if(profile.view!=='front'&&profile.view!=='top'&&profile.top){out.top=profile.top.map(t=>t+y);out.bottom=profile.bottom.map(t=>t+y);if(profile.wheels)out.wheels={...profile.wheels,leftX:profile.wheels.leftX+x,rightX:profile.wheels.rightX+x};}
   return out;
 }
 // For studio tiles only, tolerate small gaps from JPEG artefacts and
 // background-coloured reflections. The mask is derived from the observed
 // border, and closing is limited to one pixel (no synthetic large bridges).
 function studioMask(p,threshold){
   const {width:w,height:h,data:d}=p,n=w*h,mask=new Uint8Array(n),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)],edge=Math.max(3,Math.min(14,Math.round(w*.035)));
   let disagree=0;
   for(let y=0;y<h;y++){
     const left=[0,1,2].map(c=>median(Array.from({length:edge},(_,i)=>d[(y*w+i)*4+c]))),right=[0,1,2].map(c=>median(Array.from({length:edge},(_,i)=>d[(y*w+w-1-i)*4+c])));
     if(dist(left,right)>45)disagree++;
     for(let x=0;x<w;x++){const i=(y*w+x)*4,t=x/Math.max(1,w-1),bg=left.map((v,k)=>v+(right[k]-v)*t);mask[y*w+x]=d[i+3]>=32&&Math.hypot(d[i]-bg[0],d[i+1]-bg[1],d[i+2]-bg[2])>=threshold?1:0;}
   }
   if(disagree>h*.2)return null;
   const dilated=new Uint8Array(n),closed=new Uint8Array(n);
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let hit=false;for(let dy=-1;dy<=1&&!hit;dy++)for(let dx=-1;dx<=1;dx++)if(mask[i+dy*w+dx]){hit=true;break;}dilated[i]=hit?1:0;}
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let hit=true;for(let dy=-1;dy<=1&&hit;dy++)for(let dx=-1;dx<=1;dx++)if(!dilated[i+dy*w+dx]){hit=false;break;}closed[i]=hit?1:0;}
   // Never erase edge-touching original foreground to manufacture a margin.
   const out=new Uint8ClampedArray(d);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;out[i*4+3]=(closed[i]||mask[i])?255:0;}
   return {...p,data:out};
 }
 function* masks(p,tolerance){
   yield {image:p,method:'plain-background silhouette'};
   for(const threshold of [30,35,40,45,50])yield {image:rowMask(p,threshold),method:'row backdrop fallback; review silhouette'};
   for(const threshold of [Math.min(28,tolerance),18,36]){const image=studioMask(p,threshold);if(image)yield {image,method:'adaptive studio backdrop; review silhouette'};}
 }
 function validPair(profile,wheels){
   const b=profile.bounds,[l,r]=wheels,d=l.r+r.r,span=r.x-l.x;
   return span>=b.width*.35&&span<=b.width*.92&&d>=b.width*.085&&d<=b.width*.36&&l.x>=b.left&&r.x<=b.right&&l.x-d/2>=b.left-3&&r.x+d/2<=b.right+3;
 }
 function wheelMask(image,wheels){
   const {width:w,height:h}=image,data=new Uint8ClampedArray(image.data),limit=Math.max(...wheels.map(a=>a.y+a.r*.25));
   for(let y=Math.ceil(limit);y<h;y++)for(let x=0;x<w;x++)if(!wheels.some(a=>Math.hypot(x-a.x,y-a.y)<=a.r*1.04))data[(y*w+x)*4+3]=0;
   return {...image,data};
 }
 function analyse(p,view,Core,tolerance=55){
   let firstError=null,bestSide=null;
   for(const region of regions(p)){
     const local=region.pixels,prefix=region.x||region.y?'inset background recovery; ':'';
     for(const candidate of masks(local,tolerance)){
       try{
         const profile=Core.analyse(candidate.image,{view,tolerance});
         if(profile.bounds.width>local.width*.96&&profile.bounds.height>local.height*.9)continue;
         const result={profile:restore(profile,region,p),method:prefix+(candidate.image===local&&profile.backgroundEvidence?.adaptiveContrast===true?'adaptive studio backdrop; review silhouette':candidate.method)};
         if(view!=='side'||profile.wheels)return result;
         if(!bestSide)bestSide={...result,method:result.method+'; wheels need review'};
         const wheels=wheelPair(local,profile.bounds);if(!wheels)continue;
         // Even when the generic bottom-contour detector cannot see two
         // separate runs, valid visually detected wheel rings may be used.
         const mask=candidate.image===local?rowMask(local,30):candidate.image;
         try{
           const refined=Core.analyse(wheelMask(mask,wheels),{view,tolerance});
           if(validPair(refined,wheels)){
             refined.wheels={leftX:wheels[0].x,rightX:wheels[1].x,diameter:wheels[0].r+wheels[1].r,method:'AI-sheet visual wheel estimate; review landmarks'};
             return {profile:restore(refined,region,p),method:prefix+'row backdrop and wheel-shadow heuristic'};
           }
         }catch{}
         if(validPair(profile,wheels)){
           profile.wheels={leftX:wheels[0].x,rightX:wheels[1].x,diameter:wheels[0].r+wheels[1].r,method:'AI-sheet visual wheel estimate; review landmarks'};
           return {profile:restore(profile,region,p),method:prefix+'visual wheel-ring estimate; review landmarks'};
         }
       }catch(e){if(!firstError)firstError=e;}
     }
   }
   // A valid side outline is useful even if automatic wheel landmarks
   // fail. It can be used with the manual two-wheel correction flow.
   if(bestSide)return bestSide;
   throw firstError||Error('This sheet view could not be analysed.');
 }
 // Extract a rough foreground palette from a perspective cell, excluding
 // low wheel/shadow band. This is appearance evidence, never a dimension.
 function appearance(p,Core,tolerance=55){
   let profile=null,mask=null,method=null,local=null;
   outer:for(const region of regions(p))for(const candidate of masks(region.pixels,tolerance)){
     for(const view of ['side','front'])try{
       profile=Core.analyse(candidate.image,{view,tolerance});local=region.pixels;
       if(profile.bounds.width>local.width*.96&&profile.bounds.height>local.height*.9){profile=null;continue;}
       mask=candidate.image===local?rowMask(local,30):candidate.image;
       method=(region.x||region.y?'inset background recovery; ':'')+(candidate.image===local&&profile.backgroundEvidence?.adaptiveContrast===true?'adaptive studio backdrop; review silhouette':candidate.method);break outer;
     }catch{}
   }
   if(!profile)throw Error('Perspective foreground uncertain.');
   const {bounds:b}=profile,bins=new Map();let n=0;
   for(let y=Math.ceil(b.top+b.height*.09);y<b.top+b.height*.76;y++)for(let x=b.left;x<=b.right;x++){
     const i=(y*local.width+x)*4;if(mask.data[i+3]<32)continue;
     const v=[local.data[i],local.data[i+1],local.data[i+2]],k=v.map(c=>Math.floor(c/32)).join(',');
     const bin=bins.get(k)||{count:0,sum:[0,0,0]};bin.count++;for(let j=0;j<3;j++)bin.sum[j]+=v[j];bins.set(k,bin);n++;
   }
   const palette=[...bins.values()].sort((a,b)=>b.count-a.count).slice(0,5).filter(a=>a.count>=n*.045).map(a=>({colour:a.sum.map(v=>Math.round(v/a.count)),fraction:Math.round(a.count/n*1000)/1000}));
   return {aspect:Math.round(b.width/b.height*1000)/1000,palette,method:method+' appearance only'};
 }
 // Perspective evaluation uses the largest isolated component, not a filled
 // contour or a recoloured source image. Prefer the studio backdrop recovery.
 function silhouette(p,Core,tolerance=55){
   for(const region of regions(p)){
     const local=region.pixels;
     function* options(){for(const t of new Set([Math.max(35,tolerance-10),55,30]))yield {image:studioMask(local,t),method:'adaptive studio foreground'};yield* masks(local,tolerance);}
     for(const {image,method} of options()){
       if(!image)continue;
       for(const view of ['front','side'])try{
         const a=Core.analyse(image,{view,tolerance,includeMask:true}),b=a.bounds;
         if(b.width>local.width*.96&&b.height>local.height*.9)continue;
         const data=new Uint8Array(b.width*b.height);
         for(let y=0;y<b.height;y++)data.set(a.foregroundMask.subarray((b.top+y)*local.width+b.left,(b.top+y)*local.width+b.left+b.width),y*b.width);
         return {width:b.width,height:b.height,data,method:method+'; shadows/reflections may remain'};
       }catch{}
     }
   }
   throw Error('Perspective foreground could not be isolated.');
 }
 return Object.freeze({views,orthogonal,crop,split,analyse,appearance,silhouette});
});
