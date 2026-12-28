/* Bounded alternative body construction on the exact original mounted seed.
 * This is an unselected proposal, never a replacement for the incumbent. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-scale-upper'):root.TechnicCarUpper,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-end-bodywork'):root.TechnicCarEnds,local?require('./car-shell-bodywork'):root.TechnicCarShell,local?require('./car-exterior-skin'):root.TechnicCarExteriorSkin,local?require('./connections'):root.TechnicConnections,local?require('./car-accuracy'):root.TechnicCarAccuracy,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./editor-model'):root.TechnicEditorModel);if(local)module.exports=api;else root.TechnicLargeBodyDonor=api;})(typeof globalThis!=='undefined'?globalThis:this,function(U,Body,Ends,Shell,Skin,C,Accuracy,B,M){'use strict';
 function generate(base,progress=()=>{},sourceEvaluator=null){
   if(base?.mount?.status!=='nominal-mounted'||base.placements?.length<1||base.placements.length>250||base.upperBodywork||base.scaleBodywork||!C.validateAssembly(base.placements).ok)throw Error('Original nominal mounted seed required.');
   const cues={features:[]},observe=(name,c)=>{if(base.mount.researchOnly&&!Accuracy.preservesSeed(base,c)){const prefix=c.placements.slice(0,base.placements.length),model=x=>JSON.stringify(M.validate(x));if(prefix.length!==base.placements.length||model(prefix)!==model(base.placements))throw Error('Research candidate changed original nominal geometry: '+name);const before=C.validateAssembly(c.placements);c={...c,placements:base.placements.concat(c.placements.slice(base.placements.length))};const after=C.validateAssembly(c.placements);if(!before.ok||!after.ok||JSON.stringify(before.mates)!==JSON.stringify(after.mates))throw Error('Restoring pinned source metadata changed nominal mates: '+name);c.validation=after;c.bom=C.billOfMaterials(c.placements);}if(!C.validateAssembly(c.placements).ok||!Accuracy.preservesSeed(base,c))throw Error('Alternative body changed retained seed: '+name);progress(name+' · '+c.placements.length+' proposal parts');return c;};
   const sideFirst=!!sourceEvaluator,seed=sideFirst?observe('Independent side-first sill reserve',Body.refine(base,{bodyFirst:true,maxParts:350})):base;
   let c=observe('Segmented upper contours',U.refine(seed,{reserveSide:false,preferPanels:true,preferPeak:false,largeContours:true,wideCrossbars:true,maxParts:sideFirst?780:600,sourceEvaluator}));
   const mods=c.upperBodywork?.modules||[],ids=mods.flatMap(m=>m.panelIds||[]),pm=new Map(c.placements.map(p=>[p.id,p]));
   c.panelBodywork={status:ids.length?'nominal-panelled':'withheld',panelIds:ids,count:ids.length,flatFaceAreaStuds:ids.reduce((n,id)=>n+(pm.get(id).part==='64782'?55:pm.get(id).part==='15458'?33:21),0),sections:mods.map(m=>({role:m.role,count:m.panelIds?.length??0})),sourceRelease:'LDraw official 2026-11',physicalFitCertified:false,staticOnly:true};
   if(!sideFirst)c=observe('Side belts',Body.refine(c,{bodyFirst:true,maxParts:750,largeContours:true}));
   c=observe('End contours',Ends.refine(c,{maxParts:800,largeContours:true}));
   c=observe('Supported shell',Shell.refine(c,{maxParts:920,maxPanels:18,largeContours:true}));
   c=observe('Surface skin',Skin.refine(c,cues,{maxParts:1000,largeContours:true}));
   for(const [label,n] of [['Relay supports','refineRelays'],['Extensions','refineExtensions'],['Half-pin skin','refineHalfPins'],['Flank panels','refineFlanks']])c=observe(label,Skin[n](c,cues,{maxParts:1000,largeContours:true}));
   if(!B.audit(c.placements).complete)throw Error('Alternative native mapping incomplete.');
   return c;
 }
 return Object.freeze({generate});
});
