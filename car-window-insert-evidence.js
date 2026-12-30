/* Main-thread verification for actual uploaded window inserts.
 * Recompute nominal mates, registered observations, source mask scores,
 * and native chapter inventory. Pixel-owner/depth rendering itself stays
 * in the checked native worker: this is not independent CAD or real fit. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','car-access-sha256','car-nine-view-evaluation','car-fixed-view-visuals','car-registered-window-colour'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicAccessSHA256,root.TechnicNineViewEvaluation,root.TechnicFixedViewVisuals,root.TechnicRegisteredWindowColour]));if(l)module.exports=api;else root.TechnicWindowInsertEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,H,N,V,W){'use strict';
const schema='technic-uploaded-window-insert-research-v1',ids=['left','front','rear','overhead'],flags={physicalFitCertified:false,independentCADAccepted:false,semanticRecognitionCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false,releaseEligible:false},
same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),int=x=>Number.isInteger(x)&&x>=0,finite=x=>typeof x==='number'&&Number.isFinite(x),unique=a=>new Set(a).size===a.length,sum=a=>a.reduce((n,x)=>n+x,0),scope=x=>x&&Object.entries(flags).every(([k,v])=>x[k]===v),setkey=a=>[...a].sort(),key=a=>a.map(v=>Math.round(v*1e6)).join(','),mirror=p=>[p[0],p[1],-p[2]||0],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),range=a=>[Math.min(...a),Math.max(...a)],mateKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.port??null,m.stud??null,m.socket??null,m.friction??null]),rootKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.port??null,m.stud??null]),allowed=['placements','validation','bom','cabinGlazing','researchWindowInsert'],plateParts=new Set(['3023','3021','3020','11212','78329','3666']);
function require(ok,m){if(!ok)throw Error('Window alternative withheld: '+m);}
function inputHash(job){return hash({target:job.target,source:job.source,observationIdentity:job.observedWindows?.observationIdentity});}
function identity(job,r){
 const p=job?.incumbent;require(p?.bodyFirstStudy&&p.mount?.status==='nominal-mounted'&&Array.isArray(p.placements)&&job.target&&job.source,'mounted original photo model missing.');
 require(r?.schema===schema&&scope(r)&&r.summary?.parentHash===hash(p.placements)&&r.summary.starting===p.placements.length&&r.summary.inputHash===inputHash(job)&&r.summary.observationIdentity===job.observedWindows?.observationIdentity,'selected model or actual photo identity changed.');
 const prep=N.prepare(job.target,job.source),obs=W.fromIntake(job.source,job.observedWindows,prep),views=obs.views.map(v=>({id:v.id,count:v.count,observedColour:v.observedColour,sourceBasis:v.sourceBasis}));
 require(same(views,r.summary.sourceViews),'registered source observation changed.');return {p,prep,obs};
}
function geometry(p,q,s){
 const old=p.placements,raw=q?.placements;
 require(Array.isArray(raw)&&raw.length>old.length&&raw.length<=C.MAX&&same(raw.slice(0,old.length),old)&&s.ending===raw.length,'original placement prefix or candidate count changed.');
 const meta=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!allowed.includes(k)));require(same(meta(p),meta(q)),'non-window parent data changed.');
 const rec=q.researchWindowInsert,added=raw.slice(old.length),priorIds=new Set(old.map(p=>p.id)),newIds=new Set(added.map(p=>p.id));
 require(scope(rec)&&added.length===newIds.size&&added.every(p=>!priorIds.has(p.id))&&same(rec.partIds,added.map(p=>p.id))&&Array.isArray(rec.skinIds)&&rec.skinIds.length>=1&&rec.skinIds.length<=2&&unique(rec.skinIds)&&rec.skinIds.every(id=>newIds.has(id)),'appended window inventory or scope changed.');
 const prior=C.validateAssembly(old),after=C.validateAssembly(raw);
 require(prior.ok&&after.ok&&after.components.length===1&&same(q.validation,after)&&same(q.bom,C.billOfMaterials(raw))&&B.audit(raw).complete&&B.verifyRoundTrip(raw).unchanged,'nominal assembly, inventory or native transforms changed.');
 const mates=new Set(after.mates.map(mateKey));require(prior.mates.every(m=>mates.has(mateKey(m))),'an original nominal mate changed.');
 const placed=new Map(raw.map(p=>[p.id,C.place(p)])),roots=rec.roots,pins=added.filter(p=>!rec.skinIds.includes(p.id)).map(p=>p.id),pinHosts=new Map();
 require(Array.isArray(roots)&&roots.length&&unique(roots.map(rootKey))&&roots.every(r=>['stud-clutch','stud-pin-joint'].includes(r.type)&&after.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))),'a declared attachment is not an actual nominal mate.');
 require(pins.every(id=>placed.get(id)?.part==='4274')&&rec.skinIds.every(id=>plateParts.has(placed.get(id)?.part)),'unapproved window insert native part.');
 for(const id of pins){const a=roots.filter(r=>r.type==='stud-pin-joint'&&r.shaft===id),b=roots.filter(r=>r.type==='stud-clutch'&&r.shaft===id);require(a.length===1&&b.length===1&&priorIds.has(a[0].host)&&rec.skinIds.includes(b[0].host),'half pin is not rooted to one actual prior seat and window plate.');pinHosts.set(id,a[0].host);}
 require(roots.every(r=>r.type==='stud-pin-joint'?pins.includes(r.shaft)&&priorIds.has(r.host):rec.skinIds.includes(r.host)&&(priorIds.has(r.shaft)||pins.includes(r.shaft))),'undeclared or unrelated support root.');
 const skins=rec.skinIds.map(id=>placed.get(id));
 for(const x of skins){
  const m=skins.find(y=>y.part===x.part&&key(y.studs[0].normal)===key(mirror(x.studs[0].normal))&&same(setkey(y.sockets.map(s=>key(s.center))),setkey(x.sockets.map(s=>key(mirror(s.center))))));require(m,'window plate lacks exact mirrored seats.');
  const contacts=roots.filter(r=>r.type==='stud-clutch'&&r.host===x.id).map(r=>{const p=placed.get(r.shaft),t=p?.studs.find(s=>s.id===r.stud);require(t,'missing exact window attachment stud.');return {id:t.id,centre:t.center,host:pinHosts.get(r.shaft)??r.shaft};});
  const axes=[x.along,x.axis],bounds=axes.map(a=>range(x.sockets.map(s=>dot(a,s.center)))),span=axes.map(a=>range(contacts.map(s=>dot(a,s.centre))));
  require(contacts.length>=2&&unique(contacts.map(t=>t.id))&&contacts.every(t=>priorIds.has(t.host))&&span.every((v,i)=>v[0]-bounds[i][0]<=1.01&&bounds[i][1]-v[1]<=1.01)&&span[0][1]-span[0][0]>=Math.min(1,x.def.length-1)-1e-6,'window plate lacks separated actual support footprint.');
 }
 const oldG=p.cabinGlazing??{},newG=q.cabinGlazing,keep=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!['appearance','actualObservedWindowInserts'].includes(k)));
 require(newG&&same(keep(oldG),keep(newG))&&same(newG.actualObservedWindowInserts,[...(oldG.actualObservedWindowInserts??[]),rec])&&same(newG.appearance,{...oldG.appearance,...Object.fromEntries(rec.skinIds.map(id=>[id,'glass']))}),'preview-only window role or prior cabin metadata changed.');
 return true;
}
const encode=a=>typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));
function reference(prep){const {target,frames,registered,refs}=prep;return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};}
function unpack(rows,prep){require(Array.isArray(rows)&&rows.length===9&&rows.every((r,i)=>r.id===prep.frames[i].pose.id&&typeof r.clipped==='boolean'),'fixed source view identity changed.');return rows.map(r=>({id:r.id,clipped:r.clipped,mask:V.unpackMask(r.bits)}));}
function scores(prep,models,raw,scopeText){
 const rows=[];for(const [i,f] of prep.frames.entries()){if(f.pose.oblique)continue;const q=raw?prep.foregroundRegistered[i]:prep.registered[i],m=models[i];if(!q)continue;
 require(!q.clipped&&!m.clipped&&q.mask.some(Boolean),'scoreable actual source view missing.');let t=0,n=0,o=0;for(let j=0;j<q.mask.length;j++){t+=q.mask[j]?1:0;n+=m.mask[j]?1:0;o+=q.mask[j]&&m.mask[j]?1:0;}
 rows.push({id:f.pose.id,basis:prep.refs[i].basis,advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000});
 }
 require(rows.length===4&&ids.every(id=>rows.some(r=>r.id===id&&r.basis==='uploaded-photo')),'exact four uploaded source masks missing.');return {views:rows,scope:scopeText,physicalFitCertified:false};
}
function colourProof(obs,colour,after){
 require(scope(colour)&&colour.eligible===true&&['left','front','rear'].includes(colour.primary)&&Array.isArray(colour.rows)&&Array.isArray(colour.proofs)&&colour.rows.length===4&&colour.proofs.length===4,'complete visible window proof missing.');
 let matched=0;for(const [i,v] of obs.views.entries()){
  const row=colour.rows[i],proof=colour.proofs[i],m=after.find(q=>q.id===v.id)?.mask;
  require(row.id===v.id&&proof.id===v.id&&m&&row.clipped===false&&['match','spill','near','uncertain','occluded','priorLoss','visible'].every(k=>int(row[k])),'window proof view or counts changed.');
  const masks=Object.fromEntries(['match','spill','near','uncertain','occluded','priorLoss'].map(k=>[k,V.unpackMask(proof[k])]));require(Object.keys(masks).every(k=>sum(masks[k])===row[k]),'packed window pixel count changed.');
  for(let j=0;j<m.length;j++)require((!masks.match[j]||v.mask[j]&&m[j])&&(!masks.spill[j]||!v.mask[j]&&m[j])&&(!masks.near[j]||masks.match[j])&&!(masks.match[j]&&masks.spill[j])&&(!masks.occluded[j]||m[j]&&!masks.match[j]&&!masks.spill[j]&&!masks.uncertain[j]),'visible insert pixels do not match the exact uploaded observation or native silhouette.');
  require(row.uncertain===0&&row.priorLoss===0&&row.visible===row.match+row.spill&&row.match<=v.count&&row.spill<=Math.floor(row.visible*.05)&&row.near<=row.match,'window uncertainty, prior loss or spill changed.');
  if(v.id===colour.primary)require(row.match>=12&&row.near>=.9*row.match,'primary estimated depth/colour evidence incomplete.');
  matched+=row.match;
 }
 require(matched===colour.match&&matched>=12&&typeof colour.depthScope==='string'&&colour.depthScope.includes('intended outward-facing view only'),'window colour aggregate or depth scope changed.');
}
function verify(job,r){
 const {p,prep,obs}=identity(job,r),q=r.candidate,s=r.summary,a=r.access;require(q&&a&&scope(s)&&obs.views[0].count&&obs.views.slice(1,3).some(v=>v.count),'corroborated actual window source or result absent.');geometry(p,q,s);
 const h=hash(q.placements);require(a.schema==='technic-local-candidate-access-v1'&&a.candidateId==='observed-window-insert'&&a.placementHash===h&&a.report?.designHash===h&&a.report.partCount===q.placements.length&&a.report.status==='conditional-nominal-rigid-sequence-found'&&a.report.stats?.residualParts===0&&a.report.stats.removedParts===q.placements.length&&same(a.placements,q.placements)&&a.physicalFitCertified===false&&a.independentCADAccepted===false&&a.report.physicalFitCertified===false&&typeof a.chaptersLdr==='string','complete exact provisional sequence missing.');
 const chapters=a.report.chapters,flat=chapters?.flat();require(chapters?.length&&chapters.every(c=>Array.isArray(c)&&c.length&&c.length<=24)&&flat.length===q.placements.length&&unique(flat)&&same(a.chaptersLdr,B.exportModel(q.placements,{steps:chapters}).ldr)&&same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory),'native chapter inventory or transforms changed.');
 const e=r.instructionEvidence;require(e?.schema==='technic-direct-instruction-source-v1'&&e.candidateId===a.candidateId&&e.placementHash===h&&e.physicalFitCertified===false&&e.independentCADAccepted===false&&e.visuals?.schema==='technic-fixed-view-visuals-v1'&&same(e.reference,reference(prep)),'instruction identity, fixed source geometry or reference changed.');
 const before=unpack(r.parentSourceViews,prep),after=unpack(e.visuals.source,prep);require(after.every(v=>!v.clipped),'candidate native source clipped.');unpack(e.visuals.nominal,prep);
 const p0=scores(prep,before,false,s.source.scope),p1=scores(prep,after,false,s.source.scope);
 p0.foreground=scores(prep,before,true,s.source.foreground.scope);p1.foreground=scores(prep,after,true,s.source.foreground.scope);
 const exact=N.compareSourceScores(p0,p1);require(exact.eligible&&exact.foreground?.eligible&&same(exact,s.source),'fixed source mask score arithmetic changed.');
 require(same(s.nominalSource,N.sourceEvaluator(prep).compare(p,q))&&s.nominalSource.eligible&&s.nominalExterior===true&&s.nominalRegions===true,'nominal exterior protection changed.');
 require(s.sourceClash?.eligible===true&&s.sourceClash.physicalFitCertified===false&&Array.isArray(s.sourceClash.nonMatingPositiveSurfaceIntersections)&&s.sourceClash.nonMatingPositiveSurfaceIntersections.length===0,'new source clash evidence changed.');
 require(s.retainedFeatures?.eligible===true&&s.retainedFeatures.physicalFitCertified===false&&Array.isArray(s.retainedFeatures.cues)&&s.retainedFeatures.cues.every(c=>int(c.baselinePixels)&&c.occludedPixels===0&&c.retainedPixels===c.baselinePixels),'protected source feature occluded.');
 const depth=s.estimatedDepth;require(depth?.eligible===true&&depth.clipped===false&&depth.physicalFitCertified===false&&depth.views?.length===4&&ids.every(id=>depth.views.some(v=>v.id===id))&&depth.views.every(v=>int(v.samples)&&v.samples>0&&finite(v.change)&&finite(v.gain)&&v.gain>=-1e-8&&Math.abs(v.gain-v.change/v.samples)<1e-6)&&Math.abs(depth.gain-depth.views.reduce((n,v)=>n+v.gain,0)/4)<1e-6,'estimated hull-depth evidence changed.');
 colourProof(obs,s.sourceColour,after);return true;
}
function withheld(job,r){identity(job,r);require(r.candidate===null&&r.access===null&&r.instructionEvidence===null&&!r.parentSourceViews&&typeof r.summary.reason==='string'&&r.summary.reason.length>0,'withheld result exposed candidate data.');return true;}
return Object.freeze({schema,inputHash,geometry,verify,withheld,colourProof});
});
