/* v0.49: diagnose adjacent same-shaft CAD axial stops and compare the
 * existing finite spacer-layout family. No physical tolerance/force model. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,
   local?require('./axial-retention'):root.TechnicAxialRetention,
   local?require('./axial-range-core'):root.TechnicAxialRange,
   local?require('./two-stage-gearbox'):root.TechnicTwoStageGearboxes,
   local?require('./cad-axial-envelope'):root.TechnicCadAxialEnvelope);
 if(local)module.exports=api;else root.TechnicCadSpacerStudy=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,R,Range,S,Cad){
 'use strict';
 const schema='technic-cad-spacer-contact-study-v1',EPS=1e-6,round=x=>{const n=Math.round(x*1e6)/1e6;return Object.is(n,-0)?0:n;},
   reserves=[.025,.05,.1],clearances=[.05,.1,.15,.2],
   thresholds={maxAxialPlayStuds:.2,minFaceOverlapStuds:.5},
   fail=x=>{throw Error(x);},key=Range.key;
 const scope='Adjacent keyed gear-to-half-bush outer axial extents and the existing finite nominal spacer family. All other CAD/nominal warnings remain independent. A geometric travel stop can be a possible contact without a solid-overlap warning.';
 function bounds(p,m){
   return p.axis[2]===1?[p.position[2]+m.axialMin,p.position[2]+m.axialMax]:
     [p.position[2]-m.axialMax,p.position[2]-m.axialMin];
 }
 function flankReview(raw,cad){
   const parts=raw.map(C.place),byId=new Map(parts.map(p=>[p.id,p])),
     models=new Map(cad.models.map(m=>[m.id,m])),pairs=new Map(cad.pairs.map(p=>[key(...p.placementIds),p])),
     keyed=C.validateAssembly(raw).mates.filter(m=>m.type==='keyed'),gears=[];
   for(const g of parts.filter(p=>p.def.kind==='gear')){
     const coordinate=cad.coordinates.find(c=>c.kind==='gear-relative'&&c.id===g.id),
       shaft=keyed.find(x=>x.host===g.id)?.shaft;
     if(!coordinate||!shaft||coordinate.shaftId!==shaft)fail('Unsupported gear-to-shaft mapping.');
     const spacers=keyed.filter(m=>m.shaft===shaft).map(m=>byId.get(m.host))
       .filter(p=>p.def.kind==='bush'&&p.part==='4265c'&&p.id.includes('-spacer-'));
     const low=spacers.filter(p=>p.position[2]<g.position[2]).sort((a,b)=>b.position[2]-a.position[2])[0],
       high=spacers.filter(p=>p.position[2]>g.position[2]).sort((a,b)=>a.position[2]-b.position[2])[0];
     if(!low||!high||!models.has(g.part)||!models.has(low.part)||!models.has(high.part))fail('Incomplete adjacent half-bush or gear reference.');
     const [gl,gh]=bounds(g,models.get(g.part)),sides=[];
     for(const [spacer,side] of [[low,'negative'],[high,'positive']]){
       const [sl,sh]=bounds(spacer,models.get(spacer.part)),
         pair=pairs.get(key(g.id,spacer.id));
       if(!pair)fail('Missing corresponding CAD envelope pair.');
       const nominal=side==='negative'?gl-sh:sl-gh,
         minimum=nominal+(side==='negative'?coordinate.min:-coordinate.max),
         maximum=nominal+(side==='negative'?coordinate.max:-coordinate.min),
         limit=side==='negative'?coordinate.min:coordinate.max,
         witness=pair.witnessOffsets?.[g.id],
         endpoint=pair.status==='possible-envelope-contact'&&Math.abs(minimum)<=EPS&&Number.isFinite(witness)&&Math.abs(witness-limit)<=EPS;
       const result=endpoint?'possible-travel-stop-contact':pair.status==='possible-envelope-overlap'?'possible-envelope-overlap':
         minimum>EPS?'positive-outer-extent-gap':minimum<-EPS?'outer-extent-overlap-review':'zero-extent-gap-review';
       sides.push({side,gearId:g.id,spacerId:spacer.id,shaftId:shaft,partIds:[g.part,spacer.part],
         centeredCadGapStuds:round(nominal),fullTravelMinGapStuds:round(minimum),fullTravelMaxGapStuds:round(maximum),
         nominalStopOffsetStuds:round(limit),cadPairStatus:pair.status,status:result,witnessOffsets:pair.witnessOffsets??null});
     }
     gears.push({gearId:g.id,partId:g.part,shaftId:shaft,travelStuds:[coordinate.min,coordinate.max],flanks:sides});
   }
   if(gears.length!==4)fail('Requires the original four working gears.');
   const flanks=gears.flatMap(g=>g.flanks),endpoints=flanks.filter(f=>f.status==='possible-travel-stop-contact'),
     endpointKeys=new Set(endpoints.map(f=>key(f.gearId,f.spacerId))),
     otherInteractions=cad.pairs.filter(p=>p.status.startsWith('possible')&&!endpointKeys.has(key(...p.placementIds))).map(p=>({
       placementIds:p.placementIds,status:p.status,witnessOffsets:p.witnessOffsets??null}));
   return {gears,flanks,endpoints,otherInteractions,minimumFullTravelOuterGapStuds:Math.min(...flanks.map(f=>f.fullTravelMinGapStuds))};
 }
 function windows(raw,cad,flanks,margin){
   // Restrict just gear-relative coordinates; shaft motion stays
   // unchanged. This is a mathematical interior window, NOT a new stop.
   const gears=flanks.gears.map(g=>{
     const [a,b]=g.travelStuds,[lo,hi]=g.flanks,
       min=Math.max(a,margin-lo.centeredCadGapStuds),max=Math.min(b,hi.centeredCadGapStuds-margin),
       feasible=min<=max+EPS,available=feasible?Math.max(0,max-min):0;
     return {gearId:g.gearId,fullTravelStuds:round(b-a),interiorRangeStuds:feasible?[round(min),round(Math.max(min,max))]:null,
       retainedTravelStuds:round(available),retainedTravelFraction:b>a?round(available/(b-a)):null,
       positiveWidth:available>EPS,
       // If the original independent travel interval must be retained
       // while the reserve is maintained, each shortfall needs an
       // independent travel constraint or extra static geometry gap.
       reserveShortfallNegativeStuds:round(Math.max(0,margin-lo.fullTravelMinGapStuds)),
       reserveShortfallPositiveStuds:round(Math.max(0,margin-hi.fullTravelMinGapStuds))};
   });
   const feasible=gears.every(g=>g.interiorRangeStuds!==null);
   let face=null;
   if(feasible){
     const coords=cad.coordinates.map(c=>{
       const g=gears.find(g=>g.gearId===c.id);
       return g?{...c,min:g.interiorRangeStuds[0],max:g.interiorRangeStuds[1]}:c;
     }),parts=new Map(raw.map(p=>[p.id,C.place(p)]));
     face=round(Math.min(...C.validateAssembly(raw).mates.filter(m=>m.type==='gear-pitch').map(m=>{
       const a=parts.get(m.shaft),b=parts.get(m.host),
         rel=Cad.relative(Range.components(a.id,coords),Range.components(b.id,coords),coords),
         A=a.cells[0].box,B=b.cells[0].box;
       return Math.max(0,Math.min(...[rel.min,rel.max].map(d=>Math.min(A.max[2]+d,B.max[2])-Math.max(A.min[2]+d,B.min[2]))));
     })));
   }
   return {marginStuds:margin,marginMm:round(margin*8),allGearWindowsNonempty:feasible,
     allGearWindowsPositiveWidth:gears.every(g=>g.positiveWidth),gears,minimumNominalMeshFaceOverlapInInteriorStuds:face,
     scope:'Illustrative CAD outer extent separation on the two adjacent spacers only; the interval is hypothetical and not physically enforced. Nominal mesh-face overlap is not tooth engagement.'};
 }
 function sweep(raw,meshes,cad){
   const base=raw.filter(p=>!R.added(p)),rows=[],signature=ps=>JSON.stringify(ps.map(p=>[p.id,p.part,p.position]).sort((a,b)=>a[0].localeCompare(b[0]))),
     original=signature(raw);
   for(const g of clearances){
     const standard=R.add(base,{clearanceStuds:g}),candidates=[...(standard?[{spacerLayout:'standard',placements:standard}]:[]),...R.alternativeStacks(base,{clearanceStuds:g})],
       seen=new Set(),results=[],valid=candidates.filter(x=>{const sig=signature(x.placements);if(seen.has(sig))return false;seen.add(sig);return true;});
     if(valid.length>20)fail('Spacer candidate budget exceeded.');
     for(const x of valid){
       const p=S.review(x.placements),entry={layout:x.spacerLayout,preflight:p.status,nominalStackPass:false,nominalRangePass:false,
         minimumNominalFaceOverlapStuds:null,nominalWarnings:null,cad:null};
       if(p.status==='nominal-preflight-pass'){
         const screen=R.screen(p.axialReview,thresholds),range=S.reviewAxialRange(x.placements);
         entry.nominalStackPass=screen.status==='conditional-clearance-screen-pass';
         entry.nominalRangePass=range.status==='nominal-range-screen-pass';
         entry.minimumNominalFaceOverlapStuds=range.minimumFaceOverlapStuds;
         entry.nominalWarnings=range.warningPairCount;
         entry.stackIssues=screen.issues;
         if(entry.nominalStackPass&&entry.nominalRangePass){
           try{
             const ref=signature(x.placements)===original?cad:Cad.analyse(x.placements,meshes);
             if(ref.missing.length||ref.counts.uncheckedPairs||ref.counts.uncheckedExtentChecks)fail('Incomplete CAD references.');
             const flank=flankReview(x.placements,ref);
             entry.cad={...ref.counts,possibleTravelStopContacts:flank.endpoints.length,otherPossibleInteractions:flank.otherInteractions.length,
               minimumFullTravelAdjacentOuterGapStuds:flank.minimumFullTravelOuterGapStuds};
             entry.spacerCoordinates=x.placements.filter(R.added).map(p=>({id:p.id,zStuds:p.position[2]}));
           }catch(e){entry.cadUnavailable=String(e.message).slice(0,180);}
         }
       }
       results.push(entry);
     }
     const eligible=results.filter(x=>x.nominalStackPass&&x.nominalRangePass),
       overlaps=results.map(x=>x.minimumNominalFaceOverlapStuds).filter(x=>x!=null),
       screened=eligible.filter(x=>x.cad),contactFree=screened.filter(x=>!x.cad.overlapWarnings&&!x.cad.possibleContacts&&!x.cad.extentOverhangWarnings);
     rows.push({clearanceStuds:g,clearanceMm:round(g*8),candidateCount:results.length,preflightPassCount:results.filter(x=>x.preflight==='nominal-preflight-pass').length,
       nominalStackPassCount:results.filter(x=>x.nominalStackPass).length,eligibleCount:eligible.length,
       bestStaticValidNominalFaceOverlapStuds:overlaps.length?Math.max(...overlaps):null,
       bestEligibleNominalFaceOverlapStuds:eligible.length?Math.max(...eligible.map(x=>x.minimumNominalFaceOverlapStuds)):null,
       cadScreenedCount:screened.length,cadNoOverlapOrContactCount:contactFree.length,results});
   }
   return rows;
 }
 function analyse(raw,cad,meshes){
   const stack=R.review(raw);
   if(stack.status!=='conditional-nominal-stack-pass'||!(stack.runningClearanceStuds>0))fail('Requires a valid positive-clearance stack.');
   if(!cad||cad.missing.length||cad.counts.uncheckedPairs||cad.counts.uncheckedExtentChecks)
     return {schema,status:'incomplete-reference-coverage',scope,detail:'Complete CAD pair and axle-host extent coverage is required; no clearance sweep or endpoint inference from partial geometry.',physicalVerification:'not-tested',buildabilityPromoted:false};
   const f=flankReview(raw,cad),sensitivity=reserves.map(m=>windows(raw,cad,f,m)),layouts=sweep(raw,meshes,cad);
   return {schema,status:'conditional-study',scope,capturedClearanceStuds:stack.runningClearanceStuds,capturedLayout:stack.spacerLayout,
     gearFlankCount:f.flanks.length,possibleTravelStopContacts:f.endpoints.length,otherPossibleInteractions:f.otherInteractions,
     minimumFullTravelAdjacentOuterGapStuds:f.minimumFullTravelOuterGapStuds,gears:f.gears,reserveSensitivity:sensitivity,
     nominalStudyThresholds:thresholds,layoutStudy:layouts,
     interpretation:'A spacer that limits axial freedom can remain a possible contact at its travel endpoint even after more centered clearance is introduced. Increasing clearance may reduce the nominal mesh-face engagement. No layout is automatically selected; an interior reserve only exists if travel is independently constrained.',
     limitations:'Source CAD outer extents, not mould tolerances or physical running gap. Existing fixed frame/axle/gear train and supported spacer arrangements only; no exhaustive geometry search. Illustrative reserve targets and default nominal thresholds are not physical engineering limits. No stationary CAD support, tooth-solid, friction or load verification.',
     physicalVerification:'not-tested',buildabilityPromoted:false};
 }
 return Object.freeze({schema,analyse,flankReview,windows});
});
