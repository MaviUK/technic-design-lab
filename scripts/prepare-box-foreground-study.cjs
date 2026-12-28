/* Prepare separate input and held-out truth manifests for the rectangle-only
 * segmentation experiment. The actual proposer receives no truth data. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),Core=require('../car-photo-model'),F=require('./original-four-view-fixtures');
const [real,out]=process.argv.slice(2),sources=P.join(out,'images'),truthDir=P.join(out,'truth'),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),inputs=[],truth=[];
fs.mkdirSync(sources,{recursive:true});fs.mkdirSync(truthDir,{recursive:true});
function input(id,view,im,mask,box,kind,threshold,negative=false,extra={}){
 const {width:w,height:h,data}=im,name=id+'.rgba',file=P.join(sources,name),raw=Buffer.from(data);A.equal(raw.length,w*h*4);fs.writeFileSync(file,raw);
 if(mask){A.equal(mask.length,w*h);A(mask.every(v=>v===0||v===1));fs.writeFileSync(P.join(truthDir,id+'.mask'),Buffer.from(mask));}
 inputs.push({id,view,rgba:'images/'+name,width:w,height:h,sha256:sha(raw),box});
 truth.push({id,kind,negative,mask:mask?'truth/'+id+'.mask':null,maskSha256:mask?sha(mask):null,threshold,...extra});
}
function expand(im,style,mult,view){
 const profile=Core.analyse(im,{view:view==='rear'?'front':view,includeMask:true}),w=im.width*mult,h=im.height*mult,data=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);
 const shades=style===0?[[220,187,147,255],[132,178,96,255],[238,215,182,255],[167,142,92,255]]:[[175,87,65,255],[202,156,91,255],[90,165,125,255],[226,183,94,255]];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const xx=Math.floor(x/mult),yy=Math.floor(y/mult),i=y*w+x,j=yy*im.width+xx;mask[i]=profile.foregroundMask[j];data.set(mask[i]||style===-1?im.data.subarray(j*4,j*4+4):shades[(Math.floor(xx/17)+Math.floor(yy/11)*3)%4],i*4);
 }
 const b=profile.bounds,box=[Math.max(2,(b.left-3)*mult),Math.max(2,(b.top-3)*mult),Math.min(w-3,(b.right+4)*mult),Math.min(h-3,(b.bottom+4)*mult)];
 return {im:{width:w,height:h,data},mask,box};
}
for(const name of ['hatchback','pickup','van']){
 const f=F.create(name);
 // Same original patterned side holdouts and additional clean cardinal
 // views. These are original synthetic references, not reconstructed photos.
 for(const [style,mult] of [[0,1],[1,1],[0,2]]){
  const x=expand(f.sidePixels,style,mult,'side');input(name+'-side-pattern-'+style+'-'+mult,'side',x.im,x.mask,x.box,'synthetic',mult===1?.975:.95);
 }
 for(const [view,im] of [['side',f.sidePixels],['front',f.endPixels.front],['rear',f.endPixels.rear],['top',f.topPixels]]){
  const x=expand(im,-1,1,view);input(name+'-'+view+'-clean',view,x.im,x.mask,x.box,'synthetic',.975);
 }
}
const c=F.create('hatchback').sidePixels;
function synthetic(width,height,f){const data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(f(x,y),4*(y*width+x));return {width,height,data};}
const white=[255,255,255,255],at=(x,y)=>c.data.subarray((y*c.width+x)*4,(y*c.width+x)*4+4);
input('negative-uniform','side',synthetic(320,150,()=>[175,175,175,255]),null,null,'negative',null,true);
input('negative-two-vehicles','side',synthetic(660,150,(x,y)=>x<320?at(x,y):x>=340?at(x-340,y):white),null,null,'negative',null,true);
input('negative-edge-cropped','side',synthetic(320,150,(x,y)=>x+48<320?at(x+48,y):white),null,null,'negative',null,true);
input('negative-right-cropped','side',synthetic(320,150,(x,y)=>x>=48?at(x-48,y):white),null,null,'negative',null,true);
input('negative-top-cropped','side',synthetic(320,150,(x,y)=>y+53<150?at(x,y+53):white),null,null,'negative',null,true);
input('negative-bottom-cropped','side',synthetic(320,150,(x,y)=>y>=28?at(x,y-28):white),null,null,'negative',null,true);
input('negative-partial-wheel-cut-padded','side',synthetic(320,150,(x,y)=>y<=118?at(x,y):white),null,null,'negative',null,true);
input('negative-severe-wheel-cut-padded','side',synthetic(320,150,(x,y)=>y<=112?at(x,y):white),null,null,'negative',null,true);
input('negative-texture-only','side',synthetic(320,150,(x,y)=>[[110,95,70,255],[220,190,135,255],[74,137,122,255]][(Math.floor(x/18)+3*Math.floor(y/9))%3]),null,null,'negative',null,true);
const reviewed=JSON.parse(fs.readFileSync(P.join(real,'outline-intake-report.json'))),box0={side:[36,49,919,355],front:[77,55,670,525],rear:[81,47,684,516]};A.equal(reviewed.independentCapturedViews,3);A.equal(reviewed.overheadAvailable,false);A.equal(reviewed.calibrated,false);
for(const v of reviewed.results){
 A(v.manualOutlineIsApproximate&&v.reviewedMaskFallback?.profile&&v.rawAutomatic.accepted===false);
 const meta=JSON.parse(fs.readFileSync(P.join(real,v.name+'.json'))),data=new Uint8ClampedArray(fs.readFileSync(P.join(real,v.name+'.rgba'))),w=meta.width,h=meta.height,p=v.reviewedMaskFallback.profile,b=p.bounds,small=Core.foregroundRuns.decode(p),mask=new Uint8Array(w*h);
 A.equal(sha(data),meta.decodedRgbaSha256);for(let y=0;y<b.height;y++)mask.set(small.data.subarray(y*b.width,(y+1)*b.width),(b.top+y)*w+b.left);
 const raw=box0[v.name],box=raw.map((x,i)=>Math.round(x*(i%2?h/meta.previewHeight:w/meta.previewWidth)));
 input('real-'+v.name,v.name,{width:w,height:h,data},mask,box,'licensed-real-approximate-review',.90,false,{priorAutomaticWithheld:true,roughIoU:v.roughOutline?.roughOutlineOverlap??v.edge?.roughOutlineOverlap??null,sourcePreviewSha256:v.sourcePreviewSha256,manualApproximate:true});
}
fs.writeFileSync(P.join(out,'box-inputs.json'),JSON.stringify({schema:'technic-box-foreground-input-v1',inputs}));fs.writeFileSync(P.join(out,'box-truth.json'),JSON.stringify({schema:'technic-box-foreground-truth-v1',referenceMasksNeverProvidedToAlgorithm:true,entries:truth}));
console.log('BOX_SOURCE_FIXTURES '+JSON.stringify({inputs:inputs.length,synthetic:truth.filter(v=>v.kind==='synthetic').length,real:truth.filter(v=>v.kind.includes('real')).length,negative:truth.filter(v=>v.negative).length}));
