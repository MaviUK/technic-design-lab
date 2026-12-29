/* Source-only crossover experiment from two independently verified original
 * synthetic model. The previous calibrated artifact is a frozen parent;
 * this selector reads no held-out camera, known pose, truth or role map. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Projection=require('../cad-fixed-projection'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Depth=require('../car-hull-surface-depth'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Shell=require('../car-direct-broad-shell');
const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),write=(n,x)=>fs.writeFileSync(P.join(dir,n+'.json'),JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),flags={physicalFitCertified:false,independentCADAccepted:false,calibratedCameraUsedForSelection:false,heldOutUsedForSelection:false,releaseEligible:false},guard=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,rawGain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
const roles=l=>({...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance}),isGlass=r=>['glass','side-window','windscreen','rear-window'].includes(r);
function makeGlassGuard(start,prep,meshes){
 const prior=roles(start),ids=new Set(Object.keys(prior).filter(id=>isGlass(prior[id]))),records=B.exportModel(start.placements).records,ground=start.mount.groundPlaneStuds??0,S=N.WIDTH*N.HEIGHT,specs=[];
 for(const [i,f] of prep.frames.entries()){if(f.pose.oblique||!prep.foregroundRegistered?.[i]||prep.refs[i]?.basis!=='uploaded-photo')continue;
  const depth=new Float64Array(S).fill(-Infinity),owner=new Int32Array(S).fill(-1),ambiguous=new Uint8Array(S),data=new Uint8ClampedArray(S*4);
  for(const [j,r] of records.entries())A(!Projection.project(R.recordMesh(r,meshes.get(r.modelId),ground),f,{depth,owner,ambiguous,data,ownerId:j,colour:[150,160,175]}).clipped);
  const protectedPixels=[];for(let k=0;k<S;k++)if(owner[k]>=0&&!ambiguous[k]&&ids.has(records[owner[k]].id))protectedPixels.push(k);
  specs.push({id:f.pose.id,f,depth,protectedPixels});
 }
 A.equal(specs.length,4);
 return candidate=>{
  if(!start.placements.every((p,i)=>same(p,candidate.placements[i]))||[...ids].some(id=>roles(candidate)[id]!==prior[id]))return {eligible:false,reason:'prior label identity changed'};
  const extra=B.exportModel(candidate.placements.slice(start.placements.length)).records,views=[];
  for(const s of specs){const depth=new Float64Array(S).fill(-Infinity),data=new Uint8ClampedArray(S*4);for(const r of extra)if(Projection.project(R.recordMesh(r,meshes.get(r.modelId),ground),s.f,{depth,data,colour:[150,160,175]}).clipped)return {eligible:false,reason:'source clipping'};
   const loss=s.protectedPixels.filter(i=>depth[i]>=s.depth[i]-1e-6).length;views.push({id:s.id,protected:s.protectedPixels.length,lost:loss});}
  return {eligible:views.every(v=>v.lost===0),views,physicalFitCertified:false};
 };
}
(async()=>{
 const baseline=read('model'),job=read('refinement-job'),seed=read('calibrated-mirrored-window-study'),rail=read('approved-two-rail'),direct=read('approved-direct-broad'),start=rail.candidate,other=direct.candidate,prep=N.prepare(job.target,job.source);
 A.equal(baseline.profile,'hatchback');A.equal(seed.candidate.placements.length,770);A.equal(start.placements.length,806);A.equal(other.placements.length,790);A.deepEqual(rail.incumbent.placements,seed.candidate.placements);A.deepEqual(direct.incumbent.placements,seed.candidate.placements);
 for(const r of [rail,direct]){A(r.access.report.stats.residualParts===0&&r.access.report.stats.removedParts===r.candidate.placements.length&&r.access.chaptersLdr);A.deepEqual(r.access.placements,r.candidate.placements);A.deepEqual(r.candidate.placements.slice(0,770),seed.candidate.placements);A.deepEqual(r.candidate.mount,seed.candidate.mount);A.deepEqual(r.candidate.featureCues,seed.candidate.featureCues);A(C.validateAssembly(r.candidate.placements).ok&&B.audit(r.candidate.placements).complete&&B.verifyRoundTrip(r.candidate.placements).unchanged);}
 A.equal(prep.foregroundRegistered.filter(Boolean).length,4);
 const groups=other.researchDirectBroadShell.groups.slice(seed.candidate.researchDirectBroadShell?.groups?.length??0),by=new Map(other.placements.map(p=>[p.id,p]));A.equal(groups.length,2);A.deepEqual(groups.flatMap(g=>g.partIds),other.placements.slice(770).map(p=>p.id));
 const opts=groups.map(g=>({added:g.partIds.map(id=>by.get(id)),roots:g.roots,skins:g.skinIds,supportHosts:g.supportHosts,pinCount:g.pinCount,carrierIds:[]}));A(opts.every(o=>o.added.length===10&&o.skins.length===2&&o.pinCount===8&&o.added.every(Boolean)));
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,exact=Exact.create(prep,meshes,ground),gap=Gap.create(prep,meshes,ground),depth=Depth.ranker(prep,meshes,ground),nominal=N.sourceEvaluator(prep),clash=Clash.create(meshes),fascia=FV.create(start,prep,meshes),glass=makeGlassGuard(start,prep,meshes),rows=[],eligible=[],beforeHash=hash(start.placements);
 for(const route of [[0,1],[0],[1],[1,0]]){
  const row={route,starting:start.placements.length,ending:null,reason:null,...flags};rows.push(row);let current=start,clashes=[];
  for(const i of route){
   const n=Shell.merge(current,opts[i]);if(!n){row.reason='Original direct seat group conflicts with existing selected two-rail geometry.';break;}
   A.deepEqual(n.placements.slice(0,current.placements.length),current.placements);A.deepEqual(n.mount,start.mount);A.deepEqual(n.featureCues,start.featureCues);
   if(!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged||!C.validateAssembly(n.placements).ok){row.reason='Native mapping or static connection lost.';break;}
   const cl=clash.screen(current.placements,n.placements);clashes.push(cl);if(!cl.eligible){row.reason='New non-mating native triangle overlap.';break;}current=n;
  }
  if(row.reason)continue;
  row.ending=current.placements.length;row.source=exact.compare(start,current);row.gap=gap.compare(start,current);row.depth=depth.compare(start,current);row.glass=glass(current);row.role=fascia.compare(current);row.clashes=clashes;
  if(!guard(row.source)||rawGain(row.source)<=0||!row.gap.eligible||row.gap.deepRecovered<=0||!row.depth.eligible||!row.glass.eligible||!row.role.eligible||!Accuracy.protectExterior(start,current,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(current).regions)||!nominal.compare(start,current).eligible){row.reason='At least one original source, depth, prior region or retained visible role gate regressed or no positive deep occupied improvement.';continue;}
  eligible.push({current,row});
 }
 eligible.sort((a,b)=>b.row.gap.deepRecovered-a.row.gap.deepRecovered||rawGain(b.row.source)-rawGain(a.row.source)||a.current.placements.length-b.current.placements.length);
 let selected=null;for(const q of eligible){const n=q.current,r=await Access.review({id:'original-combined-broad-'+q.row.route.join('-'),placements:n.placements},console.log);q.row.access={status:r.report.status,chapters:r.report.chapters.length,residual:r.report.stats.residualParts};if(r.report.stats.residualParts||!r.chaptersLdr){q.row.reason='Complete nominal access not replayed.';continue;}A.equal(r.report.stats.removedParts,n.placements.length);A.deepEqual(r.placements,n.placements);A.deepEqual(B.parseLdr(r.chaptersLdr).inventory,r.report.nativeInventory);selected={candidate:n,incumbent:start,access:r,route:q.row.route,selectedGeometrySha256:hash(n.placements),...flags};break;}
 A.equal(hash(start.placements),beforeHash);const result={schema:'technic-combined-broad-shell-study-v1',starting:806,alternative:790,selected:selected?.candidate.placements.length??null,route:selected?.route??null,rows,...flags};
 if(selected){write('combined-broad-candidate',selected);write('calibrated-prior-selection',{candidate:start});write('large-study',{candidate:selected.candidate,incumbent:start});fs.writeFileSync(P.join(dir,'combined-broad-chapters.ldr'),selected.access.chaptersLdr);}
 write('combined-broad-result',result);console.log('COMBINED_BROAD_RESULT '+JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
