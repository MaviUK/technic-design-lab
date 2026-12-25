/* Shared fixed-view source/nominal advisor. The browser and separate CAD
 * worker use the identical checked library triangle union and feature masks. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-visual-feedback'):root.TechnicVisualFeedback,local?require('./cad-feature-feedback'):root.TechnicCADFeatures,local?require('./cad-native-raster'):root.TechnicCADNativeRaster);
 if(local)module.exports=api;else root.TechnicCADSourceAdvisor=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N,V,X,R){
 'use strict';
 function guidePrepared(prepared,design,meshes,features,focusOverride=null,bindings={}){
   if(design.frontEnd!==prepared.target.frontEnd||!Number.isFinite(design.ground??0)||!features)throw Error('Invalid source guide input.');
   const advisor=V.prepare(prepared),ground=design.ground??0,rasterizer=R.createRasters(prepared,meshes,ground),
    nominal=placements=>{const solids=N.geometry({placements,ground});return prepared.frames.map(f=>{const {mask,clipped}=N.raster(solids,f,true);return {mask,clipped};});};
   function assessRasters(sourceMasks,nominalMasks){
     return {sourceMasks,nominalMasks,summary:advisor.assessRasters(sourceMasks).summary,features:features.assess(sourceMasks),nominalSummary:advisor.assessRasters(nominalMasks).summary,nominalFeatures:features.assess(nominalMasks)};
   }
   function assess(placements){return assessRasters(rasterizer.raster(placements),nominal(placements));}
   const base=assess(design.placements),focus=focusOverride??X.focus(base.features),ids=focus.map(x=>x.id);
   if(!base.summary.valid||!base.nominalSummary.valid||!ids.length||ids.length>X.policy.focusLimit||new Set(ids).size!==ids.length||ids.some(id=>!base.features.regions.some(r=>r.id===id&&r.status==='measured-outline-region')||!base.nominalFeatures.regions.some(r=>r.id===id&&r.status==='measured-outline-region')))throw Error('Source guide has no valid common measured focus.');
   return {basis:R.BASIS,geometryMode:R.MODE,referenceHash:bindings.referenceHash,designHash:bindings.designHash,summary:base.summary,featureSummary:base.features,nominalSummary:base.nominalSummary,nominalFeatureSummary:base.nominalFeatures,focus,
     guidance:base.summary.regions.map(r=>r.target?Math.min(2,(r.missing+r.excess)/r.target):0),featureScore:s=>X.focusScore(s.features,ids),
     ...(bindings.localDemand?{localDemand:bindings.localDemand}:{}),
     assess,addition:(state,placements)=>assessRasters(R.union(state.sourceMasks,rasterizer.raster(placements)),R.union(state.nominalMasks,nominal(placements))),cacheStats:rasterizer.stats};
 }
 return Object.freeze({guidePrepared});
});
