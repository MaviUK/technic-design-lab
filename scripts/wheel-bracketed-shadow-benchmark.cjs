'use strict';
// Original synthetic shared-mesh masks are the known reference; no real-photo claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Fixture=require('./original-mesh-depth-vehicle-fixtures'),After=require('../car-photo-model');
const oldText=fs.readFileSync(process.argv[2],'utf8'),oldModule={exports:{}};
new Function('require','module',oldText)(require('node:module').createRequire(path.resolve(__dirname,'../car-photo-model.js')),oldModule);
const Before=oldModule.exports;
const names=Object.keys(Fixture.config),width=320,height=180;
function scene(name,view,variant){
 const mesh=Fixture.mesh(name),paint=mesh.config.paint;
 const background=['garage','outdoor','pattern'].includes(variant)?variant:'studio';
 const original=Fixture.render(mesh,view,{width,height,background});
 const image={width,height,data:new Uint8Array(original.data)},mask=original.mask;
 let l=width,r=-1,t=height,b=-1;
 for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%width,y=Math.floor(i/width);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 const paintVariants={lightPaint:[239,216,187],darkExposure:[24,30,39],grayPaint:[134,134,134],neutralWhite:[236,236,236],neutralGrayShadow:[154,154,154],brightWhiteShadow:[240,240,240],blackShadow:[19,23,29]};
 const tint=paintVariants[variant];
 if(tint)for(let i=0;i<mask.length;i++)if(original.roleMap[i]===1){const brightness=Math.max(...image.data.slice(i*4,i*4+3))/Math.max(...paint);for(let c=0;c<3;c++)image.data[i*4+c]=Math.min(255,Math.round(tint[c]*brightness));}
 if(variant==='transparent')for(let i=0;i<mask.length;i++)if(!mask[i])image.data[i*4+3]=0;
 if(/shadow/i.test(variant)){
   const cx=(l+r)/2+(variant==='shiftedShadow'?(r-l)*.19:0),cy=b-2,rx=(r-l)*.57,ry=variant==='narrowShadow'?5.9:variant==='strongShadow'?11:7;
   const strength=variant==='strongShadow'?.49:variant==='unevenShadows'?.40:.27;
   for(let i=0;i<mask.length;i++)if(!mask[i]){const x=i%width,y=Math.floor(i/width),q=((x-cx)/rx)**2+((y-cy)/ry)**2;if(q<1){const amount=strength*Math.sqrt(1-q)*(variant==='unevenShadows'?.55+.45*(x/width):1);for(let c=0;c<3;c++)image.data[i*4+c]=Math.round(image.data[i*4+c]*(1-amount));}}
 }
 return {image,mask};
}
function classify(api,image,mask,view){
 try{const p=api.analyse(image,{view:view==='left'?'side':view==='rear'?'front':view,includeMask:true});let intersection=0,union=0;for(let i=0;i<mask.length;i++){if(mask[i]&&p.foregroundMask[i])intersection++;if(mask[i]||p.foregroundMask[i])union++;}
 return {iou:100*intersection/union,mask:p.foregroundMask,method:p.shadowEvidence?.method,warning:p.shadowEvidence?.requiresOutlineReview===true,advice:view==='left'?api.sideIntakeReview(p).status:null,wheels:!!p.wheels};}
 catch(error){return {iou:null,reason:error.message};}
}
function run(before,after,fixture,names){
 const rows=[];
 for(const name of names)for(const view of ['left','front','rear','top'])for(const variant of (view==='left'?['studio','garage','outdoor','lightPaint','darkExposure','softShadow','transparent','pattern','grayPaint','neutralWhite','neutralGrayShadow','brightWhiteShadow','blackShadow','narrowShadow','strongShadow','unevenShadows','shiftedShadow']:['studio','garage','outdoor','transparent','pattern'])){
  const {image,mask}=scene(name,view,variant),a=classify(before,image,mask,view),b=classify(after,image,mask,view);
  const changed=a.mask&&b.mask?a.mask.reduce((sum,x,i)=>sum+(x!==b.mask[i]),0):0;
  rows.push({name,view,variant,before:a.iou,after:b.iou,changed,method:b.method,warning:b.warning,advice:b.advice,wheels:b.wheels,reason:b.reason});
 }
 return rows;
}
function validate(rows){
 const normal=new Set(['studio','garage','outdoor','lightPaint','darkExposure','transparent','pattern','grayPaint','neutralWhite']),wide=rows.filter(x=>x.method==='wheel-bracketed-ground-attenuation-estimate'),bad=rows.filter(x=>x.before!==null&&(x.after===null||x.after+1e-9<x.before)),falseWarnings=rows.filter(x=>normal.has(x.variant)&&x.warning);
 assert.equal(bad.length,0,JSON.stringify(bad));assert.equal(falseWarnings.length,0,JSON.stringify(falseWarnings));assert.equal(rows.filter(x=>normal.has(x.variant)&&x.changed!==0).length,0);
 assert(wide.length>=1,'A broad-shadow recovery control must exercise the fallback');assert(wide.every(x=>x.after>=98),'A new fallback must recover accurate silhouettes');
 assert(rows.filter(x=>x.warning).every(x=>!x.wheels&&x.advice==='review-ground-shadow'));
 const summary={cases:rows.length,improved:rows.filter(x=>x.after>x.before&&x.before!==null&&x.after!==null).length,regressions:bad.length,wideRecoveries:wide.length,withheld:rows.filter(x=>x.after===null).length,qualified:rows.filter(x=>x.after>=98).length,advisories:rows.filter(x=>x.warning).length,falseWarnings:falseWarnings.length,physicalFitCertified:false,syntheticOnly:true};
 return summary;
}
if(require.main===module){const rows=run(Before,After,Fixture,names),summary=validate(rows);console.log('WHEEL_BRACKETED_SHADOW_BENCHMARK '+JSON.stringify(summary));if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({summary,rows},null,2));}
module.exports={run,validate,scene};
