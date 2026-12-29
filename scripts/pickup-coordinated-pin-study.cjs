/* Frozen original pickup: two simultaneous seat moves and bounded neutral
 * intermediate states. No silhouette, feature, collision, original mapped
 * host graph or physical-fit relaxation. Only source-approved complete
 * sequences are passed to the separate CAD gate. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),FV=require('../car-fascia-visibility'),Q=require('../car-coordinated-pin-seats');
const flags={physicalFitCertified:false,independentCADAccepted:false,structuralStrengthAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
const ids=r=>r.report.blockedCore.flatMap(g=>g.partIds).sort(),key=m=>JSON.stringify([...m.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([id,p])=>[id,p.position,p.axis,p.along])),rank=(a,b)=>a.metric.residual-b.metric.residual||a.metric.mandatory-b.metric.mandatory||a.metric.minBlocked-b.metric.minBlocked||a.moves.size-b.moves.size||key(a.moves).localeCompare(key(b.moves));
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),b=read('model'),job=read('refinement-job'),prior=b.result,raw=prior.placements,original=JSON.stringify(raw),old=await Access.review({id:'pickup-coordinated-origin',placements:raw},console.log);A.equal(b.profile,'pickup');A.equal(raw.length,457);A.equal(old.report.stats.residualParts,38);A(old.report.status==='nominal-rigid-sequence-incomplete'&&C.validateAssembly(raw).ok&&B.audit(raw).complete&&B.verifyRoundTrip(raw).unchanged);
 const blocked=new Set(ids(old)),mesh=await Assets.load(async f=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',f.split('/').at(-1))))),prep=N.prepare(job.target,job.source),ground=prior.mount.groundPlaneStuds??0,nominal=N.sourceEvaluator(prep),exact=E.create(prep,mesh,ground),clash=Clash.create(mesh),visibility=FV.create(prior,prep,mesh);A.equal(prep.foregroundRegistered.filter(Boolean).length,4);
 const self=exact.compare(prior,prior);A(self.eligible&&self.guardedViews===4&&self.foreground?.eligible&&self.foreground.guardedViews===4);
 const stats={generated:0,visited:0,accessReviewed:0,staticRejected:0,duplicate:0,newTrapped:0,sourceRejected:0,clashRejected:0,neutralStates:0,improvedStates:0},policy={maxReviewed:110,maxRounds:3,beam:4,maxMoved:6},trials=[],seen=new Set();let best=null,complete=null,frontier=[{moves:new Map(),raw,review:old,metric:Q.metrics(old.report)}];
 // The append/replacement visibility guard requires removed IDs absent and
 // retained prefix unchanged. Build a diagnostic identity alias of the
 // same moved-pin geometry, never a new selected design. Native transforms
 // are compared independently so the alias cannot change visible geometry.
 function visibilityGeometry(candidate,s){
   const moved=[...s.moves.entries()].map(([id,p],i)=>({...p,id:'reseated-visibility-'+i+'-'+id})),placements=s.retained.concat(moved),v=C.validateAssembly(placements);
   A(v.ok&&B.audit(placements).complete&&B.verifyRoundTrip(placements).unchanged);
   const poses=raw=>B.exportModel(raw).records.map(r=>JSON.stringify([r.modelId,r.colour,r.position,r.matrix])).sort();
   A.deepEqual(poses(placements),poses(candidate.placements));
   return {...candidate,placements,validation:v,bom:C.billOfMaterials(placements)};
 }
 function observed(s){const candidate={...prior,placements:s.raw,validation:s.validation,bom:C.billOfMaterials(s.raw)},n=nominal.compare(prior,candidate),e=exact.compare(prior,candidate),f=visibility.compare(visibilityGeometry(candidate,s),[...s.moves.keys()]);if(!n.eligible||n.guardedViews!==4||!e.eligible||e.guardedViews!==4||!e.foreground?.eligible||e.foreground.guardedViews!==4||!f.eligible)return {reason:'actual source or visible roles regressed',n,e,f};const c=clash.screen(s.retained,s.raw);if(!c.eligible)return {reason:'new non-mating native triangle intersection',c};return {candidate,n,e,f,c};}
 for(let round=0;round<policy.maxRounds&&frontier.length&&!complete&&stats.accessReviewed<policy.maxReviewed;round++){
   const next=[];
   for(const state of frontier){
     if(stats.accessReviewed>=policy.maxReviewed||complete)break;
     const impact=new Map();for(const g of state.review.report.blockedCore)for(const path of g.paths)for(const q of path.blockers)impact.set(q.groupId,(impact.get(q.groupId)||0)+1);
     const opts=Q.options(state.raw,blocked,new Set(state.moves.keys()),impact),groupList=Q.plans(opts,{pairLimit:round===0?24:9,singleLimit:round===0?14:5});stats.generated+=groupList.length;
     for(const group of groupList){
       if(stats.accessReviewed>=policy.maxReviewed||complete)break;
       const moves=new Map(state.moves);for(const x of group)moves.set(x.id,x.to);if(moves.size>policy.maxMoved)continue;const k=key(moves);
       if(seen.has(k)){stats.duplicate++;continue;}seen.add(k);stats.visited++;const s=Q.apply(raw,moves);if(!s||!B.audit(s.raw).complete||!B.verifyRoundTrip(s.raw).unchanged){stats.staticRejected++;continue;}
       const review=await Access.review({id:'pickup-coordinated-'+stats.accessReviewed,placements:s.raw});stats.accessReviewed++;const metric=Q.metrics(review.report),remaining=ids(review),row={round,group:group.map(x=>({id:x.id,position:x.to.position,axis:x.to.axis,requires:x.requires,hosts:x.hosts})),allMoved:[...moves.keys()],metric};
       if(remaining.some(id=>!blocked.has(id))||metric.residual>38){stats.newTrapped++;trials.push({...row,reason:'new unresolved retained geometry'});continue;}
       const item={...s,moves,review,metric};if(metric.residual===38){stats.neutralStates++;trials.push({...row,reason:'unchanged residual; retained as bounded exploratory state only'});next.push(item);continue;}
       const checked=observed(item);if(!checked.candidate){if(checked.c)stats.clashRejected++;else stats.sourceRejected++;trials.push({...row,reason:checked.reason});continue;}
       stats.improvedStates++;trials.push({...row,reason:'exact source-held residual reduction'});item.checked=checked;next.push(item);if(!best||rank(item,best)<0)best=item;
       if(metric.residual===0){A.equal(review.report.status,Access.complete);A.equal(review.report.stats.removedParts,s.raw.length);A(review.chaptersLdr);A.deepEqual(B.parseLdr(review.chaptersLdr).inventory,review.report.nativeInventory);complete=item;break;}
     }
   }
   // Neutral intermediate states are deliberately retained, unlike the
   // earlier one-pin search. Keep the best distinct moved-ID portfolios.
   next.sort(rank);const visited=new Set();frontier=next.filter(x=>{const p=[...x.moves.keys()].sort().join('/');if(visited.has(p))return false;visited.add(p);return true;}).slice(0,policy.beam);
   console.log('PICKUP_COORDINATED_FRONTIER '+JSON.stringify({round,stats,next:frontier.map(x=>({moved:[...x.moves.keys()],metric:x.metric}))}));
 }
 A.equal(JSON.stringify(raw),original);const result=complete??best,summary={schema:'technic-pickup-coordinated-pin-study-v1',before:38,after:result?.metric.residual??38,originalParts:raw.length,complete:!!complete,changed:result?[...result.moves.entries()].map(([id,after])=>({before:raw.find(p=>p.id===id),after})):[],originalHostGraphPreserved:!!result,retainedConnected:!!result,stats,policy,trials,source:result?.checked?{nominal:result.checked.n,native:result.checked.e,roles:result.checked.f,clash:result.checked.c}:null,chapters:complete?.review.report.chapters.length??null,...flags};
 fs.writeFileSync(P.join(dir,'pickup-coordinated-report.json'),JSON.stringify(summary,null,2));
 if(complete){const r=complete.checked.candidate;fs.writeFileSync(P.join(dir,'pickup-coordinated-complete.json'),JSON.stringify({candidate:r,access:complete.review,summary,...flags}));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:r,incumbent:prior}));fs.writeFileSync(P.join(dir,'pickup-coordinated-steps.ldr'),complete.review.chaptersLdr);}
 console.log('PICKUP_COORDINATED_RESULT '+JSON.stringify({before:38,after:summary.after,complete:summary.complete,changed:summary.changed.map(x=>x.before.id),stats,chapters:summary.chapters,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
