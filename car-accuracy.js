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
 // Compare finished static bodywork, not incomplete chassis scores. This
 // opt-in route deliberately reserves detailed mechanical work for another pass.
 function assembleBodyFirst(layout,skin,cues={features:[]}){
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
   // A full panel-led alternative must improve on the actual v2.42
   // incumbent, not merely beat the older, weaker starting candidate.
   const panelLed=Upper.assemblePanelLed(layout);
   if(panelLed){
     const face=Ends.refine(panelLed,{maxParts:360});
     let exterior=skin.refine(Shell.refine(face,{maxPanels:18}),cues);
     exterior=skin.refineRelays(exterior,cues);
     exterior=skin.refineExtensions(exterior,cues);
     exterior=skin.refineHalfPins(exterior,cues);
     const name='panel-led outer body',m={name,...metrics(exterior)};
     comparisons.push(m);designs.push([name,exterior]);
     if(eligible(m)&&m.meanOverlap>previous.meanOverlap&&m.sideOverlap>=previous.sideOverlap&&m.topOverlap>=previous.topOverlap&&m.cladding.every((v,i)=>v.samples===previous.cladding[i].samples&&v.cladSamples>=previous.cladding[i].cladSamples))selected=designs.length-1;
   }
   // Apply shaped moulds only after the strongest finished static exterior
   // has been selected. The separate stage cannot remove or displace it.
   const incumbent=comparisons[selected],shaped=skin.refineShaped(designs[selected][1],cues);
   const trial={name:'shaped exterior refinement',...metrics(shaped)};
   let out=designs[selected][1];
   if(shaped.shapedSkin.groups.length&&trial.meanOverlap>=incumbent.meanOverlap&&trial.sideOverlap>=incumbent.sideOverlap&&trial.topOverlap>=incumbent.topOverlap&&trial.cladding.every((v,i)=>v.samples===incumbent.cladding[i].samples&&v.cladSamples>=incumbent.cladding[i].cladSamples)){
     comparisons.push(trial);selected=comparisons.length-1;out=shaped;
   }else if(!shaped.shapedSkin.groups.length)out=shaped;
   out.bodyFirstStudy={schema:'technic-body-first-study-v1',selected:comparisons[selected].name,baseline,previous,after:comparisons[selected],comparisons,selectionRule:'The beltline trials retain the standard incumbent unless mean overlap improves, overhead and all clad counts are maintained, and side overlap is maintained or drops at most 2.5 points with at least five extra cladding points on both flanks. The panel-led trial must then improve that selected finished exterior without reducing either projection or any cladding count. Shaped mudguards or curved deck panels are retained only if they add visible cladding without reducing any accepted projection or cladding count.',physicalFitCertified:false,scope:'Nominal static exterior prototype. Compares finished supported bodywork against the same target and chassis. No verified moving functions, exact mould clearance or physical fit.'};return out;
 }
 return Object.freeze({assemble,prepare,finish,assembleBodyFirst});
});

