'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),D=require('../car-hull-surface-depth');
const W=N.WIDTH,H=N.HEIGHT;
function components(mask){
 const seen=new Uint8Array(W*H),out=[];
 for(let start=0;start<mask.length;start++){
  if(!mask[start]||seen[start])continue;
  const q=[start];seen[start]=1;let sx=0,sy=0,minX=W,maxX=-1,minY=H,maxY=-1;
  for(let j=0;j<q.length;j++){
   const k=q[j],x=k%W,y=Math.floor(k/W);sx+=x;sy+=y;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){const xx=x+dx,yy=y+dy;if(xx<0||xx>=W||yy<0||yy>=H)continue;const p=yy*W+xx;if(mask[p]&&!seen[p]){seen[p]=1;q.push(p);}}
  }
  out.push({pixels:q.length,centroid:[+(sx/q.length).toFixed(1),+(sy/q.length).toFixed(1)],bounds:[minX,minY,maxX,maxY]});
 }
 return out.sort((a,b)=>b.pixels-a.pixels||a.bounds[1]-b.bounds[1]||a.bounds[0]-b.bounds[0]);
}
function measure(ref,model,frame){
 A.equal(ref.length,W*H);A.equal(model.length,W*H);
 const missing=new Uint8Array(W*H),extra=new Uint8Array(W*H),cells=Array.from({length:15},(_,i)=>({row:Math.floor(i/5),column:i%5,reference:0,overlap:0,missing:0,extra:0}));
 let tp=0,fn=0,fp=0;const rect=frame.rect;
 for(let k=0;k<ref.length;k++){
  const x=k%W,y=Math.floor(k/W),a=!!ref[k],b=!!model[k];
  if(!a&&!b)continue;
  const col=Math.max(0,Math.min(4,Math.floor((x-rect.left)*5/(rect.right-rect.left)))),row=Math.max(0,Math.min(2,Math.floor((y-rect.top)*3/(rect.bottom-rect.top)))),c=cells[row*5+col];
  if(a)c.reference++;
  if(a&&b){c.overlap++;tp++;}
  else if(a){c.missing++;missing[k]=1;fn++;}
  else{c.extra++;extra[k]=1;fp++;}
 }
 A.equal(cells.reduce((s,c)=>s+c.missing,0),fn);A.equal(cells.reduce((s,c)=>s+c.extra,0),fp);
 return {overlap:tp,missing:fn,extra:fp,iou:100*tp/(tp+fn+fp),cells,missingComponents:components(missing),extraComponents:components(extra),missingMask:missing,extraMask:extra};
}
function prepare(b){return N.prepare(b.target,{side:{profile:b.profiles.side,basis:'uploaded-photo'},top:{profile:b.profiles.top,basis:'uploaded-photo'},front:{profile:b.profiles.endProfiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:b.profiles.endProfiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left'});}
async function run(b,layouts){
 const p=prepare(b),spec=p.frames.flatMap((f,i)=>!f.pose.oblique&&p.registered[i]&&!p.registered[i].clipped&&p.refs[i]?.basis==='uploaded-photo'?[{f,mask:p.registered[i].mask}]:[]);
 A.equal(spec.length,4);
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1)))));
 const ground=layouts[0].mount.groundPlaneStuds??0,a=R.createRasters({frames:spec.map(s=>s.f)},meshes,ground),depth=D.create(p,meshes);
 const rows=[];
 for(const layout of layouts){A.equal(layout.mount.groundPlaneStuds??0,ground);const models=a.raster(layout.placements),ds=depth.measure(layout);rows.push({parts:layout.placements.length,views:spec.map(({f,mask},i)=>{const {missingMask,extraMask,...m}=measure(mask,models[i].mask,f);return {id:f.pose.id,clipped:models[i].clipped,...m,depth:ds.find(x=>x.id===f.pose.id)?.summary};})});}
 return {profile:b.profile,views:rows,scope:'Fixed registered contours, exact checked source triangles, connected pixel residuals and estimated hull depth; residual areas may include photograph contour fill, not measured body volume or physical fit.',physicalFitCertified:false};
}
if(require.main===module)(async()=>{const [original,prior,out]=process.argv.slice(2),b=JSON.parse(fs.readFileSync(original)),q=JSON.parse(fs.readFileSync(prior));const r=await run(b,[b.result,q.candidate]);fs.writeFileSync(out,JSON.stringify(r,null,2));console.log(JSON.stringify({profile:r.profile,views:r.views.map(l=>({parts:l.parts,views:l.views.map(v=>({id:v.id,iou:+v.iou.toFixed(2),missing:v.missing,extra:v.extra,largest:v.missingComponents[0],depth:v.depth?.meanPenalisedDepthStuds}))}))}));})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={measure,components,prepare,run};
