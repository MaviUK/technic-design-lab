/* Source-only experiment from an exact previously accepted original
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
 const baseline=read('model'),job=read('refinement-job'),seed=read('calibrated-mirrored-window-study'),start=seed.candidate,source=job.source,prep=N.prepare(job.target,source);
 A.equal(baseline.profile,'hatchback');A.equal(start.placements.length,770);A(seed.proof.eligible&&seed.access?.chaptersLdr&&seed.access.report.stats.residualParts===0&&seed.access.report.stats.removedParts===770);A.deepEqual(seed.access.placements,start.placements);A(baseline.result.placements.every((p,i)=>same(p,start.placements[i]))&&C.validateAssembly(start.placements).ok&&B.audit(start.placements).complete&&B.verifyRoundTrip(start.placements).unchanged);A.deepEqual(start.mount,baseline.result.mount);A.equal(prep.foregroundRegistered.filter(Boolean).length,4);
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,exact=Exact.create(prep,meshes,ground),gap=Gap.create(prep,meshes,ground),depth=Depth.ranker(prep,meshes,ground),nominal=N.sourceEvaluator(prep),clash=Clash.create(meshes),fascia=FV.create(start,prep,meshes),glass=makeGlassGuard(start,prep,meshes),accepted=[],diagnostics=[],checkpoints=[];
 let current=start;
 for(let pass=0;pass<2;pass++){
  const prev=current,{groups:options,stats}=Shell.proposals(prev,'direct-broad-'+pass),row={pass,starting:prev.placements.length,...stats,ranked:0,completeChecks:0,rejected:{}},reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,ranked=[];diagnostics.push(row);console.log('DIRECT_BROAD_PROPOSALS '+JSON.stringify(row));
  for(const o of options){const s=exact.rankAdditions(prev,o.added);if(!guard(s)||rawGain(s)<=0){reject('raw foreground / envelope');continue;}ranked.push({o,s,gain:rawGain(s)});}
  row.ranked=ranked.length;ranked.sort((a,b)=>b.gain-a.gain||b.o.span-a.o.span||a.o.added.length-b.o.added.length);
  const fine=[];for(const q of ranked.slice(0,96)){const d=depth.rankAdditions(prev,q.o.added),g=gap.rankAdditions(prev,q.o.added);if(!d.eligible||!g.eligible||g.deepRecovered<=0){reject('local surface depth or deep occupied opening');continue;}fine.push({...q,d,g});}
  fine.sort((a,b)=>b.g.deepRecovered-a.g.deepRecovered||b.gain-a.gain||b.o.span-a.o.span||a.o.added.length-b.o.added.length);
  for(const q of fine.slice(0,36)){row.completeChecks++;const n=Shell.merge(prev,q.o);if(!n||!B.verifyRoundTrip(n.placements).unchanged||!B.audit(n.placements).complete){reject('exact seats / native source');continue;}
   if(!prev.placements.every((p,i)=>same(p,n.placements[i]))||!same(n.mount,start.mount)||!same(n.featureCues,start.featureCues)||!Accuracy.protectExterior(prev,n,Skin)||!Accuracy.protectExterior(start,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!fascia.compare(n).eligible||!FV.create(prev,prep,meshes).compare(n).eligible||!glass(n).eligible||!guard(exact.compare(prev,n))||!guard(exact.compare(start,n))||!nominal.compare(prev,n).eligible||!depth.compare(start,n).eligible||!depth.compare(prev,n).eligible||!gap.compare(start,n).eligible){reject('full geometry, roles, or raw sources');continue;}
   const cl=clash.screen(prev.placements,n.placements);if(!cl.eligible){reject('native triangles overlap');continue;}
   current=n;checkpoints.push(n);accepted.push({pass,parts:n.placements.length,added:q.o.added.length,part:q.o.part,contacts:q.o.contacts,pinCount:q.o.pinCount,supportHosts:q.o.supportHosts,occupiedGain:q.gain,deepRecovered:q.g.deepRecovered,depthGain:q.d.gain,rootMates:q.o.roots.length,sourceClash:cl});console.log('DIRECT_BROAD_ACCEPT '+JSON.stringify(accepted.at(-1)));break;
  }
  console.log('DIRECT_BROAD_RANKED '+JSON.stringify(row));if(current===prev)break;
 }
 const accessTrials=[];let selected=null,access=null;
 for(let i=checkpoints.length-1;i>=0;i--){const n=checkpoints[i],a=await Access.review({id:'original-hatch-direct-broad-'+i,placements:n.placements},console.log),complete=a.report.stats.residualParts===0&&a.report.stats.removedParts===n.placements.length&&!!a.chaptersLdr;const row={parts:n.placements.length,chapters:a.report.chapters.length,residual:a.report.stats.residualParts,complete};accessTrials.push(row);console.log('DIRECT_BROAD_ACCESS '+JSON.stringify(row));if(complete){selected=i;access=a;break;}}
 const result={schema:'technic-original-direct-broad-shell-study-v1',parentHash:hash(start.placements),starting:770,diagnostics,accepted,accessTrials,selected:null,...flags};
 if(selected!==null){current=checkpoints[selected];result.selected=current.placements.length;result.source=exact.compare(start,current);result.gap=gap.compare(start,current);result.depth=depth.compare(start,current);result.glass=glass(current);result.role=fascia.compare(current);A(guard(result.source)&&rawGain(result.source)>0&&result.gap.eligible&&result.gap.deepRecovered>0&&result.depth.eligible&&result.glass.eligible&&result.role.eligible);A.equal(hash(access.placements),hash(current.placements));
   write('direct-broad-candidate',{candidate:current,incumbent:start,access,selectedGeometrySha256:hash(current.placements),...flags});write('calibrated-prior-selection',{candidate:start});write('large-study',{candidate:current,incumbent:start});fs.writeFileSync(P.join(dir,'direct-broad-chapters.ldr'),access.chaptersLdr);
 }
 write('direct-broad-result',result);console.log('DIRECT_BROAD_FINAL '+JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
