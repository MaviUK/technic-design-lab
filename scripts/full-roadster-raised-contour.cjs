'use strict';
/* Research-only full-body short crest replay. Never remove or substitute
 * any previously accepted model placement; known camera truth is opened
 * only after the source, exact mate and provisional access gates. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),Parts=require('../parts'),B=require('../cad-bridge'),Mount=require('../car-wheel-mount'),Shape=require('../car-shape-review'),N=require('../car-nine-view-evaluation'),Research=require('../car-short-raised-band-research'),Observed=require('../car-observed-window-intake'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),H=require('../car-access-sha256'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures');
const flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,transparentGlassVerified:false},Y=[0,1,0],X=[1,0,0],Z=[0,0,1],EPS=1e-7,beam={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mk=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),key=q=>q.join('/'),round=n=>Math.round(n*1e6)/1e6,read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json')));
function anchors(layout,target){
 const v=C.validateAssembly(layout.placements),used=new Set(v.mates.map(m=>m.host+':'+m.port)),free=new Map();
 for(const raw of layout.placements){
  if(/^(mount-|wheel-stack-|wheel-)/.test(raw.id))continue;
  for(const p of C.place(raw).ports){
   const [x,y,z]=p.center;if(p.type!=='round'||Math.abs(p.axis[1])!==1||Math.abs(p.depth-1)>EPS||![x,y,z].every(Number.isInteger)||y<layout.dimensions.railYStuds||Math.abs(z)>7||!z||used.has(p.id))continue;
   if(x<target.start-2||x>target.end+1)continue;
   const k=key(p.center);if(!free.has(k))free.set(k,[]);free.get(k).push({owner:raw.id,index:p.index,centre:p.center});
  }
 }
 return free;
}
function configs(layout,target,free){
 const g=layout.mount.groundPlaneStuds,rail=layout.dimensions.railYStuds,maxY=Math.floor(target.peakTop+g-1),shaftDefs=Parts.catalog.filter(p=>p.kind==='axle'&&p.id!=='50450').sort((a,b)=>a.length-b.length),out=[];
 const rows=[...new Set([...free.keys()].map(k=>Number(k.split('/')[1])))];
 for(const ay of rows)for(let half=1;half<=7;half++)for(let x=target.start-2;x<=target.end;x++)for(const dx of [1,2,4]){
  if(x+dx>target.end+1)continue;
  const a=[-half,half].flatMap(z=>[x,x+dx].map(xx=>free.get(key([xx,ay,z]))));
  if(a.some(v=>v?.length!==1))continue;
  if(Math.abs((x+x+dx)/2-(target.start+target.end)/2)>2)continue;
  for(let y=Math.max(ay+2,maxY-3);y<=maxY;y++)for(const shaft of shaftDefs){
   const upper=y+1,lower=upper-shaft.length,gap=ay-lower-1;
   if(lower<g+.5||gap<0||!Number.isInteger(gap)||gap>4)continue;
   const q={x,dx,ay,y,half,part:shaft.id,length:shaft.length,lower,upper,gap,anchors:a.map(v=>v[0])};
   q.estimatedPieces=4*(3+gap)+2*(y-ay-1)+2;
   q.priority=(maxY-y)*50+Math.abs((x+x+dx)/2-(target.start+target.end)/2)*5+q.estimatedPieces*.25+Math.abs(half-(layout.dimensions.railWidthStuds-1)/2);
   out.push(q);
  }
 }
 return out.sort((a,b)=>a.priority-b.priority||b.y-a.y||b.ay-a.ay||a.x-b.x||a.dx-b.dx||a.half-b.half||a.length-b.length);
}
function construct(config){
 const {x,dx,ay,y,half,part,lower,upper,gap}=config,tag='short-crest-full-'+[x,dx,ay,y,half,part].join('-'),added=[],shafts=[];
 for(const z of [-half,half]){
  for(const xx of [x,x+dx]){
   const id=tag+'-axle-'+z+'-'+xx;shafts.push({id,anchor:config.anchors.find(a=>same(a.centre,[xx,ay,z]))});
   added.push(mk(id,part,[xx,(lower+upper)/2,z]),mk(tag+'-lower-'+z+'-'+xx,'4265c',[xx,lower+.25,z]));
   for(let i=0;i<gap;i++)added.push(mk(tag+'-spacer-'+z+'-'+xx+'-'+i,'3713',[xx,lower+1+i,z]));
   added.push(mk(tag+'-upper-'+z+'-'+xx,'4265c',[xx,upper-.25,z]));
  }
  for(let h=ay+1;h<y;h++)added.push(mk(tag+'-column-'+z+'-'+h,beam[dx+1],[x,h,z],Y,X));
 }
 for(const xx of [x,x+dx])added.push(mk(tag+'-header-'+xx,beam[2*half+1],[xx,y,-half],Y,Z));
 return {tag,added,shafts,config};
}
function proofFull(layout,old,added,proposal){
 const rows=layout.placements.concat(added),oldIds=new Set(layout.placements.map(p=>p.id)),v=C.validateAssembly(rows),screen=Mount.screenCladding(layout,added);
 if(!v.ok||v.components.length!==1||!screen.ok)return {ok:false,reason:'Nominal assembly or reservation',issues:v.issues.slice(0,8),reservations:screen.conflicts};
 const mates=new Set(v.mates.map(m=>JSON.stringify(m)));
 if(!old.mates.every(m=>mates.has(JSON.stringify(m)))||rows.length>C.MAX||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged||new Set(rows.map(p=>p.id)).size!==rows.length)return {ok:false,reason:'Existing exact mate, native mapping or identity changed'};
 let proof;
 if(proposal){
  const {config,shafts}=proposal;
  proof=shafts.map(s=>{const m=v.mates.filter(q=>q.shaft===s.id),existing=m.filter(q=>oldIds.has(q.host)),column=m.filter(q=>q.host.includes('-column-')&&q.type==='free-rotation'),header=m.filter(q=>q.host.includes('-header-')&&q.type==='free-rotation'),keyed=m.filter(q=>q.type==='keyed');return {id:s.id,anchor:s.anchor,existing,column:column.length,header:header.length,keyed:keyed.length};});
  if(!proof.every(q=>q.existing.length===1&&q.existing[0].host===q.anchor.owner&&q.existing[0].port===q.anchor.index&&q.existing[0].type==='free-rotation'&&q.column===config.y-config.ay-1&&q.header===1&&q.keyed===config.gap+2))return {ok:false,reason:'Unexpected new shaft contacts',proof};
 }
 A.deepEqual(rows.slice(0,layout.placements.length),layout.placements);
 return {ok:true,proof,candidate:{...layout,placements:rows,validation:v,researchShortRaisedBand:{tag:proposal?.tag??'archived-direct-crest',partIds:added.map(p=>p.id),config:proposal?.config??null,shaftProof:proof??null,physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false}};
}
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(base,candidate,mesh){
 const g=F.mesh('roadster'),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}
(async()=>{
 const [fullDir,crestDir,out]=process.argv.slice(2),job=read(fullDir,'foreground-job'),prior=read(fullDir,'foreground-result'),cjob=read(crestDir,'job'),creport=read(crestDir,'short-raised-band-report'),checked=read(crestDir,'checked-candidate'),layout=prior.candidate;
 A.equal(layout.placements.length,581);A.equal(job.incumbent.placements.length,389);A(prior.summary.exactSource.eligible&&prior.summary.sourceClash.eligible&&prior.summary.access.replayed&&prior.access.report.stats.residualParts===0);A.deepEqual(prior.access.placements,layout.placements);
 A.equal(creport.selected.parts,288);A(creport.selected.independent.eligible);A.equal(cjob.incumbent.placements.length,244);
 for(const k of ['side','front','oppositeEnd','top'])A.deepEqual(job.source[k].profile,cjob.source[k].profile);A.deepEqual(N.prepare(job.target,job.source),N.prepare({...cjob.target,constraints:{}},cjob.source));
 // The previous upper-structure study preserved these exact source observations.
 const observations=cjob.observations;Observed.verify(job.source,observations);
 const target=Research.plan(layout,job.source,observations),old=C.validateAssembly(layout.placements);A(old.ok&&old.components.length===1);fs.mkdirSync(out,{recursive:true});
 const report={original:layout.placements.length,priorValidated:prior.summary.exactSource.eligible,crestTarget:target,oldShape:Shape.review(layout).roof,anchorCount:0,configCount:0,trials:[],selected:null,...flags};if(!target.eligible){fs.writeFileSync(P.join(out,'full-crest-report.json'),JSON.stringify(report));console.log('ROADSTER_FULL_CREST '+JSON.stringify({original:report.original,reason:target.reason,physicalFitCertified:false}));return;}
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,layout.mount.groundPlaneStuds),clash=Clash.create(mesh),before=Shape.review(layout),free=anchors(layout,target),cfg=configs(layout,target,free),ranked=[];
 report.anchorCount=free.size;report.configCount=cfg.length;report.freeAnchors=[...free.entries()];
 const proposals=[{config:{archived:true},added:checked.q.added,proposal:null},...cfg.slice(0,32).map(config=>{const p=construct(config);return {config,added:p.added,proposal:p};})];
 for(const {config,added,proposal} of proposals){
  const trial={config,parts:added.length};report.trials.push(trial);const p=proofFull(layout,old,added,proposal);if(!p.ok){Object.assign(trial,p);continue;}
  const c=p.candidate;if(config.archived){const priorMates=checked.q.proof.flatMap(q=>q.mates),actual=c.validation.mates;const ids=new Set(checked.q.proof.map(q=>q.id));if(!priorMates.every(m=>actual.some(q=>same(q,m)))||actual.filter(m=>ids.has(m.shaft)).length!==priorMates.length){trial.reason='Archived crest shaft proof differs on full body';continue;}}const shape=Shape.review(c),source=exact.compare(layout,c),gain=source.views.reduce((n,v)=>n+v.after-v.before,0)/4;
  trial.shape={before:before.roof?.heightGapStuds,after:shape.roof?.heightGapStuds};trial.source=source;trial.gain=round(gain);
  if(!source.eligible||source.guardedViews!==4||!source.foreground?.eligible||source.foreground.guardedViews!==4||gain<=0||shape.meanOverlapPercent<before.meanOverlapPercent||!(shape.roof?.heightGapStuds<before.roof?.heightGapStuds)){trial.reason='Exact four-view, foreground or nominal crest gap failed';continue;}
  const surface=clash.screen(layout.placements,c.placements);trial.sourceClash=surface;if(!surface.eligible){trial.reason='Positive non-mating source contact';continue;}
  ranked.push({trial,c,config,gain,added:added.length});
 }
 ranked.sort((a,b)=>b.gain-a.gain||a.trial.shape.after-b.trial.shape.after||a.added-b.added);
 let selected;for(const p of ranked.slice(0,6)){
  try{const access=await Access.review({id:'full-roadster-short-crest',placements:p.c.placements});p.trial.access={status:access.report.status,chapters:access.report.chapters.length,residual:access.report.stats.residualParts};if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||!access.chaptersLdr||access.placementHash!==H.hash(JSON.stringify(p.c.placements)))continue;
   A.deepEqual(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory);A.deepEqual(p.c.placements.slice(0,layout.placements.length),layout.placements);const whole=clash.screen(job.base.placements,p.c.placements);p.trial.wholeSourceClash=whole;if(!whole.eligible)continue;
   selected={...p,access};break;}catch(e){p.trial.reason=e.message;}
 }
 if(selected){const known=independent(layout,selected.c,mesh);report.selected={parts:selected.c.placements.length,config:selected.config,source: selected.trial.source,shape:selected.trial.shape,chapters:selected.access.report.chapters.length,known,accepted:known.eligible};if(known.eligible){const model={profile:'roadster',profiles:{side:job.source.side.profile,top:job.source.top.profile,endProfiles:{front:job.source.front.profile,rear:job.source.oppositeEnd.profile}},result:layout,target:job.target};
   fs.writeFileSync(P.join(out,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(out,'large-study.json'),JSON.stringify({candidate:selected.c,incumbent:layout}));fs.writeFileSync(P.join(out,'provisional-chapters.ldr'),selected.access.chaptersLdr);}}
 fs.writeFileSync(P.join(out,'full-crest-report.json'),JSON.stringify(report));
 console.log('ROADSTER_FULL_CREST '+JSON.stringify({original:report.original,oldShape:report.oldShape,anchors:report.anchorCount,configs:report.configCount,trials:report.trials.map(x=>({config:x.config,parts:x.parts,reason:x.reason,issues:x.issues,source:x.source?.eligible,shape:x.shape,clash:x.sourceClash?.eligible,access:x.access})),selected:report.selected?{parts:report.selected.parts,shape:report.selected.shape,chapters:report.selected.chapters,known:report.selected.known,accepted:report.selected.accepted}:null,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
