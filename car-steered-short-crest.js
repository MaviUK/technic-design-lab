/* Bounded native short raised-contour proposals using actual source colour and four fixed occupied views. No vehicle identity, material, or physical-fit claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","parts","cad-bridge","car-scale-upper","car-wheel-mount","car-shape-review","car-observed-window-intake","car-nine-view-evaluation","car-exact-source-evaluator","cad-graft-source-clash","car-candidate-access","car-access-sha256","car-fascia-visibility","car-selected-broad-shell","car-accuracy","car-exterior-skin","car-hull-surface-depth","cad-native-raster","car-direct-instruction-evidence","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicParts,root.TechnicCadBridge,root.TechnicCarUpper,root.TechnicCarMount,root.TechnicCarShapeReview,root.TechnicObservedWindowIntake,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicAccessSHA256,root.TechnicFasciaVisibility,root.TechnicSelectedBroadShell,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicHullSurfaceDepth,root.TechnicCADNativeRaster,root.TechnicDirectInstructionEvidence,root.TechnicFixedViewVisuals ]));if(local)module.exports=api;else root.TechnicSelectedShortCrest=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,Parts,B,U,Mount,Shape,Observed,N,Exact,Clash,Access,SHA,FV,Broad,Accuracy,Skin,Depth,R,I,V){
'use strict';
const schema='technic-selected-short-crest-v1',flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,transparentGlassVerified:false,topologyCertified:false},Y=[0,1,0],X=[1,0,0],Z=[0,0,1],EPS=1e-7,beam={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mk=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),key=q=>q.join('/'),round=n=>Math.round(n*1e6)/1e6,median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
function plan(layout,source,observations){
 const reject=reason=>({eligible:false,reason,...flags});let obs;try{obs=Observed.verify(source,observations);}catch(e){return reject('Unverified actual colour-region evidence: '+e.message);}
 if(layout.mount?.status!=='nominal-mounted'||!['left','right'].includes(source.frontDirection)||layout.source.frontEnd!==source.frontDirection)return reject('No fixed mounted source direction.');
 const v=Object.fromEntries(obs.map(x=>[x.view,x]));if(!v.side.accepted||!v.front.accepted||!v.top.accepted||v.rear.accepted)return reject('The narrow crest requires distinct side/front/top observations without a corroborated rear-window colour region.');
 const basePlan=U.regions(layout),s=layout.target.stations,L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds;
 if(basePlan.distinctCabin)return reject('A distinct broad raised cabin already exists.');
 if(!Array.isArray(s)||s.length!==L+1||!Number.isFinite(g))return reject('Invalid sampled side profile.');
 const d=layout.dimensions,peak=basePlan.reference.centralPeakStuds,deck=Math.max(basePlan.reference.leftDeckTopStuds,basePlan.reference.rightDeckTopStuds),rise=peak-deck;
 if(rise<Math.max(2.5,d.heightStuds*.16))return reject('No substantial isolated raised crest.');
 const crest=s.filter(t=>t.x>=L*.25&&t.x<=L*.75).sort((a,b)=>b.top-a.top||Math.abs(a.x-L/2)-Math.abs(b.x-L/2)||a.x-b.x)[0],threshold=deck+Math.max(1,rise*.55);let a=crest.x,b=crest.x;
 while(a>1&&s[a-1].top>=threshold)a--;while(b<L-1&&s[b+1].top>=threshold)b++;
 if(b-a+1<2||b-a+1>5)return reject('The independently sampled high band is not short.');
 const dir=source.frontDirection==='left'?1:-1,mid=(a+b)/2;if(dir===1?mid>=L*.5:mid<=L*.5)return reject('The short crest is not in the front half.');
 const q=v.side,bb=q.bounds;let left=1,right=0;for(let i=0;i<q.mask.length;i++)if(q.mask[i]){const u=((i%q.width)+.5-bb.left)/bb.width;left=Math.min(left,u);right=Math.max(right,u);}
 const lo=(a-.5)/L,hi=(b+.5)/L,overlap=Math.max(0,Math.min(hi,right)-Math.max(lo,left));
 if(right-left>.14||overlap<.5*Math.min(hi-lo,right-left))return reject('The narrow observed side region is not aligned with the raised contour.');
 const behind=[];for(let x=(dir===1?b:a)+dir;behind.length<Math.max(3,Math.round(L*.12))&&x>0&&x<L;x+=dir)behind.push(s[x].top);
 if(behind.length<3||median(behind)>crest.top-2.5)return reject('No lower contour immediately behind the crest.');
 return {eligible:true,start:a,end:b,peakStation:crest.x,peakTop:crest.top,threshold:round(threshold),rise:round(rise),sideRegion:[round(left),round(right)],lowerBehind:round(median(behind)),frontDirection:source.frontDirection,scope:'Short raised side contour corroborated by actual colour regions; this is not roof, cockpit, material, camera or identity recognition.',...flags};
}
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
 if(layout.placements.length+added.length>C.MAX)return {ok:false,reason:'Part capacity'};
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
 if(!same(rows.slice(0,layout.placements.length),layout.placements))return {ok:false,reason:'Prior geometry changed'};
 return {ok:true,proof,candidate:{...layout,placements:rows,validation:v,bom:C.billOfMaterials(rows),shortRaisedContour:{tag:proposal.tag,partIds:added.map(p=>p.id),config:proposal.config,shaftProof:proof??null,physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false}};
}

const keys=['front','left','rear','overhead'],guard=s=>s?.eligible===true&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible===true&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,rawGain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
const identity=({parent,base,target,source,observedWindows})=>({parentHash:SHA.hash(JSON.stringify(parent.placements)),baseHash:SHA.hash(JSON.stringify(base.placements)),inputHash:SHA.hash(JSON.stringify({target,source,observedWindows}))});
const Reservation=require('./car-steered-body-reservation-research');
async function run({parent,incumbent,base,target,source,observedWindows,steeringSourceBaseline}={},meshes,progress=()=>{}){
 const start=parent??incumbent,old=C.validateAssembly(start?.placements??[]);
 if(!start?.bodyFirstStudy||!start.mount?.mounts||!base?.placements?.length||!target||!source||!old.ok||old.components.length!==1||!B.audit(start.placements).complete||!B.verifyRoundTrip(start.placements).unchanged||!same(start.placements.slice(0,base.placements.length),base.placements))throw Error('Select an exact complete mapped mounted body with its retained base.');
 const reserve=Reservation.create(start),ids=identity({parent:start,base,target,source,observedWindows}),parentRaw=JSON.stringify(start.placements),diagnostics=[],withheld=(reason,detail={})=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:start.placements.length,reason,diagnostics,...detail},...flags});
 if(start.shortRaisedContour)return withheld('Selected model already contains a short raised-contour group.');
 if(['side','front','oppositeEnd','top'].some(k=>source[k]?.profile?.outlineEvidence?.method?.startsWith('user-traced')))return withheld('Traced contours need their own protected detail replay.');
 const prep=N.prepare(target,source);if(!keys.every(id=>prep.frames.some((f,i)=>f.pose.id===id&&prep.refs[i]?.basis==='uploaded-photo'&&prep.registered[i]&&!prep.registered[i].clipped&&prep.foregroundRegistered?.[i]&&!prep.foregroundRegistered[i].clipped&&prep.foregroundRegistered[i].mask.some(Boolean))))return withheld('Four exact assigned uploaded foreground masks required.');
 const crest=plan(start,source,observedWindows);if(!crest.eligible)return withheld(crest.reason,{crest});
 const ground=start.mount.groundPlaneStuds,exact=Exact.create(prep,meshes,ground),clash=Clash.create(meshes),before=Shape.review(start),free=anchors(start,crest),all=configs(start,crest,free),ranked=[],roles=FV.create(start,prep,meshes),glass=Broad.makeGlassGuard(start,prep,meshes),nominal=N.sourceEvaluator(prep),depth=Depth.ranker(prep,meshes,ground);
 progress('Checking '+Math.min(32,all.length)+' bounded stock-shaft raised contour groups…');
 for(const config of all.slice(0,32)){
   const p=construct(config),row={config,parts:p.added.length};diagnostics.push(row);
   if(!reserve.group(p)){row.reason='continuous steering reservation';continue;}
   const verified=proofFull(start,old,p.added,p);if(!verified.ok){Object.assign(row,verified);continue;}
   const c=verified.candidate,after=Shape.review(c),s=exact.compare(start,c);if(!reserve.full(c)){row.reason='full moving group or retained mate';continue;}
   row.shape={before:before.roof?.heightGapStuds,after:after.roof?.heightGapStuds};row.source=s;
   if(!guard(s)||rawGain(s)<=0||after.meanOverlapPercent<before.meanOverlapPercent||!(after.roof?.heightGapStuds<before.roof?.heightGapStuds)){row.reason='Exact four-view, raw foreground or short crest gap failed';continue;}
   row.nominal=nominal.compare(start,c);row.depth=depth.compare(start,c);row.region=Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions);row.exterior=Accuracy.protectExterior(start,c,Skin);
   if(!row.nominal.eligible||!row.depth.eligible||!row.region||!row.exterior){row.reason='Nominal region, exterior or depth non-regression';continue;}
   row.roles=roles.compare(c);row.glass=glass(c);if(!row.roles.eligible||!row.glass.eligible){row.reason='Retained source-labelled feature or visible window occlusion';continue;}
   row.clash=clash.screen(start.placements,c.placements);if(!row.clash.eligible){row.reason='Positive non-mating source triangle contact';continue;}
   ranked.push({row,c,gain:rawGain(s),added:p.added.length});
 }
 ranked.sort((a,b)=>b.gain-a.gain||a.row.shape.after-b.row.shape.after||a.added-b.added);
 for(const p of ranked.slice(0,6)){
   progress('Replaying stock-shaft access and retained body contacts…');
   try{const c=p.c,access=await Access.review({id:'short-crest-'+ids.parentHash.slice(0,16),placements:c.placements},progress);p.row.access={status:access.report.status,chapters:access.report.chapters.length,residual:access.report.stats.residualParts};if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||access.report.stats.removedParts!==c.placements.length||!access.chaptersLdr||access.placementHash!==SHA.hash(JSON.stringify(c.placements))||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
     const whole=clash.screen(Reservation.sourceBaseline({steeringSourceBaseline},start),c.placements);p.row.whole=whole;if(!whole.eligible||parentRaw!==JSON.stringify(start.placements))continue;
     const instructionEvidence=I.build(c,access,prep,meshes),parentSourceViews=V.packViews(prep.frames,R.createRasters(prep,meshes,ground).raster(start.placements));
     const summary={...ids,starting:start.placements.length,ending:c.placements.length,crest,config:p.row.config,shape:p.row.shape,source:p.row.source,nominal:p.row.nominal,depth:p.row.depth,region:p.row.region,exterior:p.row.exterior,roles:p.row.roles,glass:p.row.glass,sourceClash:p.row.clash,wholeSourceClash:whole,chapterCount:access.report.chapters.length,diagnostics,...flags};
     return {schema,candidate:c,access,instructionEvidence,parentSourceViews,summary,...flags};
   }catch(e){p.row.reason=e.message;}
 }
 return withheld('No refined short-contour candidate passed every source, retained-role and provisional access check.',{crest,configCount:all.length});
}
return Object.freeze({schema,plan,run,guard,identity});
});
