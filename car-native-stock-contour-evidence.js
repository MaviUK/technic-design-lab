/* Independently reconstruct bounded native stock placements and verify retained mates, source-mask arithmetic and provisional chapter inventory. Source triangles are checked in the worker and independent release benchmark, not claimed as per-design external CAD. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-wheel-mount","car-shape-review","car-nine-view-evaluation","car-access-sha256","car-fixed-view-visuals","car-accuracy","car-exterior-skin","car-selected-native-stock-contour"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarMount,root.TechnicCarShapeReview,root.TechnicNineViewEvaluation,root.TechnicAccessSHA256,root.TechnicFixedViewVisuals,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicSelectedNativeStockContour ]));if(l)module.exports=api;else root.TechnicNativeStockContourEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Mount,Shape,N,H,V,Accuracy,Skin,Stock){'use strict';
const {schema,flags}=Stock,views=['front','left','rear','overhead'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),unique=a=>new Set(a).size===a.length;
function ensure(ok,m){if(!ok)throw Error('Native contour withheld: '+m);}
function scope(o){return o&&Object.entries(flags).every(([k,v])=>o[k]===v);}
function fourRows(rows){return Array.isArray(rows)&&rows.length===4&&unique(rows.map(r=>r.id))&&views.every(id=>rows.some(r=>r.id===id));}
function identity(job,r){const p=job.parent??job.incumbent;ensure(Stock.validIdentity(job,p),'selected exact mounted body or base missing.');const ids=Stock.identity(job,p);ensure(r?.schema===schema&&scope(r)&&r.summary?.starting===p.placements.length&&Object.entries(ids).every(([k,v])=>r.summary[k]===v),'worker source or parent mismatch.');return p;}
function noClash(x){return x?.eligible===true&&x.physicalFitCertified===false&&x.sourceContinuousMotionAccepted===false&&x.wholeAssemblyMouldFitAccepted===false&&Array.isArray(x.nonMatingPositiveSurfaceIntersections)&&!x.nonMatingPositiveSurfaceIntersections.length;}
function geometryProof(job,parent,q,s){
 ensure(Stock.canAttempt(job,parent)&&Array.isArray(s.accepted)&&s.accepted.length>=1&&s.accepted.length<=4,'source or bounded group sequence missing.');
 const nominal=N.sourceEvaluator(N.prepare(job.target,job.source));let model=parent;
 for(const [i,a] of s.accepted.entries()){
  ensure(a.pass===i&&['54200','3710'].includes(a.part)&&Array.isArray(a.added)&&a.added.length>=1&&a.added.length<=2&&Array.isArray(a.roots)&&Stock.gated(a.source)&&Stock.gain(a.source)>0&&noClash(a.sourceClash),'native contour group proof incomplete.');
  const g=Stock.groups(model,i).find(g=>g.part===a.part&&same(g.added,a.added)&&same(g.roots,a.roots));ensure(g,'stock seat or mirrored group not reproducible.');
  const old=C.validateAssembly(model.placements),rows=model.placements.concat(g.added),v=C.validateAssembly(rows),m=new Set(v.mates.map(JSON.stringify));
  ensure(old.ok&&v.ok&&v.components.length===1&&old.mates.every(x=>m.has(JSON.stringify(x)))&&rows.length<=C.MAX&&B.audit(rows).complete&&B.verifyRoundTrip(rows).unchanged&&Mount.screenCladding(model,g.added).ok&&rows.length===a.parts,'retained native connected assembly failed.');
  ensure(g.added.every(p=>{const expected=g.roots.filter(r=>r.id===p.id),m=v.mates.filter(q=>q.host===p.id||q.shaft===p.id);return expected.length===(p.part==='3710'?4:1)&&m.length===expected.length&&expected.every(r=>m.some(q=>q.host===p.id&&q.type==='stud-clutch'&&q.shaft===r.host&&q.stud===r.stud));}),'exact native stock seats changed.');
  const c=Stock.merge(model,g,i,v);
  ensure(nominal.compare(model,c).eligible&&nominal.compare(parent,c).eligible&&Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(c).regions)&&Accuracy.protectExterior(parent,c,Skin),'nominal source region or exterior changed.');model=c;
 }
 ensure(s.ending===model.placements.length&&same(q,model)&&noClash(s.whole),'candidate, exact placement prefix, metadata or whole-source proof changed.');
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
 const before=scores(prep,a,false,p.source.scope),after=scores(prep,b,false,p.source.scope);before.foreground=scores(prep,a,true,p.source.foreground.scope);after.foreground=scores(prep,b,true,p.source.foreground.scope);const exact=N.compareSourceScores(before,after);ensure(Stock.gated(exact)&&same(exact,p.source)&&Stock.gain(exact)>0,'source proof does not match four-view mask arithmetic.');
 return true;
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
