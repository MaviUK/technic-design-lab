/* Compare bounded, connected body designs against the whole silhouette.
 * Preserve the prior candidate as a floor, never infer physical validity. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-scale-upper'):root.TechnicCarUpper,local?require('./car-panel-bodywork'):root.TechnicCarPanels,local?require('./car-end-bodywork'):root.TechnicCarEnds,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-shell-bodywork'):root.TechnicCarShell,local?require('./connections'):root.TechnicConnections,local?()=>require('./car-cabin-bodywork'):()=>root.TechnicCarCabin,local?()=>require('./car-roof-skin'):()=>root.TechnicCarRoofSkin,local?()=>require('./car-fascia'):()=>root.TechnicCarFascia);if(local)module.exports=api;else root.TechnicCarAccuracy=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Upper,Panels,Ends,Shape,Shell,C,getCabin,getRoof,getFascia){
 'use strict';
 const summary=(name,c,m)=>({name,parts:c.placements.length,sideCoveragePercent:m.side.coveragePercent,topCoveragePercent:m.top.coveragePercent,meanOverlapPercent:m.meanOverlapPercent,roof:m.roof,endFaces:c.endBodywork?.roles.filter(a=>a.status==='nominal-connected').length||0});
 const roofGap=m=>m.roof?.heightGapStuds==null?Infinity:Math.abs(m.roof.heightGapStuds);
 function prepare(layout){
   const base=Panels.refine(Upper.assemble(layout,{preferPanels:true})),before=Shape.review(base);
   const candidates=[{name:'original panel strategy',concept:base,metrics:before}];
   if(layout.mount?.status==='nominal-mounted'){
     const frontRear=Ends.refine(base),peak=Ends.refine(Panels.refine(Upper.assemble(layout,{preferPanels:true,preferPeak:true})));
     for(const [name,concept] of [['front and rear refinement',frontRear],['roof-first refinement',peak]])candidates.push({name,concept,metrics:Shape.review(concept)});
   }
   // Require at least the prior mean overlap. A roof at least one stud
   // closer to the target can win within half a percentage point of the
   // best mean overlap, provided the number of connected upper modules
   // and availability of side bodywork have not been reduced.
   const eligible=candidates.filter(({concept,metrics})=>metrics.meanOverlapPercent>=before.meanOverlapPercent&&
     (concept.upperBodywork?.acceptedModules||0)>=(base.upperBodywork?.acceptedModules||0)&&
     (base.scaleBodywork?.status!=='nominal-side-structure'||concept.scaleBodywork?.status==='nominal-side-structure'));
   eligible.sort((a,b)=>b.metrics.meanOverlapPercent-a.metrics.meanOverlapPercent);
   let best=eligible[0];
   for(const candidate of eligible.slice(1))if(eligible[0].metrics.meanOverlapPercent-candidate.metrics.meanOverlapPercent<=.5000001&&roofGap(best.metrics)-roofGap(candidate.metrics)>=1)best=candidate;
   return {base,before,best,candidates};
 }
 // Reuse the exact same pre-shell candidate for both final strategies.
 function finish({base,before,best,candidates},{reserveCabin=false,localShell=null}={}){
   const out=Shell?(localShell?Shell.replayWithoutGroup(best.concept,localShell.original,localShell.group):Shell.refine(best.concept,{reserveCabin})):JSON.parse(JSON.stringify(best.concept)),after=Shape.review(out);
   out.shapeReview={schema:'technic-car-fidelity-comparison-v1',before:summary('previous panel strategy',base,before),after,selected:best.name+(out.shellBodywork?.localReplay?' + local shell replay':out.shellBodywork?.panels.length?' + exterior gap fill':''),alternatives:candidates.map(c=>summary(c.name,c.concept,c.metrics)),shell:out.shellBodywork?{before:out.shellBodywork.before,after:out.shellBodywork.after,panels:out.shellBodywork.panels.length}:null,selectionRule:'Retain prior mean overlap and connected body sections. Prefer maximum mean overlap, or a roof at least one stud closer within 0.5 percentage point of the best eligible overlap. Then add only supported symmetric or centreline shell panels that improve mean overlap without reducing either projection.',physicalFitCertified:false};
   return out;
 }
 const assemble=(layout,options={})=>finish(prepare(layout),options);
 const fasciaRoles=new Set(['headlight','rear-lamp','grille','front-bumper','rear-bumper']);
 const fixedSkin=(a,b)=>a.length===b.length&&a.every((e,i)=>e.view===b[i].view&&e.samples===b[i].samples&&b[i].cladSamples>=e.cladSamples&&b[i].nearSamples>=e.nearSamples&&(b[i].continuousEdges??0)>=(e.continuousEdges??0)&&(b[i].deckContacts??0)>=(e.deckContacts??0)&&(b[i].leftSeams??0)>=(e.leftSeams??0)&&(b[i].rightSeams??0)>=(e.rightSeams??0));
 // Reuse the visibility-aware fascia search, but audit every accepted
 // candidate (including paint-only changes) against the current exterior.
 // Keep original placements and mates; a cue cannot buy detail by
 // sacrificing the already accepted body silhouette or roof/deck skin.
 function protectExteriorSkin(a,b,skin,observedInterior=null){
     const ordinary=fixedSkin(skin.review(a),skin.review(b))&&fixedSkin(skin.reviewDecks(a),skin.reviewDecks(b)),cueProof=!ordinary&&observedInterior&&typeof skin.observedInteriorDeckGuard==='function'?skin.observedInteriorDeckGuard(a,b,observedInterior.cue,observedInterior.skinIds):null;
     if((!ordinary&&!cueProof?.eligible)||(a.taperedContours?.groups.length||a.supportedContours?.groups.length)&&typeof skin.reviewContours==='function'&&!fixedSkin(skin.reviewContours(a),skin.reviewContours(b)))return false;
     if(a.quarterSkin?.groups.length&&typeof skin.reviewQuarters==='function'&&!fixedSkin(skin.reviewQuarters(a),skin.reviewQuarters(b)))return false;
     if(a.transitionSkin?.groups.length&&typeof skin.reviewTransitions==='function'&&!fixedSkin(skin.reviewTransitions(a),skin.reviewTransitions(b)))return false;
     if(a.archArcSkin?.groups.length&&typeof skin.reviewArchArcs==='function'&&!skin.compareArchArcs(skin.reviewArchArcs(a),skin.reviewArchArcs(b)).eligible)return false;
     if(a.crossSectionSkin?.groups.length&&typeof skin.reviewCrossSections==='function'){
       const plan=a.crossSectionSkin.plan;
       if(!skin.sectionPass(skin.reviewCrossSections(a,plan),skin.reviewCrossSections(b,plan)))return false;
       // Once a supported curvature module has been accepted, later
       // appearance-only edits and arch additions cannot relocate losses.
       const fixed=skin.sectionEvaluator?.(a,plan);if(fixed&&!fixed.compare(a,b,{exact:true}).eligible)return false;
     }
     if(a.bodyFirstCabin?.status==='nominal-selected'&&!profilePass(cabinProfileReview(a,a.bodyFirstCabin.plan,skin),cabinProfileReview(b,a.bodyFirstCabin.plan,skin)))return false;
     const F=getFascia();if(a.endContours?.groups.length&&F?.reviewEndContours&&!fixedSkin(F.reviewEndContours(a,skin),F.reviewEndContours(b,skin)))return false;
     if(a.endDeckTransitions?.groups.length&&F?.reviewEndTransitions&&!fixedSkin(F.reviewEndTransitions(a,skin),F.reviewEndTransitions(b,skin)))return false;
     if(a.endCentreSkin?.groups.length&&F?.reviewEndCentre&&!fixedSkin(F.reviewEndCentre(a,skin),F.reviewEndCentre(b,skin)))return false;
     const x=skin.reviewRoof(a),y=skin.reviewRoof(b);return !x||!!y&&fixedSkin([x],[y]);
 }
 function protectExterior(a,b,skin,observedInterior=null){return protectExteriorSkin(a,b,skin,observedInterior)&&(!a.regionalBodywork?.panels.length||Shape.preservesRegions(Shape.regionalReview(a).regions,Shape.regionalReview(b).regions));}
 function refineBodyFascia(layout,skin,cues,fascia,options={}){
   if(!fascia||typeof fascia.refine!=='function')return layout;
   const actual={...cues,features:(cues?.features||[]).filter(f=>fasciaRoles.has(f.role))};
   const out=fascia.refine(layout,actual,{...options,protectBody:(a,b)=>protectExterior(a,b,skin)});
   out.featureCues=actual;out.fascia.bodyFirstProtected=true;
   out.fascia.scope+=' Body-first mode retains every original placement and mate, and protects each accepted side, wheel-quarter, wheel-to-door continuity, deck and roof sample count and visible detail target.';
   return out;
 }

 // Reserve a complete curved panel pair and its generated supports
 // directly on the original mounted chassis. The inferred bands are
 // identical to those later used by the upper structure generator.
 function prepareContourSeed(layout,skin,cues={features:[]}){
   if(layout.mount?.status!=='nominal-mounted'||layout.upperBodywork||typeof skin.refineSupportedContours!=='function'||layout.placements.length>211)return null;
   const plan=Upper.regions(layout),temporary={...layout,upperBodywork:{plan}};
   if(!skin.reviewContours(temporary).length)return null;
   const early=skin.refineSupportedContours(temporary,cues,{maxGroups:1,maxParts:220});
   if(!early.supportedContours.groups.length)return null;
   delete early.upperBodywork;
   early.supportedContours.constructionOrder='before side and upper body construction';
   return early;
 }
 const mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
 // Finished co-design may replace generated body pieces, but never the
 // mounted stock chassis or any connection on the early contour seed.
 function preservesSeed(seed,completed){
   if(JSON.stringify(seed.mount)!==JSON.stringify(completed.mount)||seed.placements.some((p,i)=>JSON.stringify(p)!==JSON.stringify(completed.placements[i])))return false;
   const a=C.validateAssembly(seed.placements),b=C.validateAssembly(completed.placements);
   if(!a.ok||!b.ok)return false;
   const keys=new Set(b.mates.map(mateKey));return a.mates.every(m=>keys.has(mateKey(m)));
 }
 function finishPanel(seed,skin,cues,curveEvaluator=null){
   const face=Ends.refine(seed,{maxParts:360});
   let c=skin.refine(Shell.refine(face,{maxPanels:18,curveEvaluator}),cues,{curveEvaluator});
   c=skin.refineRelays(c,cues,{curveEvaluator});c=skin.refineExtensions(c,cues,{curveEvaluator});return skin.refineHalfPins(c,cues,{curveEvaluator});
 }
 // Fixed cabin profile samples: longitudinal roof thirds and separate
 // upper left/right shoulders of both windscreen transitions. Highest
 // nominal geometry is compared with the side height at the same x.
 // End-image widths are estimates and never imply measured 3D glazing.
 function cabinProfileReview(layout,plan,skin){
   const Cabin=getCabin();if(!Cabin||!plan?.regions||plan.regions.length!==2)return [];
   const regions=plan.regions.slice().sort((a,b)=>a.crest[0]-b.crest[0]),[left,right]=regions,lo=left.crest[0],hi=right.crest[0],g=layout.mount.groundPlaneStuds,s=layout.target.stations;
   if(hi-lo<3)return [];
   const cells=layout.placements.map(C.place).filter(p=>!['pin','stud-pin','axle','bush','wheel','tyre'].includes(p.def.kind)).flatMap(p=>p.cells.map(c=>({box:c.box,skin:['panel','curved-panel','plate','tile','slope'].includes(p.def.kind)&&skin.isBodyPaint(layout,p)})));
   const round=n=>Math.round(n*1000)/1000,half=x=>Cabin.targetHalf(layout,plan,x),top=x=>{const a=s[Math.floor(x)],b=s[Math.ceil(x)],t=x-Math.floor(x);return g+a.top+(b.top-a.top)*t;};
   function review(name,start,end,side=0){
     let samples=0,nearSamples=0,cladSamples=0,gap=0;
     for(let x=start+.25;x<end;x+=.5){const h=half(x);if(!Number.isFinite(h)||h<1)continue;
       for(let z=-Math.ceil(h*2)*.5+.25;z<h;z+=.5){if(Math.abs(z)>h||side&&(Math.sign(z)!==side||Math.abs(z)<h-1.5))continue;
         let y=g,body=false;for(const p of cells){const b=p.box;if(x<b.min[0]||x>b.max[0]||z<b.min[2]||z>b.max[2])continue;if(b.max[1]>y+1e-8){y=b.max[1];body=p.skin;}}
         const d=Math.abs(top(x)-y);samples++;gap+=d;if(d<=.5+1e-8){nearSamples++;if(body)cladSamples++;}
       }
     }
     return {view:name,samples,nearSamples,cladSamples,meanGapStuds:samples?round(gap/samples):null};
   }
   const step=(hi-lo)/3,front=layout.source.frontEnd==='right'?2:0,roofNames=['roof-front','roof-centre','roof-rear'];
   if(front===2)roofNames.reverse();
   const out=roofNames.map((name,i)=>review(name,lo+i*step,lo+(i+1)*step));
   for(const r of regions)for(const sign of [-1,1])out.push(review(r.role+(sign<0?'-left-pillar':'-right-pillar'),Math.min(r.foot[0],r.crest[0]),Math.max(r.foot[0],r.crest[0]),sign));
   return out.filter(x=>x.samples>0);
 }
 const profilePass=(a,b)=>a.length===7&&b.length===a.length&&a.every((v,i)=>v.view===b[i].view&&v.samples===b[i].samples&&b[i].meanGapStuds<=v.meanGapStuds&&b[i].nearSamples>=v.nearSamples&&b[i].cladSamples>=v.cladSamples);
 const profileGain=(a,b)=>profilePass(a,b)&&b.some((v,i)=>v.meanGapStuds<a[i].meanGapStuds||v.nearSamples>a[i].nearSamples||v.cladSamples>a[i].cladSamples);
 function refineCabinProfile(layout,skin,cues={features:[]},{endProfiles=null}={}){
   const Cabin=getCabin(),Roof=getRoof();if(!Cabin||!Roof||layout.mount?.status!=='nominal-mounted'||layout.cabinBodywork||layout.roofSkin||layout.bodyFirstCabin||!layout.upperBodywork?.plan?.distinctCabin)return layout;
   const plan=Cabin.plan(layout,cues,endProfiles);
   if(plan.regions.length!==2||!plan.regions.every(r=>Math.abs(r.foot[0]-r.crest[0])>=3))return layout;
   const before=cabinProfileReview(layout,plan,skin);if(before.length!==7)return layout;
   const result={schema:'technic-car-body-first-cabin-v1',status:'withheld',plan,before,after:before,groups:[],appearance:{},addedParts:0,alternatives:[],physicalFitCertified:false,scope:'Separate nominal roof-third and upper windscreen/rear-window shoulder height samples. Width is an end-silhouette estimate when supported, otherwise a rail-span proxy. Original mounting and all accepted exterior and profile samples are protected. No exact glazing, strength, moving clearance or physical fit claim.'};
   const baseline=Shape.review(layout),roof=skin.reviewRoof(layout),maxParts=Math.min(500,layout.placements.length+42);
   const first=Cabin.refine(layout,cues,{maxParts,maxPairs:2,endProfiles});
   const variants=[['raised rails and stepped cabin transitions',first]];
   variants.push(['roof courses, headers and curved cabin panels',Roof.refine(first,cues,{maxParts,maxRoofGroups:2,maxRoofCourses:3,maxCurvePairs:1})]);
   let best=null;
   const guided=plan.widthEvidence.status==='end-silhouette-estimate',xmin=Math.min(...plan.regions.map(r=>r.foot[0]))-1.5,xmax=Math.max(...plan.regions.map(r=>r.foot[0]))+1.5;
   for(const [name,c] of variants){
     const added=c.placements.slice(layout.placements.length);if(!added.length)continue;
     // Keep the original scoring grids fixed: cabin-stage metadata
     // would otherwise change the glazing mask and target denominators.
     const appearance={...c.cabinBodywork?.appearance,...c.roofSkin?.appearance},rec={...result,appearance};
     const trial={...layout,placements:c.placements,validation:c.validation,bom:c.bom,bodyFirstCabin:rec};
     const after=cabinProfileReview(trial,plan,skin),shape=Shape.review(trial),newRoof=skin.reviewRoof(trial);
     const span=added.filter(p=>!['pin','stud-pin','axle','bush'].includes(C.place(p).def.kind)).every(p=>C.place(p).cells.every(k=>k.box.min[0]>=xmin&&k.box.max[0]<=xmax&&(!guided||[k.box.min[0],(k.box.min[0]+k.box.max[0])/2,k.box.max[0]].every(x=>Math.max(Math.abs(k.box.min[2]),Math.abs(k.box.max[2]))<=Cabin.targetHalf(layout,plan,x)+.01))));
     const protect=fixedSkin(skin.review(layout),skin.review(trial))&&fixedSkin(skin.reviewDecks(layout),skin.reviewDecks(trial))&&fixedSkin(skin.reviewContours(layout),skin.reviewContours(trial))&&fixedSkin(skin.reviewQuarters(layout),skin.reviewQuarters(trial))&&fixedSkin(skin.reviewTransitions(layout),skin.reviewTransitions(trial))&&(!roof||!!newRoof&&fixedSkin([roof],[newRoof]));
     const eligible=span&&protect&&preservesSeed(layout,trial)&&profileGain(before,after)&&shape.meanOverlapPercent>=baseline.meanOverlapPercent&&shape.side.intersectionOverUnionPercent>=baseline.side.intersectionOverUnionPercent&&shape.top.intersectionOverUnionPercent>=baseline.top.intersectionOverUnionPercent;
     result.alternatives.push({name,addedParts:added.length,profile:after,spanProtected:span,exteriorProtected:protect,eligible});
     const gain=after.reduce((n,v,i)=>n+(before[i].meanGapStuds-v.meanGapStuds)*v.samples+(v.nearSamples-before[i].nearSamples)*.5+(v.cladSamples-before[i].cladSamples)*.25,0);
     if(eligible&&(!best||gain>best.gain||gain===best.gain&&added.length<best.added.length))best={trial,c,name,after,added,gain,appearance};
   }
   if(!best)return {...layout,bodyFirstCabin:result};
   const r={...result,status:'nominal-selected',selected:best.name,after:best.after,addedParts:best.added.length,appearance:best.appearance,groups:[...best.c.cabinBodywork.roofRails,...best.c.cabinBodywork.pairs,...(best.c.roofSkin?.roofGroups||[]),...(best.c.roofSkin?.roofCourses||[]),...(best.c.roofSkin?.headers||[]),...(best.c.roofSkin?.pillars||[]).filter(p=>p.partIds.length),...(best.c.roofSkin?.curves||[])]};
   return {...best.trial,bodyFirstCabin:r};
 }
 // Compare finished static bodywork, not incomplete chassis scores. This
 // opt-in route deliberately reserves detailed mechanical work for another pass.
 function assembleBodyFirst(layout,skin,cues={features:[]},fascia=null,options={}){
   // Establish the unpainted body independently of new unbuilt cues.
   const detailCues=cues;if(fascia)cues={features:[]};
   const prepared=prepare(layout),legacy=skin.refine(finish(prepared),cues);
   const wide=Ends.refine(Panels.refine(Upper.assemble(layout,{preferPanels:true,bodyFirst:true})));
   const entry={name:'body-first beltline refinement',concept:wide,metrics:Shape.review(wide)},candidates=[...prepared.candidates,entry];
   const shell=finish({...prepared,candidates,best:entry});
   const designs=[['standard panel exterior',legacy],['wider beltline exterior',skin.refine(shell,cues)],['wider beltline and supported flank panels',skin.refine(skin.refineFlanks(shell,cues),cues)]];
   const metrics=c=>{const a=Shape.review(c);return {parts:c.placements.length,meanOverlap:a.meanOverlapPercent,sideOverlap:a.side.intersectionOverUnionPercent,topOverlap:a.top.intersectionOverUnionPercent,cladding:skin.review(c,cues)};};
   const comparisons=designs.map(([name,c])=>({name,...metrics(c)})),baseline=comparisons[0];
   const evaluator=options.photoEvaluator,photoStudy=evaluator?{schema:'technic-source-view-selection-v1',attempts:[],physicalFitCertified:false,scope:evaluator.scope}:null;
   let earlyCurveEvaluator=null,earlyCurveFloor=null,earlyCurveStudy=null;
   const photoPass=(a,b,name)=>{
     if(earlyCurveFloor){let ok=false;try{ok=earlyCurveEvaluator.compare(earlyCurveFloor,b).eligible&&earlyCurveEvaluator.compare(a,b).eligible;}catch(e){ok=false;}earlyCurveStudy.laterChecks.push({stage:name,eligible:ok});if(!ok)return false;}
     if(!evaluator)return true;
     let check;try{check=evaluator.compare(a,b);}catch(e){check={status:'withheld',eligible:false,guardedViews:0,views:[],reasons:['Source comparison unavailable: '+e.message]};}
     photoStudy.attempts.push({stage:name,...check});return check.eligible;
   };

   // Permit a small side-silhouette tradeoff only in exchange for visibly
   // more cladding on *both* flanks and a better overall projection score.
   const eligible=m=>m.meanOverlap>baseline.meanOverlap&&m.sideOverlap>=baseline.sideOverlap-2.5&&m.topOverlap>=baseline.topOverlap&&m.cladding.every((v,i)=>v.samples===baseline.cladding[i].samples&&v.cladSamples>=baseline.cladding[i].cladSamples)&&
     (m.sideOverlap>=baseline.sideOverlap||m.cladding.slice(0,2).every((v,i)=>v.cladPercent>=baseline.cladding[i].cladPercent+5));
   const gain=m=>m.cladding.reduce((n,v,i)=>n+v.cladSamples-baseline.cladding[i].cladSamples,0);
   let selected=0;
   for(let i=1;i<comparisons.length;i++)if(eligible(comparisons[i])&&(comparisons[i].meanOverlap>comparisons[selected].meanOverlap||(comparisons[i].meanOverlap===comparisons[selected].meanOverlap&&gain(comparisons[i])>gain(comparisons[selected])))&&photoPass(designs[selected][1],designs[i][1],comparisons[i].name))selected=i;
   const previous=comparisons[selected];
   const sameTargets=(a,b)=>a.length===b.length&&a.every((e,i)=>e.view===b[i].view&&e.samples===b[i].samples&&b[i].cladSamples>=e.cladSamples&&b[i].nearSamples>=e.nearSamples&&(b[i].continuousEdges??0)>=(e.continuousEdges??0));
   const protectsDecks=(a,b)=>!a.widerDecks?.groups.length||sameTargets(skin.reviewDecks(a),skin.reviewDecks(b));
   // A full panel-led alternative must improve on the actual v2.42
   // incumbent, not merely beat the older, weaker starting candidate.
   const panelLed=Upper.assemblePanelLed(layout);let regionalSeed=panelLed;
   if(panelLed){
     const finishPanelSeed=seed=>finishPanel(seed,skin,cues);
     const exterior=finishPanelSeed(panelLed),name='panel-led outer body',m={name,...metrics(exterior)};
     comparisons.push(m);designs.push([name,exterior]);
     if(eligible(m)&&m.meanOverlap>previous.meanOverlap&&m.sideOverlap>=previous.sideOverlap&&m.topOverlap>=previous.topOverlap&&m.cladding.every((v,i)=>v.samples===previous.cladding[i].samples&&v.cladSamples>=previous.cladding[i].cladSamples)&&photoPass(designs[selected][1],exterior,name))selected=designs.length-1;
     // Trial the wider roof BEFORE gap filling to allow later body panels
     // to use a different, fully connected layout. Compare both FINISHED
     // candidates on identical silhouette, body and roof targets.
     const early=skin.refineWiderRoof(panelLed,cues);let deckSeed=panelLed;
     if(early.widerRoof.groups.length){
       const wider=finishPanelSeed(early),n='panel-led body with early wider roof',t={name:n,...metrics(wider)},floor=comparisons[selected],priorRoof=skin.reviewRoof(designs[selected][1]),afterRoof=skin.reviewRoof(wider);
       const sameRoof=priorRoof&&afterRoof&&priorRoof.samples===afterRoof.samples&&afterRoof.cladSamples>=priorRoof.cladSamples&&afterRoof.nearSamples>=priorRoof.nearSamples;
       comparisons.push(t);designs.push([n,wider]);
       if(eligible(t)&&sameRoof&&t.meanOverlap>floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&t.cladding.every((v,i)=>v.samples===floor.cladding[i].samples&&v.cladSamples>=floor.cladding[i].cladSamples)&&photoPass(designs[selected][1],wider,n)){
         selected=designs.length-1;deckSeed=early;regionalSeed=early;wider.widerRoof.constructionOrder='before exterior gap filling';wider.widerRoof.finishedComparison={before:priorRoof,after:afterRoof};
       }
     }
     // End decks need their own near-height targets: a higher bonnet
     // score must never hide a lower boot score, or vice versa. Trial
     // them on the selected early seed then finish the entire body again.
     const earlyDeck=skin.refineWiderDecks(deckSeed,cues);
     if(earlyDeck.widerDecks.groups.length){
       const completed=finishPanelSeed(earlyDeck),n='panel-led body with early wider end decks',t={name:n,...metrics(completed)},floor=comparisons[selected],prior=designs[selected][1],
         before=skin.reviewDecks(prior),after=skin.reviewDecks(completed),priorRoof=skin.reviewRoof(prior),afterRoof=skin.reviewRoof(completed);
       const rolesPreserved=before.length===2&&sameTargets(before,after),earlyBefore=earlyDeck.widerDecks.before.filter(v=>['bonnet','boot'].includes(v.view)),earlyAfter=earlyDeck.widerDecks.after.filter(v=>['bonnet','boot'].includes(v.view)),earlyGain=earlyBefore.length===2&&sameTargets(earlyBefore,earlyAfter)&&earlyAfter.some((v,i)=>v.cladSamples>earlyBefore[i].cladSamples),sameRoof=!priorRoof||!!afterRoof&&sameTargets([priorRoof],[afterRoof]);
       comparisons.push(t);designs.push([n,completed]);
       if(eligible(t)&&rolesPreserved&&earlyGain&&sameRoof&&t.meanOverlap>floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&t.cladding.every((v,i)=>v.samples===floor.cladding[i].samples&&v.cladSamples>=floor.cladding[i].cladSamples)&&photoPass(prior,completed,n)){
         selected=designs.length-1;regionalSeed=earlyDeck;completed.widerDecks.constructionOrder='before exterior gap filling';completed.widerDecks.finishedComparison={before,after};
         if(completed.widerRoof&&prior.widerRoof?.finishedComparison){completed.widerRoof.constructionOrder=prior.widerRoof.constructionOrder;completed.widerRoof.finishedComparison={before:prior.widerRoof.finishedComparison.before,after:afterRoof};}
       }
     }
   }
   // Rebuild the pre-gap-fill seed against the same fixed paired-end
   // envelope, so the search can avoid proud modules at construction time
   // rather than trying to hide them with additional panels afterwards.
   if(regionalSeed&&options.endProfiles?.front&&options.endProfiles?.rear&&skin.sectionEvaluator){
     const control=designs[selected][1],plan=skin.sectionPlan(control,options.endProfiles),fixed=plan&&skin.sectionEvaluator(control,plan);
     if(fixed){
       const trial=finishPanel(regionalSeed,skin,cues,fixed),name='early paired-end curved shell',t={name,...metrics(trial)},floor=comparisons[selected],delta=fixed.compare(control,trial),searches=['shellBodywork','exteriorSkin','sideRelaySkin','surfaceExtension','halfPinSkin'].map(k=>({stage:k,...trial[k]?.curveSearch})).filter(r=>r.evaluated!==undefined);
       const accepted=delta.eligible&&(delta.netClad>0||delta.reducedExcess>0)&&t.parts<=floor.parts+24&&t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&Shape.preservesRegions(Shape.regionalReview(control).regions,Shape.regionalReview(trial).regions)&&protectExterior(control,trial,skin)&&preservesSeed(regionalSeed,trial)&&photoPass(control,trial,name);
       earlyCurveEvaluator=fixed;earlyCurveStudy={status:accepted?'nominal-selected':'control-retained',plan,initial:fixed.score(control),candidate:fixed.score(trial),comparison:delta,controlParts:floor.parts,candidateParts:t.parts,searches,laterChecks:[],physicalFitCertified:false,scope:fixed.scope};
       if(accepted){earlyCurveEvaluator=fixed;earlyCurveFloor=trial;comparisons.push(t);designs.push([name,trial]);selected=designs.length-1;}
     }
   }
   // Apply shaped moulds only after the strongest finished static exterior
   // has been selected. The separate stage cannot remove or displace it.
   const incumbent=comparisons[selected],shaped=skin.refineShaped(designs[selected][1],cues);
   const trial={name:'shaped exterior refinement',...metrics(shaped)};
   let out=designs[selected][1];
   if(shaped.shapedSkin.groups.length&&protectsDecks(out,shaped)&&trial.meanOverlap>=incumbent.meanOverlap&&trial.sideOverlap>=incumbent.sideOverlap&&trial.topOverlap>=incumbent.topOverlap&&trial.cladding.every((v,i)=>v.samples===incumbent.cladding[i].samples&&v.cladSamples>=incumbent.cladding[i].cladSamples)&&photoPass(out,shaped,'shaped exterior')){
     comparisons.push(trial);selected=comparisons.length-1;out=shaped;
   }else if(!shaped.shapedSkin.groups.length)out=shaped;
   // Direct shaped panels are tried first. A second bounded pass may
   // create a complete, independently supported pair at an axle.
   const archBase=comparisons[selected],supported=skin.refineArchSupports(out,cues),archTrial={name:'supported mudguard refinement',...metrics(supported)};
   if(supported.supportedArches.groups.length&&protectsDecks(out,supported)&&archTrial.meanOverlap>=archBase.meanOverlap&&archTrial.sideOverlap>=archBase.sideOverlap&&archTrial.topOverlap>=archBase.topOverlap&&archTrial.cladding.every((v,i)=>v.samples===archBase.cladding[i].samples&&v.cladSamples>=archBase.cladding[i].cladSamples)&&photoPass(out,supported,'mudguards')){
     comparisons.push(archTrial);selected=comparisons.length-1;out=supported;
   }else if(!supported.supportedArches.groups.length)out=supported;
   const roofBase=comparisons[selected],widerRoof=out.widerRoof?null:skin.refineWiderRoof(out,cues),roofTrial=widerRoof?{name:'wider roof refinement',...metrics(widerRoof)}:null;
   if(widerRoof?.widerRoof.groups.length&&protectsDecks(out,widerRoof)&&roofTrial.meanOverlap>=roofBase.meanOverlap&&roofTrial.sideOverlap>=roofBase.sideOverlap&&roofTrial.topOverlap>=roofBase.topOverlap&&roofTrial.cladding.every((v,i)=>v.samples===roofBase.cladding[i].samples&&v.cladSamples>=roofBase.cladding[i].cladSamples)&&photoPass(out,widerRoof,'wider roof')){
     comparisons.push(roofTrial);selected=comparisons.length-1;out=widerRoof;
   }else if(widerRoof&&!widerRoof.widerRoof.groups.length)out=widerRoof;
   if(!out.widerDecks){
     const late=skin.refineWiderDecks(out,cues),t={name:'wider end-deck refinement',...metrics(late)};
     if(late.widerDecks.groups.length&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(late))&&t.meanOverlap>=comparisons[selected].meanOverlap&&t.sideOverlap>=comparisons[selected].sideOverlap&&t.topOverlap>=comparisons[selected].topOverlap&&t.cladding.every((v,i)=>v.samples===comparisons[selected].cladding[i].samples&&v.cladSamples>=comparisons[selected].cladding[i].cladSamples)&&photoPass(out,late,'wider decks')){
       comparisons.push(t);selected=comparisons.length-1;out=late;
     }else if(!late.widerDecks.groups.length)out=late;
   }
   // Use real left/right mould pairs only against an evidenced varying
   // width trace. The search retains the fully finished incumbent and
   // protects independent bonnet/boot/roof samples before photo details.
   if(typeof skin.refineTapered==='function'){
     const tapered=skin.refineTapered(out,cues),r=tapered.taperedContours;
     if(r.groups.length){
       const t={name:'handed tapered body contours',...metrics(tapered)},floor=comparisons[selected],roof=skin.reviewRoof(out),newRoof=skin.reviewRoof(tapered);
       if(t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(tapered))&&(!roof||!!newRoof&&sameTargets([roof],[newRoof]))&&photoPass(out,tapered,'tapered contours')){
         comparisons.push(t);selected=comparisons.length-1;out=tapered;
       }
     }else out=tapered;
   }
   // If the actual moulds need a new mount, keep the complete frame/
   // beam and panel pair only when the finished incumbent improves.
   if(typeof skin.refineSupportedContours==='function'){
     const supported=skin.refineSupportedContours(out,cues),r=supported.supportedContours;
     if(r.groups.length){
       const t={name:'generated curved contour supports',...metrics(supported)},floor=comparisons[selected],roof=skin.reviewRoof(out),newRoof=skin.reviewRoof(supported);
       if(t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(supported))&&sameTargets(skin.reviewContours(out),skin.reviewContours(supported))&&(!roof||!!newRoof&&sameTargets([roof],[newRoof]))&&photoPass(out,supported,'curved contour supports')){
         comparisons.push(t);selected=comparisons.length-1;out=supported;
       }
     }else out=supported;
   }
   // Rebuild around the early frame instead of treating the completed
   // body as immutable. Score the entire result against the strongest
   // finished incumbent on identical target grids; no early-only win.
   const contourSeed=prepareContourSeed(layout,skin,cues);
   if(contourSeed){
     const led=Upper.assemblePanelLed(contourSeed)||Panels.refine(Upper.assemble(contourSeed,{preferPanels:true,bodyFirst:true})),study={status:'withheld',seedParts:contourSeed.placements.length-layout.placements.length,seedGroups:contourSeed.supportedContours.groups.length,alternatives:[],physicalFitCertified:false};
     if(led){
       const candidates=[['contour-first body',led]],roof=skin.refineWiderRoof(led,cues);
       if(roof.widerRoof.groups.length)candidates.push(['contour-first body with early roof',roof]);
       const deck=skin.refineWiderDecks(candidates.at(-1)[1],cues);
       if(deck.widerDecks.groups.length)candidates.push(['contour-first body with early decks',deck]);
       const prior=out,floor=comparisons[selected],shoulders=skin.reviewContours(prior),decks=skin.reviewDecks(prior),oldRoof=skin.reviewRoof(prior);
       for(const [name,seed] of candidates){
         const completed=finishPanel(seed,skin,cues),t={name,...metrics(completed)},nextShoulders=skin.reviewContours(completed),nextDecks=skin.reviewDecks(completed),nextRoof=skin.reviewRoof(completed);
         const shoulderGain=shoulders.length>0&&sameTargets(shoulders,nextShoulders)&&nextShoulders.some((v,i)=>v.cladSamples>shoulders[i].cladSamples);
         const preserved=preservesSeed(contourSeed,completed);
         const accepted=preserved&&shoulderGain&&t.parts<=floor.parts+24&&t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(decks,nextDecks)&&(!oldRoof||!!nextRoof&&sameTargets([oldRoof],[nextRoof]))&&photoPass(prior,completed,name);
         study.alternatives.push({...t,shoulders:nextShoulders,decks:nextDecks,roof:nextRoof,seedPreserved:preserved,eligible:accepted});
         if(accepted&&(!study.selected||t.meanOverlap>comparisons[selected].meanOverlap||t.meanOverlap===comparisons[selected].meanOverlap&&t.parts<comparisons[selected].parts)){
           comparisons.push(t);selected=comparisons.length-1;out=completed;study.status='nominal-selected';study.selected=name;study.finishedComparison={before:shoulders,after:nextShoulders};
         }
       }
     }
     out.contourFirstStudy=study;
   }
   // The wheel surrounds are small, localized targets. A global
   // overlap score can miss them completely; require an independent
   // mirrored gain at the same axle without sacrificing any accepted
   // surface or original mate. Run only after the complete exterior.
   if(typeof skin.refineQuarters==='function'){
     const q=skin.refineQuarters(out,cues),r=q.quarterSkin;
     if(r.groups.length){
       const t={name:'localized wheel arch and quarter cladding',...metrics(q)},floor=comparisons[selected],roof=skin.reviewRoof(out),newRoof=skin.reviewRoof(q);
       if(t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(q))&&sameTargets(skin.reviewContours(out),skin.reviewContours(q))&&sameTargets(skin.reviewQuarters(out),skin.reviewQuarters(q))&&(!roof||!!newRoof&&sameTargets([roof],[newRoof]))&&photoPass(out,q,'wheel quarters')){
         comparisons.push(t);selected=comparisons.length-1;out=q;
       }
     }else out=q;
   }
   // Rectangular cladding can add area without joining the adjacent
   // body. Require a gain at the same wheel-to-door band on both sides
   // and visible near-depth seam contacts with the existing skin.
   if(typeof skin.refineTransitions==='function'){
     const q=skin.refineTransitions(out,cues),r=q.transitionSkin;
     if(r.groups.length){
       const t={name:'continuous wheel-to-door transitions',...metrics(q)},floor=comparisons[selected],roof=skin.reviewRoof(out),newRoof=skin.reviewRoof(q);
       if(t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(q))&&sameTargets(skin.reviewContours(out),skin.reviewContours(q))&&sameTargets(skin.reviewQuarters(out),skin.reviewQuarters(q))&&sameTargets(skin.reviewTransitions(out),skin.reviewTransitions(q))&&(!roof||!!newRoof&&sameTargets([roof],[newRoof]))&&photoPass(out,q,'wheel-to-door transition')){
         comparisons.push(t);selected=comparisons.length-1;out=q;
       }
     }else out=q;
   }
   const cabin=refineCabinProfile(out,skin,detailCues,options);
   if(cabin.bodyFirstCabin?.status==='nominal-selected'){
     if(photoPass(out,cabin,'cabin profile')){const t={name:'photo-guided cabin proportions and roof profile',...metrics(cabin)};comparisons.push(t);selected=comparisons.length-1;out=cabin;}
   }else out=cabin;
   const endEngine=fascia?.refineEndContours?fascia:getFascia();
   if(endEngine?.refineEndContours){
     const ends=endEngine.refineEndContours(out,skin,{protectBody:(a,b)=>protectExterior(a,b,skin)}),r=ends.endContours;
     if(r.groups.length){if(photoPass(out,ends,'lower end contour')){const t={name:'photo-guided lower front and rear contours',...metrics(ends)};comparisons.push(t);selected=comparisons.length-1;out=ends;}}
     else out=ends;
   }
   if(endEngine?.refineEndTransitions){
     const joined=endEngine.refineEndTransitions(out,skin,{protectBody:(a,b)=>protectExterior(a,b,skin)}),r=joined.endDeckTransitions;
     if(r.groups.length){if(photoPass(out,joined,'end/deck transition')){const t={name:'continuous bumper to bonnet and boot transitions',...metrics(joined)};comparisons.push(t);selected=comparisons.length-1;out=joined;}}
     else out=joined;
   }
   if(endEngine?.refineEndCentre){
     const filled=endEngine.refineEndCentre(out,skin,{protectBody:(a,b)=>protectExterior(a,b,skin)}),r=filled.endCentreSkin;
     if(r.groups.length){if(photoPass(out,filled,'centre end skin')){const t={name:'joined centre front and rear skin',...metrics(filled)};comparisons.push(t);selected=comparisons.length-1;out=filled;}}
     else out=filled;
   }
   let continuityStudy=null,continuity=null;
   if(options.regionalRepair===true&&Shell?.refineRegional){
     const incumbent=out,protectBody=(a,b)=>protectExterior(a,b,skin),paired=!!(evaluator?.rankAdditions&&evaluator.hardSourceViews),portfolio={status:'withheld',selected:null,attempts:[],physicalFitCertified:false,scope:'Run nominal and photo-ranked regional searches from identical starting assemblies. Preserve the completed photo-ranked design unless the nominal control improves source or nominal shape without losing any accepted region, exterior target or scoreable fixed reference. A control is available when the photo-ranked design cannot pass the original incumbent comparison. Duplicate placement inventories are completed only once.'};
     if(options.continuityRepair===true&&skin.continuityEvaluator)try{continuity=skin.continuityEvaluator(incumbent);portfolio.scope+=' A distinct continuity-ranked design competes only with more visible near-depth links and all existing nominal/source protections.';continuityStudy={scope:continuity.scope,initial:continuity.score(incumbent),runs:[],physicalFitCertified:false};}catch(e){continuity=null;continuityStudy={status:'withheld',reason:e.message,physicalFitCertified:false};}
     function alternatives(seed,maxPanels){
       const opts={protectBody,...(maxPanels===undefined?{}:{maxPanels})},guided=Shell.refineRegional(seed,{...opts,sourceEvaluator:evaluator});
       let lanes=[{mode:'nominal',concept:guided}];
       if(paired){const control=Shell.refineRegional(seed,opts),same=JSON.stringify(control.placements)===JSON.stringify(guided.placements);lanes=same?[{mode:'identical',concept:guided}]:[{mode:'photo-ranked',concept:guided},{mode:'nominal',concept:control}];}
       if(continuity){
         const joined=Shell.refineRegional(seed,{...opts,sourceEvaluator:evaluator,continuityEvaluator:continuity}),signature=JSON.stringify(joined.placements),same=lanes.find(q=>JSON.stringify(q.concept.placements)===signature);
         continuityStudy.runs.push({stage:maxPanels===undefined?'completed shell':'early '+maxPanels+'-panel rebuild',duplicateOf:same?.mode??null,parts:joined.regionalBodywork.addedParts,search:joined.regionalBodywork.continuitySearch});
         if(!same)lanes.push({mode:'continuity-ranked',concept:joined});
       }
       return lanes;
     }
     function continuityPass(a,b){if(!continuity)return null;try{return continuity.compare(a,b,{exact:false});}catch(e){return {eligible:false,netLinks:0,reason:e.message};}}
     // The alternate design may use different supplemental body panels,
     // but neither lane can trade an existing exterior region or reference
     // for an apparent mean gain. Preserve the photo-ranked design on a tie.
     function outranks(old,next,name){
       if(!old)return true;
       if(next.review.meanOverlapPercent<old.review.meanOverlapPercent||next.review.side.intersectionOverUnionPercent<old.review.side.intersectionOverUnionPercent||next.review.top.intersectionOverUnionPercent<old.review.top.intersectionOverUnionPercent||!Shape.preservesRegions(old.review.regions,next.review.regions)||!protectBody(old.concept,next.concept))return false;
       if(!photoPass(old.concept,next.concept,name+' against completed control'))return false;
       let photoGain=false;
       try{const before=evaluator?.score(old.concept),after=evaluator?.score(next.concept);photoGain=!!before?.views.some(v=>{const w=after?.views.find(x=>x.id===v.id);return !v.advisory&&v.overlapPixels!==null&&w&&w.overlapPixels!==null&&w.overlapPixels*(v.referencePixels+v.modelPixels-v.overlapPixels)>v.overlapPixels*(w.referencePixels+w.modelPixels-w.overlapPixels);});}catch(e){return false;}
       if(next.mode==='continuity-ranked'){const c=continuityPass(old.concept,next.concept);return !!c?.eligible&&c.netLinks>0;}
       return !!photoGain||next.review.meanOverlapPercent>old.review.meanOverlapPercent||next.concept.placements.length<old.concept.placements.length;
     }
     const old=Shape.regionalReview(incumbent),late=alternatives(out),repaired=late.find(q=>q.mode!=='nominal')?.concept||late[0].concept,r=repaired.regionalBodywork;
     let best=null;
     for(const {mode,concept} of late){
       const review=Shape.regionalReview(concept),joined=mode==='continuity-ranked'?continuityPass(incumbent,concept):null,eligible=concept.regionalBodywork.panels.length>0&&(mode!=='continuity-ranked'||joined?.eligible&&joined.netLinks>0)&&photoPass(incumbent,concept,'regional silhouette repair: '+mode),next={mode,concept,review};
       const selected=eligible&&(!paired&&!continuity||outranks(best,next,'late '+mode));
       portfolio.attempts.push({stage:'completed shell',mode,parts:concept.regionalBodywork.addedParts,overlap:review.meanOverlapPercent,eligible,selected,search:concept.regionalBodywork.sourceSearch??null,continuity:joined});
       if(selected)best=next;
     }
     if(best){out=best.concept;const t={name:'whole-car regional silhouette repair',...metrics(out)};comparisons.push(t);selected=comparisons.length-1;portfolio.status='nominal-selected';portfolio.selected={stage:'completed shell',mode:best.mode};}
     else{
       out=r.panels.length?{...incumbent,regionalBodywork:{...r,status:'withheld',panels:[],partIds:[],appearance:{},targets:[],addedParts:0,after:r.before,afterRegions:r.beforeRegions,reason:'Regional repair was withheld by fixed source-view comparison.'}}:repaired;
       if(regionalSeed){
         const study={status:'withheld',earlyParts:0,alternatives:[],physicalFitCertified:false,sourceSearches:[]};let best=null;const seen=new Set(),trials=[];
         for(const maxPanels of [2,6])for(const candidate of alternatives(regionalSeed,maxPanels)){
           const {mode,concept:early}=candidate,added=early.regionalBodywork.addedParts,signature=JSON.stringify(early.placements);
           if(early.regionalBodywork.sourceSearch)study.sourceSearches.push({maxPanels,mode,...early.regionalBodywork.sourceSearch});if(!added||seen.has(signature))continue;seen.add(signature);study.earlyParts=Math.max(study.earlyParts,added);
           trials.push({maxPanels,mode,early,added});
         }
         // Complete the photo-ranked lanes before any distinct nominal
         // alternatives so the latest completed photo design is the floor.
         const order=q=>q.mode==='continuity-ranked'?2:q.mode==='nominal'?1:0;trials.sort((a,b)=>order(a)-order(b));
         for(const {maxPanels,mode,early,added} of trials){
           const completed=finishPanel(early,skin,cues),next=Shape.regionalReview(completed),sameRegions=Shape.preservesRegions(old.regions,next.regions),sameExterior=protectExterior(incumbent,completed,skin),seedPreserved=preservesSeed(layout,completed);
           const joined=mode==='continuity-ranked'?continuityPass(incumbent,completed):null,accepted=(mode!=='continuity-ranked'||joined?.eligible&&joined.netLinks>0)&&sameRegions&&sameExterior&&seedPreserved&&next.meanOverlapPercent>old.meanOverlapPercent&&next.side.intersectionOverUnionPercent>=old.side.intersectionOverUnionPercent&&next.top.intersectionOverUnionPercent>=old.top.intersectionOverUnionPercent&&photoPass(incumbent,completed,'early regional body, '+maxPanels+' panels: '+mode);
           const entry={concept:completed,review:next,maxPanels,mode},better=accepted&&(!best||(mode!=='continuity-ranked'&&(!paired||mode===best.mode||mode!=='nominal'&&best.mode!=='nominal')?next.meanOverlapPercent>best.review.meanOverlapPercent||next.meanOverlapPercent===best.review.meanOverlapPercent&&completed.placements.length<best.concept.placements.length:outranks(best,entry,'early '+mode)));
           study.alternatives.push({mode,maxPanels,earlyParts:added,sourceSearch:early.regionalBodywork.sourceSearch??null,before:old.meanOverlapPercent,after:next.meanOverlapPercent,sameRegions,sameExterior,seedPreserved,eligible:accepted,selected:better});
           portfolio.attempts.push({stage:'early '+maxPanels+'-panel rebuild',mode,parts:added,overlap:next.meanOverlapPercent,eligible:accepted,selected:better,search:early.regionalBodywork.sourceSearch??null,continuity:joined});
           if(better)best=entry;
         }
         if(best){const {concept:completed,review:next,maxPanels,mode}=best;study.status='nominal-selected';study.selectedPanelBudget=maxPanels;study.selectedMode=mode;const rr=completed.regionalBodywork;rr.constructionOrder='before shell gap filling';rr.before=old.meanOverlapPercent;rr.after=next.meanOverlapPercent;rr.beforeRegions=old.regions;rr.afterRegions=next.regions;out=completed;comparisons.push({name:'early regional body co-design',...metrics(completed)});selected=comparisons.length-1;portfolio.status='nominal-selected';portfolio.selected={stage:'early '+maxPanels+'-panel rebuild',mode};}
         out.regionalBodywork.earlyTrial=study;
       }
     }
     if(paired||continuity)out.regionalBodywork.portfolio=portfolio;
     if(continuity){continuityStudy.status=portfolio.selected?.mode==='continuity-ranked'?'nominal-selected':'control-retained';continuityStudy.selected=portfolio.selected;continuityStudy.beforeFascia=continuity.score(out);}
   }
   if(options.endProfiles?.front&&options.endProfiles?.rear&&typeof skin.refineCrossSections==='function'){
     const q=skin.refineCrossSections(out,cues,{endProfiles:options.endProfiles,roofReview:getRoof()?.roofReview,continuityGuard:continuity,sourceEvaluator:evaluator,candidateGuard:(a,b)=>protectExterior(a,b,skin)&&(!earlyCurveFloor||earlyCurveEvaluator.compare(earlyCurveFloor,b).eligible&&earlyCurveEvaluator.compare(a,b).eligible)&&(!continuity||continuity.compare(a,b,{exact:false}).eligible)}),r=q.crossSectionSkin,name='paired-end curved envelope refinement',t={name,...metrics(q)},floor=comparisons[selected];
     let joined=true;if(continuity&&r.groups.length)try{joined=continuity.compare(out,q,{exact:false}).eligible;}catch(e){joined=false;}
     const accepted=r.groups.length&&joined&&t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&protectExterior(out,q,skin)&&preservesSeed(out,q)&&photoPass(out,q,name);
     if(accepted){comparisons.push(t);selected=comparisons.length-1;out=q;}
     else if(!r.groups.length)out=q;
     else out.crossSectionSkin={...r,status:'withheld',attemptedGroups:r.groups.length,groups:[],appearance:{},partIds:[],addedParts:0,after:r.before,reason:'Curved-envelope candidate did not preserve every completed exterior, source or continuity target.'};
   }
   // A later non-additive correction is allowed only on mirrored painted
   // plate leaves: same IDs, original exact roots and no new occupied volume.
   if(out.crossSectionSkin?.plan&&typeof skin.refineCurvedLeaves==='function'){
     const q=skin.refineCurvedLeaves(out,out.crossSectionSkin.plan,{protectBody:(a,b)=>protectExterior(a,b,skin),sourceEvaluator:evaluator}),r=q.curvedLeafRepair,name='targeted curved-body leaf resizing',t={name,...metrics(q)},floor=comparisons[selected];
     const accepted=r.groups.length&&t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&protectExterior(out,q,skin)&&photoPass(out,q,name);
     if(accepted){comparisons.push(t);selected=comparisons.length-1;out=q;}
     else if(!r.groups.length)out=q;
     else out.curvedLeafRepair={...r,status:'withheld',attemptedGroups:r.groups.length,groups:[],after:r.before,reason:'Resized leaf candidate did not preserve every completed exterior or source target.'};
   }
   if(options.archArcRepair===true&&typeof skin.refineArchArcs==='function'){
     const q=skin.refineArchArcs(out,cues,{roofReview:getRoof()?.roofReview}),r=q.archArcSkin,name='radial wheel-arch contour refinement',t={name,...metrics(q)},floor=comparisons[selected];
     let joined=true;if(continuity&&r.groups.length)try{joined=continuity.compare(out,q,{exact:false}).eligible;}catch(e){joined=false;}
     const accepted=r.groups.length&&joined&&t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&protectExterior(out,q,skin)&&preservesSeed(out,q)&&photoPass(out,q,name);
     if(accepted){comparisons.push(t);selected=comparisons.length-1;out=q;}
     else if(!r.groups.length)out=q;
     else out.archArcSkin={...r,status:'withheld',attemptedGroups:r.groups.length,groups:[],appearance:{},partIds:[],addedParts:0,after:r.before,arcAfter:r.arcBefore,reason:'Radial arch candidate did not preserve the completed exterior, source or continuity targets.'};
   }
   if(fascia&&detailCues?.features?.some(f=>fasciaRoles.has(f.role))){
     const detailed=refineBodyFascia(out,skin,detailCues,fascia),name='body-first with protected photo fascia',t={name,...metrics(detailed)};
     if(photoPass(out,detailed,'photo fascia')){if(detailed.fascia?.groups.length){comparisons.push(t);selected=comparisons.length-1;}out=detailed;}
   }
   if(earlyCurveStudy){earlyCurveStudy.final=earlyCurveEvaluator.score(out);out.earlyCurveStudy=earlyCurveStudy;}
   if(continuityStudy){if(continuity)try{continuityStudy.final=continuity.score(out);}catch(e){continuityStudy.reason=e.message;}out.continuityStudy=continuityStudy;}
   if(photoStudy){try{photoStudy.initial=evaluator.score(legacy);photoStudy.final=evaluator.score(out);}catch(e){photoStudy.reason=e.message;}out.sourceViewStudy=photoStudy;}
   if(out.regionalBodywork){const final=Shape.regionalReview(out);out.regionalBodywork.finalRegions=final.regions;out.regionalBodywork.finalOverlap=final.meanOverlapPercent;}
   out.bodyFirstStudy={schema:'technic-body-first-study-v1',selected:comparisons[selected].name,baseline,previous,after:comparisons[selected],comparisons,selectionRule:'The beltline trials retain the standard incumbent unless mean overlap improves, overhead and all clad counts are maintained, and side overlap is maintained or drops at most 2.5 points with at least five extra cladding points on both flanks. The panel-led trial must then improve that selected finished exterior without reducing either projection or any cladding count. An early curved-envelope shell candidate must improve fixed paired-end near-surface or excess samples, preserve the entire complete regional and projected design, exact seed mates and source views; every added panel and cladding module is individually screened against fixed curvature targets. Shaped mudguards, generated support modules or curved deck panels are retained only if they add visible cladding without reducing any accepted projection or cladding count. An early wider-roof alternative must beat the finished incumbent in overall overlap with no projection, body or roof cladding regression. Late roof extensions require a separate improvement on the same estimated roof band, without regressions elsewhere. Early bonnet and boot extensions compete against the completed incumbent on fixed independent near-height deck targets and roof scores; they must build more near-height deck skin before gap filling, improve the finished overall overlap, and preserve both finished decks, roof, projections and other cladding targets. Finishing may yield identical deck coverage. Later additions preserve those accepted deck counts. Handed curved panels may extend only into a matching varying width trace while preserving the completed body, both independent deck targets and roof. Generated contour mounts compete as complete independent pinned support plus curved-panel assemblies, preserving every original connection and shoulder target. A contour-first rebuild reserves one complete pinned pair directly on the mounted chassis before constructing side and upper bodywork; it competes against the best completed body only with increased shoulder cladding, unchanged or better fixed side, top, near-height deck and roof samples, a maximum 24 extra parts, and all original chassis and reserved contour joints intact. Localized wheel-quarter refinement requires mirrored improvement at the same axle, preserving independent front/rear quarter targets, every original joint and all established body, roof, deck and shoulder targets. The inboard wheel-to-door refinement requires new adjacent visible skin on both sides of the same axle with a maximum half-stud nominal depth step and non-regressing continuity, body, roof, deck, shoulder and quarter targets. The cabin-proportion stage compares seven fixed roof and upper pillar targets using selected end-silhouette widths or a rail-span proxy; accepted actual connected rails, stepped slopes, roof courses and curved moulds preserve all previously built parts, mates and exterior surface scores. The lower-end contour stage uses independent centre and mirrored corner samples derived from the side and overhead silhouette traces; actual handed moulds require two distinct pinned seats per side and gains on both outer corners without losing any accepted exterior target. If necessary, a transverse liftarm is generated with two original pinned roots and four different panel attachment bores; the complete assembly competes on the same end targets only if no direct candidate passes. End-to-deck transitions require actual mirrored upper-surface contacts on the same visible body pieces plus old/new vertical seam gains on both corners, with a maximum three-quarter-stud nominal depth step and no loss of existing lower end or other exterior targets. Centred end skin requires a visible horizontal near-depth seam to existing body skin on each side, a separate centre gain, and two symmetric fully seated pins without losing any accepted body target. When a direct centre panel cannot pass, an atomic generated carrier must seat two mirrored root pins and two additional panel pins on disjoint bores; no unskinned support is admitted. If a continuous beam is obstructed, two mirrored short carriers may instead seat two original pins each and one panel pin each, preserving the central obstruction and all previous exterior evidence. Corroborated paired end-width curves may add real supported shoulder pieces only when their fixed near-depth and excess samples improve without weakening the completed model. If direct panels cannot pass, complete generated pinned arch arms or handed contour mounts may supply missing attachment points; when direct and generated moulds fail, fine plates on exact half-pin or stud mounts can compete with the same curve and continuity protections and inherited three-layer limit. Every original near-depth ray and non-protruding sample is protected, including during later arch and fascia changes. A non-additive leaf resizing pass may substitute a smaller mirrored painted plate pair only when it occupies a subset of the old cells, preserves the entire original stud-mate graph and visible continuity, and reduces confirmed paired-end protrusion without weakening any fixed region, source or exterior score. A late radial wheel-arch search independently protects every previously visible sector, and requires closer or newly visible target-depth body skin around the same axle on both flanks, retaining all prior silhouette, connection and exterior evidence. Explicit front/rear photo cues may add visible fascia details only with exact original joints and non-regressing shape, broad skin, roof, deck and individual feature scores.',physicalFitCertified:false,scope:'Nominal static exterior prototype. Compares finished supported bodywork against the same target and chassis. No verified moving functions, exact mould clearance or physical fit.'};return out;
 }
 return Object.freeze({assemble,prepare,finish,assembleBodyFirst,refineBodyFascia,prepareContourSeed,preservesSeed,refineCabinProfile,cabinProfileReview,protectExterior,protectExteriorSkin});
});

