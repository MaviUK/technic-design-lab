/* Research-only guided foreground proposal for difficult uploaded backgrounds.
 * No network, semantic segmentation or independent reference claim. The original
 * pixels never change. Only an explicitly reviewed exact mask may be consumed. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-photo-model'):root.TechnicCarPhoto,local?require('./car-access-sha256'):root.TechnicAccessSHA256);if(local)module.exports=api;else root.TechnicGuidedForeground=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core,SHA){
'use strict';
const SCHEMA='technic-guided-foreground-proposal-v1',MAX_GRAPH=384,INF=1000000,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),round=x=>Math.round(x*1e4)/1e4;
function imageCheck(image){const {width:w,height:h,data}=image||{};if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<30||w>900||h>900||!data||data.length!==4*w*h)throw Error('A complete source image of 40–900 pixels is required.');return [w,h];}
function guideCheck(guide,w,h){const b=guide?.box,fg=guide?.foreground,bg=guide?.background;
 if(!Array.isArray(b)||b.length!==4||!b.every(Number.isInteger)||b[0]<1||b[1]<1||b[2]>w-2||b[3]>h-2||b[2]-b[0]<28||b[3]-b[1]<22)throw Error('The marked vehicle region must leave image margins.');
 const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<w&&p[1]>=0&&p[1]<h;
 const inside=p=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
 if(!Array.isArray(fg)||!Array.isArray(bg)||fg.length<3||bg.length<3||fg.length>64||bg.length>64||!fg.every(p=>valid(p)&&inside(p))||!bg.every(valid)||new Set(fg.map(p=>p.join(','))).size<3||new Set(bg.map(p=>p.join(','))).size<3)throw Error('Mark at least three distinct foreground and background points.');
 const keys=new Set(fg.map(p=>p.join(',')));if(bg.some(p=>keys.has(p.join(','))))throw Error('Foreground and background marks overlap.');
 let outline=null,outlineBand=null;
 if(guide.outline!==undefined){outline=guide.outline;outlineBand=guide.outlineBand;
  if(!Array.isArray(outline)||outline.length<6||outline.length>64||!outline.every(p=>valid(p)&&inside(p))||new Set(outline.map(p=>p.join(','))).size!==outline.length||!Number.isFinite(outlineBand)||outlineBand<8||outlineBand>80)throw Error('Use a simple rough vehicle outline and an 8–80 pixel edge-review band.');
  // Reject crossing non-adjacent edges before using the outline as a prior.
  const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),cross=(a,b,c,d)=>orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0;
  for(let i=0;i<outline.length;i++)for(let j=i+2;j<outline.length;j++)if(!(i===0&&j===outline.length-1)&&cross(outline[i],outline[(i+1)%outline.length],outline[j],outline[(j+1)%outline.length]))throw Error('Rough outline edges cross.');
  outline=outline.map(p=>p.slice());
 }
 return {box:b.slice(),foreground:fg.map(p=>p.slice()),background:bg.map(p=>p.slice()),...(outline?{outline,outlineBand}: {})};
}
const distance=(a,b)=>{const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];return x*x+y*y+z*z;};
function palette(samples){const bins=new Map();for(const c of samples){const k=c.map(v=>v>>4).join(','),q=bins.get(k)||{n:0,sum:[0,0,0]};q.n++;for(let j=0;j<3;j++)q.sum[j]+=c[j];bins.set(k,q);}return [...bins.values()].sort((a,b)=>b.n-a.n).slice(0,96).map(q=>q.sum.map(v=>v/q.n));}
function nearest(c,colors){let best=Infinity;for(const q of colors)best=Math.min(best,distance(c,q));return best;}
/* Fixed memory max-flow graph. Every edge has a paired residual entry.
 * Depth-first path traversal is iterative; no call-stack overflow. */
