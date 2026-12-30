'use strict';
// Research-only geometry advisory: never modify pixels, wheel landmarks or a build.
// Three or more sustained, separated lower-contour lobes may mean an angled
// view exposes far-side wheels, or simply a nonstandard wheel arrangement.
const Core=require('./car-photo-model');
function lowerCapEvidence(bottom,w,h){
 if(!Number.isInteger(w)||w<64||!Number.isInteger(h)||h<24||!Array.isArray(bottom)||bottom.length!==w||bottom.some(y=>!Number.isFinite(y)))return null;
 const ground=Math.max(...bottom),start=Math.max(1,Math.round(w*.008)),end=Math.floor(Math.min(w*.08,h*.30)),minWidth=Math.max(3,w*.015),maxWidth=w*.31,minGap=Math.max(2,Math.floor(w*.006)),needed=Math.max(4,Math.ceil(w*.0125));
 let current=0,best=0,bestBand=null,sequenceStart=null,peak=0;
 for(let depth=start;depth<=end;depth++){
   let open=-1,runs=[];
   for(let x=0;x<=w;x++){
      if(x<w&&bottom[x]>=ground-depth){if(open<0)open=x;}
      else if(open>=0){if(x-open>=minWidth&&x-open<=maxWidth)runs.push([open,x-1]);open=-1;}
   }
   let separated=[];for(const run of runs){const last=separated.at(-1);if(last&&run[0]-last[1]-1<minGap){last[1]=run[1];}else separated.push(run.slice());}
   separated=separated.filter(([a,b])=>b-a+1<=maxWidth);
   peak=Math.max(peak,separated.length);
   if(separated.length>=3){if(!current)sequenceStart=depth;current++;if(current>best){best=current;bestBand=[sequenceStart,depth];}}
   else{current=0;sequenceStart=null;}
 }
 return {persistentExtraLobes:best>=needed,peakLobes:peak,maxConsecutiveBands:best,requiredBands:needed,bandDepthPixels:bestBand,groundY:ground};
}
function inspect(profile){
 const base={schema:'technic-side-view-lobe-advisory-research-v1',advisoryOnly:true,calibrated:false,changesModel:false,physicalFitCertified:false};
 try{Core.foregroundRuns.decode(profile);}catch(error){return {...base,status:'not-assessed',reason:'Exact extracted foreground required.'};}
 const q=lowerCapEvidence(profile.bottom,profile.bounds.width,profile.bounds.height);
 if(!q)return {...base,status:'not-assessed',reason:'Insufficient side-contour resolution.'};
 return {...base,status:q.persistentExtraLobes?'review-extra-lower-contour-lobes':'no-extra-lobe-warning',evidence:q,guidance:q.persistentExtraLobes?'The lower outline has at least three sustained separated lobes. An angled photograph can expose far-side wheels; an unusual wheel arrangement or background edge can also cause this. Check that this is a straight, level side reference before relying on its dimensions.':''};
}
module.exports={lowerCapEvidence,inspect};
