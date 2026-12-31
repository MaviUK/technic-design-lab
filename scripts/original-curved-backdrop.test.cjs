'use strict';
const views=[['left','side'],['front','front'],['rear','front'],['top','top']],modes=['original','shadow-soft','shadow-contact','vignette','warm-gradient','low-sensor-noise','block-noise','interior-clutter','pattern','white-paint-neutral'];
function modify(r,mode){const {width:w,height:h,data,mask}=r,ret=new Uint8ClampedArray(data);let l=w,t=h,b=-1,rr=-1;for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%w,y=i/w|0;l=Math.min(l,x);rr=Math.max(rr,x);t=Math.min(t,y);b=Math.max(b,y);}
for(let i=0;i<mask.length;i++){const x=i%w,y=i/w|0,u=(x-(l+rr)/2)/(rr-l+1),v=(y-b)/(b-t+1),xx=2*x/(w-1)-1,yy=2*y/(h-1)-1;let a=[...ret.subarray(i*4,i*4+3)];if(mode==='shadow-soft'&&!mask[i]){let f=1-.27*Math.exp(-((u/.55)**4+(v/.04)**2));a=a.map(c=>c*f);}
if(mode==='shadow-contact'&&!mask[i]&&Math.abs(u)<.55&&v>=-.035&&v<=.09){const f=1-.22*(1-Math.min(1,Math.abs(u)/.6))*(1-Math.min(1,Math.abs(v)/.1));a=a.map(c=>c*f);}
if(mode==='vignette'&&!mask[i])a=a.map(c=>c-25*(xx*xx+yy*yy));
if(mode==='warm-gradient'&&!mask[i])a=[215+18*xx+5*yy,190+10*xx+15*yy,162-12*xx+10*yy];
if(mode==='low-sensor-noise'){const n=((Math.imul(i+13,1664525)+1013904223)>>>15)%9-4;a=a.map((c,j)=>c+n+((i+j*17)%3-1));}
if(mode==='block-noise'){const k=(x/8|0)+(y/8|0)*41,n=((Math.imul(k+11,1664525)+1013904223)>>>18)%17-8;a=a.map(c=>c+n);}
if(mode==='interior-clutter'&&!mask[i]&&((Math.abs(xx)<.60&&yy<0&&yy>-.35)||(u>.42&&u<.56&&v>-.32&&v<.04)))a=[110,130,160];
if(mode==='pattern'&&!mask[i]){const n=[211,177,146,194][(Math.floor(x/29)+3*Math.floor(y/17))%4];a=[n,n,n+9];}
if(mode==='white-paint-neutral'&&mask[i]&&r.roleMap[i]===r.roleNames.indexOf('paint'))a=[220,220,220];
ret.set([...a,255],i*4)}
return {width:w,height:h,data:ret}}
function benchmark(F,Core){const rows=[];for(const name of Object.keys(F.config)){const g=F.mesh(name);for(const [v,view] of views){const r=F.render(g,v,{width:240,height:150});for(const mode of modes){if(view==='top'&&mode.startsWith('shadow'))continue;try{const p=Core.analyse(modify(r,mode),{view,includeMask:true});let t=0,m=0,tp=0;for(let i=0;i<r.mask.length;i++){t+=r.mask[i];m+=p.foregroundMask[i];tp+=r.mask[i]&&p.foregroundMask[i]?1:0;}rows.push({name,v,mode,accepted:true,iou:tp/(t+m-tp),fp:m-tp,fn:t-tp,method:p.backgroundEvidence?.method??null,threshold:p.backgroundEvidence?.foregroundThreshold??null,shadow:p.shadowEvidence?.removedPixels??0});}catch(e){rows.push({name,v,mode,accepted:false,reason:e.message});}}}}return rows}


