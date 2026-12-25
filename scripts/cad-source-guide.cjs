// Bounded exact source-triangle silhouette unions. The only production
// loader checks the pinned source root, dependency hash and native bounds.
// This is search evidence, NOT an independent LeoCAD or physical verdict.
const B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),V=require('../car-visual-feedback'),F=require('./cad-fixed-frame.cjs'),X=require('./cad-feature-feedback.cjs'),G=require('./compare-cad-geometry.cjs');
const {BASIS,MODE,recordMesh,union,createRasters}=require('../cad-native-raster');
function guide(p,design,meshes,features,focusOverride=null){
 if(design.frontEnd!==p.frontEnd||!Number.isFinite(design.ground??0)||!features)throw Error('Invalid source guide input.');
 const prepared=F.unpack(p),advisor=V.prepare(prepared),ground=design.ground??0,rasterizer=createRasters(prepared,meshes,ground),
  nominal=placements=>{const solids=N.geometry({placements,ground});return prepared.frames.map(f=>{const {mask,clipped}=N.raster(solids,f,true);return {mask,clipped};});};
 function assessRasters(sourceMasks,nominalMasks){
   return {sourceMasks,nominalMasks,summary:advisor.assessRasters(sourceMasks).summary,features:features.assess(sourceMasks),nominalSummary:advisor.assessRasters(nominalMasks).summary,nominalFeatures:features.assess(nominalMasks)};
 }
 function assess(placements){return assessRasters(rasterizer.raster(placements),nominal(placements));}
 const base=assess(design.placements),focus=focusOverride??X.focus(base.features),ids=focus.map(x=>x.id);
 if(!base.summary.valid||!base.nominalSummary.valid||!ids.length||ids.length>X.policy.focusLimit||new Set(ids).size!==ids.length||ids.some(id=>!base.features.regions.some(r=>r.id===id&&r.status==='measured-outline-region')||!base.nominalFeatures.regions.some(r=>r.id===id&&r.status==='measured-outline-region')))throw Error('Source guide has no valid common measured focus.');
 return {basis:BASIS,geometryMode:MODE,referenceHash:F.hash(JSON.stringify(p)),designHash:F.hash(JSON.stringify(design)),summary:base.summary,featureSummary:base.features,nominalSummary:base.nominalSummary,nominalFeatureSummary:base.nominalFeatures,focus,
   guidance:base.summary.regions.map(r=>r.target?Math.min(2,(r.missing+r.excess)/r.target):0),featureScore:s=>X.focusScore(s.features,ids),
   localDemand:(target,before,seed)=>require('./cad-local-demand.cjs').demand(prepared,target,before,seed),
   assess,addition:(state,placements)=>assessRasters(union(state.sourceMasks,rasterizer.raster(placements)),union(state.nominalMasks,nominal(placements))),cacheStats:rasterizer.stats};
}
function load(dir){return G.loadNative(dir);}
module.exports={BASIS,MODE,recordMesh,createRasters,guide,load};
