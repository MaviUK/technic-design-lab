/* Local opt-in refinement, based on four explicitly assigned uploaded views. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-large-body-donor'):root.TechnicLargeBodyDonor,local?require('./car-body-graft'):root.TechnicBodyGraft,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-accuracy'):root.TechnicCarAccuracy,local?require('./car-large-body-late'):root.TechnicLargeBodyLate,local?require('./car-large-body-repeat'):root.TechnicLargeBodyRepeat,local?require('./car-fascia-visibility'):root.TechnicFasciaVisibility,local?require('./car-hull-surface-depth'):root.TechnicHullSurfaceDepth);if(local)module.exports=api;else root.TechnicLargeBodyRefinement=api;})(typeof globalThis!=='undefined'?globalThis:this,function(D,G,N,A,L,R,FV,Depth){'use strict';
 const schema='technic-large-body-local-refinement-v1',required=['front','left','rear','overhead'];
 function eligible(prepared){return required.every(id=>prepared?.frames?.some((f,i)=>f.pose.id===id&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.registered[i].mask.some(Boolean)));}
 async function run(job,meshes,progress=()=>{},{createFeatureGuard=null}={}){
   const {base,incumbent,target,source}=job??{};
   if(!base||!incumbent||!target||!source||!A.preservesSeed(base,incumbent)||incumbent.placements.length>650||!incumbent.bodyFirstStudy)throw Error('Generate an ordinary body-first model before refinement.');
   const fixed=N.prepare(target,source);if(!eligible(fixed))throw Error('Four assigned, scoreable uploaded views (side, overhead, front, rear) are required. AI-derived views do not count.');
   const featureGuard=createFeatureGuard?createFeatureGuard(incumbent,fixed,meshes):FV.create(incumbent,fixed,meshes);
   const gain=r=>{const v=r.summary.exactSource?.views.filter(x=>!x.advisory&&Number.isFinite(x.after)&&Number.isFinite(x.before))||[];return r.candidate&&v.length?v.reduce((n,x)=>n+x.after-x.before,0)/v.length:0;};
   let result={candidate:null,summary:{original:incumbent.placements.length,final:incumbent.placements.length,physicalFitCertified:false}},route='none';const alternatives=[];
   progress('Generating a larger connected contour proposal…');
   try{const first=D.generate(base,progress);
     progress('Checking protected exterior, fixed source silhouettes and newly introduced non-mating surfaces…');
     const q=await G.run({incumbent,candidate:first,featureGuard},fixed,meshes,progress);alternatives.push({route:'upper-first',parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource});if(gain(q)>0){result=q;route='upper-first';}
   }catch(e){alternatives.push({route:'upper-first',parts:null,reason:e.message});}
   // A second independently generated proposal may help where the first
   // contour order cannot recover much reference area. Each competes from
   // the identical original, never from a weaker accepted candidate.
   if(gain(result)<5){
     progress('Trying an independent side-first, fixed-view-ranked contour order…');
     try{const second=D.generate(base,progress,N.sourceEvaluator(fixed)),q=await G.run({incumbent,candidate:second,featureGuard},fixed,meshes,progress);
       alternatives.push({route:'side-first-ranked',parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource});
       if(gain(q)>gain(result)){result=q;route='side-first-ranked';}
     }catch(e){alternatives.push({route:'side-first-ranked',parts:null,reason:e.message});}
   }
   if(gain(result)<5){
     progress('Checking additional supported contours on the unchanged original…');
     try{const q=await L.run(incumbent,fixed,meshes,source,progress,featureGuard);alternatives.push({route:'late-contour',parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource});if(gain(q)>gain(result)){result=q;route='late-contour';}}
     catch(e){alternatives.push({route:'late-contour',parts:null,reason:e.message});}
   }
   // The second source-priority pass works on the best complete candidate
   // (or the unchanged original if all first routes withhold). It can never
   // lower the selected exact score or bypass the initial body's clearances.
   progress('Trying another supported surface pass on the best checked model…');
   try{const prior=result,q=await R.run(incumbent,prior.candidate??incumbent,fixed,meshes,source,progress,featureGuard),nextRoute=(prior.candidate?route+'+':'')+'repeat-source';
     alternatives.push({route:nextRoute,parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource,increment:q.summary.repeatSource});
     if(gain(q)>gain(prior)){result={...q,summary:{...q.summary,donor:prior.summary.donor,groups:(prior.summary.groups??0)+q.summary.groups,accepted:[...(prior.candidate?prior.summary.accepted??[]:[]),...q.summary.accepted],stats:{initial:prior.summary.stats??{},repeat:q.summary.stats}}};route=nextRoute;}
   }catch(e){alternatives.push({route:'repeat-source',parts:null,reason:e.message});}
   // An extra bounded pass only on a complete first candidate. Its score
   // concerns an estimated maximal silhouette hull, NOT observed photo depth.
   if(result.candidate){
     progress('Checking additional connected surfaces against the estimated fixed-view hull…');
     try{const prior=result,depth=Depth.ranker(fixed,meshes,incumbent.mount.groundPlaneStuds??0),q=await R.run(incumbent,prior.candidate,fixed,meshes,source,progress,featureGuard,depth),nextRoute=route+'+depth-source';
       alternatives.push({route:nextRoute,parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource,increment:q.summary.repeatSource,depth:q.summary.depth});
       if(q.candidate&&gain(q)>=gain(prior)-1e-8&&q.summary.depth?.eligible&&q.summary.depth.gain>1e-6){
         result={...q,summary:{...q.summary,donor:prior.summary.donor,groups:(prior.summary.groups??0)+q.summary.groups,accepted:[...prior.summary.accepted,...q.summary.accepted],stats:{initial:prior.summary.stats??{},depth:q.summary.stats}}};route=nextRoute;
       }
     }catch(e){alternatives.push({route:route+'+depth-source',parts:null,reason:e.message});}
   }
   const retainedFeatures=featureGuard.compare(result.candidate??incumbent);if(!retainedFeatures.eligible)throw Error('Final retained fascia visibility failed.');
   const tracePreviewExact=featureGuard.compareExact?.(result.candidate??incumbent);if(tracePreviewExact&&!tracePreviewExact.eligible)return {schema,candidate:null,summary:{original:incumbent.placements.length,final:incumbent.placements.length,reason:'Retained preview detail visibility changed in the fixed or estimated guard views; original preserved.',tracePreviewExact,...(featureGuard.diagnostics?{featureGuardSearch:featureGuard.diagnostics()}:{}),physicalFitCertified:false},physicalFitCertified:false,independentCADAccepted:false};
   result.summary={...result.summary,retainedFeatures,...(featureGuard.diagnostics?{featureGuardSearch:featureGuard.diagnostics()}:{}),...(tracePreviewExact?{tracePreviewExact}:{}),selectedRoute:route,alternatives,selection:'Mean exact silhouette gain among completed candidates, each source-guarded against the same original; a further optional estimated hull-depth pass retains all previous geometry and non-regressive assigned silhouettes.'};
   return {...result,schema,physicalFitCertified:false,independentCADAccepted:false};
 }
 return Object.freeze({schema,eligible,run});
});