function graph(n){
 const S=n,T=n+1,N=n+2,head=new Int32Array(N).fill(-1),to=new Int32Array(n*9+32),next=new Int32Array(to.length),cap=new Float64Array(to.length);let size=0;
 function edge(a,b,c,d=0){if(size+2>to.length)throw Error('Foreground graph budget exceeded.');to[size]=b;cap[size]=c;next[size]=head[a];head[a]=size++;to[size]=a;cap[size]=d;next[size]=head[b];head[b]=size++;}
 const level=new Int32Array(N),queue=new Int32Array(N),cursor=new Int32Array(N),stackNode=new Int32Array(N),stackEdge=new Int32Array(N),stackMin=new Float64Array(N);
 function bfs(){level.fill(-1);queue[0]=S;level[S]=0;let i=0,j=1;while(i<j){const x=queue[i++];for(let e=head[x];e>=0;e=next[e])if(cap[e]>1e-8&&level[to[e]]<0){level[to[e]]=level[x]+1;queue[j++]=to[e];}}return level[T]>=0;}
 function push(){let depth=0;stackNode[0]=S;stackMin[0]=INF;
  while(depth>=0){const a=stackNode[depth];if(a===T){const flow=stackMin[depth];for(let k=0;k<depth;k++){const e=stackEdge[k];cap[e]-=flow;cap[e^1]+=flow;}return flow;}
   let e=cursor[a];while(e>=0&&(cap[e]<=1e-8||level[to[e]]!==level[a]+1))e=next[e];cursor[a]=e;
   if(e<0){level[a]=-1;if(depth===0)return 0;depth--;cursor[stackNode[depth]]=next[stackEdge[depth]];continue;}
   stackEdge[depth]=e;stackNode[depth+1]=to[e];stackMin[depth+1]=Math.min(stackMin[depth],cap[e]);depth++;
  }return 0;
 }
 function solve(){let passes=0,augmentations=0;while(bfs()){if(++passes>1500)throw Error('Foreground graph search budget exhausted.');cursor.set(head);while(push()>1e-8)if(++augmentations>20*n)throw Error('Foreground graph augmentation budget exhausted.');}
  const mask=new Uint8Array(n);for(let i=0;i<n;i++)if(level[i]>=0)mask[i]=1;return {mask,passes,augmentations,edges:size};}
 return {S,T,edge,solve};
}
function signedDistance(poly,x,y){
 let inside=false,min=Infinity;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j],dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
  min=Math.min(min,Math.hypot(x-a-t*dx,y-b-t*dy));if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }return inside?min:-min;
}
function retainConnectedProposal(mask,w,h,fg,bg,outline,band){
 // An opt-in rough outline permits explicitly reported cleanup of tiny
 // unmarked stray islands only. Reject competing large foregrounds.
 const seen=new Uint8Array(mask.length),q=new Int32Array(mask.length);let total=0,largest=null,discarded=[];for(let i=0;i<mask.length;i++)if(mask[i]&&!seen[i]){
  let a=0,b=1;q[0]=i;seen[i]=1;while(a<b){const j=q[a++],x=j%w,y=Math.floor(j/w);for(const v of [x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(v>=0&&mask[v]&&!seen[v]){seen[v]=1;q[b++]=v;}}
  const component=Int32Array.from(q.subarray(0,b));total+=b;if(!largest||b>largest.length){if(largest)discarded.push(largest);largest=component;}else discarded.push(component);
 }
 const removed=total-(largest?.length??0);if(!removed)return {removedPixels:0,components:0};
 const marks=new Set(fg.map(([x,y])=>y*w+x));
 if(removed/total>.02||discarded.some(c=>c.length>Math.max(16,total*.007)||c.some(i=>marks.has(i)||Math.abs(signedDistance(outline,i%w,Math.floor(i/w)))>band+3)))throw Error('The rough outline still leaves material disconnected or ambiguous; refine the marks.');
 for(const c of discarded)for(const i of c)mask[i]=0;
 if(bg.some(([x,y])=>mask[y*w+x])||fg.some(([x,y])=>!mask[y*w+x]))throw Error('Outline cleanup would alter supplied marks.');
 return {removedPixels:removed,components:discarded.length};
}
function propose(image,guide,{view='side'}={}){
 const [w,h]=imageCheck(image),g=guideCheck(guide,w,h),b=g.box,scale=Math.min(1,MAX_GRAPH/Math.max(w,h)),gw=Math.max(1,Math.round(w*scale)),gh=Math.max(1,Math.round(h*scale)),n=gw*gh,rgba=image.data;
 if(!['side','front','top'].includes(view))throw Error('Unsupported view for guided foreground.');
 const coord=(x,y)=>[clamp(Math.floor((x+.5)*gw/w),0,gw-1),clamp(Math.floor((y+.5)*gh/h),0,gh-1)],source=(x,y)=>[clamp(Math.floor((x+.5)*w/gw),0,w-1),clamp(Math.floor((y+.5)*h/gh),0,h-1)],
 rgb=(x,y)=>{const i=(y*w+x)*4;return [rgba[i],rgba[i+1],rgba[i+2]];},inside=(x,y)=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3],fset=new Set(g.foreground.map(p=>{const q=coord(...p);return q[1]*gw+q[0]})),bset=new Set(g.background.map(p=>{const q=coord(...p);return q[1]*gw+q[0]}));
 if([...fset].some(x=>bset.has(x)))throw Error('Marks overlap at the bounded segmentation resolution. Separate them.');
 // Only marked source pixels teach foreground appearance. Sample the region
 // outside the supplied box for negatives, plus any explicit background marks.
 const foreground=g.foreground.map(p=>rgb(...p)),background=g.background.map(p=>rgb(...p)),stride=Math.max(1,Math.floor(Math.min(w,h)/80));
 for(let y=0;y<h;y+=stride)for(let x=0;x<w;x+=stride)if(!inside(x,y))background.push(rgb(x,y));
 const fpal=palette(foreground),bpal=palette(background);if(!fpal.length||!bpal.length)throw Error('Missing foreground/background color evidence.');
 const colors=Array.from({length:n},(_,i)=>rgb(...source(i%gw,Math.floor(i/gw)))),G=graph(n);let fixedForeground=0,fixedBackground=0;
 const pair=(a,b)=>.8+13*Math.exp(-distance(colors[a],colors[b])/(2*30*30));
 for(let i=0;i<n;i++){
  const x=i%gw,y=Math.floor(i/gw),[sx,sy]=source(x,y),df=nearest(colors[i],fpal),db=nearest(colors[i],bpal),sum=df+db+1;
  let f=1+18*df/sum,z=1+18*db/sum,alpha=rgba[(sy*w+sx)*4+3],rough=g.outline?signedDistance(g.outline,sx,sy):null;
  // Spatial prior only within a user-marked rough contour; all edges in
  // the bounded band are still scored against actual source colors.
  if(rough!==null){const strength=15*clamp(Math.abs(rough)/g.outlineBand,0,1);if(rough>=0)z+=strength;else f+=strength;}

  if(fset.has(i)){f=0;z=INF;fixedForeground++;}else if(bset.has(i)||!inside(sx,sy)||alpha<32||rough!==null&&rough<=-g.outlineBand){f=INF;z=0;fixedBackground++;}
  else if(rough!==null&&rough>=g.outlineBand){f=0;z=INF;fixedForeground++;}
  G.edge(G.S,i,z);G.edge(i,G.T,f);
  if(x+1<gw){const v=pair(i,i+1);G.edge(i,i+1,v,v);}
  if(y+1<gh){const v=pair(i,i+gw);G.edge(i,i+gw,v,v);}
 }
 const solved=G.solve(),mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const [a,c]=coord(x,y),i=y*w+x;mask[i]=inside(x,y)&&rgba[i*4+3]>=32?solved.mask[c*gw+a]:0;}
 if(g.foreground.some(([x,y])=>!mask[y*w+x])||g.background.some(([x,y])=>mask[y*w+x]))throw Error('The proposal does not retain the supplied marks.');
 const cleanup=g.outline?retainConnectedProposal(mask,w,h,g.foreground,g.background,g.outline,g.outlineBand):null,review=assess(image,mask,{view}),evidence={schema:SCHEMA,view,guide:g,imageSize:[w,h],sourceIdentity:sourceIdentity(image),candidateMask:review.mask,profile:review.profile,graphSize:[gw,gh],graph:{passes:solved.passes,augmentations:solved.augmentations,edges:solved.edges,fixedForeground,fixedBackground,...(cleanup?{outlineCleanup:cleanup}: {})},status:'proposed-not-reviewed',sourceBasis:'derived-guided-mask-of-upload-not-independent-photo',physicalFitCertified:false,semanticSegmentationCertified:false};
 evidence.identity=identity(evidence);return evidence;
}
function sourceIdentity(image){const [w,h]=imageCheck(image),hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));let data=w+'x'+h+':';for(let i=0;i<image.data.length;i+=16384)data+=Array.from(image.data.subarray(i,i+16384),v=>hex[v]).join('');return SHA.hash(data);}
function identity(e){const {identity,...v}=e;return SHA.hash(JSON.stringify(v));}
function assess(image,mask,{view='side'}={}){
 const [w,h]=imageCheck(image);if(!mask||mask.length!==w*h||!Array.from(mask).every(v=>v===0||v===1))throw Error('A binary mask at the original source resolution is required.');
 const data=new Uint8ClampedArray(image.data.length);
 let count=0;for(let i=0;i<mask.length;i++)if(mask[i]){if(image.data[i*4+3]<32)throw Error('The mask invents opaque pixels in the original upload.');data.set(image.data.subarray(i*4,i*4+4),i*4);data[i*4+3]=255;count++;}
 const pixels={width:w,height:h,data},p=Core.analyse(pixels,{view,includeMask:true});
 // Never allow the largest-component extractor or a hole-fill heuristic to
 // silently discard/insert pixels after the reviewed mask is generated.
 if(p.foregroundMask.reduce((n,v)=>n+v,0)!==count||p.foregroundMask.some((v,i)=>v!==mask[i]))throw Error('The proposed mask contains disconnected material. Review/refine it before continuing.');
 const profile=Core.foregroundRuns.attach(p);return {pixels,profile,mask:profile.foregroundRuns};
}
function accept(image,proposal,{confirmed=false}={}){
 if(!confirmed||proposal?.schema!==SCHEMA||proposal.status!=='proposed-not-reviewed'||proposal.identity!==identity(proposal))throw Error('Explicit review of the exact proposed mask is required.');
 const [w,h]=imageCheck(image);if(proposal.imageSize[0]!==w||proposal.imageSize[1]!==h||proposal.sourceIdentity!==sourceIdentity(image))throw Error('The source image dimensions changed.');
 const b=proposal.profile.bounds,r=Core.foregroundRuns.decode(proposal.profile,proposal.candidateMask),mask=new Uint8Array(w*h);
 for(let y=0;y<b.height;y++)mask.set(r.data.subarray(y*b.width,(y+1)*b.width),(b.top+y)*w+b.left);
 const a=assess(image,mask,{view:proposal.view});if(JSON.stringify(a.profile)!==JSON.stringify(proposal.profile))throw Error('The reviewed source profile no longer matches the original pixels.');
 return {...a,schema:'technic-reviewed-guided-foreground-v1',proposalIdentity:proposal.identity,sourceBasis:proposal.sourceBasis,semanticSegmentationCertified:false,physicalFitCertified:false,independentCamera:false};
}
return Object.freeze({propose,accept,assess});
});
