/* A conservative, source-only observation of a bounded dark interior-like
 * colour region in an axis-assigned overhead photograph, corroborated by a
 * lower local side silhouette. Never infer cavity depth or material from RGB. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['car-photo-model','car-access-sha256','car-nine-view-evaluation'].map(n=>require('./'+n)):[root.TechnicCarPhoto,root.TechnicAccessSHA256,root.TechnicNineViewEvaluation]));if(local)module.exports=api;else root.TechnicObservedInteriorTone=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core,H,N){'use strict';
const schema='technic-observed-interior-tone-v1',scope='Observed bounded darker near-neutral overhead colour and lower registered side silhouette only. Not semantic recognition, an actual cavity, inferred depth, transparent material or physical fit.',flags={semanticRecognitionCertified:false,depthEstimated:false,physicalFitCertified:false,heldOutUsedForSelection:false,releaseEligible:false},rgb=x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isFinite(v)&&v>=0&&v<=255),sum=a=>a.reduce((n,x)=>n+x,0),lum=a=>sum(a)/3,spread=a=>(Math.max(...a)-Math.min(...a))/Math.max(1,sum(a)),med=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)];},hash=x=>H.hash(JSON.stringify(x));
function observe({source,pixels,paint}){
 const reject=reason=>({schema,scope,accepted:false,reason,...flags});try{
 const top=source?.top,side=source?.side,p=top?.profile,s=side?.profile,b=p?.bounds,w=pixels?.width,h=pixels?.height,data=pixels?.data;
 if(top?.basis!=='uploaded-photo'||side?.basis!=='uploaded-photo'||!['left','right'].includes(source.frontDirection)||p?.view!=='top'||!b||!s?.bounds||!rgb(paint)||!Number.isInteger(w)||!Number.isInteger(h)||data?.length!==4*w*h||p.imageSize?.[0]!==w||p.imageSize?.[1]!==h||!Array.isArray(s.top)||s.top.length!==s.bounds.width)return reject('unassigned-or-incomplete-source');
 if(lum(paint)<65||spread(paint)<.12||Math.max(...paint)-Math.min(...paint)<32)return reject('insufficient-colour-separation-from-dark-or-neutral-paint');
 const exact=Core.foregroundRuns.decode(p).data;Core.foregroundRuns.decode(s);const bw=b.width,bh=b.height,seen=new Uint8Array(bw*bh),candidate=new Uint8Array(seen.length),paintMask=new Uint8Array(seen.length),tone=i=>{const x=i%bw,y=Math.floor(i/bw),j=4*((b.top+y)*w+b.left+x);return [data[j],data[j+1],data[j+2]];},pc=paint.map(x=>x/sum(paint));
 for(let i=0;i<exact.length;i++){if(!exact[i])continue;const x=(i%bw+.5)/bw,y=(Math.floor(i/bw)+.5)/bh,c=tone(i),l=lum(c),d=spread(c),ch=c.map(v=>v/Math.max(sum(c),1));if(Math.hypot(...ch.map((v,k)=>v-pc[k]))<=.075&&l>=lum(paint)*.65)paintMask[i]=1;if(x<.06||x>.94||y<.12||y>.88||l<33||l>Math.min(112,lum(paint)*.88)||d>.087)continue;candidate[i]=1;}
 const queue=new Int32Array(exact.length),regions=[],fg=sum(exact);
 for(let i=0;i<candidate.length;i++){if(!candidate[i]||seen[i])continue;let head=0,n=1;queue[0]=i;seen[i]=1;let x0=bw,x1=0,y0=bh,y1=0;while(head<n){const k=queue[head++],x=k%bw,y=Math.floor(k/bw);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(const t of [x?k-1:-1,x+1<bw?k+1:-1,y?k-bw:-1,y+1<bh?k+bw:-1])if(t>=0&&candidate[t]&&!seen[t]){seen[t]=1;queue[n++]=t;}}
  const dx=x1-x0+1,dy=y1-y0+1;if(n<fg*.025||dx<bw*.1||dy<bh*.18||n<dx*dy*.68||x0<=bw*.07||x1>=bw*.93||y0<=bh*.13||y1>=bh*.87)continue;
  // On both lateral sides of the proposed region require a corresponding
  // surrounding painted surface. Do not use any synthetic role map.
  const margin=Math.max(3,Math.round(bh*.06));let topPaint=0,bottomPaint=0,count=0;
  for(let x=x0;x<=x1;x++)for(let d=1;d<=margin;d++){topPaint+=paintMask[(y0-d)*bw+x]||0;bottomPaint+=paintMask[(y1+d)*bw+x]||0;count++;}
  if(topPaint/count<.50||bottomPaint/count<.50)continue;
  // Project the horizontal observed interval into the original side image.
  // An elevated dark roof is not a lower-deck cue. This only constrains the
  // outside silhouette; it does not measure an interior depth.
  const [u0,u1]=[x0/bw,(x1+1)/bw],opposite=source.topReversed===true,sideU=opposite?[1-u1,1-u0]:[u0,u1],sideBand=s.top.slice(Math.max(0,Math.floor(sideU[0]*s.bounds.width)),Math.min(s.bounds.width,Math.ceil(sideU[1]*s.bounds.width))).filter(Number.isFinite);
  if(sideBand.length<4)continue;const peak=Math.min(...s.top),lower=med(sideBand)-peak,lowerFraction=lower/s.bounds.height;
  if(lowerFraction<.12)continue;
  const members=Array.from(queue.slice(0,n)).sort((a,b)=>a-b),rows=Array.from({length:bh},()=>[]);for(const k of members){const y=Math.floor(k/bw),x=k%bw,r=rows[y];if(r.length&&r.at(-1)===x-1)r[r.length-1]=x;else r.push(x,x);}
  regions.push({count:n,bounds:{left:x0,top:y0,right:x1,bottom:y1},sideNormalizedSpan:sideU,sideBelowPeakFraction:lowerFraction,paintSides:[topPaint/count,bottomPaint/count],rows});
 }
 if(regions.length!==1)return reject(regions.length?'ambiguous-multiple-interior-colour-regions':'no-source-corroborated-interior-colour-region');
 const report={schema,scope,accepted:true,sourceIdentity:hash([source.top,source.side,source.frontDirection,!!source.topReversed]),paint:paint.slice(),width:bw,height:bh,region:regions[0],...flags};report.observationIdentity=hash(report);return report;
 }catch{return reject('invalid-foreground-or-colour-source');}
}
// A received observation can be scope/identity checked against the frozen
// profile. Pixel colour is only established by observe() on the original RGB.
function register(source,report,prepared){
 const ensure=(b,m)=>{if(!b)throw Error('Interior-tone observation withheld: '+m);},p=source?.top?.profile,b=p?.bounds,r=report?.region,{observationIdentity,...body}=report??{};
 ensure(report?.schema===schema&&report.scope===scope&&report.accepted&&Object.entries(flags).every(([k,v])=>report[k]===v)&&report.sourceIdentity===hash([source.top,source.side,source.frontDirection,!!source.topReversed])&&observationIdentity===hash(body),'changed source or observation identity');
 ensure(b&&report.width===b.width&&report.height===b.height&&r?.rows?.length===b.height&&Number.isInteger(r.count)&&r.count>0,'invalid region dimensions');const exact=Core.foregroundRuns.decode(p).data,mask=new Uint8Array(exact.length);let count=0,actual={left:b.width,top:b.height,right:-1,bottom:-1};
 for(let y=0;y<b.height;y++){const row=r.rows[y];ensure(Array.isArray(row)&&row.length%2===0,'malformed region row');let last=-2;for(let k=0;k<row.length;k+=2){const [a,z]=row.slice(k,k+2);ensure(Number.isInteger(a)&&Number.isInteger(z)&&a>=0&&z>=a&&z<b.width&&a>last+1,'malformed region run');for(let x=a;x<=z;x++){ensure(exact[y*b.width+x]===1,'region outside original foreground');mask[y*b.width+x]=1;count++;actual.left=Math.min(actual.left,x);actual.right=Math.max(actual.right,x);actual.top=Math.min(actual.top,y);actual.bottom=Math.max(actual.bottom,y);}last=z;}}
 ensure(count===r.count&&JSON.stringify(actual)===JSON.stringify(r.bounds),'changed region count or bounds');
 const dx=actual.right-actual.left+1,dy=actual.bottom-actual.top+1,sp=source.side.profile,lo=actual.left/b.width,hi=(actual.right+1)/b.width,span=source.topReversed===true?[1-hi,1-lo]:[lo,hi],band=sp.top.slice(Math.floor(span[0]*sp.bounds.width),Math.ceil(span[1]*sp.bounds.width)).filter(Number.isFinite),lower=(med(band)-Math.min(...sp.top))/sp.bounds.height;
 ensure(count>=sum(exact)*.025&&dx>=b.width*.1&&dy>=b.height*.18&&count>=dx*dy*.68&&actual.left>b.width*.07&&actual.right<b.width*.93&&actual.top>b.height*.13&&actual.bottom<b.height*.87&&JSON.stringify(span)===JSON.stringify(r.sideNormalizedSpan)&&lower>=.12&&lower===r.sideBelowPeakFraction&&r.paintSides?.length===2&&r.paintSides.every(v=>Number.isFinite(v)&&v>=.5&&v<=1),'changed geometric corroboration');
 const i=prepared.frames.findIndex(f=>f.pose.id==='overhead'),f=prepared.frames[i],fg=prepared.foregroundRegistered?.[i],flip=(source.frontDirection==='right')!==!!source.topReversed,orient=data=>{const out=new Uint8Array(data.length);for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++)out[y*b.width+(flip?b.width-1-x:x)]=data[y*b.width+x];return out;},map=data=>N.register({width:b.width,height:b.height,data:orient(data)},f),full=map(exact),cue=map(mask);
 ensure(prepared.refs[i]?.basis==='uploaded-photo'&&fg&&!fg.clipped&&!full.clipped&&!cue.clipped&&full.mask.every((x,j)=>x===fg.mask[j])&&cue.mask.every((x,j)=>!x||fg.mask[j]),'fixed uploaded overhead registration changed');
 return {schema:'technic-registered-interior-tone-v1',frameIndex:i,frame:f,mask:cue.mask,count:sum(cue.mask),sourceIdentity:report.sourceIdentity,observationIdentity,...flags};
}
function recheck(input,report){return JSON.stringify(observe(input))===JSON.stringify(report);}
return Object.freeze({schema,scope,observe,register,recheck});
});
