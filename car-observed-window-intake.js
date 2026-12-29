/* Local photo observations for later window-surface construction.
 * This is colour-region evidence, not a semantic glass recognition claim.
 * No RGB image or truth geometry is stored in the worker job. */
(function(root,f){const n=typeof module==='object'&&module.exports,api=f(...(n?['car-photo-model','car-observed-window-mask','car-observed-overhead-window-mask','car-access-sha256'].map(x=>require('./'+x)):[root.TechnicCarPhoto,root.TechnicObservedWindowMask,root.TechnicObservedOverheadWindowMask,root.TechnicAccessSHA256]));if(n)module.exports=api;else root.TechnicObservedWindowIntake=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core,Mask,Top,H){'use strict';
const schema='technic-observed-window-intake-v1',roles={side:'side-window',front:'windscreen',rear:'rear-window',top:'overhead-window-colour'},labels=['side','front','rear','top'],keys=['side','front','oppositeEnd','top'],flags={semanticRecognitionCertified:false,transparentGlassVerified:false,physicalFitCertified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),rgb=x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isFinite(v)&&v>=0&&v<=255),hash=x=>H.hash(JSON.stringify(x));
function assigned(source){
 if(!keys.every(k=>source?.[k]?.basis==='uploaded-photo'&&source[k].profile?.foregroundRuns)||!['front','rear'].includes(source.uploadedEndRole)||source.oppositeEnd.role!==(source.uploadedEndRole==='front'?'rear':'front')||!['left','right'].includes(source.frontDirection))throw Error('Four actual explicitly assigned source profiles required.');
 const map={side:'side',top:'top',[source.uploadedEndRole]:'front',[source.oppositeEnd.role]:'oppositeEnd'};
 return Object.fromEntries(labels.map(view=>{const key=map[view],p=source[key].profile,decoded=Core.foregroundRuns.decode(p);return [view,{key,p,decoded}];}));
}
function identity(source,map){return hash({orientation:[source.uploadedEndRole,source.frontDirection,source.topReversed===true],profiles:labels.map(view=>{const {key,p}=map[view];return [view,key,p.imageSize,p.bounds,p.foregroundRuns];})});}
function encoded(r,{p,decoded,key},cue){
 const [w,h]=p.imageSize,b=p.bounds,m=r.mask;if(r.width!==w||r.height!==h||!(m instanceof Uint8Array)||m.length!==w*h||!Number.isInteger(r.count)||r.count<1)throw Error('Invalid observed source mask dimensions.');
 const rows=[];let count=0;
 for(let y=0;y<b.height;y++){let start=-1;const row=[];for(let x=0;x<=b.width;x++){const on=x<b.width&&m[(b.top+y)*w+b.left+x]===1;if(on){if(!decoded.data[y*b.width+x])throw Error('Colour observation exceeds actual occupied foreground.');count++;if(start<0)start=x;}else if(start>=0){row.push(start,x-1);start=-1;}}rows.push(row);}
 if(m.some(v=>v!==0&&v!==1)||m.reduce((a,b)=>a+b,0)!==count||r.count!==count)throw Error('Colour observation inventory changed.');
 return {view:r.view,role:r.role,key,accepted:true,imageSize:p.imageSize.slice(),bounds:copy(b),count,rows,rgb:r.rgb??null,cue:cue?copy(cue):null,components:r.components,...(r.contrast?{contrast:copy(r.contrast)}:{}),...flags};
}
function validateCue(c,view){const b=c?.box;return c?.view===view&&c.role===roles[view]&&b&&[b.left,b.top,b.width,b.height].every(Number.isFinite)&&b.left>=0&&b.top>=0&&b.width>0&&b.height>0&&b.left+b.width<=1.001&&b.top+b.height<=.49;}
function contrastValid(c,view){if(!c||typeof c!=='object')return false;
 if(view==='top')return c.method==='corroborated-three-view-contrast'&&Object.keys(c).length===1;
 return c.method==='sharp-occupied-boundary-requires-three-independent-views'&&Object.keys(c).length===6&&[c.boundary,c.occupied,c.strong].every(Number.isInteger)&&c.boundary>=24&&c.occupied<=c.boundary&&c.occupied>=.85*c.boundary&&c.strong<=c.occupied&&c.strong>=.88*c.occupied&&Number.isFinite(c.medianBoundaryRatio)&&c.medianBoundaryRatio>=1.65&&Number.isFinite(c.intensityRatio)&&c.intensityRatio>0&&c.intensityRatio<=.55;}
function decode(entry,info,view){
 const {p,decoded,key}=info,b=p.bounds,[w,h]=p.imageSize;
 if(entry.view!==view||entry.role!==roles[view]||entry.key!==key||entry.accepted!==true||!same(entry.imageSize,p.imageSize)||!same(entry.bounds,b)||!Object.entries(flags).every(([k,v])=>entry[k]===v)||!Number.isInteger(entry.count)||entry.count<=0||entry.count>decoded.data.length||!Number.isInteger(entry.components)||entry.components<1||('contrast'in entry&&!contrastValid(entry.contrast,view))||!Array.isArray(entry.rows)||entry.rows.length!==b.height||(view==='top'?(entry.cue!==null||entry.rgb!==null):(!validateCue(entry.cue,view)||!rgb(entry.rgb))))throw Error('Observed colour region metadata changed.');
 const mask=new Uint8Array(w*h);let count=0;
 for(let y=0;y<b.height;y++){const row=entry.rows[y];if(!Array.isArray(row)||row.length%2||row.length>2*b.width)throw Error('Malformed observed colour row.');let last=-2;for(let j=0;j<row.length;j+=2){const x=row[j],z=row[j+1];if(!Number.isInteger(x)||!Number.isInteger(z)||x<=last+1||x<0||z<x||z>=b.width)throw Error('Invalid observed colour interval.');for(let k=x;k<=z;k++){if(!decoded.data[y*b.width+k])throw Error('Observed colour outside actual foreground.');mask[(b.top+y)*w+b.left+k]=1;count++;}last=z;}}
 if(count!==entry.count)throw Error('Observed colour pixel inventory changed.');
 return {...entry,width:w,height:h,mask};
}
function observationIdentity(report){return hash([report.schema,report.sourceIdentity,report.status,report.cues,report.views]);}
function capture({source,images,cues,paint}){
 const map=assigned(source);if(!rgb(paint))throw Error('Original sampled paint colour required.');
 const raw={},results=[],selected={},features=Array.isArray(cues?.features)?cues.features:[];
 for(const view of labels.slice(0,3)){
   const info=map[view],c=features.filter(c=>validateCue(c,view));selected[view]=c[0];raw[view]=c.length===1?Mask.expand({view,pixels:images[info.key],profile:info.p,paint,cue:c[0],allowPaintAmbiguous:true}):{accepted:false,view,reason:'no single matching colour cue'};
 }
 // An isolated dark patch (e.g. exposed cockpit trim) must not become a
 // retained construction colour region. Require a compatible normalised
 // colour in another independently uploaded view. Different real tint or
 // reflections may cause withholding; this is not semantic classification.
 const chroma=c=>{const n=c.reduce((a,b)=>a+b,0);return n>0?c.map(v=>v/n):[0,0,0];},distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const observed=Object.values(raw).filter(r=>r.accepted),contrastTrio=observed.length===3&&observed.every(r=>r.contrast&&observed.every(q=>distance(chroma(q.rgb),chroma(r.rgb))<=.045));
 for(const view of labels.slice(0,3)){
   const info=map[view];let r=raw[view];
   if(r.accepted&&((r.contrast&&!contrastTrio)||!observed.some(other=>other.view!==view&&distance(chroma(other.rgb),chroma(r.rgb))<=.065&&(!other.contrast||contrastTrio))))r=raw[view]={accepted:false,view,reason:'no compatible independently observed colour region'};
   results.push(r.accepted?encoded(r,info,selected[view]):{view,role:roles[view],key:info.key,accepted:false,reason:String(r.reason||'colour region withheld'),...flags});
 }
 const t=map.top,top=Top.derive({pixels:images[t.key],profile:t.p,paint,side:{evidence:raw.side,profile:map.side.p},windows:Object.values(raw),reverseSideSpan:source.topReversed===true,frontDirection:source.frontDirection,endProfiles:{front:map.front.p,rear:map.rear.p}});
 results.push(top.accepted?encoded(top,t,null):{view:'top',role:roles.top,key:t.key,accepted:false,reason:String(top.reason||'colour region withheld'),...flags});
 const report={schema,sourceIdentity:identity(source,map),status:results.some(v=>v.accepted)?'observed-colour-regions':'no-corroborated-colour-region',cues:results.filter(v=>v.accepted&&v.cue).map(v=>v.cue),views:results,...flags};report.observationIdentity=observationIdentity(report);verify(source,report);return report;
}
function verify(source,report){
 const map=assigned(source);if(report?.schema!==schema||report.sourceIdentity!==identity(source,map)||!Object.entries(flags).every(([k,v])=>report[k]===v)||!Array.isArray(report.views)||report.views.length!==4)throw Error('Observation source identity or scope changed.');
 const views=labels.map((view,i)=>{const row=report.views[i],info=map[view];if(row?.accepted===true)return decode(row,info,view);if(row?.accepted!==false||row.view!==view||row.role!==roles[view]||row.key!==info.key||typeof row.reason!=='string'||!row.reason.length||!Object.entries(flags).every(([k,v])=>row[k]===v)||['rows','count','mask','cue','rgb','contrast'].some(k=>k in row))throw Error('Withheld observation contains unverified colour geometry.');return row;});
 if(!same(report.cues,views.filter(v=>v.accepted&&v.cue).map(v=>v.cue))||report.status!==(views.some(v=>v.accepted)?'observed-colour-regions':'no-corroborated-colour-region')||views[3].accepted&&!(views[0].accepted&&(views[1].accepted||views[2].accepted)))throw Error('Colour cue or overhead corroboration changed.');
 const contrastRows=views.slice(0,3).filter(v=>v.accepted&&v.contrast);if(contrastRows.length){
   const chroma=c=>c.map(v=>v/(c[0]+c[1]+c[2])),distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
   if(contrastRows.length!==3||!contrastRows.every(v=>contrastRows.every(q=>distance(chroma(v.rgb),chroma(q.rgb))<=.045))||views[3].accepted&&!views[3].contrast)throw Error('Ambiguous paint region lost three independent colour observations.');
 }else if(views[3].contrast)throw Error('Overhead contrast lacks independently corroborated source.');
 if(report.observationIdentity!==observationIdentity(report))throw Error('Observed colour evidence content changed.');
 return views;
}
return Object.freeze({schema,capture,verify});
});
