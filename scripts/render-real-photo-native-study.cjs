/* Local checked-source preview, not an external CAD render. Reference
 * framing stays fixed. No additional source image is synthesized. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Q=require('../cad-fixed-projection'),V=require('../car-visual-cad'),Assets=require('../car-browser-native-assets');
(async()=>{
 const dir=process.argv[2],partitionStudy=process.argv[3]==='native-partition',gapStudy=process.argv[3]==='native-gap',combined=process.argv[3]==='native-combined',body=partitionStudy||gapStudy||combined||process.argv[3]==='native-protected',edge=process.argv[3]==='native-edge',smooth=process.argv[3]==='native-smooth',overlay=process.argv[3]==='native-overlay',narrow=body||edge||smooth||overlay||process.argv[3]==='native-narrow',roleAware=narrow||process.argv[3]==='role-aware',prefix=partitionStudy?'native-partition-':gapStudy?'native-gap-':combined?'native-combined-':body?'native-protected-':edge?'native-edge-':smooth?'native-smooth-':overlay?'native-overlay-':narrow?'native-narrow-':roleAware?'role-aware-':'',input=JSON.parse(fs.readFileSync(P.join(dir,partitionStudy?'real-terminal-plate-partition-study.json':gapStudy?'real-fixed-foreground-gap-study.json':combined?'real-combined-cabin-body-study.json':body?'real-role-protected-body-study.json':edge?'real-native-cabin-edge-cap-study.json':smooth?'real-native-smooth-cabin-study.json':overlay?'real-native-cabin-overlay-study.json':narrow?'real-native-narrow-cabin-course-study.json':roleAware?'real-role-aware-refinement.json':'real-source-only-refinement.json'))),j=narrow?{...input,original:input.start}:input,prepared=N.prepare(j.target,j.source),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),res=2,w=N.WIDTH*res,h=N.HEIGHT*res,views=prepared.frames.map(f=>f.pose.id),all=[];
 for(const [id,l] of [['baseline',j.original],['refined',j.result]]){
   const ground=l.mount.groundPlaneStuds??0,roleMap=roleAware?(id==='baseline'?j.initialRoleMap:j.roleMap):{},palette={glass:[64,80,96],headlight:[225,227,218],'rear-lamp':[187,26,31],grille:[35,37,39]},records=B.exportModel(l.placements).records.map((r,i)=>({mesh:R.recordMesh(r,meshes.get(r.modelId),ground),colour:palette[roleMap[r.id]]??V.modelPaint(l,l.placements[i]).map(x=>Math.round(255*x))}));
   for(const [i,f] of prepared.frames.entries()){
    const data=new Uint8ClampedArray(w*h*4).fill(255),depth=new Float64Array(w*h).fill(-Infinity);let clipped=false;
    for(const r of records){const s=Q.project(r.mesh,f,{depth,data,colour:r.colour},res);clipped||=s.clipped;}
    const rgb=Buffer.alloc(w*h*3);for(let k=0;k<w*h;k++){rgb[k*3]=data[k*4];rgb[k*3+1]=data[k*4+1];rgb[k*3+2]=data[k*4+2];}
    fs.writeFileSync(P.join(dir,prefix+id+'-'+views[i]+'.ppm'),Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb]));
    all.push({id,view:views[i],clipped,sourceView:!!prepared.foregroundRegistered[i],basis:'local checked source-triangle illustration',physicalFitCertified:false});
   }
 }
 fs.writeFileSync(P.join(dir,prefix+'native-visual-study.json'),JSON.stringify({roleAware,previewColourOnly:true,views:all,sourceViews:3,renderedViews:9,independentCADAccepted:false,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
