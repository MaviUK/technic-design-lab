'use strict';
/* Source-only exact mirrored leaf footprint reductions. Every old
 * root is replayed, old base and feature roles retained, raw silhouette
 * improvements and native source geometry verified before held-out cameras. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Project=require('../cad-fixed-projection'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Mount=require('../car-wheel-mount'),FV=require('../car-fascia-visibility'),Shape=require('../car-shape-review'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256');
const Trim=require('../car-leaf-native-recenter'),Atlas=require('../car-source-residual-atlas');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},
same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*1e6)/1e6||0,rev=p=>[p[0],p[1],-p[2]],WIDTH=N.WIDTH,HEIGHT=N.HEIGHT,PX=WIDTH*HEIGHT,gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
function appearance(l){
 const body=new Set(),protectedIds=new Set(l.researchWindowInsert?.skinIds??[]);
 const dictionaries=[...Object.values(l).filter(x=>x&&typeof x==='object'&&x.appearance).map(x=>x.appearance),l.retainedContourPaint??{}];
 for(const d of dictionaries)for(const [id,role] of Object.entries(d)){if(role==='body'||role==='skin'||['bonnet','boot','cabin'].includes(role))body.add(id);else protectedIds.add(id);}
 for(const id of protectedIds)body.delete(id);return {body,protectedIds};
}
function ownerMaps(layout,prepared,mesh,ground){
 const records=B.exportModel(layout.placements).records,views=[];
 for(const [i,f] of prepared.frames.entries()){
  const raw=prepared.foregroundRegistered?.[i];if(!raw||raw.clipped||f.pose.oblique||prepared.refs[i]?.basis!=='uploaded-photo')continue;
  const depth=new Float64Array(PX).fill(-Infinity),owner=new Int32Array(PX).fill(-1),ambiguous=new Uint8Array(PX),data=new Uint8ClampedArray(PX*4);
  for(const [j,r] of records.entries())A(!Project.project(R.recordMesh(r,mesh.get(r.modelId),ground),f,{depth,owner,ambiguous,data,ownerId:j,colour:[155,165,175]}).clipped,'Original owner frame clips');
  views.push({id:f.pose.id,mask:raw.mask,owner,ambiguous});
 }A.equal(views.length,4);return {records,views};
}
function excess(map){const out=new Map();for(const v of map.views)for(let k=0;k<PX;k++)if(!v.mask[k]&&v.owner[k]>=0&&!v.ambiguous[k]){const id=map.records[v.owner[k]].id;out.set(id,(out.get(id)??0)+1);}return out;}
function protectedOwners(before,after,ids){
 const result=[];for(const [i,a] of before.views.entries()){const b=after.views[i];A.equal(a.id,b.id);let old=0,lost=0;for(let k=0;k<PX;k++)if(a.owner[k]>=0&&!a.ambiguous[k]&&ids.has(before.records[a.owner[k]].id)){old++;const id=before.records[a.owner[k]].id;if(b.owner[k]<0||b.ambiguous[k]||after.records[b.owner[k]].id!==id)lost++;}result.push({id:a.id,protected:old,lost});}
 return {eligible:result.every(v=>v.lost===0),views:result};
}
function listGroups(layout,base,atlas){
 const v=C.validateAssembly(layout.placements),baseIds=new Set(base.placements.map(p=>p.id)),a=appearance(layout),over=new Map(atlas.rankedUniqueExcess.map(p=>[p.id,p.uniqueExtra])),eligible=new Map(),stock=new Set(Trim.stock.map(p=>p.id));
 for(const raw of layout.placements){if(baseIds.has(raw.id)||!stock.has(raw.part)||!a.body.has(raw.id)||a.protectedIds.has(raw.id)||v.mates.some(m=>m.shaft===raw.id))continue;const contacts=v.mates.filter(m=>m.host===raw.id);if(!contacts.length||contacts.some(m=>m.type!=='stud-clutch'||!m.stud||!m.socket||!Array.isArray(m.center)))continue;const p=C.place(raw),key=Trim.signature(p);if(!eligible.has(key))eligible.set(key,[]);eligible.get(key).push({raw,p,contacts,over:over.get(raw.id)??0});}
 const groups=[],seen=new Set();for(const [key,rows] of eligible){if(rows.length!==1)continue;const a=rows[0],mirror=eligible.get(Trim.signature(a.p,true));if(mirror?.length!==1)continue;
  const b=mirror[0],central=a.raw.id===b.raw.id,ids=(central?[a.raw.id]:[a.raw.id,b.raw.id]).sort(),k=ids.join('|');if(seen.has(k))continue;seen.add(k);const outside=a.over+(central?0:b.over);if(!outside)continue;const options=Trim.paired(a,b,central);if(options.length)groups.push({ids,outside,options});
 }return groups.sort((a,b)=>b.outside-a.outside||a.ids.join('|').localeCompare(b.ids.join('|')));
}
// Score strict pixel-level retained foreground using only the input masks.
// Per-group retained union is computed once; all stock variants share it.
function sourceRank(prepared,mesh,ground){
 const specs=prepared.frames.flatMap((f,i)=>!f.pose.oblique&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.foregroundRegistered?.[i]&&!prepared.foregroundRegistered[i].clipped?[{f,raw:prepared.foregroundRegistered[i].mask,outline:prepared.registered[i].mask}]:[]);A.equal(specs.length,4);
 const raster=R.createRasters({frames:specs.map(s=>s.f)},mesh,ground);
 function delta(before,after){const rows=specs.map((s,k)=>{let rawLost=0,rawRecovered=0,oldExcess=0,newExcess=0,t=0,a=0,b=0,hitA=0,hitB=0;const m=before[k].mask,n=after[k].mask;
  for(let i=0;i<m.length;i++){if(s.raw[i]){rawLost+=m[i]&&!n[i]?1:0;rawRecovered+=!m[i]&&n[i]?1:0;}else{oldExcess+=m[i]?1:0;newExcess+=n[i]?1:0;}t+=s.outline[i]?1:0;a+=m[i]?1:0;b+=n[i]?1:0;hitA+=m[i]&&s.outline[i]?1:0;hitB+=n[i]&&s.outline[i]?1:0;}
  return {id:s.f.pose.id,rawLost,rawRecovered,excessRemoved:oldExcess-newExcess,contourNonRegression:hitB*(t+a-hitA)>=hitA*(t+b-hitB),clipped:before[k].clipped||after[k].clipped};});
  const excessRemoved=rows.reduce((n,v)=>n+v.excessRemoved,0);return {eligible:excessRemoved>0&&rows.every(v=>!v.clipped&&!v.rawLost&&v.excessRemoved>=0&&v.contourNonRegression),excessRemoved,rows};
 }
 return {raster:raster.raster,delta};
}
async function refine(parent,base,job,mesh,frozenAtlas){
 const prepared=N.prepare(job.target,job.source),ground=parent.mount.groundPlaneStuds,exact=Exact.create(prepared,mesh,ground),nominal=N.sourceEvaluator(prepared),depth=Depth.ranker(prepared,mesh,ground),clash=Clash.create(mesh),start=parent,selected=[],diagnostics=[],checkpoints=[],rank=sourceRank(prepared,mesh,ground),initial=rank.raster(start.placements);
 A(C.validateAssembly(parent.placements).ok&&B.audit(parent.placements).complete&&B.verifyRoundTrip(parent.placements).unchanged&&base.placements.every((p,i)=>same(parent.placements[i],p)));
 let current=parent,scope=appearance(start),startOwner=ownerMaps(start,prepared,mesh,ground);
 for(let pass=0;pass<4;pass++){
  const old=current,owner=pass?ownerMaps(old,prepared,mesh,ground):startOwner,roles=FV.create(old,prepared,mesh),atlas=pass?Atlas.create(job,old,mesh):frozenAtlas,groups=listGroups(old,base,atlas),row={pass,groups:groups.length,variants:groups.reduce((n,g)=>n+g.options.length,0),rejected:{},ranked:0};diagnostics.push(row);const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,ranked=[],before=pass?rank.raster(old.placements):initial;
  for(const g of groups.slice(0,48)){
   const retained=old.placements.filter(p=>!g.ids.includes(p.id)),retainedMask=rank.raster(retained);
   for(const o of g.options.slice(0,120)){
    const masks=R.union(retainedMask,rank.raster(o.added)),delta=rank.delta(before,masks);if(!delta.eligible||!rank.delta(initial,masks).eligible){reject('exact raw coverage or excess');continue;}
    ranked.push({o,delta,outside:g.outside});
   }
  }
  ranked.sort((a,b)=>b.delta.excessRemoved-a.delta.excessRemoved||b.o.shiftedFootprint-a.o.shiftedFootprint||b.outside-a.outside);row.ranked=ranked.length;
  for(const {o,delta} of ranked.slice(0,36)){
   const n=Trim.replace(old,o);if(!n||!B.audit(n.candidate.placements).complete||!B.verifyRoundTrip(n.candidate.placements).unchanged){reject('exact roots or native mapping');continue;}
   const c=n.candidate,source=exact.compare(old,c),fromStart=exact.compare(start,c);
   if(!gated(source)||gain(source)<=0||!gated(fromStart)||!same(rank.delta(before,rank.raster(c.placements)),delta)){reject('full exact source replay');continue;}
   if(!nominal.compare(old,c).eligible||!nominal.compare(start,c).eligible||!Accuracy.protectExterior(old,c,Skin)||!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)){reject('nominal envelope / regional preservation');continue;}
   if(!depth.compare(old,c).eligible||!depth.compare(start,c).eligible){reject('estimated depth');continue;}
   if(!Mount.screenCladding(old,o.added).ok||!roles.compare(c,o.ids).eligible){reject('reserved volume or fascia');continue;}
   const owners=protectedOwners(startOwner,ownerMaps(c,prepared,mesh,ground),scope.protectedIds);if(!owners.eligible){reject('protected visible roles');continue;}
   const cl=clash.screen(n.retained,c.placements);if(!cl.eligible){reject('native source clash');continue;}
   current=c;selected.push({record:n.record,delta,source,sourceClash:cl,protectedOwners:owners});checkpoints.push(current);break;
  }
  if(current===old)break;
 }
 for(let i=checkpoints.length-1;i>=0;i--){const c=checkpoints[i],whole=clash.screen(base.placements,c.placements),a=await Access.review({id:'recenter-leaf-'+H.hash(JSON.stringify(c.placements)).slice(0,16),placements:c.placements});
  if(!whole.eligible||a.report.status!==Access.complete||a.report.stats.residualParts!==0||a.report.stats.removedParts!==c.placements.length||!a.chaptersLdr||!same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory)||a.placementHash!==H.hash(JSON.stringify(c.placements)))continue;
  return {candidate:c,access:a,summary:{selected:selected.slice(0,i+1),diagnostics,source:exact.compare(start,c),excess:rank.delta(initial,rank.raster(c.placements)),whole,access:{status:a.report.status,residual:a.report.stats.residualParts,chapters:a.report.chapters.length}},...flags};
 }
 return {candidate:null,diagnostics,reason:'No fully replayed source-qualified mirrored re-centered stock leaf footprint',...flags};
}
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}

(async()=>{
 const [roadDir,crestDir,crossDir,stockDir,estateDir,approvedDir,atlasDir,out]=process.argv.slice(2),read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A.equal(mesh.size,95);const road=read(roadDir,'foreground-job'),crest=read(crestDir,'selected-result'),crossJob=read(crossDir,'foreground-job'),cross=read(approvedDir,'result'),estateJob=read(estateDir,'original-job'),estate=read(estateDir,'worker-result');A.equal(crest.candidate.placements.length,625);A.equal(cross.candidate.placements.length,832);A.equal(estate.candidate.placements.length,543);
 const reports=[];fs.mkdirSync(out,{recursive:true});
 for(const [name,job,prior] of [['roadster',road,crest],['crossover',crossJob,cross],['estate',estateJob,estate]]){
  const parent=prior.candidate,atlas=read(atlasDir,name==='crossover'?'crossover-after':name);A.equal(atlas.placementHash,H.hash(JSON.stringify(parent.placements)));A(prior.access.report.stats.residualParts===0&&same(prior.access.placements,parent.placements)&&H.hash(JSON.stringify(parent.placements))===prior.access.placementHash);
  const r=await refine(parent,job.base,job,mesh,atlas),report={name,starting:parent.placements.length,proposed:r.candidate?.placements.length??null,swapped:r.summary?.selected?.reduce((n,q)=>n+q.record.ids.length,0)??null,shiftedStudFootprint:r.summary?.selected?.reduce((n,q)=>n+q.record.shiftedFootprint,0)??null,trimmedStudFootprint:r.summary?.selected?.reduce((n,q)=>n+q.record.removedStudFootprint,0)??null,excess:r.summary?.excess,reason:r.reason??null,diagnostics:r.summary?.diagnostics??r.diagnostics,source:r.summary?.source,access:r.summary?.access,independent:null,accepted:null,...flags};
  if(r.candidate){report.independent=independent(name,parent,r.candidate,mesh);if(report.independent.eligible){
   const dir=P.join(out,name);fs.mkdirSync(dir,{recursive:true});const source=job.source,model={profile:name,profiles:{side:source.side.profile,top:source.top.profile,endProfiles:{front:source.front.profile,rear:source.oppositeEnd.profile}},result:parent,target:job.target};
   fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:r.candidate,incumbent:parent}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),r.access.chaptersLdr);fs.writeFileSync(P.join(dir,'result.json'),JSON.stringify(r));report.accepted=r.candidate.placements.length;
  }}
  reports.push(report);console.log('MIRRORED_LEAF_NATIVE_RECENTER '+JSON.stringify(report));
 }
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({reports,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});
