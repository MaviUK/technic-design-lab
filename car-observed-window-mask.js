/* Image-space expansion of an existing cabin colour cue. No mesh truth,
 * vehicle class, CAD shape, or unseen camera enters selection. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-photo-model'):root.TechnicCarPhoto);if(local)module.exports=api;else root.TechnicObservedWindowMask=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core){'use strict';
const ROLES={side:'side-window',front:'windscreen',rear:'rear-window'};
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
function expand({pixels,profile,paint,cue,view,allowPaintAmbiguous=false}){
 const withheld=reason=>({accepted:false,reason,view,semanticRecognitionCertified:false});
 const b=profile?.bounds,w=pixels?.width,h=pixels?.height,d=pixels?.data,box=cue?.box;
 if(!b||!Number.isInteger(w)||!Number.isInteger(h)||d?.length!==4*w*h||profile.imageSize?.[0]!==w||profile.imageSize?.[1]!==h||!Array.isArray(paint)||paint.length!==3||!paint.every(Number.isFinite))return withheld('missing-source');
 if(!ROLES[view]||cue?.role!==ROLES[view]||cue.view!==view||!box||![box.left,box.top,box.width,box.height].every(Number.isFinite)||box.left<0||box.top<0||box.width<=0||box.height<=0||box.left+box.width>1.001||box.top+box.height>.49)return withheld('missing-valid-cue');
 let exact;try{exact=Core.foregroundRuns.decode(profile).data;}catch{return withheld('missing-exact-foreground');}
 const bw=b.width,bh=b.height,n=bw*bh,seed=new Uint8Array(n),samples=[[],[],[]],colourAt=(x,y)=>{const j=4*((b.top+y)*w+b.left+x);return [d[j],d[j+1],d[j+2]];};
 let seedCount=0,seedForeground=0;
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
  const u=(x+.5)/bw,v=(y+.5)/bh;if(u<box.left||u>=box.left+box.width||v<box.top||v>=box.top+box.height)continue;
  seedCount++;const i=y*bw+x;if(!exact[i])continue;
  seed[i]=1;seedForeground++;colourAt(x,y).forEach((v,k)=>samples[k].push(v));
 }
 if(seedForeground<16||seedForeground<.85*seedCount)return withheld('insufficient-exact-seed');
 const rgb=samples.map(median);
 // Chromatic or intensity contrast alone is not semantic evidence. Reject
 // near paint, then limit recovery to connected upper-cabin neighbourhood.
 if(distance(rgb,paint)<24)return withheld('seed-too-close-to-paint');
 const chroma=c=>{const sum=c.reduce((a,b)=>a+b,0);return sum>0?c.map(v=>v/sum):[0,0,0];};
 const ambiguous=distance(chroma(rgb),chroma(paint))<.055,luminance=c=>c[0]+c[1]+c[2],intensityRatio=luminance(rgb)/Math.max(1,luminance(paint));
 if(ambiguous&&(!allowPaintAmbiguous||intensityRatio>.55))return withheld('seed-compatible-with-paint-shading');
 const eligible=new Uint8Array(n);let seedMatched=0;
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
  const i=y*bw+x,u=(x+.5)/bw,v=(y+.5)/bh;
  if(!exact[i]||u<Math.max(0,box.left-.16)||u>=Math.min(1,box.left+box.width+.16)||v<Math.max(0,box.top-.16)||v>=Math.min(.48,box.top+box.height+.12))continue;
  if(distance(colourAt(x,y),rgb)<=16){eligible[i]=1;if(seed[i])seedMatched++;}
 }
 if(seedMatched<.75*seedForeground)return withheld('incoherent-seed-colour');
 const seen=new Uint8Array(n),queue=new Int32Array(n),mask=new Uint8Array(w*h);let matched=0,count=0,components=0;
 for(let i=0;i<n;i++)if(seed[i]&&eligible[i]&&!seen[i]){
  let tail=1,head=0,connectedSeed=0;queue[0]=i;seen[i]=1;
  while(head<tail){const j=queue[head++],x=j%bw,y=Math.floor(j/bw);if(seed[j])connectedSeed++;
   for(const k of [x?j-1:-1,x+1<bw?j+1:-1,y?j-bw:-1,y+1<bh?j+bw:-1])if(k>=0&&eligible[k]&&!seen[k]){seen[k]=1;queue[tail++]=k;}
  }
  if(connectedSeed<Math.max(4,.02*seedMatched))continue;
  matched+=connectedSeed;count+=tail;components++;
  for(let z=0;z<tail;z++){const j=queue[z];mask[(b.top+Math.floor(j/bw))*w+b.left+j%bw]=1;}
 }
 if(matched<.75*seedForeground||count<seedForeground)return withheld('insufficient-connected-colour');
 let contrast=null;
 if(ambiguous){
   let boundary=0,occupied=0,strong=0;const ratios=[];
   for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
     if(!mask[(b.top+y)*w+b.left+x])continue;const src=colourAt(x,y),l=luminance(src);
     for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
       if(nx>=0&&nx<bw&&ny>=0&&ny<bh&&mask[(b.top+ny)*w+b.left+nx])continue;boundary++;
       if(nx<0||nx>=bw||ny<0||ny>=bh||!exact[ny*bw+nx])continue;occupied++;
       const dst=colourAt(nx,ny),ratio=luminance(dst)/Math.max(1,l);ratios.push(ratio);if(ratio>=1.4&&distance(src,dst)>=25)strong++;
     }
   }
   const medianBoundaryRatio=ratios.length?median(ratios):0;
   if(boundary<24||occupied<.85*boundary||strong<.88*occupied||medianBoundaryRatio<1.65)return withheld('ambiguous-colour-without-sharp-occupied-contrast');
   contrast={method:'sharp-occupied-boundary-requires-three-independent-views',boundary,occupied,strong,medianBoundaryRatio,intensityRatio};
 }
 return {accepted:true,view,role:cue.role,width:w,height:h,mask,rgb,count,seedCount,seedForeground,seedMatched:matched,components,...(contrast?{contrast}:{}),semanticRecognitionCertified:false,physicalFitCertified:false};
}
return Object.freeze({expand});
});
