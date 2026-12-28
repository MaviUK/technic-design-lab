/* Research-only rough-outline refinement against actual source image edges.
 * The reviewed prior is always retained; no guessed surfaces or semantic
 * object mask. User confirmation is required before using either outline. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-guided-foreground'):root.TechnicGuidedForeground,local?require('./car-access-sha256'):root.TechnicAccessSHA256);if(local)module.exports=api;else root.TechnicOutlineEdgeRefinement=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Guided,SHA){
'use strict';
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),round=x=>Math.round(x*1e4)/1e4;
function inside(poly,x,y){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;}
function signedArea(poly){return poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;}
function simple(poly){const ori=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(let i=0;i<poly.length;i++)for(let j=i+2;j<poly.length;j++){if(i===0&&j===poly.length-1)continue;const a=poly[i],b=poly[(i+1)%poly.length],c=poly[j],d=poly[(j+1)%poly.length];if(ori(a,b,c)*ori(a,b,d)<-1e-9&&ori(c,d,a)*ori(c,d,b)<-1e-9)return false;}return true;}
function resample(poly,step){const lens=poly.map((p,i)=>distance(p,poly[(i+1)%poly.length])),total=lens.reduce((a,b)=>a+b,0),n=Math.ceil(total/step),out=[];let edge=0,offset=0;
 for(let k=0;k<n;k++){const v=k*total/n;while(edge<lens.length-1&&offset+lens[edge]<v){offset+=lens[edge++];}const t=clamp((v-offset)/lens[edge],0,1),a=poly[edge],b=poly[(edge+1)%poly.length];out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}return out;
}
function sample(image,x,y){const {width:w,height:h,data:d}=image;if(x<1||x>w-2||y<1||y>h-2)return null;const a=Math.floor(x),b=Math.floor(y),dx=x-a,dy=y-b,v=[0,0,0];for(let j=0;j<2;j++)for(let i=0;i<2;i++){const p=((b+j)*w+a+i)*4,t=(i?dx:1-dx)*(j?dy:1-dy);if(d[p+3]<32)return null;for(let c=0;c<3;c++)v[c]+=d[p+c]*t;}return v;}
const colourDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function evidence(image,p,n,k){
 const at=(t,j=0)=>sample(image,p[0]+n[0]*(k+t)-n[1]*j,p[1]+n[1]*(k+t)+n[0]*j),rows=[];
 // Require edge contrast on neighbouring points and at both scales;
 // reflections/isolated texture are less reliable than a sustained edge.
 for(const j of [-2,0,2]){const a=at(-3,j),b=at(3,j),c=at(-1.5,j),d=at(1.5,j);if(!a||!b||!c||!d)return null;rows.push(.45*colourDistance(a,b)+.55*colourDistance(c,d));}
 rows.sort((a,b)=>a-b);return Math.min(100,rows[1]);
}
function polygonMask(poly,w,h){const out=new Uint8Array(w*h),l=clamp(Math.floor(Math.min(...poly.map(p=>p[0]))),0,w-1),r=clamp(Math.ceil(Math.max(...poly.map(p=>p[0]))),0,w-1),t=clamp(Math.floor(Math.min(...poly.map(p=>p[1]))),0,h-1),b=clamp(Math.ceil(Math.max(...poly.map(p=>p[1]))),0,h-1);
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(inside(poly,x+.5,y+.5))out[y*w+x]=1;return out;
}
function sourceIdentity(image){const hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));let text=image.width+'x'+image.height+':';for(let i=0;i<image.data.length;i+=16384)text+=Array.from(image.data.subarray(i,i+16384),v=>hex[v]).join('');return SHA.hash(text);}
function proofIdentity(p){const {identity,...v}=p;return SHA.hash(JSON.stringify(v));}
function propose(image,{outline,band=12,foreground=[],background=[],view='side'}={}){
 const {width:w,height:h,data}=image||{};
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<30||w>900||h>900||!data||data.length!==w*h*4||!Array.isArray(outline)||outline.length<6||outline.length>64||!outline.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>2&&p[0]<w-3&&p[1]>2&&p[1]<h-3)||new Set(outline.map(p=>p.join(','))).size!==outline.length||!Number.isInteger(band)||band<4||band>25||!simple(outline)||Math.abs(signedArea(outline))<w*h*.025)throw Error('A simple complete rough outline and bounded edge band are required.');
 const marks=[...foreground,...background];if(marks.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||p[0]<0||p[0]>=w||p[1]<0||p[1]>=h))throw Error('Invalid source review marks.');
 const original=polygonMask(outline,w,h),prior=Guided.assess(image,original,{view}),p=resample(outline,5),nn=p.length;
 if(nn>1500)throw Error('Rough outline exceeds local refinement budget.');
 const normals=p.map((v,i)=>{const a=p[(i+nn-2)%nn],b=p[(i+2)%nn],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),s=Math.sign(signedArea(outline));return [s*dy/d,-s*dx/d];});
 const ks=Array.from({length:2*band+1},(_,i)=>i-band),n=ks.length,scored=p.map((v,i)=>ks.map(k=>{const e=evidence(image,v,normals[i],k);return e===null?-Infinity:e-2.2*Math.abs(k)-.08*k*k;}));
 // Preserve the closed loop: solve each possible first offset, then include
 // the transition from the final point back to that exact first offset.
 let best=null;for(let start=0;start<n;start++){
  if(!Number.isFinite(scored[0][start]))continue;
  let dp=new Float64Array(n).fill(-Infinity);dp[start]=scored[0][start];const parents=new Int16Array(nn*n).fill(-1);
  for(let i=1;i<nn;i++){const next=new Float64Array(n).fill(-Infinity);for(let k=0;k<n;k++)if(Number.isFinite(scored[i][k]))for(let j=Math.max(0,k-4);j<=Math.min(n-1,k+4);j++){const q=dp[j]+scored[i][k]-3.4*Math.abs(k-j);if(q>next[k]){next[k]=q;parents[i*n+k]=j;}}dp=next;}
  for(let end=Math.max(0,start-4);end<=Math.min(n-1,start+4);end++){const score=dp[end]-3.4*Math.abs(end-start);if(!Number.isFinite(score)||(best&&score<=best.score))continue;const offsets=new Int16Array(nn);let k=end;for(let i=nn-1;i>=0;i--){offsets[i]=ks[k];if(i)k=parents[i*n+k];}best={score,offsets};}
 }
 if(!best)return {status:'withheld',reason:'no complete bounded contrast path',priorProfile:prior.profile,physicalFitCertified:false};
 const proposed=p.map((v,i)=>v.map((x,j)=>round(x+normals[i][j]*best.offsets[i]))),beforeArea=Math.abs(signedArea(outline)),afterArea=Math.abs(signedArea(proposed)),change=Math.abs(afterArea/beforeArea-1);
 if(!simple(proposed)||change>.035)return {status:'withheld',reason:'edge path crosses itself or changes rough outline area by more than 3.5%',priorProfile:prior.profile,physicalFitCertified:false};
 const candidate=polygonMask(proposed,w,h);if(foreground.some(([x,y])=>!candidate[y*w+x])||background.some(([x,y])=>candidate[y*w+x]))return {status:'withheld',reason:'edge proposal disagrees with marked source pixels',priorProfile:prior.profile,physicalFitCertified:false};
 let reviewed;try{reviewed=Guided.assess(image,candidate,{view});}catch(e){return {status:'withheld',reason:e.message,priorProfile:prior.profile,physicalFitCertified:false};}
 const before=p.reduce((s,v,i)=>s+(evidence(image,v,normals[i],0)??0),0),after=p.reduce((s,v,i)=>s+(evidence(image,v,normals[i],best.offsets[i])??0),0),gain=(after-before)/nn;
 if(gain<2)return {status:'withheld',reason:'limited sustained edge evidence; retain reviewed original rough outline',priorProfile:prior.profile,physicalFitCertified:false};
 const proof={schema:'technic-outline-edge-refinement-v1',status:'proposed-not-reviewed',view,sourceIdentity:sourceIdentity(image),priorOutline:outline.map(x=>x.slice()),priorProfile:prior.profile,profile:reviewed.profile,outline:proposed,contrastGain:round(gain),meanAbsShift:round(best.offsets.reduce((s,x)=>s+Math.abs(x),0)/nn),areaChange:round(change),physicalFitCertified:false,semanticSegmentationCertified:false,sourceBasis:'derived-edge-refinement-not-independent-photo'};proof.identity=proofIdentity(proof);return proof;
}
function accept(image,proof,{confirmed=false}={}){
 if(!confirmed||proof?.schema!=='technic-outline-edge-refinement-v1'||proof.status!=='proposed-not-reviewed'||proof.identity!==proofIdentity(proof)||proof.sourceIdentity!==sourceIdentity(image))throw Error('Explicit confirmation of the unchanged source and exact edge proposal is required.');
 const a=Guided.assess(image,polygonMask(proof.outline,image.width,image.height),{view:proof.view}),prior=Guided.assess(image,polygonMask(proof.priorOutline,image.width,image.height),{view:proof.view});
 if(JSON.stringify(a.profile)!==JSON.stringify(proof.profile)||JSON.stringify(prior.profile)!==JSON.stringify(proof.priorProfile))throw Error('Reviewed edge mask identity differs.');
 return {...a,sourceBasis:proof.sourceBasis,proposalIdentity:proof.identity,physicalFitCertified:false,semanticSegmentationCertified:false,independentCamera:false};
}
return Object.freeze({propose,accept,polygonMask});
});
