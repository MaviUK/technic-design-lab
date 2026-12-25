#!/usr/bin/env node
// Private local-only regression. Never commit or transmit source-derived
// masks, photos or results. No external CAD or physical certification.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Sheet=require('../car-reference-sheet'),Review=require('../car-reference-review'),Scale=require('../car-scale-model'),V=require('../car-vehicle-target'),N=require('../car-nine-view-evaluation'),Pack=require('../car-packaging'),ME=require('../car-mechanical-integration'),F=require('./cad-fixed-frame.cjs'),Features=require('./cad-feature-feedback.cjs'),Arch=require('./cad-wheel-arch.cjs'),Source=require('./cad-source-guide.cjs'),VF=require('../car-visual-feedback'),B=require('../cad-bridge');
function privateOutput(out){
 if(process.env.GITHUB_ACTIONS==='true'||process.env.CI==='true')throw Error('Private reference portfolio cannot run in CI.');
 const root=fs.realpathSync(path.join(__dirname,'..')),resolved=path.resolve(out);
 // Resolve the nearest existing ancestor, preventing a symlink from sending
 // a nominally external output path back into the checked-out repository.
 let ancestor=resolved,tail=[];
 while(!fs.existsSync(ancestor)){tail.unshift(path.basename(ancestor));ancestor=path.dirname(ancestor);}
 const destination=path.join(fs.realpathSync(ancestor),...tail),relative=path.relative(root,destination);
 if(relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw Error('Private reference evidence must be outside the repository.');
 return destination;
}
function context(file,width,height,mode){
 const data=new Uint8ClampedArray(fs.readFileSync(file));assert.equal(data.length,width*height*4);
 const tiles=Sheet.split({width,height,data}),review=Review.inspect(tiles,Review.defaults,55),{side,front,top,otherEnd}=review.profiles;assert(side?.wheels&&front&&top);
 const fitted=Review.reconcile(review,side,side.wheels,{frontProfile:front,topProfile:top,frontDirection:'left',allowSide:true,allowEnd:true}),paint=Review.paintSuggestion(review,side),
  plan=Scale.plan(fitted.designProfile||side,side.wheels,{mode,frontEnd:'left',frontView:front,topView:top,colour:paint?.colour||side.colour,endWidthRatio:fitted.endWidthRatio??null}),
  target=V.reconstruct(plan,{primaryEnd:front,secondaryEnd:otherEnd}),pack=Pack.generate(target,plan),source={side:{profile:side,basis:'generated-reference-sheet'},front:{profile:front,basis:'generated-reference-sheet'},top:{profile:top,basis:'generated-reference-sheet'},review,tiles,frontDirection:'left'},
  reference=F.pack(N.prepare(target,source)),mechanical=ME.generate(pack,plan),portfolio=ME.cadPackagePortfolio(mechanical,id=>!!require('../cad-native-parts').parts[id]);
 return {reference,target,plan,mechanical,portfolio};
}
function run(file,width,height,mode,bundleDir,out,search=false){
 const folder=privateOutput(out),{reference,target,plan,mechanical,portfolio}=context(file,width,height,mode),prepared=F.unpack(reference),meshes=Source.load(bundleDir),raster=Source.createRasters(prepared,meshes),advisor=VF.prepare(prepared),features=Features.prepare(prepared,plan),arch=Arch.prepare(prepared,plan),rows=[];
 for(const f of portfolio.families){
  const results=f.designs.map(d=>{
   assert(B.audit(d.placements).complete&&d.physicalFitCertified===false);
   const sourceMasks=raster.raster(d.placements),nominalMasks=prepared.frames.map(q=>N.raster(N.geometry({placements:d.placements,ground:d.ground}),q,true)),actual=advisor.assessRasters(sourceMasks).summary,nominal=advisor.assessRasters(nominalMasks).summary;
   return {id:d.id,actual,nominal,features:{actual:features.assess(sourceMasks),nominal:features.assess(nominalMasks)},arch:arch.assess({sourceMasks,nominalMasks}),parts:d.placements.length,physicalFitCertified:false};
  }),base=results[0],gateReady=results.filter(r=>VF.decision(base.actual,r.actual).ok&&VF.decision(base.nominal,r.nominal).ok&&base.actual.views.filter(v=>v.weight===1).every(v=>r.actual.views.find(x=>x.id===v.id)?.rawIoUPercent+VF.policy.maxTrustedViewLoss+1e-6>=v.rawIoUPercent));
  rows.push({id:f.id,results,sourceDiagnosticIds:gateReady.map(r=>r.id)});
 }
 const report={schema:'technic-private-source-portfolio-v1',basis:Source.BASIS,reference,portfolio,rows,original:mechanical.summary,archManifest:arch.manifest,physicalFitCertified:false,completedVehicle:false},
  best=rows.flatMap(r=>r.results.filter(x=>r.sourceDiagnosticIds.includes(x.id))).sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent)[0];
 let finalScore=best?.actual.weightedIoUPercent??null,finalParts=best?.parts??null;
 if(search&&best){
  const family=portfolio.families.find(f=>f.designs.some(d=>d.id===best.id)),start=family.designs.find(d=>d.id===best.id),mapped=id=>!!require('../cad-native-parts').parts[id];
  function diagnose(parent,designs,guide,extra=()=>({ok:true}),minimum=VF.policy.minimumWeightedGain){
   const ids=guide.focus.map(q=>q.id);
   return designs.map(d=>{
    const visual=guide.assess(d.placements),a=VF.decision(guide.summary,visual.summary,minimum),n=VF.decision(guide.nominalSummary,visual.nominalSummary,minimum),f=Features.decision(guide.featureSummary,visual.features,ids),nf=Features.decision(guide.nominalFeatureSummary,visual.nominalFeatures,ids),
     raw=guide.summary.views.filter(v=>v.weight===1).every(v=>visual.summary.views.find(q=>q.id===v.id)?.rawIoUPercent+VF.policy.maxTrustedViewLoss+1e-6>=v.rawIoUPercent),targeted=extra(d,visual),ok=a.ok&&n.ok&&f.ok&&nf.ok&&raw&&targeted.ok;
    assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=parent.hullScore);
    return {design:d,sourceIoUPercent:visual.summary.weightedIoUPercent,nominalIoUPercent:visual.nominalSummary.weightedIoUPercent,predictedGateReady:ok,decisions:{a,n,f,nf,raw,targeted},physicalFitCertified:false};
   });
  }
  const guide=Source.guide(reference,start,meshes,features),mixed=ME.cadPortfolioOptimise(mechanical,family,start,guide,mapped),mixedRows=diagnose(start,mixed.designs,guide),
   mixedBest=mixedRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0],seed=mixedBest?.design??start,
   seedGuide=Source.guide(reference,seed,meshes,features),seedVisual=seedGuide.assess(seed.placements),archPlan=arch.demand(target,seedVisual),before=arch.assess(seedVisual);
  const repairs=archPlan.report.targets.length?ME.cadPortfolioArchCompensation(mechanical,family,seed,seedGuide,archPlan,mapped):{designs:[],stats:null},repairRows=diagnose(seed,repairs.designs,seedGuide,(d,v)=>Arch.decision(before,arch.assess(v),d.arch.targetIds),0),
   repairBest=repairRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search={basis:Source.BASIS,familyId:family.id,startId:start.id,mixed:{stats:mixed.stats,results:mixedRows,diagnosticId:mixedBest?.design.id??null},arch:{plan:archPlan.report,before,stats:repairs.stats,results:repairRows,diagnosticId:repairBest?.design.id??null},physicalFitCertified:false};
  finalScore=repairBest?.sourceIoUPercent??mixedBest?.sourceIoUPercent??finalScore;finalParts=repairBest?.design.placements.length??mixedBest?.design.placements.length??finalParts;
  const paletteParent=repairBest?.design??seed,paletteGuide=Source.guide(reference,paletteParent,meshes,features),paletteBefore=arch.assess(paletteGuide.assess(paletteParent.placements)),
   palette=ME.cadPortfolioPalette(mechanical,family,paletteParent,paletteGuide,mapped),paletteRows=diagnose(paletteParent,palette.designs,paletteGuide,(d,v)=>Arch.preserve(paletteBefore,arch.assess(v))),
   paletteBest=paletteRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.palette={parentId:paletteParent.id,stats:palette.stats,results:paletteRows,diagnosticId:paletteBest?.design.id??null,physicalFitCertified:false};
  finalScore=paletteBest?.sourceIoUPercent??finalScore;finalParts=paletteBest?.design.placements.length??finalParts;
  const skinParent=paletteBest?.design??paletteParent,skinGuide=Source.guide(reference,skinParent,meshes,features),skinBefore=arch.assess(skinGuide.assess(skinParent.placements)),
   skin=ME.cadPortfolioShapedSkin(mechanical,family,skinParent,skinGuide,mapped),skinRows=diagnose(skinParent,skin.designs,skinGuide,(d,v)=>Arch.preserve(skinBefore,arch.assess(v))),
   skinBest=skinRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.skin={parentId:skinParent.id,stats:skin.stats,results:skinRows,diagnosticId:skinBest?.design.id??null,physicalFitCertified:false};
  finalScore=skinBest?.sourceIoUPercent??finalScore;finalParts=skinBest?.design.placements.length??finalParts;
  const mountParent=skinBest?.design??skinParent,mountGuide=Source.guide(reference,mountParent,meshes,features),mountBefore=arch.assess(mountGuide.assess(mountParent.placements)),
   mount=ME.cadPortfolioMudguards(mechanical,family,mountParent,mountGuide,mapped),mountRows=diagnose(mountParent,mount.designs,mountGuide,(d,v)=>require('./cad-package-portfolio.cjs').mudguardArchDecision(mountBefore,arch.assess(v),d.mudguard.role)),
   mountBest=mountRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.mudguard={parentId:mountParent.id,stats:mount.stats,results:mountRows,diagnosticId:mountBest?.design.id??null,physicalFitCertified:false};
  finalScore=mountBest?.sourceIoUPercent??finalScore;finalParts=mountBest?.design.placements.length??finalParts;

  const segmentParent=mountBest?.design??mountParent,segmentGuide=Source.guide(reference,segmentParent,meshes,features),segmentVisual=segmentGuide.assess(segmentParent.placements),segmentBefore=arch.assess(segmentVisual),segmentDemand=arch.demand(target,segmentVisual,true),
   segment=ME.cadPortfolioSegmentedArches(mechanical,family,segmentParent,segmentGuide,segmentDemand,mapped),segmentRows=diagnose(segmentParent,segment.designs,segmentGuide,(d,v)=>Arch.decision(segmentBefore,arch.assess(v),[d.archSegments.targetId])),
   segmentBest=segmentRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.segmented={parentId:segmentParent.id,stats:segment.stats,results:segmentRows,diagnosticId:segmentBest?.design.id??null,physicalFitCertified:false};
  finalScore=segmentBest?.sourceIoUPercent??finalScore;finalParts=segmentBest?.design.placements.length??finalParts;
  const handedParent=segmentBest?.design??segmentParent,handedGuide=Source.guide(reference,handedParent,meshes,features),handedBefore=arch.assess(handedGuide.assess(handedParent.placements)),
   handed=ME.cadPortfolioHandedSkin(mechanical,family,handedParent,handedGuide,mapped),handedRows=diagnose(handedParent,handed.designs,handedGuide,(d,v)=>Arch.preserve(handedBefore,arch.assess(v))),
   handedBest=handedRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.handed={parentId:handedParent.id,stats:handed.stats,results:handedRows,diagnosticId:handedBest?.design.id??null,physicalFitCertified:false};
  finalScore=handedBest?.sourceIoUPercent??finalScore;finalParts=handedBest?.design.placements.length??finalParts;
  const carrierParent=handedBest?.design??handedParent,carrierGuide=Source.guide(reference,carrierParent,meshes,features),carrierBefore=arch.assess(carrierGuide.assess(carrierParent.placements)),
   carrier=ME.cadPortfolioPanelCarriers(mechanical,family,carrierParent,carrierGuide,mapped),carrierRows=diagnose(carrierParent,carrier.designs,carrierGuide,(d,v)=>Arch.preserve(carrierBefore,arch.assess(v))),
   carrierBest=carrierRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.carrier={parentId:carrierParent.id,stats:carrier.stats,results:carrierRows,diagnosticId:carrierBest?.design.id??null,physicalFitCertified:false};
  finalScore=carrierBest?.sourceIoUPercent??finalScore;finalParts=carrierBest?.design.placements.length??finalParts;
  const continuityParent=carrierBest?.design??carrierParent,continuityGuide=Source.guide(reference,continuityParent,meshes,features),continuityVisual=continuityGuide.assess(continuityParent.placements),continuityMetric=require('./cad-continuity.cjs').prepare(prepared,plan),continuityPlan=continuityMetric.demand(target,continuityVisual),continuityArch=arch.assess(continuityVisual),
   continuity=ME.cadPortfolioContinuity(mechanical,family,continuityParent,continuityGuide,continuityPlan,mapped),continuityRows=diagnose(continuityParent,continuity.designs,continuityGuide,(d,v)=>{const a=Arch.preserve(continuityArch,arch.assess(v)),b=continuityPlan.check(continuityPlan.assess(v),d.continuity.targetId);return {ok:a.ok&&b.ok,arch:a,continuity:b};}),
   continuityBest=continuityRows.filter(r=>r.predictedGateReady).sort((a,b)=>b.sourceIoUPercent-a.sourceIoUPercent)[0];
  report.search.continuity={parentId:continuityParent.id,stats:continuity.stats,results:continuityRows,diagnosticId:continuityBest?.design.id??null,physicalFitCertified:false};
  finalScore=continuityBest?.sourceIoUPercent??finalScore;finalParts=continuityBest?.design.placements.length??finalParts;
  const Access=require('./cad-assembly-sequence.cjs'),accessBefore=Access.analyse(continuityParent.placements),accessRows=continuityRows.map(r=>({id:r.design.id,score:r.sourceIoUPercent,visualAccepted:r.predictedGateReady,access:Access.compare(continuityParent.placements,r.design.placements),report:Access.analyse(r.design.placements)})),
   accessBest=accessRows.filter(r=>r.visualAccepted&&r.access.ok).sort((a,b)=>a.access.afterResidualParts-b.access.afterResidualParts||b.score-a.score||a.id.localeCompare(b.id))[0],accessDesign=accessBest?continuity.designs.find(d=>d.id===accessBest.id):continuityParent;
  Access.verify(accessDesign.placements,accessBest?.report??accessBefore);
  report.search.access={basis:Source.BASIS,parentId:continuityParent.id,visualDiagnosticId:continuityBest?.design.id??continuityParent.id,diagnosticId:accessDesign.id,before:accessBefore,results:accessRows,selectedReport:accessBest?.report??accessBefore,physicalFitCertified:false};
  finalScore=accessBest?.score??continuityGuide.summary.weightedIoUPercent;finalParts=accessDesign.placements.length;
  const Rigid=require('./cad-rigid-sequence.cjs'),rigidBefore=Rigid.analyse(continuityParent.placements),rigidRows=continuityRows.map(r=>({id:r.design.id,score:r.sourceIoUPercent,visualAccepted:r.predictedGateReady,access:Rigid.compare(continuityParent.placements,r.design.placements),report:Rigid.analyse(r.design.placements)})),
   rigidBest=rigidRows.filter(r=>r.visualAccepted&&r.access.ok).sort((a,b)=>a.access.afterResidualParts-b.access.afterResidualParts||b.score-a.score||a.id.localeCompare(b.id))[0],rigidDesign=rigidBest?continuity.designs.find(d=>d.id===rigidBest.id):continuityParent;
  Rigid.verify(rigidDesign.placements,rigidBest?.report??rigidBefore);
  report.search.rigid={basis:Source.BASIS,parentId:continuityParent.id,visualDiagnosticId:continuityBest?.design.id??continuityParent.id,cardinalDiagnosticId:accessDesign.id,diagnosticId:rigidDesign.id,before:rigidBefore,results:rigidRows,selectedReport:rigidBest?.report??rigidBefore,physicalFitCertified:false};
  finalScore=rigidBest?.score??continuityGuide.summary.weightedIoUPercent;finalParts=rigidDesign.placements.length;
  const AccessRepair=require('./cad-access-repair.cjs'),repairGuide=Source.guide(reference,rigidDesign,meshes,features),accessCtx=ME.cadPortfolioContext(mechanical,family,mapped),
   repair=AccessRepair.repair(reference,plan,accessCtx,rigidDesign,repairGuide,mapped),
   projected=!repair.designs.length&&(rigidBest?.report??rigidBefore).stats.residualParts?AccessRepair.repair(reference,plan,accessCtx,rigidDesign,repairGuide,mapped,{projected:true}):null,
   repairDesign=(projected??repair).designs[0]??rigidDesign,repairReport=Rigid.analyse(repairDesign.placements);
  Rigid.verify(repairDesign.placements,repairReport);
  report.search.accessRepair={basis:Source.BASIS,parentId:rigidDesign.id,diagnosticId:repairDesign.id,search:repair.stats,projectionSearch:projected?.stats??null,designs:(projected??repair).designs,selectedReport:repairReport,physicalFitCertified:false};
  finalScore=(projected??repair).designs[0]?.predictedIoUPercent??finalScore;finalParts=repairDesign.placements.length;





 }
 fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'portfolio.json'),JSON.stringify(report,null,2),{flag:'wx'});
 console.log(JSON.stringify({basis:report.basis,families:portfolio.families.length,checkpoints:rows.reduce((n,r)=>n+r.results.length,0),bestSourceIoUPercent:best?.actual.weightedIoUPercent??null,parts:best?.parts??null,measuredArchSectors:arch.manifest.filter(s=>s.status==='measured-arch-sector').length,...(search?{finalDiagnosticSourceIoUPercent:finalScore,finalDiagnosticParts:finalParts}:{}),physicalFitCertified:false}));
 return report;
}
if(require.main===module){const [file,w,h,mode,bundles,out,search]=process.argv.slice(2);if(!out||search&&search!=='--search')throw Error('Usage: cad-private-portfolio.cjs sheet.rgba width height wheel-mode bundle-dir private-output-dir [--search]');run(file,+w,+h,mode,bundles,out,search==='--search');}
module.exports={privateOutput,context,run};
