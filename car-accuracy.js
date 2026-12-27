/* Compare bounded, connected body designs against the whole silhouette.
 * Preserve the prior candidate as a floor, never infer physical validity. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-scale-upper'):root.TechnicCarUpper,local?require('./car-panel-bodywork'):root.TechnicCarPanels,local?require('./car-end-bodywork'):root.TechnicCarEnds,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-shell-bodywork'):root.TechnicCarShell);if(local)module.exports=api;else root.TechnicCarAccuracy=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Upper,Panels,Ends,Shape,Shell){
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
 const fixedSkin=(a,b)=>a.length===b.length&&a.every((e,i)=>e.view===b[i].view&&e.samples===b[i].samples&&b[i].cladSamples>=e.cladSamples&&b[i].nearSamples>=e.nearSamples);
 // Reuse the visibility-aware fascia search, but audit every accepted
 // candidate (including paint-only changes) against the current exterior.
 // Keep original placements and mates; a cue cannot buy detail by
 // sacrificing the already accepted body silhouette or roof/deck skin.
 function refineBodyFascia(layout,skin,cues,fascia,options={}){
   if(!fascia||typeof fascia.refine!=='function')return layout;
   const actual={...cues,features:(cues?.features||[]).filter(f=>fasciaRoles.has(f.role))};
   const protectBody=(a,b)=>{
     if(!fixedSkin(skin.review(a),skin.review(b))||!fixedSkin(skin.reviewDecks(a),skin.reviewDecks(b))||(a.taperedContours?.groups.length||a.supportedContours?.groups.length)&&typeof skin.reviewContours==='function'&&!fixedSkin(skin.reviewContours(a),skin.reviewContours(b)))return false;
     const x=skin.reviewRoof(a),y=skin.reviewRoof(b);return !x||!!y&&fixedSkin([x],[y]);
   };
   const out=fascia.refine(layout,actual,{...options,protectBody});
   out.featureCues=actual;out.fascia.bodyFirstProtected=true;
   out.fascia.scope+=' Body-first mode retains every original placement and mate, and protects each accepted side, deck and roof sample count and visible detail target.';
   return out;
 }

 // Compare finished static bodywork, not incomplete chassis scores. This
 // opt-in route deliberately reserves detailed mechanical work for another pass.
 function assembleBodyFirst(layout,skin,cues={features:[]},fascia=null){
   // Establish the unpainted body independently of new unbuilt cues.
   const detailCues=cues;if(fascia)cues={features:[]};
   const prepared=prepare(layout),legacy=skin.refine(finish(prepared),cues);
   const wide=Ends.refine(Panels.refine(Upper.assemble(layout,{preferPanels:true,bodyFirst:true})));
   const entry={name:'body-first beltline refinement',concept:wide,metrics:Shape.review(wide)},candidates=[...prepared.candidates,entry];
   const shell=finish({...prepared,candidates,best:entry});
   const designs=[['standard panel exterior',legacy],['wider beltline exterior',skin.refine(shell,cues)],['wider beltline and supported flank panels',skin.refine(skin.refineFlanks(shell,cues),cues)]];
   const metrics=c=>{const a=Shape.review(c);return {parts:c.placements.length,meanOverlap:a.meanOverlapPercent,sideOverlap:a.side.intersectionOverUnionPercent,topOverlap:a.top.intersectionOverUnionPercent,cladding:skin.review(c,cues)};};
   const comparisons=designs.map(([name,c])=>({name,...metrics(c)})),baseline=comparisons[0];
   // Permit a small side-silhouette tradeoff only in exchange for visibly
   // more cladding on *both* flanks and a better overall projection score.
   const eligible=m=>m.meanOverlap>baseline.meanOverlap&&m.sideOverlap>=baseline.sideOverlap-2.5&&m.topOverlap>=baseline.topOverlap&&m.cladding.every((v,i)=>v.samples===baseline.cladding[i].samples&&v.cladSamples>=baseline.cladding[i].cladSamples)&&
     (m.sideOverlap>=baseline.sideOverlap||m.cladding.slice(0,2).every((v,i)=>v.cladPercent>=baseline.cladding[i].cladPercent+5));
   const gain=m=>m.cladding.reduce((n,v,i)=>n+v.cladSamples-baseline.cladding[i].cladSamples,0);
   let selected=0;
   for(let i=1;i<comparisons.length;i++)if(eligible(comparisons[i])&&(comparisons[i].meanOverlap>comparisons[selected].meanOverlap||(comparisons[i].meanOverlap===comparisons[selected].meanOverlap&&gain(comparisons[i])>gain(comparisons[selected]))))selected=i;
   const previous=comparisons[selected];
   const sameTargets=(a,b)=>a.length===b.length&&a.every((e,i)=>e.view===b[i].view&&e.samples===b[i].samples&&b[i].cladSamples>=e.cladSamples&&b[i].nearSamples>=e.nearSamples);
   const protectsDecks=(a,b)=>!a.widerDecks?.groups.length||sameTargets(skin.reviewDecks(a),skin.reviewDecks(b));
   // A full panel-led alternative must improve on the actual v2.42
   // incumbent, not merely beat the older, weaker starting candidate.
   const panelLed=Upper.assemblePanelLed(layout);
   if(panelLed){
     const finishPanel=seed=>{
       const face=Ends.refine(seed,{maxParts:360});
       let c=skin.refine(Shell.refine(face,{maxPanels:18}),cues);
       c=skin.refineRelays(c,cues);c=skin.refineExtensions(c,cues);return skin.refineHalfPins(c,cues);
     };
     const exterior=finishPanel(panelLed),name='panel-led outer body',m={name,...metrics(exterior)};
     comparisons.push(m);designs.push([name,exterior]);
     if(eligible(m)&&m.meanOverlap>previous.meanOverlap&&m.sideOverlap>=previous.sideOverlap&&m.topOverlap>=previous.topOverlap&&m.cladding.every((v,i)=>v.samples===previous.cladding[i].samples&&v.cladSamples>=previous.cladding[i].cladSamples))selected=designs.length-1;
     // Trial the wider roof BEFORE gap filling to allow later body panels
     // to use a different, fully connected layout. Compare both FINISHED
     // candidates on identical silhouette, body and roof targets.
     const early=skin.refineWiderRoof(panelLed,cues);let deckSeed=panelLed;
     if(early.widerRoof.groups.length){
       const wider=finishPanel(early),n='panel-led body with early wider roof',t={name:n,...metrics(wider)},floor=comparisons[selected],priorRoof=skin.reviewRoof(designs[selected][1]),afterRoof=skin.reviewRoof(wider);
       const sameRoof=priorRoof&&afterRoof&&priorRoof.samples===afterRoof.samples&&afterRoof.cladSamples>=priorRoof.cladSamples&&afterRoof.nearSamples>=priorRoof.nearSamples;
       comparisons.push(t);designs.push([n,wider]);
       if(eligible(t)&&sameRoof&&t.meanOverlap>floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&t.cladding.every((v,i)=>v.samples===floor.cladding[i].samples&&v.cladSamples>=floor.cladding[i].cladSamples)){
         selected=designs.length-1;deckSeed=early;wider.widerRoof.constructionOrder='before exterior gap filling';wider.widerRoof.finishedComparison={before:priorRoof,after:afterRoof};
       }
     }
     // End decks need their own near-height targets: a higher bonnet
     // score must never hide a lower boot score, or vice versa. Trial
     // them on the selected early seed then finish the entire body again.
     const earlyDeck=skin.refineWiderDecks(deckSeed,cues);
     if(earlyDeck.widerDecks.groups.length){
       const completed=finishPanel(earlyDeck),n='panel-led body with early wider end decks',t={name:n,...metrics(completed)},floor=comparisons[selected],prior=designs[selected][1],
         before=skin.reviewDecks(prior),after=skin.reviewDecks(completed),priorRoof=skin.reviewRoof(prior),afterRoof=skin.reviewRoof(completed);
       const rolesPreserved=before.length===2&&sameTargets(before,after),earlyBefore=earlyDeck.widerDecks.before.filter(v=>['bonnet','boot'].includes(v.view)),earlyAfter=earlyDeck.widerDecks.after.filter(v=>['bonnet','boot'].includes(v.view)),earlyGain=earlyBefore.length===2&&sameTargets(earlyBefore,earlyAfter)&&earlyAfter.some((v,i)=>v.cladSamples>earlyBefore[i].cladSamples),sameRoof=!priorRoof||!!afterRoof&&sameTargets([priorRoof],[afterRoof]);
       comparisons.push(t);designs.push([n,completed]);
       if(eligible(t)&&rolesPreserved&&earlyGain&&sameRoof&&t.meanOverlap>floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&t.cladding.every((v,i)=>v.samples===floor.cladding[i].samples&&v.cladSamples>=floor.cladding[i].cladSamples)){
         selected=designs.length-1;completed.widerDecks.constructionOrder='before exterior gap filling';completed.widerDecks.finishedComparison={before,after};
         if(completed.widerRoof&&prior.widerRoof?.finishedComparison){completed.widerRoof.constructionOrder=prior.widerRoof.constructionOrder;completed.widerRoof.finishedComparison={before:prior.widerRoof.finishedComparison.before,after:afterRoof};}
       }
     }
   }
   // Apply shaped moulds only after the strongest finished static exterior
   // has been selected. The separate stage cannot remove or displace it.
   const incumbent=comparisons[selected],shaped=skin.refineShaped(designs[selected][1],cues);
   const trial={name:'shaped exterior refinement',...metrics(shaped)};
   let out=designs[selected][1];
   if(shaped.shapedSkin.groups.length&&protectsDecks(out,shaped)&&trial.meanOverlap>=incumbent.meanOverlap&&trial.sideOverlap>=incumbent.sideOverlap&&trial.topOverlap>=incumbent.topOverlap&&trial.cladding.every((v,i)=>v.samples===incumbent.cladding[i].samples&&v.cladSamples>=incumbent.cladding[i].cladSamples)){
     comparisons.push(trial);selected=comparisons.length-1;out=shaped;
   }else if(!shaped.shapedSkin.groups.length)out=shaped;
   // Direct shaped panels are tried first. A second bounded pass may
   // create a complete, independently supported pair at an axle.
   const archBase=comparisons[selected],supported=skin.refineArchSupports(out,cues),archTrial={name:'supported mudguard refinement',...metrics(supported)};
   if(supported.supportedArches.groups.length&&protectsDecks(out,supported)&&archTrial.meanOverlap>=archBase.meanOverlap&&archTrial.sideOverlap>=archBase.sideOverlap&&archTrial.topOverlap>=archBase.topOverlap&&archTrial.cladding.every((v,i)=>v.samples===archBase.cladding[i].samples&&v.cladSamples>=archBase.cladding[i].cladSamples)){
     comparisons.push(archTrial);selected=comparisons.length-1;out=supported;
   }else if(!supported.supportedArches.groups.length)out=supported;
   const roofBase=comparisons[selected],widerRoof=out.widerRoof?null:skin.refineWiderRoof(out,cues),roofTrial=widerRoof?{name:'wider roof refinement',...metrics(widerRoof)}:null;
   if(widerRoof?.widerRoof.groups.length&&protectsDecks(out,widerRoof)&&roofTrial.meanOverlap>=roofBase.meanOverlap&&roofTrial.sideOverlap>=roofBase.sideOverlap&&roofTrial.topOverlap>=roofBase.topOverlap&&roofTrial.cladding.every((v,i)=>v.samples===roofBase.cladding[i].samples&&v.cladSamples>=roofBase.cladding[i].cladSamples)){
     comparisons.push(roofTrial);selected=comparisons.length-1;out=widerRoof;
   }else if(widerRoof&&!widerRoof.widerRoof.groups.length)out=widerRoof;
   if(!out.widerDecks){
     const late=skin.refineWiderDecks(out,cues),t={name:'wider end-deck refinement',...metrics(late)};
     if(late.widerDecks.groups.length&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(late))&&t.meanOverlap>=comparisons[selected].meanOverlap&&t.sideOverlap>=comparisons[selected].sideOverlap&&t.topOverlap>=comparisons[selected].topOverlap&&t.cladding.every((v,i)=>v.samples===comparisons[selected].cladding[i].samples&&v.cladSamples>=comparisons[selected].cladding[i].cladSamples)){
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
       if(t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(tapered))&&(!roof||!!newRoof&&sameTargets([roof],[newRoof]))){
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
       if(t.meanOverlap>=floor.meanOverlap&&t.sideOverlap>=floor.sideOverlap&&t.topOverlap>=floor.topOverlap&&sameTargets(floor.cladding,t.cladding)&&sameTargets(skin.reviewDecks(out),skin.reviewDecks(supported))&&sameTargets(skin.reviewContours(out),skin.reviewContours(supported))&&(!roof||!!newRoof&&sameTargets([roof],[newRoof]))){
         comparisons.push(t);selected=comparisons.length-1;out=supported;
       }
     }else out=supported;
   }
   if(fascia&&detailCues?.features?.some(f=>fasciaRoles.has(f.role))){
     const detailed=refineBodyFascia(out,skin,detailCues,fascia),name='body-first with protected photo fascia',t={name,...metrics(detailed)};
     if(detailed.fascia?.groups.length){comparisons.push(t);selected=comparisons.length-1;}
     out=detailed;
   }
   out.bodyFirstStudy={schema:'technic-body-first-study-v1',selected:comparisons[selected].name,baseline,previous,after:comparisons[selected],comparisons,selectionRule:'The beltline trials retain the standard incumbent unless mean overlap improves, overhead and all clad counts are maintained, and side overlap is maintained or drops at most 2.5 points with at least five extra cladding points on both flanks. The panel-led trial must then improve that selected finished exterior without reducing either projection or any cladding count. Shaped mudguards, generated support modules or curved deck panels are retained only if they add visible cladding without reducing any accepted projection or cladding count. An early wider-roof alternative must beat the finished incumbent in overall overlap with no projection, body or roof cladding regression. Late roof extensions require a separate improvement on the same estimated roof band, without regressions elsewhere. Early bonnet and boot extensions compete against the completed incumbent on fixed independent near-height deck targets and roof scores; they must build more near-height deck skin before gap filling, improve the finished overall overlap, and preserve both finished decks, roof, projections and other cladding targets. Finishing may yield identical deck coverage. Later additions preserve those accepted deck counts. Handed curved panels may extend only into a matching varying width trace while preserving the completed body, both independent deck targets and roof. Generated contour mounts compete as complete independent pinned support plus curved-panel assemblies, preserving every original connection and shoulder target. Explicit front/rear photo cues may add visible fascia details only with exact original joints and non-regressing shape, broad skin, roof, deck and individual feature scores.',physicalFitCertified:false,scope:'Nominal static exterior prototype. Compares finished supported bodywork against the same target and chassis. No verified moving functions, exact mould clearance or physical fit.'};return out;
 }
 return Object.freeze({assemble,prepare,finish,assembleBodyFirst,refineBodyFascia});
});

