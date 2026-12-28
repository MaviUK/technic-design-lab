'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),Core=require('../car-photo-model'),N=require('../car-nine-view-evaluation'),Scale=require('../car-scale-model'),Target=require('../car-vehicle-target'),F=require('./original-four-view-fixtures'),R=require('../car-roll-source-guard'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function rotate(im,d,mirror=false){
 const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a),width=420,height=260,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let xx=Math.round((im.width-1)/2+c*(x-(width-1)/2)+s*(y-(height-1)/2));const yy=Math.round((im.height-1)/2-s*(x-(width-1)/2)+c*(y-(height-1)/2));
  if(mirror)xx=im.width-1-xx;
  data.set(xx>=0&&xx<im.width&&yy>=0&&yy<im.height?im.data.subarray((yy*im.width+xx)*4,(yy*im.width+xx+1)*4):[255,255,255,255],(y*width+x)*4);
 }return {width,height,data};
}
function prepare(f,angle,mirror){
 const pixels=rotate(f.sidePixels,angle,mirror),inputDigest=sha(pixels.data),p=R.bind(pixels);A(p);A.equal(sha(pixels.data),inputDigest);
 const proof=p.proof,decoded=R.verify(proof),raw=Core.analyse(pixels,{includeMask:true});
 A.deepEqual(decoded.raw,raw.foregroundMask);A.equal(decoded.originalCount,raw.foregroundMask.reduce((s,v)=>s+v,0));A.equal(proof.derived.wheels.method,'derived paired tyre arcs, camera roll only');
 const opts={mode:'1:8',frontEnd:'left',realLengthMm:f.p.length,realWidthMm:f.p.width,topView:f.top,frontView:f.endProfiles.front},
  target=Target.reconstruct(Scale.plan(proof.derived,proof.derived.wheels,opts),{primaryEnd:f.endProfiles.front,secondaryEnd:f.endProfiles.rear,sideBasis:proof.correctedBasis});
 const prepared=N.prepare(target,{side:{profile:proof.derived,basis:proof.correctedBasis},frontDirection:mirror?'right':'left'}),frame=prepared.frames[2];
 const map=R.mapping(proof,frame,mirror?'right':'left'),b=proof.derived.bounds,reg=map.registration,cx=(pixels.width-1)/2,cy=(pixels.height-1)/2,c=Math.cos(proof.rollDegrees*Math.PI/180),s=Math.sin(proof.rollDegrees*Math.PI/180);
 // Independent frame landmark round-trip in both orientations.
 for(const xy of [proof.transform.leftHub,proof.transform.rightHub,[b.left,b.top],[b.right,b.bottom]]){
  const [x,y]=xy,screen=[reg.left+(mirror?b.right-x+.5:x-b.left+.5)*reg.scale,reg.top+(y-b.top+.5)*reg.scale],a=map.point(...screen),q=[cx+c*(x-cx)-s*(y-cy)+.5,cy+s*(x-cx)+c*(y-cy)+.5];
  A(Math.hypot(a[0]-q[0],a[1]-q[1])<1e-8);
 }
 const bad=JSON.parse(JSON.stringify(proof));bad.rollDegrees+=.01;A.throws(()=>R.verify(bad),/identity/);
 const rehashed=JSON.parse(JSON.stringify(bad));delete rehashed.identity;rehashed.identity=require('../car-access-sha256').hash(JSON.stringify(rehashed));A.throws(()=>R.verify(rehashed),/does not replay/);
 const wrong=JSON.parse(JSON.stringify(proof));wrong.derived.wheels.diameter+=1;delete wrong.identity;wrong.identity=require('../car-access-sha256').hash(JSON.stringify(wrong));A.throws(()=>R.verify(wrong),/landmark/);
 // Exact geometric projection of an independent rectangle in the original
 // coordinate system. Expected coverage uses inverse-rotated point location,
 // not triangle barycentric math shared with the renderer.
 const a=14,bx=frame.rect.right-17,top=frame.rect.top+9,bot=frame.rect.bottom-9,rect=[[a,top],[bx,top],[bx,bot],[a,bot]],
  mesh={vertices:rect.map(([x,y])=>[x,y,0]),triangles:[0,1,2,0,2,3]},out=new Uint8Array(decoded.raw.length);
 A(!R.rasterMesh(mesh,{...map,project:v=>map.point(v[0],v[1])},out));
 const inverse=(x,y)=>{const dx=cx+c*(x-cx)+s*(y-cy),dy=cy-s*(x-cx)+c*(y-cy);return [reg.left+(mirror?b.right-dx+.5:dx-b.left+.5)*reg.scale,reg.top+(dy-b.top+.5)*reg.scale];};
 let count=0;for(let y=0;y<pixels.height;y++)for(let x=0;x<pixels.width;x++){const q=inverse(x,y),expected=q[0]>=a-1e-7&&q[0]<=bx+1e-7&&q[1]>=top-1e-7&&q[1]<=bot+1e-7;A.equal(!!out[y*pixels.width+x],expected);count+=expected;}A(count>1000);
 return {proof,frame,prepared,frontDirection:mirror?'right':'left',inputDigest,registration:map.registration,rawCount:decoded.originalCount};
}
async function main(){
 const [basePath,priorPath,finalPath,reportPath]=process.argv.slice(2),fixture=F.create('hatchback'),rows=[];
 const base=basePath?JSON.parse(fs.readFileSync(basePath)).result:null,prior=priorPath?JSON.parse(fs.readFileSync(priorPath)).candidate:null,final=finalPath?JSON.parse(fs.readFileSync(finalPath)).candidate:null;
 const meshes=base?await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))):null;
 if(base){A(base.placements.length===447);A(prior&&final);A(prior.placements.length<final.placements.length);A.deepEqual(final.placements.slice(0,prior.placements.length),prior.placements);A(B.verifyRoundTrip(final.placements).unchanged);}
 for(const angle of [-11,-7,-3,3,7,11])for(const mirror of [false,true]){
  const prep=prepare(fixture,angle,mirror);
  if(!base){rows.push({angle,mirror,rawCount:prep.rawCount,proofIdentity:prep.proof.identity});continue;}
  const guard=R.create(prep,meshes,base.mount.groundPlaneStuds),original=guard.score(base),intermediate=guard.score(prior),completed=guard.score(final),a=guard.compare(base,final),b=guard.compare(prior,final);
  A.equal(a.before.cameraIdentity,a.after.cameraIdentity);A.equal(original.referencePixels,prep.rawCount);A.equal(completed.referencePixels,prep.rawCount);
  A(a.eligible&&b.eligible&&completed.iouPercent>original.iouPercent,'original-angle source regression '+JSON.stringify({angle,mirror,original,intermediate,completed}));
  const rank=guard.rankAdditions(prior,final.placements.slice(prior.placements.length));A.deepEqual(rank,b,'Incremental source union differs from direct whole-model geometry');
  const canonical=require('../car-exact-source-evaluator').create(prep.prepared,meshes,base.mount.groundPlaneStuds),dual=R.compose(canonical,guard);A.equal(dual.hardSourceViews,1);
  const combined=dual.compare(base,final);A(combined.eligible&&combined.originalCamera.eligible);A.deepEqual(combined.originalCamera,a);
  const generous={score:()=>({views:[]}),compare:()=>({eligible:true}),rankAdditions:()=>({eligible:true}),hardSourceViews:1,sourceViews:1};
  const veto=R.compose(generous,guard).compare(final,base);A(!veto.eligible&&!veto.originalCamera.eligible,'Raw original regression must veto even if another metric accepts.');
  A(!dual.compare(final,base).eligible);
  const oldScore=dual.score(base),newScore=dual.score(final),shared=N.compareSourceScores(oldScore,newScore);
  A(shared.eligible&&shared.originalCamera.eligible&&shared.guardedViews===1);
  A(!N.compareSourceScores(newScore,oldScore).eligible);
  const missing={...newScore};delete missing.originalCamera;A(!N.compareSourceScores(oldScore,missing).eligible);
  const changed={...newScore,originalCamera:{...newScore.originalCamera,cameraIdentity:'a'.repeat(64)}};A(!N.compareSourceScores(oldScore,changed).eligible);
  const forged={...newScore,originalCamera:{...newScore.originalCamera,overlapPixels:newScore.originalCamera.referencePixels+1}};A(!N.compareSourceScores(oldScore,forged).eligible);
  const clipped=JSON.parse(JSON.stringify(final));clipped.placements[0].position[0]+=1000;
  const c=guard.compare(final,clipped);A(!c.eligible&&c.after.overlapPixels===null,'clipped original view must withhold');
  console.log('ORIGINAL_CAMERA_CASE '+JSON.stringify({angle,mirror,before:original.iouPercent,prior:intermediate.iouPercent,final:completed.iouPercent,incrementalExact:true,originalVeto:true}));
  rows.push({angle,mirror,rawCount:prep.rawCount,before:original.iouPercent,prior:intermediate.iouPercent,final:completed.iouPercent,eligible:a.eligible&&b.eligible,identity:guard.cameraIdentity});
 }
 const out={schema:'technic-original-camera-roll-guard-research-v1',rows,modelCases:base?rows.length:0,physicalFitCertified:false,independentCADAccepted:false,scope:R.scope};
 console.log('ORIGINAL_CAMERA_ROLL_GUARD '+JSON.stringify(out));if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(out,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1});
