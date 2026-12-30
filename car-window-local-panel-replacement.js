/* Original-source local replacement of the one diagnosed body panel.
 * Preserve its two existing native pin interfaces and every other original
 * mate. Intermediate variants are not accepted or exported. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),N=require('./car-nine-view-evaluation'),I=require('./car-source-window-insert-research'),W=require('./car-registered-window-colour'),G=require('./car-native-sloped-window-research'),E=require('./car-exact-source-evaluator'),D=require('./car-hull-surface-depth'),FV=require('./car-fascia-visibility'),Clash=require('./cad-frame-replacement-clash'),Acc=require('./car-accuracy'),Shape=require('./car-shape-review'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork'),Access=require('./car-candidate-access'),Support=require('./car-nominal-support-paths'),H=require('./car-access-sha256'),Previous=require('./car-window-retained-panel-seats'),Carrier=require('./car-source-selected-window-carrier'),Cue=require('./car-cross-view-window-surface-cues');
const flags={physicalFitCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,independentCADAccepted:false,semanticRecognitionCertified:false,heldOutUsedForSelection:false,releaseEligible:false},dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,abs=a=>a.map(Math.abs),mir=a=>[a[0],a[1],-a[2]||0],key=a=>JSON.stringify(a),same=(a,b)=>key(a)===key(b),add=(a,b,s=1)=>a.map((x,i)=>round(x+s*b[i])),raw=(id,part,position,axis,along,colour_key)=>({id,part,position,axis,along,colour_key}),overlap=(a,b)=>a.some(c=>b.some(d=>C.cellOverlap(c,d))),matching=(a,b)=>a.type===b.type&&Math.abs(a.depth-b.depth)<1e-7&&same(a.center.map(round),b.center.map(round))&&same(abs(a.axis),abs(b.axis)),match=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v),stock=['15458','71709','64782','32278','41239','32525','40490','32524','32316','32523','43857','32140','32526','32348','32009','32271','6629','71708','32000'].filter(p=>Native.parts[p]);
function extent(cells,margin=[2,.5,1]){return {min:[0,1,2].map(i=>Math.min(...cells.map(c=>c.box.min[i]))-margin[i]),max:[0,1,2].map(i=>Math.max(...cells.map(c=>c.box.max[i]))+margin[i])};}
const inside=(c,b)=>c.box.min.every((v,i)=>v>=b.min[i]-1e-7&&c.box.max[i]<=b.max[i]+1e-7);
function nominalMirror(p){const q=C.place(p),name=(a,reflect=false)=>{const f=v=>reflect?mir(v):v;return key([a.cells.map(c=>{const v=f(c.box.min),w=f(c.box.max);return [v.map((x,i)=>round(Math.min(x,w[i]))),v.map((x,i)=>round(Math.max(x,w[i])))];}).sort((a,b)=>key(a).localeCompare(key(b))),a.ports.map(t=>[f(t.center).map(round),abs(f(t.axis)),t.type,t.depth]).sort((a,b)=>key(a).localeCompare(key(b)))]);};return name(q)===name(q,true);}
function replacements(parent,old,panel){
 const p=C.place(panel),req=old.mates.filter(m=>m.host===panel.id).map(m=>({mate:m,port:p.ports[m.port]})),kept=parent.placements.filter(x=>x.id!==panel.id),oldMates=old.mates.filter(x=>x.host!==panel.id),cells=kept.map(C.place).filter(x=>!x.rod).flatMap(p=>p.cells),env=extent(p.cells),rows=[],seen=new Set(),stats={rootPorts:req.map(x=>({shaft:x.mate.shaft,center:x.port.center,axis:x.port.axis})),poses:0,bothPorts:0,nominalSymmetry:0,free:0,connected:0,exactMates:0};
 if(req.length!==2||req.some(x=>x.mate.type!=='pin-joint'||!x.port)||old.mates.some(m=>m.shaft===panel.id))throw Error('Exact dual-root original panel required');
 for(const part of stock)for(const axis of dirs)for(const along of dirs){if(dot(axis,along)!==0)continue;let t;try{t=C.place(raw('template',part,[0,0,0],axis,along,panel.colour_key));}catch(error){continue;}
  for(const f of req)for(const u of t.ports.filter(q=>q.type===f.port.type&&q.depth===f.port.depth&&same(abs(q.axis),abs(f.port.axis)))){
   const pos=add(f.port.center,u.center,-1),q=raw(panel.id,part,pos,axis,along,panel.colour_key),sig=key([part,pos,axis,along]);if(seen.has(sig)||same(q,panel))continue;seen.add(sig);stats.poses++;let x;try{x=C.place(q);}catch(error){continue;}
   if(!req.every(f=>x.ports.some(v=>matching(v,f.port))))continue;stats.bothPorts++;
   if(!nominalMirror(q))continue;stats.nominalSymmetry++;
   if(!x.cells.every(c=>inside(c,env)&&Body.reserveFits(parent,c.box))||overlap(x.cells,cells))continue;stats.free++;
   // Keep the original logical role ID, but explicitly record the exact
   // changed stock and orientation. This is never an unchanged-part claim.
   const placements=parent.placements.map(p=>p.id===panel.id?q:p),v=C.validateAssembly(placements);if(!v.ok)continue;stats.connected++;
   const mates=new Set(v.mates.map(JSON.stringify));
   if(!oldMates.every(m=>mates.has(JSON.stringify(m)))||v.mates.length!==old.mates.length||!req.every(f=>v.mates.some(m=>m.host===panel.id&&m.shaft===f.mate.shaft&&m.type===f.mate.type&&m.friction===f.mate.friction&&matching(x.ports[m.port],f.port)))||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)continue;stats.exactMates++;
   rows.push({q,layout:{...parent,placements,validation:v,bom:C.billOfMaterials(placements),researchWindowPanelReplacement:{original:panel,replacement:q,...flags},...flags},validation:v});
  }
 }
 return {rows,stats};
}
async function run(job,diagnostic,atlas,mesh,log=()=>{}){
 const original=job.incumbent,old=C.validateAssembly(original.placements),panel=Previous.verifyBlocker(job,diagnostic),hash=H.hash(JSON.stringify(original.placements)),cue=Cue.derive(job);
 if(!old.ok||atlas.parentHash!==hash||atlas.sourceHash!==cue.sourceHash||atlas.modelProduced!==false)throw Error('Exact connected original and native source atlas required');
 const prep=N.prepare(job.target,job.source),evidence=W.fromIntake(job.source,job.observedWindows,prep),views=I.validateEvidence(prep,evidence),ground=original.mount.groundPlaneStuds??0,exact=E.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),depth=D.ranker(prep,mesh,ground),retained=FV.create(original,prep,mesh),clash=Clash.create(mesh),roots=job.base.placements.map(p=>p.id).filter(id=>original.placements.some(p=>p.id===id)),support=Support.graph(original.placements,roots),a=replacements(original,old,panel),summary={starting:original.placements.length,ending:original.placements.length,originalHash:hash,panel:{id:panel.id,part:panel.part,position:panel.position,axis:panel.axis,along:panel.along},stats:{atlas:a.stats,replacementProbes:[],finalNominal:0,finalColour:0,finalSource:0},reject:{},ranked:0,...flags},no=k=>summary.reject[k]=(summary.reject[k]??0)+1,rows=[];
 const ranked=a.rows.map(x=>{const e=exact.compare(original,x.layout),loss=(e.views??[]).filter(v=>!v.advisory).reduce((n,v)=>n+Math.max(0,v.before-v.after),0);return {...x,loss,provisionalSourceEligible:e.eligible&&e.foreground?.eligible};}).sort((a,b)=>Number(b.provisionalSourceEligible)-Number(a.provisionalSourceEligible)||a.loss-b.loss||a.q.part.localeCompare(b.q.part));
 const packages=Carrier.skinPackages(atlas.diagnosticSurfaces);
 for(const h of ranked.filter(q=>q.q.part==='15458'&&same(q.q.position,[25,13,0])&&same(q.q.axis,[0,1,0])&&same(q.q.along,[0,0,1]))){
   const {layout,validation}=h,rank=I.sourceRanks(layout,views,mesh),report={part:h.q.part,position:h.q.position,axis:h.q.axis,along:h.q.along,intermediateLoss:h.loss,intermediateSourceEligible:h.provisionalSourceEligible,packages:[]};summary.stats.replacementProbes.push(report);
   for(const skins of packages){
     const ids=skins.map(p=>p.id),colour=rank({added:skins,skins:ids,primary:'front'}),primary=G.choosePrimary(colour.rows),st={surfaceCount:skins.length,symmetricSourceEligible:!!primary,direct:0,carrierPoses:0,nominalFreeCarriers:0,targetCarrierPoses:0,dualRootCarriers:0,choices:0,combined:0};report.packages.push(st);
     if(!primary){no('replacementSurfaceColourDepth');continue;}
     const cs=Carrier.designChoices(layout,validation,skins,st),plans=Carrier.combine(cs,skins.length,240);st.combined=plans.results.length;st.combinationLimited=plans.limited;st.perTarget=plans.perTarget;
     for(const p of plans.results){const added=[...p.parts,...skins],o={added,skins:ids,roots:p.mates,primary};if(layout.placements.length+added.length>C.LEGACY_GENERATION_MAX){no('capacity');continue;}const n=I.merge(layout,o);if(!n){no('nominalOrExactMates');continue;}const v=C.validateAssembly(n.placements);
       if(v.mates.length!==validation.mates.length+p.mates.length||!p.mates.every(m=>v.mates.some(q=>match(m,q)))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){no('additionalOrMissingMates');continue;}summary.stats.finalNominal++;
       const c=rank(o),actual=G.choosePrimary(c.rows);if(!actual){no('finalColourDepth');continue;}summary.stats.finalColour++;
       const source=exact.compare(original,n),sourceOK=source.eligible&&source.foreground?.eligible&&source.foreground.guardedViews===4;
       if(!sourceOK||!nominal.compare(original,n).eligible||!depth.compare(original,n).eligible||!retained.compare(n).eligible||!clash.screen(n.placements,[panel.id,...added.map(p=>p.id)]).eligible||!Acc.protectExterior(original,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(n).regions)||!Support.compare(support,Support.graph(n.placements,roots,support.targets)).nonRegression){no('finalSourceSupportClash');continue;}
       summary.stats.finalSource++;rows.push({n,score:c,primary:actual,source,rank,added:added.length,originalStock:panel.part,replacementStock:h.q.part});
     }
   }
 }
 rows.sort((a,b)=>b.score.match-a.score.match||a.added-b.added);summary.ranked=rows.length;
 for(const q of rows.slice(0,6)){const access=await Access.review({id:'native-window-local-panel-replacement',placements:q.n.placements},log);if(access.report.stats.residualParts!==0||!access.chaptersLdr||access.placementHash!==H.hash(JSON.stringify(q.n.placements))||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){no('provisionalAccess');continue;}
   if(!same(q.n.mount,original.mount)||!same(q.n.featureCues,original.featureCues)||H.hash(JSON.stringify(original.placements))!==hash)throw Error('Frozen original changed');
   // The colour proof is relative to the exact connected local replacement;
   // the full source/role/support/clash proof is relative to the original.
   const proof=q.rank({added:q.n.placements.slice(original.placements.length),skins:q.n.researchWindowInsert.skinIds,primary:q.primary},true);
   if(!proof.eligible)throw Error('Selected colour proof changed');
   return {candidate:q.n,access,summary:{...summary,ending:q.n.placements.length,sourceColour:proof,source:q.source,selectedAtlas:'local-panel-two-stage-carrier',selectedStock:q.replacementStock},...flags};
 }
 return {candidate:null,access:null,summary:{...summary,reason:'No native local panel replacement and supported window passed the exact original geometry, role, support, source-clash and provisional access gates.'},...flags};
}
module.exports={run,extent,nominalMirror,matching};
