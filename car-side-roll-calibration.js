/* Research-only conservative camera-roll rectification from two visible tyre arcs.
 * Not yaw/pitch correction, metric calibration, semantic segmentation, or an uploaded
 * orthogonal photograph. Preserve the original pixels and raw foreground separately. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-photo-model'):root.TechnicCarPhoto);
 if(local)module.exports=api;else root.TechnicCarSideRoll=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Core){
 'use strict';
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),rad=n=>n*Math.PI/180,round=n=>Math.round(n*10000)/10000;
 function solve(a){for(let i=0;i<3;i++){let j=i;for(let k=i+1;k<3;k++)if(Math.abs(a[k][i])>Math.abs(a[j][i]))j=k;if(Math.abs(a[j][i])<1e-9)return null;[a[i],a[j]]=[a[j],a[i]];const d=a[i][i];for(let k=i;k<4;k++)a[i][k]/=d;for(let j=0;j<3;j++)if(j!==i){const d=a[j][i];for(let k=i;k<4;k++)a[j][k]-=d*a[i][k];}}return a.map(r=>r[3]);}
 function circle(points,ox,oy){const a=Array.from({length:3},()=>[0,0,0,0]);for(const p of points){const x=p[0]-ox,y=p[1]-oy,k=[2*x,2*y,1],v=x*x+y*y;for(let i=0;i<3;i++){for(let j=0;j<3;j++)a[i][j]+=k[i]*k[j];a[i][3]+=k[i]*v;}}const q=solve(a);if(!q)return null;const [x,y,k]=q,r=Math.sqrt(k+x*x+y*y);if(!Number.isFinite(r)||r<=0)return null;const cx=x+ox,cy=y+oy,errors=points.map(p=>Math.abs(Math.hypot(p[0]-cx,p[1]-cy)-r));return {x:cx,y:cy,r,rms:Math.sqrt(errors.reduce((n,v)=>n+v*v,0)/errors.length),maxError:Math.max(...errors),points:points.length};}
 function arcs(profile){
  const {width:bw,left:l,top:t,bottom:b}=profile.bounds,lo=profile.bottom,out=[];
  if(lo.length!==bw||!lo.every(Number.isFinite))return out;
  const minR=bw*.045,maxR=bw*.18;
  // Local lower contour maxima, not the global ground height (which is tilted).
  for(let j=Math.ceil(minR);j<lo.length-minR;j++){
   const peak=lo[j],around=Math.max(3,Math.floor(minR*.4));
   if(peak<t+(b-t)*.62||lo.slice(j-around,j+around+1).some(y=>y>peak+1))continue;
   for(let half=Math.max(5,Math.floor(minR*.60));half<=maxR*.81;half+=2){
    if(j-half<0||j+half>=bw)continue;
    const pts=[];for(let k=j-half;k<=j+half;k++)pts.push([k+l,lo[k]]);
    const q=circle(pts,j+l,peak);if(!q||q.r<minR||q.r>maxR||Math.abs(q.x-j-l)>2||q.y>=peak||Math.abs(q.y+q.r-peak)>1.6||
      half/q.r<.61||half/q.r>.89||q.rms>.55||q.maxError>1.35||peak-Math.max(lo[j-half],lo[j+half])<Math.max(2,half*.19))continue;
    // The lower arc must really be exposed against background.
    const inner=Math.max(4,Math.floor(half*.73)),small=circle(pts.slice(half-inner,half+inner+1),j+l,peak);
    if(!small||Math.abs(small.r-q.r)/q.r>.16||Math.hypot(small.x-q.x,small.y-q.y)>Math.max(2,q.r*.16))continue;
    const score=half/q.r-q.rms*.4-q.maxError*.05;
    out.push({...q,score,arcFraction:half/q.r});
   }
  }
  // Many overlapping fits can describe the same tyre. Keep the best exposed arc.
  out.sort((a,b)=>b.score-a.score);const unique=[];for(const q of out)if(!unique.some(p=>Math.abs(p.x-q.x)<Math.max(p.r,q.r)*.75))unique.push(q);
  return unique.sort((a,b)=>a.x-b.x);
 }
 function estimate(profile){
  if(profile?.schema!=='technic-car-side-photo-v1'||!profile.foregroundMask)throw Error('An actual side-view foreground is required.');
  const a=arcs(profile),bw=profile.bounds.width,pairs=[];
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
   const p=a[i],q=a[j],span=q.x-p.x,asym=Math.abs(p.r-q.r)/Math.max(p.r,q.r),angle=Math.atan2(q.y-p.y,span)*180/Math.PI;
   if(span<bw*.37||span>bw*.88||asym>.12||Math.abs(angle)>12||p.x-p.r<profile.bounds.left-2||q.x+q.r>profile.bounds.right+2)continue;
   pairs.push({left:p,right:q,angle,asym,score:p.score+q.score-asym*2});
  }
  pairs.sort((a,b)=>b.score-a.score);
  if(!pairs.length)return {eligible:false,reason:'two comparable exposed circular lower tyre arcs not confirmed',arcCandidates:a.length};
  const best=pairs[0],other=pairs[1];if(a.some(q=>q!==best.left&&q!==best.right&&Math.min(Math.abs(q.r-best.left.r),Math.abs(q.r-best.right.r))/q.r<.18))return {eligible:false,reason:'more than two comparable exposed tyre arcs',arcCandidates:a.length};if(other&&best.score-other.score<.18)return {eligible:false,reason:'ambiguous wheel pairing',arcCandidates:a.length};
  if(Math.abs(best.angle)<2)return {eligible:false,reason:'less than two degrees of estimated roll; keep original',rollDegrees:round(best.angle),arcCandidates:a.length};
  return {eligible:true,method:'paired exposed lower arcs',rollDegrees:round(best.angle),radiusMismatch:round(best.asym),left:best.left,right:best.right,arcCandidates:a.length};
 }
 function derive(image,{tolerance=55}={}){
  const raw=Core.analyse(image,{view:'side',tolerance,includeMask:true}),e=estimate(raw);
  const result={schema:'technic-side-roll-derived-v1',originalProfile:raw,estimate:e,sourceBasis:'original-uploaded-side-retained',correctedBasis:null,physicalDimensionsCertified:false,orthogonalCameraCertified:false};
  if(!e.eligible)return result;
  const {width:w,height:h,data}=image,ox=(w-1)/2,oy=(h-1)/2,theta=rad(e.rollDegrees),c=Math.cos(theta),s=Math.sin(theta),
   forward=(x,y)=>[ox+c*(x-ox)+s*(y-oy),oy-s*(x-ox)+c*(y-oy)];
  // Maintain actual extracted foreground only; never invent missing pixels or surfaces.
  // Explicitly retain the untransformed raw mask and original photos outside this derived preview.
  const pixels={width:w,height:h,data:new Uint8ClampedArray(data.length)};
  let oldCount=0,newCount=0;
  for(let i=0;i<raw.foregroundMask.length;i++)if(raw.foregroundMask[i]){oldCount++;const p=forward(i%w,Math.floor(i/w));if(p[0]<2||p[0]>w-3||p[1]<2||p[1]>h-3)return {...result,estimate:{...e,eligible:false,reason:'rectified foreground would touch canvas edge'}};}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const sx=Math.round(ox+c*(x-ox)-s*(y-oy)),sy=Math.round(oy+s*(x-ox)+c*(y-oy));
   if(sx<0||sx>=w||sy<0||sy>=h||!raw.foregroundMask[sy*w+sx])continue;
   const src=(sy*w+sx)*4,dst=(y*w+x)*4;pixels.data.set(data.subarray(src,src+4),dst);pixels.data[dst+3]=255;newCount++;
  }
  const areaRatio=newCount/oldCount;if(Math.abs(areaRatio-1)>.015)return {...result,estimate:{...e,eligible:false,reason:'unexpected mask resampling loss or gain'}};
  let profile;try{profile=Core.analyse(pixels,{view:'side',tolerance,includeMask:true});}catch(err){return {...result,estimate:{...e,eligible:false,reason:'rectified foreground failed profile extraction: '+err.message}};}
  const a=forward(e.left.x,e.left.y),b=forward(e.right.x,e.right.y);
  if(Math.abs(a[1]-b[1])>.1||Math.abs(profile.foregroundMask.reduce((n,v)=>n+v,0)-newCount)>newCount*.005)return {...result,estimate:{...e,eligible:false,reason:'rectified contour lost material or hub alignment'}};
  const wheels={leftX:round(a[0]),rightX:round(b[0]),diameter:round(e.left.r+e.right.r),method:'derived paired tyre arcs, camera roll only'};
  try{Core.proportions(profile,wheels);}catch(err){return {...result,estimate:{...e,eligible:false,reason:'rectified wheel marks do not fit derived profile'}};}
  return {...result,correctedBasis:'derived-side-roll-not-independent-photo',profile:{...profile,wheels},pixels,transform:{method:'nearest original foreground pixel, inverse rigid sampling',rollDegrees:e.rollDegrees,centre:[ox,oy],originalMaskPixels:oldCount,derivedMaskPixels:newCount,areaRatio:round(areaRatio),leftHub:a.map(round),rightHub:b.map(round)},limitations:'Assumes both visible wheel axes are level in the world and tyres are approximately equal circular arcs. Cannot determine road slope, suspension attitude, camera yaw, pitch, perspective, or hidden geometry.'};
 }
 return {arcs,estimate,derive};
});
