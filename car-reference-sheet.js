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
 function analyse(p,view,Core,tolerance=55){
   let first=null,firstError=null;
   try{first=Core.analyse(p,{view,tolerance});if(view!=='side'||first.wheels)return {profile:first,method:'plain-background silhouette'};}catch(e){firstError=e;}
   if(view==='side'){
     for(const threshold of [30,35,40,45]){
       try{
         const preliminary=Core.analyse(rowMask(p,threshold),{view,tolerance}),wheels=wheelPair(p,preliminary.bounds);
         if(!wheels)continue;
         const profile=Core.analyse(rowMask(p,threshold,wheels),{view,tolerance});
         if(!profile.wheels)continue;
         profile.wheels={leftX:wheels[0].x,rightX:wheels[1].x,diameter:wheels[0].r+wheels[1].r,method:'AI-sheet visual wheel estimate; review landmarks'};
         return {profile,method:'row backdrop and wheel-shadow heuristic'};
       }catch{}
     }
   }
   if(view!=='side')for(const threshold of [35,40,45,50]){
     try{const profile=Core.analyse(rowMask(p,threshold),{view,tolerance});return {profile,method:'row backdrop fallback; review silhouette'};}catch{}
   }
   if(first)return {profile:first,method:'plain-background silhouette; wheels need review'};
   throw firstError||Error('This sheet view could not be analysed.');
 }
 // Extract a rough foreground palette from a perspective cell, excluding
 // low wheel/shadow band. This is appearance evidence, never a dimension.
 function appearance(p,Core,tolerance=55){
   let profile=null,mask=null,method=null;
   for(const [image,label] of [[p,'plain background'],...([30,35,40,45,50,55].map(t=>[rowMask(p,t),'row backdrop']))]){
     for(const view of ['side','front'])try{profile=Core.analyse(image,{view,tolerance});mask=image===p?rowMask(p,35):image;method=label;break;}catch{}
     if(profile)break;
   }
   if(!profile)throw Error('Perspective foreground uncertain.');
   const {bounds:b}=profile,bins=new Map();let n=0;
   for(let y=Math.ceil(b.top+b.height*.09);y<b.top+b.height*.76;y++)for(let x=b.left;x<=b.right;x++){
     const i=(y*p.width+x)*4;if(mask.data[i+3]<32)continue;
     const v=[p.data[i],p.data[i+1],p.data[i+2]],k=v.map(c=>Math.floor(c/32)).join(',');
     const bin=bins.get(k)||{count:0,sum:[0,0,0]};bin.count++;for(let j=0;j<3;j++)bin.sum[j]+=v[j];bins.set(k,bin);n++;
   }
   const palette=[...bins.values()].sort((a,b)=>b.count-a.count).slice(0,5).filter(a=>a.count>=n*.045).map(a=>({colour:a.sum.map(v=>Math.round(v/a.count)),fraction:Math.round(a.count/n*1000)/1000}));
   return {aspect:Math.round(b.width/b.height*1000)/1000,palette,method:method+' appearance only'};
 }
 return Object.freeze({views,orthogonal,crop,split,analyse,appearance});
});
