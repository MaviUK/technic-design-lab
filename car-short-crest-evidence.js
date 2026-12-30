/* Independent main-thread replay of a selected short raised-contour candidate. Rebuild stock geometry, verify old mates, source mask arithmetic and provisional chapter inventory; no independent source triangle replay or physical-fit certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','parts','cad-bridge','car-scale-upper','car-wheel-mount','car-shape-review','car-observed-window-intake','car-nine-view-evaluation','car-access-sha256','car-fixed-view-visuals','car-accuracy','car-exterior-skin'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicParts,root.TechnicCadBridge,root.TechnicCarUpper,root.TechnicCarMount,root.TechnicCarShapeReview,root.TechnicObservedWindowIntake,root.TechnicNineViewEvaluation,root.TechnicAccessSHA256,root.TechnicFixedViewVisuals,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin]));if(l)module.exports=api;else root.TechnicShortCrestEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,Parts,B,U,Mount,Shape,Observed,N,H,V,Accuracy,Skin){'use strict';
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

const views=['front','left','rear','overhead'],hash=x=>H.hash(JSON.stringify(x)),unique=a=>new Set(a).size===a.length,finite=x=>typeof x==='number'&&Number.isFinite(x),integer=x=>Number.isInteger(x)&&x>=0,near=(a,b)=>Math.abs(a-b)<1e-6;
function ensure(ok,m){if(!ok)throw Error('Short raised contour withheld: '+m);}
function scope(o){return o&&Object.entries(flags).every(([k,v])=>o[k]===v);}
function fourRows(rows){return Array.isArray(rows)&&rows.length===4&&unique(rows.map(r=>r.id))&&views.every(id=>rows.some(r=>r.id===id));}
function identity(job,r){
 const p=job.parent??job.incumbent,base=job.base;ensure(p?.bodyFirstStudy&&p.mount?.status==='nominal-mounted'&&Array.isArray(p.placements)&&base?.placements?.length&&job.target&&job.source&&same(p.placements.slice(0,base.placements.length),base.placements),'selected mounted body and exact base missing.');
 ensure(r?.schema===schema&&scope(r)&&r.summary?.parentHash===hash(p.placements)&&r.summary?.starting===p.placements.length&&r.summary?.baseHash===hash(base.placements)&&r.summary?.inputHash===hash({target:job.target,source:job.source,observedWindows:job.observedWindows}),'worker result does not belong to the selected model and exact source observations.');return p;
}
function geometryProof(job,parent,q,s){
 ensure(!parent.shortRaisedContour&&!['side','front','oppositeEnd','top'].some(k=>job.source[k]?.profile?.outlineEvidence?.method?.startsWith('user-traced')),'route unavailable for an existing or traced contour.');
 const crest=plan(parent,job.source,job.observedWindows);ensure(crest.eligible&&same(crest,s.crest),'actual colour and raised contour evidence changed.');
 const free=anchors(parent,crest),allowed=configs(parent,crest,free).slice(0,32),config=allowed.find(v=>same(v,s.config));ensure(config,'unapproved stock-shaft config or anchor geometry.');
 const proposal=construct(config),before=C.validateAssembly(parent.placements),replay=proofFull(parent,before,proposal.added,proposal);
 ensure(before.ok&&before.components.length===1&&replay.ok&&B.audit(parent.placements).complete&&B.verifyRoundTrip(parent.placements).unchanged,'exact nominal and retained contact replay failed.');
 ensure(s.ending===replay.candidate.placements.length&&same(replay.candidate,q),'candidate, BOM, visible metadata, exact shafts or unchanged base differs from the independent stock reconstruction.');
 const a=Shape.review(parent),b=Shape.review(q);ensure(same(s.shape,{before:a.roof?.heightGapStuds,after:b.roof?.heightGapStuds})&&finite(a.roof?.heightGapStuds)&&finite(b.roof?.heightGapStuds)&&b.roof.heightGapStuds<a.roof.heightGapStuds&&b.meanOverlapPercent>=a.meanOverlapPercent,'selected contour gap or shape score changed.');
 ensure(s.region===true&&s.exterior===true&&Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(q).regions)&&Accuracy.protectExterior(parent,q,Skin),'retained nominal exterior and regions failed.');
 for(const proof of [s.sourceClash,s.wholeSourceClash])ensure(proof?.eligible===true&&proof.physicalFitCertified===false&&proof.sourceContinuousMotionAccepted===false&&proof.wholeAssemblyMouldFitAccepted===false&&Array.isArray(proof.nonMatingPositiveSurfaceIntersections)&&!proof.nonMatingPositiveSurfaceIntersections.length,'source clash proof missing or changed.');
}
function encode(a){return typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));}
function reference(prep){
 const {target,frames,registered,refs}=prep;return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
}
function unpack(rows,prep){ensure(Array.isArray(rows)&&rows.length===9&&rows.every((r,i)=>r.id===prep.frames[i].pose.id&&typeof r.clipped==='boolean'),'fixed source views missing or reordered.');return rows.map(r=>({id:r.id,clipped:r.clipped,mask:V.unpackMask(r.bits)}));}
function scores(prep,models,occupancy,scope){
 const rows=[];for(const [i,f] of prep.frames.entries()){if(f.pose.oblique)continue;const q=occupancy?prep.foregroundRegistered[i]:prep.registered[i],m=models[i];if(!q)continue;if(q.clipped||!q.mask.some(Boolean)||m.clipped)throw Error('Four scoreable fixed raw/nominal views required.');let t=0,n=0,o=0;for(let j=0;j<q.mask.length;j++){t+=q.mask[j]?1:0;n+=m.mask[j]?1:0;o+=q.mask[j]&&m.mask[j]?1:0;}rows.push({id:f.pose.id,basis:prep.refs[i].basis,advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000});}
 ensure(fourRows(rows)&&rows.every(v=>v.basis==='uploaded-photo'),'source set is not four actual uploaded views.');return {views:rows,scope,physicalFitCertified:false};
}
function verifySource(job,r){
 const prep=N.prepare(job.target,job.source),p=r.summary,e=r.instructionEvidence;const parent=job.parent??job.incumbent,nominal=N.sourceEvaluator(prep).compare(parent,r.candidate);ensure(nominal.eligible&&same(nominal,p.nominal),'nominal fixed-source compare changed.');ensure(same(e.reference,reference(prep)),'instruction camera or actual reference changed.');
 const a=unpack(r.parentSourceViews,prep),b=unpack(e.visuals.source,prep);ensure(b.every(v=>!v.clipped),'source geometry clipped.');unpack(e.visuals.nominal,prep);
 const before=scores(prep,a,false,p.source.scope),after=scores(prep,b,false,p.source.scope);before.foreground=scores(prep,a,true,p.source.foreground.scope);after.foreground=scores(prep,b,true,p.source.foreground.scope);const exact=N.compareSourceScores(before,after);ensure(exact.eligible&&exact.foreground.eligible&&same(exact,p.source)&&exact.foreground.views.some(v=>v.after>v.before),'source proof does not match fixed mask arithmetic.');
 ensure(p.depth?.eligible===true&&p.depth.clipped===false&&p.depth.physicalFitCertified===false&&fourRows(p.depth.views)&&p.depth.views.every(v=>integer(v.samples)&&v.samples>0&&finite(v.change)&&finite(v.gain)&&v.gain>=-1e-8&&near(v.gain,v.change/v.samples))&&near(p.depth.gain,p.depth.views.reduce((n,v)=>n+v.gain,0)/4),'estimated depth guard is inconsistent.');
 ensure(p.glass?.eligible===true&&p.glass.physicalFitCertified===false&&fourRows(p.glass.views)&&p.glass.views.every(v=>integer(v.protected)&&v.protected<=N.WIDTH*N.HEIGHT&&v.lost===0),'retained visible window claim changed.');
 if(parent?.researchWindowInsert){const ids=parent.researchWindowInsert.skinIds;ensure(Array.isArray(ids)&&ids.length>0&&same(p.glass.insertIds,ids)&&p.glass.views.every(v=>integer(v.insertProtected)&&v.insertProtected<=v.protected&&v.insertLost===0)&&p.glass.views.some(v=>v.insertProtected>0),'retained observed insert visibility claim changed.');}else ensure(p.glass.insertIds===undefined&&p.glass.views.every(v=>v.insertProtected===undefined&&v.insertLost===undefined),'unexpected observed insert evidence.');
 ensure(p.roles?.eligible===true&&p.roles.physicalFitCertified===false&&Array.isArray(p.roles.cues)&&p.roles.cues.every(c=>integer(c.baselinePixels)&&c.occludedPixels===0&&c.retainedPixels===c.baselinePixels),'retained fascia claim changed.');return true;
}
function verify(job,r){
 const parent=identity(job,r),q=r.candidate,a=r.access,s=r.summary;ensure(q&&a&&scope(s),'candidate, scope or sequence missing.');geometryProof(job,parent,q,s);
 const h=hash(q.placements);ensure(a.schema==='technic-local-candidate-access-v1'&&a.placementHash===h&&a.report?.designHash===h&&a.report.partCount===s.ending&&a.report.status==='conditional-nominal-rigid-sequence-found'&&a.report.stats.residualParts===0&&a.report.stats.removedParts===s.ending&&same(a.placements,q.placements)&&a.physicalFitCertified===false&&a.independentCADAccepted===false&&typeof a.chaptersLdr==='string','complete exact local provisional sequence is absent.');
 const chapters=a.report.chapters,flat=chapters?.flat(),parsed=B.parseLdr(a.chaptersLdr),records=B.exportModel(q.placements).records,by=new Map(records.map(z=>[z.id,z]));
 ensure(chapters?.length===s.chapterCount&&chapters.every(c=>Array.isArray(c)&&c.length>0&&c.length<=24)&&flat.length===s.ending&&unique(flat)&&flat.every(id=>by.has(id))&&parsed.steps===chapters.length&&same(parsed.inventory,a.report.nativeInventory)&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);}), 'chapter inventory or exact source transforms changed.');
 const e=r.instructionEvidence;ensure(e?.schema==='technic-direct-instruction-source-v1'&&e.candidateId===a.candidateId&&e.placementHash===h&&e.physicalFitCertified===false&&e.independentCADAccepted===false&&e.visuals?.schema==='technic-fixed-view-visuals-v1','instruction identity changed.');
 return verifySource(job,r);
}
function withheld(job,r){identity(job,r);ensure(r.candidate===null&&r.access===null&&!r.instructionEvidence&&!r.parentSourceViews&&typeof r.summary.reason==='string'&&r.summary.reason.length>0,'withheld result exposed unverified candidate data.');return true;}
function canAttempt(job,parent=job?.parent??job?.incumbent){try{return !!parent?.bodyFirstStudy&&!!job?.base?.placements?.length&&!parent.shortRaisedContour&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements)&&plan(parent,job.source,job.observedWindows).eligible===true;}catch{return false;}}
return Object.freeze({schema,verify,withheld,canAttempt});
});
