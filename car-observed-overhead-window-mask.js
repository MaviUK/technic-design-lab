/* Research only: cross-view RGB support in an already observed overhead
 * source. Selection uses no mesh truth, target role map, CAD or unseen view.
 * The output is a colour candidate, not evidence of transparent material. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-photo-model'):root.TechnicCarPhoto);if(local)module.exports=api;else root.TechnicObservedOverheadWindowMask=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core){'use strict';
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),chroma=c=>{const sum=c.reduce((a,b)=>a+b,0);return sum>0?c.map(v=>v/sum):[0,0,0];},validRGB=c=>Array.isArray(c)&&c.length===3&&c.every(v=>Number.isFinite(v)&&v>=0&&v<=255);
function derive({pixels,profile,paint,side,windows,reverseSideSpan=false,frontDirection=null,endProfiles=null}){
 const reject=reason=>({accepted:false,view:'top',reason,semanticRecognitionCertified:false,physicalFitCertified:false});
 const b=profile?.bounds,w=pixels?.width,h=pixels?.height,data=pixels?.data,s=side?.evidence,sp=side?.profile;
 if(!b||profile.view!=='top'||!Number.isInteger(w)||!Number.isInteger(h)||data?.length!==4*w*h||profile.imageSize?.[0]!==w||profile.imageSize?.[1]!==h||!validRGB(paint))return reject('missing-overhead-source');
 if(!s?.accepted||!sp?.bounds||sp.imageSize?.[0]!==s.width||sp.imageSize?.[1]!==s.height||!(s.mask instanceof Uint8Array)||s.mask.length!==s.width*s.height||s.mask.reduce((a,b)=>a+b,0)!==s.count||!validRGB(s.rgb))return reject('missing-confirmed-side-colour');
 const candidates=Array.isArray(windows)?windows.filter(x=>x?.accepted&&['side','front','rear'].includes(x.view)&&validRGB(x.rgb)):[];
 // Require at least one independently observed end corroboration. Two
 // views with the same paint-shading ambiguity do not establish glazing.
 if(!candidates.some(x=>x.view==='front'||x.view==='rear'))return reject('missing-end-colour-corroboration');
 const paintChroma=chroma(paint),seed=chroma(s.rgb),contrastTrio=candidates.length===3&&candidates.every(x=>x.contrast?.method==='sharp-occupied-boundary-requires-three-independent-views'&&dist(chroma(x.rgb),seed)<=.045),colours=candidates.filter(x=>dist(x.rgb,paint)>=24&&(contrastTrio||dist(chroma(x.rgb),paintChroma)>=.055)&&dist(chroma(x.rgb),seed)<=.045).map(x=>x.rgb);
 if(colours.length<2||!candidates.some(x=>x.view!=='side'&&colours.some(c=>c===x.rgb)))return reject('inconsistent-cross-view-colour');
 let exact;try{exact=Core.foregroundRuns.decode(profile).data;}catch{return reject('missing-exact-overhead-foreground');}
 let lo=1,hi=0;
 for(let i=0;i<s.mask.length;i++)if(s.mask[i]){const t=((i%s.width)+.5-sp.bounds.left)/sp.bounds.width;lo=Math.min(lo,t);hi=Math.max(hi,t);}
 if(reverseSideSpan)[lo,hi]=[1-hi,1-lo];
 if(!(lo>=0&&hi<=1&&hi-lo>.02))return reject('invalid-observed-side-span');
 // These are normalized observed image extents for already axis-aligned
 // side/top inputs. Padding covers the separately visible transition glass,
 // never tyres or the full body. No candidate-dependent image fit.
 const bounds={left:Math.max(0,lo-.20),right:Math.min(1,hi+.20)},bw=b.width,bh=b.height,eligible=new Uint8Array(bw*bh);
 // A long solid-side vehicle can have an independently observed rear
 // window far outside the side-window span. Admit only a distal strip
 // that agrees with the labelled end's observed colour, cross-width
 // extent, and side silhouette's upper height. No assumed rear glazing.
 const extensions=[];
 if(['left','right'].includes(frontDirection)&&Array.isArray(sp.top)&&sp.top.length===sp.bounds.width){
  for(const end of ['front','rear']){
   const c=candidates.find(x=>x.view===end&&colours.includes(x.rgb)),p=endProfiles?.[end],eb=p?.bounds;
   if(!c||!eb||p.view!=='front'||p.imageSize?.[0]!==c.width||p.imageSize?.[1]!==c.height||!(c.mask instanceof Uint8Array)||c.mask.length!==c.width*c.height)continue;
   let l=1,r=0,lower=0,n=0;for(let j=0;j<c.mask.length;j++)if(c.mask[j]){const u=((j%c.width)+.5-eb.left)/eb.width,v=(Math.floor(j/c.width)+.5-eb.top)/eb.height;l=Math.min(l,u);r=Math.max(r,u);lower=Math.max(lower,v);n++;}
   if(n!==c.count||l<0||r>1||r-l<.22||l>=.45||r<=.55||lower>.49||lower<=0)continue;
   const half=Math.min(.43,Math.min(.5-l,r-.5)+.08),sideLeft=(frontDirection==='left')===(end==='front'),topLeft=reverseSideSpan?!sideLeft:sideLeft;
   if(half<.16)continue;
   extensions.push({end,topLeft,half,lower:Math.min(.49,lower+.065),rgb:c.rgb});
  }
 }
 function extensionColours(u,v){
  const su=reverseSideSpan?1-u:u,x=Math.max(0,Math.min(sp.bounds.width-1,Math.floor(su*sp.bounds.width))),height=(sp.top[x]-sp.bounds.top)/sp.bounds.height;
  if(!Number.isFinite(height))return [];
  return extensions.filter(e=>(e.topLeft?u<=.25:u>=.75)&&Math.abs(v-.5)<=e.half&&height<=e.lower).map(e=>e.rgb);
 }
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
  const i=y*bw+x,u=(x+.5)/bw,v=(y+.5)/bh;if(!exact[i]||v<.07||v>.93)continue;const supported=u>=bounds.left&&u<=bounds.right?colours:extensionColours(u,v);if(!supported.length)continue;
  const j=4*((b.top+y)*w+b.left+x),rgb=[data[j],data[j+1],data[j+2]],c=chroma(rgb);
  if(data[j+3]<32||(!contrastTrio&&dist(c,paintChroma)<.055)||(contrastTrio&&rgb.reduce((a,b)=>a+b,0)>.60*paint.reduce((a,b)=>a+b,0))||!supported.some(a=>dist(a,rgb)<=19&&dist(chroma(a),c)<=.04))continue;eligible[i]=1;
 }
 // Reject isolated lookalike details; recover complete connected colour
 // regions rather than selecting native parts by an approximate role box.
 const seen=new Uint8Array(eligible.length),queue=new Int32Array(eligible.length),mask=new Uint8Array(w*h);let count=0,components=0;
 for(let i=0;i<eligible.length;i++)if(eligible[i]&&!seen[i]){
  let head=0,tail=1;queue[0]=i;seen[i]=1;while(head<tail){const j=queue[head++],x=j%bw,y=Math.floor(j/bw);for(const k of [x?j-1:-1,x+1<bw?j+1:-1,y?j-bw:-1,y+1<bh?j+bw:-1])if(k>=0&&eligible[k]&&!seen[k]){seen[k]=1;queue[tail++]=k;}}
  if(tail<Math.max(24,bw*bh*.0015))continue;count+=tail;components++;for(let k=0;k<tail;k++){const j=queue[k];mask[(b.top+Math.floor(j/bw))*w+b.left+j%bw]=1;}
 }
 if(!count)return reject('no-coherent-overhead-colour');
 return {accepted:true,view:'top',role:'overhead-window-colour',width:w,height:h,mask,count,components,sideSpan:[lo,hi],bounds,...(contrastTrio?{contrast:{method:'corroborated-three-view-contrast'}}:{}),semanticRecognitionCertified:false,physicalFitCertified:false};
}
return Object.freeze({derive});
});
