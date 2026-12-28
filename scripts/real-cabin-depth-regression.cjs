/* Exact longitudinal placement guard on the same provisional real photos.
 * Tests the earlier visual-only role placements without promoting either. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),M=require('../car-reviewed-role-projection'),D=require('../car-cabin-role-depth-guard'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections');
(async()=>{
 const [dir,orientedDir,longRoofDir]=process.argv.slice(2),file=n=>P.join(dir,n),b=JSON.parse(fs.readFileSync(file('real-provisional-build.json'))),a=JSON.parse(fs.readFileSync(file('real-role-annotations.json'))),o=JSON.parse(fs.readFileSync(P.join(orientedDir,'real-role-aware-refinement.json'))),g=JSON.parse(fs.readFileSync(P.join(longRoofDir,'real-long-roof-cabin-study.json')));
 A.equal(g.provisionallyPreferred,true);for(const v of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(v.view+'.rgba'))).digest('hex'),v.sourceSha256);
 const prepared=N.prepare(b.target,b.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=b.base.mount.groundPlaneStuds??0,guard=D.create(b.base,b.source,a,g.guide,prepared),orientation=M.create(prepared,b.source,a,mesh,ground,{orientationStrict:true}),depth=M.create(prepared,b.source,a,mesh,ground,{orientationStrict:true,cabinDepthGuard:guard}),rows=[];
 A.notEqual(orientation.fixedHash,depth.fixedHash);
 const rear=guard.plan.regions.find(r=>r.role==='rear-window'),rearFrame=prepared.frames.find(f=>f.pose.id==='rear'),y=(rear.foot[1]+rear.crest[1])/2,x=(rear.foot[0]+rear.crest[0])/2,pixel=Math.floor(rearFrame.oy-(y-ground)*rearFrame.scale)*N.WIDTH+Math.floor(N.WIDTH/2);
 A(guard.accepts('rear',pixel,x*rearFrame.n[0]));A(!guard.accepts('rear',pixel,1.1*rearFrame.n[0]));A(!guard.accepts('rear',pixel,55*rearFrame.n[0]));
 for(const [name,l,map0] of [['baseline',b.result,null],['orientation-only',o.result,o.roleMap],['long-roof-rebuild',g.candidate,g.roleMap]]){
  A(C.validateAssembly(l.placements).ok&&B.verifyRoundTrip(l.placements).unchanged);
  const pre=orientation.choose(l),prior=map0??pre.roleMap,post=depth.choose(l),review=depth.score(l,prior);
  A.throws(()=>depth.compare(pre.result,post.result),/Fixed role evidence changed/);
  const glass=q=>q.views.filter(v=>v.role==='glass').reduce((n,r)=>n+r.matchedPixels,0),withheld=Object.entries(prior).filter(([id,r])=>r==='glass'&&post.roleMap[id]!=='glass').map(([id])=>({id,part:l.placements.find(p=>p.id===id).part,position:l.placements.find(p=>p.id===id).position}));
  const row={name,parts:l.placements.length,orientationOnlyGlass:glass(orientation.score(l,prior)),depthGuardedPriorGlass:glass(review),depthSelectedGlass:glass(post.result),withheld,roleMap:post.roleMap,roleScore:post.result,physicalFitCertified:false};rows.push(row);
  if(name==='orientation-only')A(withheld.some(v=>v.id==='real-role-end-475-a')&&withheld.some(v=>v.id==='real-role-end-475-b')&&glass(review)<glass(orientation.score(l,prior))*.30);
  console.log('CABIN_DEPTH_REGRESSION '+JSON.stringify({name,parts:row.parts,orientationOnlyGlass:row.orientationOnlyGlass,depthGuardedPriorGlass:row.depthGuardedPriorGlass,depthSelectedGlass:row.depthSelectedGlass,withheld}));
 }
 const out={schema:'technic-real-cabin-depth-regression-v1',guard:{identity:guard.identity,limits:guard.limits,plan:guard.plan,scope:guard.scope},rows,releaseEligible:false,physicalFitCertified:false,calibrated:false,overheadMissing:true,independentCADAccepted:false};fs.writeFileSync(file('real-cabin-depth-regression.json'),JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1});
