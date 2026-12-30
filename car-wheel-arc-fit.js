/* Geometric multi-band wheel-cap estimate from exact uploaded side outlines.
 * No semantic tyre recognition, known camera scale, fit or physical validation.
 * An optional second estimate; never overwrite user landmarks automatically. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./car-photo-model'):root.TechnicCarPhoto);if(l)module.exports=p;else root.TechnicWheelArcFit=p;})(typeof globalThis!=='undefined'?globalThis:this,function(Core){'use strict';
const schema='technic-multi-band-wheel-arc-v1',flags={calibrated:false,semanticTyreRecognition:false,physicalFitCertified:false,appliedAutomatically:false},r=n=>Math.round(n*100)/100||0,median=a=>{const b=a.slice().sort((x,y)=>x-y),k=Math.floor(b.length/2);return b.length%2?b[k]:(b[k-1]+b[k])/2;},mean=a=>a.reduce((n,v)=>n+v,0)/a.length;
function fitAtDepth(p,maxBandDepth=Infinity){
 const b=p?.bounds,w=b?.width,h=b?.height,l=b?.left,g=b?.bottom,bot=p?.bottom;
 if(p?.schema!=='technic-car-side-photo-v1'||![w,h,l,g,b?.top,b?.right].every(Number.isInteger)||w<100||h<30||w>900||h>900||l+w-1!==b.right||b.top+h-1!==g||!Array.isArray(bot)||bot.length!==w||bot.some(x=>!Number.isInteger(x)||x<b.top||x>g))return {schema,status:'unavailable',reason:'A sufficiently detailed valid side outline is required.',estimate:null,...flags};
 const bands=[],first=Math.max(2,Math.ceil(w*.008)),last=Math.min(Math.floor(w*.06),Math.floor(h*.30),maxBandDepth);
 for(let d=first;d<=last;d++){
  const runs=[];let st=-1;
  for(let i=0;i<=w;i++){if(i<w&&bot[i]>=g-d){if(st<0)st=i;}else if(st>=0){if(i-st>=Math.max(3,w*.021))runs.push({start:st,end:i-1,width:i-st,c:(st+i-1)/2+l});st=-1;}}
  if(runs.length!==2)continue;const [a,c]=runs;
  if(a.width>w*.31||c.width>w*.31||c.c-a.c<w*.37||c.c-a.c>w*.88||a.c-l<w*.04||c.c-l>w*.96)continue;
  bands.push({d,a,c});
 }
 const contiguous=[];let group=[];for(const q of bands){if(group.length&&q.d!==group.at(-1).d+1){contiguous.push(group);group=[];}group.push(q);}if(group.length)contiguous.push(group);
 const best=contiguous.sort((a,b)=>b.length-a.length||a[0].d-b[0].d)[0],withheld=(reason,measurements=null)=>({schema,status:'withheld',reason,estimate:null,measurements,...flags});
 if(!best||best.length<7||best.at(-1).d-best[0].d<6)return withheld('Two distinct lower wheel-like arcs were not visible across enough adjacent contour bands.');
 function solve(k){
  const v=best.map(q=>({d:q.d,c:q[k].c,h:q[k].width/2,y:(q[k].width/2)**2+q.d*q.d})),d0=mean(v.map(q=>q.d)),y0=mean(v.map(q=>q.y)),den=v.reduce((n,q)=>n+(q.d-d0)**2,0),slope=v.reduce((n,q)=>n+(q.d-d0)*(q.y-y0),0)/den,intercept=y0-slope*d0,rad=Math.sqrt((slope/2)**2+intercept),delta=rad-slope/2;
  // h^2 + d^2 = 2(R - delta)d + 2R delta - delta^2.
  // Pixel-band edges are interval estimates rather than exact optical measurements.
  const centre=median(v.map(q=>q.c)),range=Math.max(...v.map(q=>q.c))-Math.min(...v.map(q=>q.c)),errors=v.map(q=>Math.abs(Math.sqrt(Math.max(0,2*rad*(q.d+delta)-(q.d+delta)**2))-q.h)),mae=mean(errors),max=Math.max(...errors);
  return {radius:rad,centre,groundOffset:delta,centreRange:range,meanHalfWidthResidual:mae,maxHalfWidthResidual:max,fitBands:v.length};
 }
 const a=solve('a'),c=solve('c'),observations=[a,c],extent=[best[0].d,best.at(-1).d],m={bandDepthPx:extent,wheels:observations.map(o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,Number.isFinite(x)?r(x):null])))};
 if(observations.some(o=>Object.values(o).some(x=>!Number.isFinite(x))||o.radius<w*.045||o.radius>w*.18||Math.abs(o.groundOffset)>1.8||o.centreRange>Math.max(1.5,.006*w)||o.meanHalfWidthResidual>.65||o.maxHalfWidthResidual>1.5||extent[0]+o.groundOffset<=0||extent[1]+o.groundOffset>o.radius+1||extent[1]-extent[0]<o.radius*.16))return withheld('The lower contours do not provide stable circular wheel-cap fits.',m);
 if(Math.max(a.radius,c.radius)/Math.min(a.radius,c.radius)>1.2||Math.abs(a.groundOffset-c.groundOffset)>1.6||c.centre-a.centre<w*.37||c.centre-a.centre>w*.88)return withheld('The two visible arcs disagree in diameter, ground line or axle spacing.',m);
 const estimate={leftX:r(a.centre),rightX:r(c.centre),diameter:r(a.radius+c.radius),method:'multi-band circular contour estimate'};
 return {schema,status:'candidate',reason:'Two stable lower circular contour estimates. Compare them visually before applying; similar circular shapes do not prove wheel identity.',estimate,measurements:m,...flags};
}
function fit(p){return fitAtDepth(p);}
 /* Research-only fallback. The original accepted estimate is immutable.
  * A body panel can merge into a true wheel arc in the upper bands. Require
  * multiple neighbouring stable lower prefixes, with the same start and
  * every original radius, residual, centre and ground constraint. */
 function fitStablePrefix(p){
   const baseline=fit(p);
   if(baseline.status!=='withheld'||baseline.reason!=='The lower contours do not provide stable circular wheel-cap fits.'||!baseline.measurements?.bandDepthPx)return baseline;
   try{Core.foregroundRuns.decode(p);}catch(error){return baseline;}
   if(Core.sideIntakeReview(p).status!=='no-obvious-lower-edge-warning')return baseline;
   const [first,last]=baseline.measurements.bandDepthPx,candidates=[];
   for(let cutoff=last-1;cutoff>=first+6;cutoff--){
     const q=fitAtDepth(p,cutoff);
     if(q.status==='candidate'&&q.measurements?.bandDepthPx?.[0]===first&&q.measurements.bandDepthPx[1]===cutoff&&cutoff-first>=.28*q.estimate.diameter/2)candidates.push(q);
   }
   if(candidates.length<3)return baseline;
   const close=(a,b)=>{
     const d=Math.max(a.estimate.diameter,b.estimate.diameter);
     return Math.abs(a.estimate.diameter-b.estimate.diameter)<=Math.max(.8,d*.018)&&Math.abs(a.estimate.leftX-b.estimate.leftX)<=.75&&Math.abs(a.estimate.rightX-b.estimate.rightX)<=.75&&a.measurements.wheels.every((w,i)=>Math.abs(w.groundOffset-b.measurements.wheels[i].groundOffset)<=.55);
   };
   // A larger or disconnected alternative family is not silently selected.
   const groups=[];let group=[];
   for(const q of candidates){if(group.length&&q.measurements.bandDepthPx[1]!==group.at(-1).measurements.bandDepthPx[1]-1){groups.push(group);group=[];}group.push(q);}
   if(group.length)groups.push(group);
   if(groups.length!==1||group.length<3||!group.every(a=>group.every(b=>close(a,b))))return baseline;
   const q=group[0],end=q.measurements.bandDepthPx[1],depth=last,endCaps=[];
   // Explicit evidence of an upper-band departure, not arbitrary cherry picking.
   let start=-1;for(let x=0;x<=p.bounds.width;x++){if(x<p.bounds.width&&p.bottom[x]>=p.bounds.bottom-depth){if(start<0)start=x;}else if(start>=0){if(x-start>=Math.max(3,p.bounds.width*.021))endCaps.push({centre:(start+x-1)/2+p.bounds.left,half:(x-start)/2});start=-1;}}
   if(endCaps.length!==2)return baseline;
   const departure=endCaps.some((c,i)=>{const w=q.measurements.wheels[i],d=depth+w.groundOffset,pred=Math.sqrt(Math.max(0,2*w.radius*d-d*d));return Math.abs(c.centre-w.centre)>Math.max(1.5,p.bounds.width*.006)||Math.abs(c.half-pred)>Math.max(1.5,p.bounds.width*.005);});
   if(!departure||last-end<1)return baseline;
   return {...q,reason:'Stable circular lower prefixes with a visibly departing upper contour band. Compare with the photo before applying; wheel identity and calibration are not proven.',estimate:{...q.estimate,method:'multi-band circular contour estimate (stable lower prefix)'},researchPrefix:{fullBandDepthPx:[first,last],selectedBandDepthPx:[first,end],stableAdjacentPrefixes:group.length,upperBandDeparture:true,originalEstimateUnavailable:true},...flags};
 }
 function diagnose(ref){
 if(ref?.basis!=='uploaded-photo'||!ref.profile?.foregroundRuns)return {schema,status:'unavailable',reason:'An actual uploaded side photo with exact extracted foreground is required.',estimate:null,...flags};
 Core.foregroundRuns.decode(ref.profile);const q=fit(ref.profile);return {...q,basis:'uploaded-photo',outlineMethod:ref.profile.outlineEvidence?.method??'automatic-extracted-foreground'};
}
return Object.freeze({schema,fit,fitStablePrefix,diagnose});
});
