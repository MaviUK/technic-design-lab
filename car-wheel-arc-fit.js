/* Geometric multi-band wheel-cap estimate from exact uploaded side outlines.
 * No semantic tyre recognition, known camera scale, fit or physical validation.
 * An optional second estimate; never overwrite user landmarks automatically. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./car-photo-model'):root.TechnicCarPhoto);if(l)module.exports=p;else root.TechnicWheelArcFit=p;})(typeof globalThis!=='undefined'?globalThis:this,function(Core){'use strict';
const schema='technic-multi-band-wheel-arc-v1',flags={calibrated:false,semanticTyreRecognition:false,physicalFitCertified:false,appliedAutomatically:false},r=n=>Math.round(n*100)/100||0,median=a=>{const b=a.slice().sort((x,y)=>x-y),k=Math.floor(b.length/2);return b.length%2?b[k]:(b[k-1]+b[k])/2;},mean=a=>a.reduce((n,v)=>n+v,0)/a.length;
function fit(p){
 const b=p?.bounds,w=b?.width,h=b?.height,l=b?.left,g=b?.bottom,bot=p?.bottom;
 if(p?.schema!=='technic-car-side-photo-v1'||![w,h,l,g,b?.top,b?.right].every(Number.isInteger)||w<100||h<30||w>900||h>900||l+w-1!==b.right||b.top+h-1!==g||!Array.isArray(bot)||bot.length!==w||bot.some(x=>!Number.isInteger(x)||x<b.top||x>g))return {schema,status:'unavailable',reason:'A sufficiently detailed valid side outline is required.',estimate:null,...flags};
 const bands=[],first=Math.max(2,Math.ceil(w*.008)),last=Math.min(Math.floor(w*.06),Math.floor(h*.30));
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
 function solve(k,selected){
  const v=selected.map(q=>({d:q.d,c:q[k].c,h:q[k].width/2,y:(q[k].width/2)**2+q.d*q.d})),d0=mean(v.map(q=>q.d)),y0=mean(v.map(q=>q.y)),den=v.reduce((n,q)=>n+(q.d-d0)**2,0),slope=v.reduce((n,q)=>n+(q.d-d0)*(q.y-y0),0)/den,intercept=y0-slope*d0,rad=Math.sqrt((slope/2)**2+intercept),delta=rad-slope/2;
  // h^2 + d^2 = 2(R - delta)d + 2R delta - delta^2.
  // Pixel-band edges are interval estimates rather than exact optical measurements.
  const centre=median(v.map(q=>q.c)),range=Math.max(...v.map(q=>q.c))-Math.min(...v.map(q=>q.c)),errors=v.map(q=>Math.abs(Math.sqrt(Math.max(0,2*rad*(q.d+delta)-(q.d+delta)**2))-q.h)),mae=mean(errors),max=Math.max(...errors);
  return {radius:rad,centre,groundOffset:delta,centreRange:range,meanHalfWidthResidual:mae,maxHalfWidthResidual:max,fitBands:v.length};
 }
 // Keep the full historical fit whenever it passes. Only trim a
 // bounded terminal band intrusion whose other edge still follows the
 // fitted wheel arc; do not hunt an arbitrary favourable sub-interval.
 function assess(selected){
  const a=solve('a',selected),c=solve('c',selected),observations=[a,c],extent=[selected[0].d,selected.at(-1).d],m={bandDepthPx:extent,wheels:observations.map(o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,Number.isFinite(x)?r(x):null])))};
  const unstable=observations.some(o=>Object.values(o).some(x=>!Number.isFinite(x))||o.radius<w*.045||o.radius>w*.18||Math.abs(o.groundOffset)>1.8||o.centreRange>Math.max(1.5,.006*w)||o.meanHalfWidthResidual>.65||o.maxHalfWidthResidual>1.5||extent[0]+o.groundOffset<=0||extent[1]+o.groundOffset>o.radius+1||extent[1]-extent[0]<o.radius*.16);
  const disagree=Math.max(a.radius,c.radius)/Math.min(a.radius,c.radius)>1.2||Math.abs(a.groundOffset-c.groundOffset)>1.6||c.centre-a.centre<w*.37||c.centre-a.centre>w*.88;
  return {a,c,observations,m,unstable,disagree};
 }
 function oneSidedIntrusion(q,k,o){
  const d=q.d+o.groundOffset;if(d<=0||d>o.radius+1)return false;
  const h=Math.sqrt(Math.max(0,2*o.radius*d-d*d)),actual=q[k],lo=actual.c-actual.width/2,hi=actual.c+actual.width/2,expectedLo=o.centre-h,expectedHi=o.centre+h;
  // One edge remains within pixel quantisation; the opposite extends
  // outwards rather than truncating a wheel. The joined upper body is
  // not a circular wheel observation.
  return Math.abs(lo-expectedLo)<=1.1&&hi-expectedHi>2||Math.abs(hi-expectedHi)<=1.1&&expectedLo-lo>2;
 }
 let fitResult=assess(best),trimmed=0;
 if(fitResult.unstable){
  const maxTrim=Math.min(3,Math.floor(best.length*.15),best.length-7);
  for(let n=1;n<=maxTrim;n++){
   const prefix=best.slice(0,-n),trial=assess(prefix);
   if(trial.unstable||trial.disagree||!best.slice(-n).every(q=>oneSidedIntrusion(q,'a',trial.a)||oneSidedIntrusion(q,'c',trial.c)))continue;
   fitResult=trial;trimmed=n;break;
  }
 }
 const {a,c,m,unstable,disagree}=fitResult;
 if(unstable)return withheld('The lower contours do not provide stable circular wheel-cap fits.',m);
 if(disagree)return withheld('The two visible arcs disagree in diameter, ground line or axle spacing.',m);
 if(trimmed)m.terminalBodyIntrusion={excludedBands:trimmed,originalBandDepthPx:[best[0].d,best.at(-1).d],method:'bounded terminal one-sided contour extension with preserved opposite edge'};
 const estimate={leftX:r(a.centre),rightX:r(c.centre),diameter:r(a.radius+c.radius),method:'multi-band circular contour estimate'};
 return {schema,status:'candidate',reason:'Two stable lower circular contour estimates. Compare them visually before applying; similar circular shapes do not prove wheel identity.',estimate,measurements:m,...flags};
}
function diagnose(ref){
 if(ref?.basis!=='uploaded-photo'||!ref.profile?.foregroundRuns)return {schema,status:'unavailable',reason:'An actual uploaded side photo with exact extracted foreground is required.',estimate:null,...flags};
 Core.foregroundRuns.decode(ref.profile);const q=fit(ref.profile);return {...q,basis:'uploaded-photo',outlineMethod:ref.profile.outlineEvidence?.method??'automatic-extracted-foreground'};
}
return Object.freeze({schema,fit,diagnose});
});
