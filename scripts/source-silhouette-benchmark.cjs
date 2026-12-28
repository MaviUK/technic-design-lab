/* Reproducible original authored silhouette benchmark; not source photographs,
 * not photorealistic or measured vehicle accuracy, not physical validation.
 * Run with a single profile (coupe, utility, estate) or all three. */
const assert=require('node:assert/strict'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Target=require('../car-vehicle-target'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Nine=require('../car-nine-view-evaluation'),C=require('../connections');
const profiles={
 coupe:{side:[[20,106],[20,87],[95,72],[124,50],[190,46],[220,61],[285,76],[300,92],[300,106]],widths:[[20,33],[75,54],[165,57],[250,55],[300,35]],widthMm:1950},
 utility:{side:[[20,106],[20,74],[63,72],[88,34],[246,32],[288,42],[300,81],[300,106]],widths:[[20,48],[75,57],[165,59],[250,57],[300,48]],widthMm:2000},
 estate:{side:[[20,106],[20,83],[69,76],[103,45],[253,45],[285,57],[300,83],[300,106]],widths:[[20,36],[75,54],[165,56],[250,56],[300,46]],widthMm:1900}
};
function polygon(points,x,y){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
function image(width,height,pixel){const data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(pixel(x,y),(y*width+x)*4);return {width,height,data};}
function halfWidth(w,x){if(x<w[0][0]||x>w.at(-1)[0])return 0;for(let i=1;i<w.length;i++)if(x<=w[i][0]){const [a,b]=w[i-1],[c,d]=w[i];return b+(d-b)*(x-a)/(c-a);}return 0;}
const paint=[188,33,42,255],white=[255,255,255,255],tyre=[21,21,21,255];
function benchmark(name,{rankPanels=true,continuityRepair=true,pairedEnds=false,archArcs=false}={}){
 const p=profiles[name];if(!p)throw Error('Unknown profile: '+name);
 const side=Core.analyse(image(320,150,(x,y)=>[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)?tyre:polygon(p.side,x,y)?paint:white));
 const top=Core.analyse(image(320,150,(x,y)=>halfWidth(p.widths,x)>0&&Math.abs(y-75)<=halfWidth(p.widths,x)?paint:white),{view:'top'});
 const plan=Scale.plan(side,side.wheels,{mode:process.env.BENCH_SCALE||'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:p.widthMm,topView:top});
 const target=Target.reconstruct(plan,{sideBasis:'uploaded-photo',topBasis:'uploaded-photo'}),prepared=Nine.prepare(target,{side:{profile:side,basis:'uploaded-photo'},top:{profile:top,basis:'uploaded-photo'},frontDirection:'left'}),evaluator=Nine.sourceEvaluator(prepared),base=Mount.attach(Scale.build(plan));
 const endProfiles=pairedEnds?Object.fromEntries(['front','rear'].map((view,i)=>{
   // Original synthetic end projections; normalized to the scale aspect.
   const height=110,width=Math.round(height*base.dimensions.overallWidthStuds/base.dimensions.heightStuds),ref=image(width+20,height+20,(x,y)=>{
     const d=(y-10)/(height-1),fraction=Math.min(1,.62+i*.02+d*.58);return d>=0&&d<=1&&Math.abs(x-(width+20)/2)<=width/2*fraction?paint:white;
   });return [view,Core.analyse(ref,{view:'front'})];
 })):null;
 const active=rankPanels?evaluator:{score:evaluator.score,compare:evaluator.compare,scope:evaluator.scope};
 const result=Accuracy.assembleBodyFirst(base,Skin,{features:[]},null,{photoEvaluator:active,regionalRepair:true,continuityRepair:rankPanels&&continuityRepair,endProfiles,archArcRepair:archArcs}),study=result.sourceViewStudy,source=evaluator.compare(base,result);
 assert(C.validateAssembly(result.placements).ok);assert.deepEqual(result.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(result.mount,base.mount);
 const guard=Nine.compareSourceScores(study.initial,study.final);assert(guard.eligible);assert.equal(guard.guardedViews,2);assert.deepEqual(study.final,evaluator.score(result));assert.equal(study.physicalFitCertified,false);
 if(pairedEnds){const early=result.earlyCurveStudy;if(early){assert.equal(early.physicalFitCertified,false);assert(early.searches.every(r=>r.failedComparison===0));assert(early.final.length===early.initial.length);if(early.status==='nominal-selected')assert(early.comparison.eligible&&(early.comparison.netClad>0||early.comparison.reducedExcess>0));}const q=result.crossSectionSkin;assert(q&&q.plan);assert.equal(q.physicalFitCertified,false);if(q.sourceSearch){assert.equal(q.sourceSearch.failedComparison,0);assert(q.sourceSearch.selected.every(s=>s.guardedViews===2&&s.views.every(v=>v.advisory||v.nonRegression===true)));}if(q.groups.length){const a=q.before.filter(v=>v.view.startsWith('section-')),b=Skin.reviewCrossSections(result,q.plan);assert(Skin.sectionPass(a,b));assert(b.some((v,i)=>v.cladSamples>a[i].cladSamples));}}
 if(pairedEnds){const q=result.curvedLeafRepair;assert(q);assert.equal(q.physicalFitCertified,false);for(const g of q.groups){assert(g.removedCells>0&&g.reducedExcess>0&&g.netLinks>=0);assert(g.partIds.every(id=>result.placements.some(p=>p.id===id&&p.part===g.after)));}}
 if(archArcs){const q=result.archArcSkin;assert(q);assert.equal(q.physicalFitCertified,false);if(q.groups.length){const delta=Skin.compareArchArcs(q.arcBefore,Skin.reviewArchArcs(result));assert(delta.eligible&&delta.gain>0);}}
 if(process.env.BENCH_WIDE_OUTPUT){
   const Upper=require('../car-scale-upper'),Body=require('../car-scale-bodywork'),Ends=require('../car-end-bodywork'),Shell=require('../car-shell-bodywork'),Shape=require('../car-shape-review'),B=require('../cad-bridge'),fs=require('node:fs');
   const stages=[],cues={features:[]},observe=(name,c)=>{const validation=C.validateAssembly(c.placements);assert(validation.ok,name+' unresolved static geometry');assert(Accuracy.preservesSeed(base,c),name+' changed original chassis or mates');stages.push({name,parts:c.placements.length,shape:Shape.review(c),source:evaluator.score(c)});console.log(name+' '+c.placements.length);return c;};
   let c=observe('independently rooted segmented upper modules',Upper.refine(base,{reserveSide:false,preferPanels:true,preferPeak:false,largeContours:true,wideCrossbars:true,maxParts:600}));
   const first=observe('connected beltline',Body.refine(c,{bodyFirst:true,maxParts:750}));
   if(first.scaleBodywork?.status==='nominal-side-structure')c=first;
   else {
     const sill=observe('side-first independent sill reserve',Body.refine(base,{bodyFirst:true,maxParts:330}));
     if(sill.scaleBodywork?.status==='nominal-side-structure')c=observe('side-first segmented upper modules',Upper.refine(sill,{reserveSide:false,preferPanels:true,preferPeak:false,largeContours:true,wideCrossbars:true,maxParts:750}));
     else c=first;
   }
   const modules=c.upperBodywork.modules,ids=modules.flatMap(m=>m.panelIds||[]),pmap=new Map(c.placements.map(p=>[p.id,p]));
   c.panelBodywork={status:ids.length?'nominal-panelled':'withheld',panelIds:ids,count:ids.length,flatFaceAreaStuds:ids.reduce((n,id)=>n+(pmap.get(id).part==='64782'?55:pmap.get(id).part==='15458'?33:21),0),sections:modules.map(m=>({role:m.role,count:m.panelIds?.length||0})),sourceRelease:'LDraw official 2026-11',physicalFitCertified:false,staticOnly:true};
   c=observe('end faces',Ends.refine(c,{maxParts:800}));
   c=observe('supported shell panels',Shell.refine(c,{maxParts:920,maxPanels:18}));
   c=observe('exterior skin',Skin.refine(c,cues,{maxParts:1000}));
   for(const [label,n] of [['side relay','refineRelays'],['extensions','refineExtensions'],['half pins','refineHalfPins'],['flanks','refineFlanks']])c=observe(label,Skin[n](c,cues,{maxParts:1000}));
   const fixed=(a,b)=>a.length===b.length&&a.every((v,i)=>v.view===b[i].view&&v.samples===b[i].samples&&b[i].cladSamples>=v.cladSamples&&b[i].nearSamples>=v.nearSamples&&(b[i].continuousEdges??0)>=(v.continuousEdges??0)&&(b[i].deckContacts??0)>=(v.deckContacts??0));
   const roofA=Skin.reviewRoof(result),roofB=Skin.reviewRoof(c),sourceComparison=evaluator.compare(result,c),regionalA=Shape.regionalReview(result),regionalB=Shape.regionalReview(c),audit=B.audit(c.placements);
   const guards={sourceNonRegression:sourceComparison.eligible,regions:Shape.preservesRegions(regionalA.regions,regionalB.regions),body:fixed(Skin.review(result),Skin.review(c)),decks:fixed(Skin.reviewDecks(result),Skin.reviewDecks(c)),roof:!roofA||!!roofB&&fixed([roofA],[roofB]),nativeMapped:audit.complete,staticConnected:C.validateAssembly(c.placements).ok,originalChassisMates:Accuracy.preservesSeed(base,c)};
   const report={schema:'original-synthetic-large-contour-study-v1',profile:name,scale:plan.mode,incumbent:{parts:result.placements.length,source:evaluator.score(result),regions:regionalA},candidate:{parts:c.placements.length,source:evaluator.score(c),regions:regionalB,modules:modules.map(m=>({role:m.role,status:m.status,start:m.start,end:m.end,wideSkin:m.wideSkin,panelCount:m.panelIds?.length??0}))},guards,stages,sourceComparison,physicalFitCertified:false,releaseEligible:false};
   fs.writeFileSync(process.env.BENCH_WIDE_OUTPUT,JSON.stringify({report,candidate:c,incumbent:result,base,target,prepared})+'\n');console.log(JSON.stringify({profile:name,scale:plan.mode,incumbentParts:result.placements.length,candidateParts:c.placements.length,guards,sourceComparison,modules:report.candidate.modules},null,2));
 }
 if(process.env.BENCH_OUTPUT){
   const fs=require('node:fs'),B=require('../cad-bridge'),audit=B.audit(result.placements),validation=C.validateAssembly(result.placements);
   fs.writeFileSync(process.env.BENCH_OUTPUT,JSON.stringify({schema:'original-synthetic-vehicle-baseline-v1',profile:name,scale:plan.mode,profiles:{side,top,endProfiles},plan,target,prepared,base,result,sourceScores:evaluator.score(result),validation:{ok:validation.ok,mates:validation.mates.length},nativeAudit:{complete:audit.complete,records:audit.records.length},physicalFitCertified:false})+'\n');
 }
 const searches=[result.regionalBodywork?.sourceSearch,...(result.regionalBodywork?.earlyTrial?.sourceSearches||[])].filter(Boolean);
 return {profile:name,rankPanels,continuityRepair,pairedEnds,archArcs,earlyCurve:result.earlyCurveStudy??null,curvedLeafRepair:result.curvedLeafRepair?{status:result.curvedLeafRepair.status,groups:result.curvedLeafRepair.groups,reason:result.curvedLeafRepair.reason,physicalFitCertified:false}:null,archArc:result.archArcSkin?{status:result.archArcSkin.status,addedParts:result.archArcSkin.addedParts,reason:result.archArcSkin.reason,arcBefore:result.archArcSkin.arcBefore,arcAfter:result.archArcSkin.arcAfter}:null,crossSection:result.crossSectionSkin?{sourceSearch:result.crossSectionSkin.sourceSearch??null,candidateGuard:result.crossSectionSkin.candidateGuard??null,status:result.crossSectionSkin.status,addedParts:result.crossSectionSkin.addedParts,reason:result.crossSectionSkin.reason,before:result.crossSectionSkin.before?.filter(v=>v.view.startsWith('section-')),after:result.crossSectionSkin.after?.filter(v=>v.view.startsWith('section-'))}:null,source:'original synthetic authored side and overhead shapes',parts:result.placements.length,mount:result.mount.status,selected:result.bodyFirstStudy.selected,views:guard.views,chassisToFinishedViews:source.views,searches:searches.map(({status,evaluated,rejectedBySource,failedComparison,selected})=>({status,evaluated,rejectedBySource,failedComparison,selectedGroups:selected.length})),continuityStudy:result.continuityStudy??null,regionalPortfolio:result.regionalBodywork?.portfolio??null,physicalFitCertified:false};
}
const args=process.argv.slice(2),names=args.filter(a=>!['--without-ranking','--without-continuity','--paired-ends','--arch-arcs'].includes(a));for(const name of names.length?names:Object.keys(profiles)){console.log('Starting '+name);console.log(JSON.stringify(benchmark(name,{rankPanels:!args.includes('--without-ranking'),continuityRepair:!args.includes('--without-continuity'),pairedEnds:args.includes('--paired-ends'),archArcs:args.includes('--arch-arcs')}),null,2));}
