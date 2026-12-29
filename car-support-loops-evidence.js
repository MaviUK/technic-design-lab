/* Independently reconstruct bounded native stock placements and verify retained mates, source-mask arithmetic and provisional chapter inventory. Source triangles are checked in the worker and independent release benchmark, not claimed as per-design external CAD. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-wheel-mount","car-shape-review","car-nine-view-evaluation","car-access-sha256","car-fixed-view-visuals","car-accuracy","car-exterior-skin","car-selected-support-loops","car-nominal-support-paths","car-fixed-source-gap-study"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarMount,root.TechnicCarShapeReview,root.TechnicNineViewEvaluation,root.TechnicAccessSHA256,root.TechnicFixedViewVisuals,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicSelectedSupportLoops,root.TechnicNominalSupportPaths,root.TechnicFixedSourceGap ]));if(l)module.exports=api;else root.TechnicSupportLoopsEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Mount,Shape,N,H,V,Accuracy,Skin,Stock,Support,Gap){'use strict';
const {schema,flags}=Stock,views=['front','left','rear','overhead'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),unique=a=>new Set(a).size===a.length;
function ensure(ok,m){if(!ok)throw Error('Native contour withheld: '+m);}
function scope(o){return o&&Object.entries(flags).every(([k,v])=>o[k]===v);}
function fourRows(rows){return Array.isArray(rows)&&rows.length===4&&unique(rows.map(r=>r.id))&&views.every(id=>rows.some(r=>r.id===id));}
function identity(job,r){const p=job.parent??job.incumbent;ensure(Stock.validIdentity(job,p),'selected exact mounted body or base missing.');const ids=Stock.identity(job,p);ensure(r?.schema===schema&&scope(r)&&r.summary?.starting===p.placements.length&&Object.entries(ids).every(([k,v])=>r.summary[k]===v),'worker source or parent mismatch.');return p;}
function noClash(x){return x?.eligible===true&&x.physicalFitCertified===false&&x.sourceContinuousMotionAccepted===false&&x.wholeAssemblyMouldFitAccepted===false&&Array.isArray(x.nonMatingPositiveSurfaceIntersections)&&!x.nonMatingPositiveSurfaceIntersections.length;}
function geometryProof(job,parent,q,s){
 ensure(Stock.canAttempt(job,parent)&&Array.isArray(s.accepted)&&s.accepted.length>=1&&s.accepted.length<=2,'bounded alternate path proof missing.');
 const nominal=N.sourceEvaluator(N.prepare(job.target,job.source)),roots=job.base.placements.map(p=>p.id),base=Support.graph(parent.placements,roots);let model=parent,g=base;
 for(const [i,a] of s.accepted.entries()){
  ensure(a.pass===i&&Array.isArray(a.added)&&a.added.length>=1&&a.added.length<=6&&Array.isArray(a.roots)&&Number.isInteger(a.gain)&&a.gain>0&&noClash(a.sourceClash),'alternate stock path proof incomplete.');
  const o=Support.proposals(model,g,'support-loop-'+model.placements.length+'-'+i,{limit:180}).groups.find(o=>same(o.added,a.added)&&same(o.roots,a.roots)&&same(o.hosts,a.hosts)&&same(o.braces,a.braces));ensure(o,'exact mirrored pin or liftarm path not reproducible.');
  const c=Support.merge(model,g,o);ensure(c&&Mount.screenCladding(model,o.added).ok,'retained native seating or static reserve changed.');
  const next=Support.graph(c.placements,roots,base.targets),check=Support.compare(g,next);ensure(check.eligible&&check.gain===a.gain,'nominal support improvement differs.');
  ensure(nominal.compare(model,c).eligible&&nominal.compare(parent,c).eligible&&Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(c).regions)&&Accuracy.protectExterior(parent,c,Skin),'nominal source or exterior changed.');model=c;g=next;
 }
 const final=Support.compare(base,g);ensure(final.eligible&&same(final,s.topology)&&same(model,q)&&s.ending===model.placements.length&&noClash(s.whole),'final support topology, exact placements, or whole source evidence changed.');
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
 const prep=N.prepare(job.target,job.source),p=r.summary,e=r.instructionEvidence;ensure(same(e.reference,reference(prep)),'instruction camera or actual reference changed.');
 const a=unpack(r.parentSourceViews,prep),b=unpack(e.visuals.source,prep);ensure(b.every(v=>!v.clipped),'source geometry clipped.');unpack(e.visuals.nominal,prep);
 const before=scores(prep,a,false,p.source.scope),after=scores(prep,b,false,p.source.scope);before.foreground=scores(prep,a,true,p.source.foreground.scope);after.foreground=scores(prep,b,true,p.source.foreground.scope);const exact=N.compareSourceScores(before,after);ensure(Stock.gated(exact)&&same(exact,p.source),'source proof does not match four-view mask arithmetic.');
  // Recompute all four deep-gap component metrics from the actual parent
 // and candidate mask bits. No claim that this is an independent CAD replay.
 const specs=prep.frames.flatMap((f,i)=>{const q=prep.foregroundRegistered?.[i];return !f.pose.oblique&&q&&!q.clipped?[{frame:JSON.parse(JSON.stringify(f)),id:f.pose.id,mask:Uint8Array.from(q.mask),index:i}]:[];});
 const fixedHash=hash(specs.map(q=>[q.id,q.frame,Array.from(q.mask)])),rows=specs.map(q=>{const d=Gap._distance(q.mask),before={id:q.id,...Gap._metrics(q.mask,a[q.index].mask,d)},after={id:q.id,...Gap._metrics(q.mask,b[q.index].mask,d)};return {id:q.id,before,after,eligible:after.missed<=before.missed&&after.deep<=before.deep&&after.weighted<=before.weighted&&after.largest<=before.largest};}),gap={eligible:rows.every(q=>q.eligible),deepRecovered:rows.reduce((n,q)=>n+q.before.deep-q.after.deep,0),weightedRecovered:rows.reduce((n,q)=>n+q.before.weighted-q.after.weighted,0),rows,fixedHash};
 ensure(gap.eligible&&same(gap,p.gap),'deep occupied source gap proof changed.');
 ensure(p.depth?.eligible===true&&p.depth.clipped===false&&p.depth.physicalFitCertified===false&&fourRows(p.depth.views)&&p.depth.views.every(v=>Number.isInteger(v.samples)&&v.samples>0&&Number.isFinite(v.change)&&Number.isFinite(v.gain)&&v.gain>=-1e-8&&Math.abs(v.gain-v.change/v.samples)<1e-6)&&Math.abs(p.depth.gain-p.depth.views.reduce((n,v)=>n+v.gain,0)/4)<1e-6,'estimated depth check differs.');return true;
}
function verify(job,r){
 const parent=identity(job,r),q=r.candidate,a=r.access,s=r.summary;ensure(q&&a&&scope(s),'candidate, scope or sequence missing.');geometryProof(job,parent,q,s);
 const h=hash(q.placements);ensure(same(s.access,{status:a.report?.status,residual:a.report?.stats?.residualParts,chapters:a.report?.chapters?.length})&&a.schema==='technic-local-candidate-access-v1'&&a.placementHash===h&&a.report?.designHash===h&&a.report.partCount===s.ending&&a.report.status==='conditional-nominal-rigid-sequence-found'&&a.report.stats.residualParts===0&&a.report.stats.removedParts===s.ending&&same(a.placements,q.placements)&&a.physicalFitCertified===false&&a.independentCADAccepted===false&&typeof a.chaptersLdr==='string','complete exact local provisional sequence is absent.');
 const chapters=a.report.chapters,flat=chapters?.flat(),parsed=B.parseLdr(a.chaptersLdr),records=B.exportModel(q.placements).records,by=new Map(records.map(z=>[z.id,z]));
 ensure(chapters?.length===s.chapterCount&&chapters.every(c=>Array.isArray(c)&&c.length>0&&c.length<=24)&&flat.length===s.ending&&unique(flat)&&flat.every(id=>by.has(id))&&parsed.steps===chapters.length&&same(parsed.inventory,a.report.nativeInventory)&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);}), 'chapter inventory or exact source transforms changed.');
 const e=r.instructionEvidence;ensure(e?.schema==='technic-direct-instruction-source-v1'&&e.candidateId===a.candidateId&&e.placementHash===h&&e.physicalFitCertified===false&&e.independentCADAccepted===false&&e.visuals?.schema==='technic-fixed-view-visuals-v1','instruction identity changed.');
 return verifySource(job,r);
}

function withheld(job,r){identity(job,r);ensure(r.candidate===null&&r.access===null&&!r.instructionEvidence&&!r.parentSourceViews&&typeof r.summary.reason==='string'&&r.summary.reason.length>0,'withheld result exposed candidate data.');return true;}
return Object.freeze({schema,verify,withheld,canAttempt:Stock.canAttempt});
});