const A=require('node:assert/strict'),F=require('./original-mesh-vehicle-fixtures'),Old=require('../.prior-photo-model.cjs'),Next=require('../car-photo-model');
const previous=benchmark(F,Old),candidate=benchmark(F,Next);A.equal(previous.length,candidate.length);let improved=0;
for(const [i,q] of candidate.entries()){const p=previous[i];A.equal(q.name,p.name);A.equal(q.v,p.v);A.equal(q.mode,p.mode);A.equal(q.accepted,p.accepted);if(q.mode==='vignette'){A(q.accepted&&q.iou===1&&q.method==='smooth-border-quadratic');if(q.iou>p.iou)improved++;}else A.deepEqual(q,p,'Established photo-intake control changed');}
// Keep the original seven-class benchmark invariant while checking every added
// class, instead of mistaking a historical 28-view fixture count for the catalogue.
const historical=["hatchback","pickup","coupe","estate","van","crossover","roadster"],additional=["cabover","fastback"],classes=Object.keys(F.config);
A(historical.concat(additional).every(name=>classes.includes(name)));
const vignetteRows=candidate.filter(q=>q.mode==='vignette');
A.equal(vignetteRows.length,classes.length*views.length);
for(const name of classes)A.equal(vignetteRows.filter(q=>q.name===name).length,views.length);
A.equal(vignetteRows.filter(q=>historical.includes(q.name)).length,28);
A.equal(candidate.filter((q,i)=>q.mode==='vignette'&&historical.includes(q.name)&&q.iou>previous[i].iou).length,26);
A.equal(vignetteRows.filter(q=>additional.includes(q.name)).length,8);
A.equal(candidate.filter((q,i)=>q.mode==='vignette'&&additional.includes(q.name)&&q.iou>previous[i].iou).length,6);
A.equal(improved,candidate.filter((q,i)=>q.mode==='vignette'&&q.iou>previous[i].iou).length);
function variation(r,mode){const {width:w,height:h,mask,data}=r,out=new Uint8ClampedArray(data);for(let i=0;i<mask.length;i++){const x=i%w,y=i/w|0,u=2*x/(w-1)-1,v=2*y/(h-1)-1,q=u*u+v*v,n=((Math.imul(i+13,1664525)+1013904223)>>>15)%9-4;const a=[...out.subarray(i*4,i*4+3)];if(!mask[i]){for(let k=0;k<3;k++){if(mode==="mild")a[k]-=12*q;else if(mode==="strong")a[k]-=38*q;else if(mode==="combined-noise")a[k]-=25*q;else if(mode==="coloured")a[k]=235-16*k-(18+6*k)*u*u-(29-3*k)*v*v+9*u-8*v;else if(mode==="asymmetric")a[k]-=12*u*u+31*v*v+10*u;else if(mode==="bright-centre-clipped")a[k]+=25-35*q;}}if(mode==="combined-noise")for(let k=0;k<3;k++)a[k]+=n;out.set([...a,255],i*4)}return {width:w,height:h,data:out}}
function run(C,r,im,v){try{const p=C.analyse(im,{view:v,includeMask:true});let t=0,m=0,tp=0;for(let i=0;i<r.mask.length;i++){t+=r.mask[i];m+=p.foregroundMask[i];tp+=r.mask[i]&&p.foregroundMask[i]?1:0;}return {ok:true,iou:tp/(m+t-tp),method:p.backgroundEvidence?.method??null,fp:m-tp,fn:t-tp}}catch(e){return {ok:false,reason:e.message}}}
const expandedModes=['mild','strong','combined-noise','coloured','asymmetric','bright-centre-clipped'],expanded=[];
for(const name of ['hatchback','roadster','van']){const g=F.mesh(name);for(const [camera,v] of views){const r=F.render(g,camera,{width:240,height:150});for(const mode of expandedModes){const im=variation(r,mode),before=run(Old,r,im,v),after=run(Next,r,im,v);A.equal(before.ok,after.ok);if(before.ok)A(after.iou>=before.iou,mode+' '+name+' '+camera);if(['mild','strong','combined-noise','coloured'].includes(mode))A(after.iou===1&&after.method==='smooth-border-quadratic');if(mode==='bright-centre-clipped')A.deepEqual(after,before);expanded.push({name,camera,mode,before,after});}}}
const summary={};for(const mode of modes){const a=previous.filter(x=>x.mode===mode),b=candidate.filter(x=>x.mode===mode);summary[mode]={count:b.length,oldExact:a.filter(x=>x.iou===1).length,newExact:b.filter(x=>x.iou===1).length,accepted:b.filter(x=>x.accepted).length};}for(const mode of expandedModes){const q=expanded.filter(x=>x.mode===mode);summary[mode]={count:q.length,oldExact:q.filter(x=>x.before.iou===1).length,newExact:q.filter(x=>x.after.iou===1).length,accepted:q.filter(x=>x.after.ok).length};}
console.log('ORIGINAL_CURVED_BACKGROUND '+JSON.stringify({summary,connectedClutterRemainsUnsolved:true,semanticSegmentationCertified:false,physicalFitCertified:false}));
