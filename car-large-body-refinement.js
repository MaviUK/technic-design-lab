/* Local opt-in refinement, based on four explicitly assigned uploaded views. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-large-body-donor'):root.TechnicLargeBodyDonor,local?require('./car-body-graft'):root.TechnicBodyGraft,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-accuracy'):root.TechnicCarAccuracy,local?require('./car-large-body-late'):root.TechnicLargeBodyLate);if(local)module.exports=api;else root.TechnicLargeBodyRefinement=api;})(typeof globalThis!=='undefined'?globalThis:this,function(D,G,N,A,L){'use strict';
 const schema='technic-large-body-local-refinement-v1',required=['front','left','rear','overhead'];
 function eligible(prepared){return required.every(id=>prepared?.frames?.some((f,i)=>f.pose.id===id&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.registered[i].mask.some(Boolean)));}
 async function run(job,meshes,progress=()=>{}){
   const {base,incumbent,target,source}=job??{};
   if(!base||!incumbent||!target||!source||!A.preservesSeed(base,incumbent)||incumbent.placements.length>500||!incumbent.bodyFirstStudy)throw Error('Generate an ordinary body-first model before refinement.');
   const fixed=N.prepare(target,source);if(!eligible(fixed))throw Error('Four assigned, scoreable uploaded views (side, overhead, front, rear) are required. AI-derived views do not count.');
   const gain=r=>{const v=r.summary.exactSource?.views.filter(x=>!x.advisory&&Number.isFinite(x.after)&&Number.isFinite(x.before))||[];return r.candidate&&v.length?v.reduce((n,x)=>n+x.after-x.before,0)/v.length:0;};
   let result={candidate:null,summary:{original:incumbent.placements.length,final:incumbent.placements.length,physicalFitCertified:false}},route='none';const alternatives=[];
   progress('Generating a larger connected contour proposal…');
   try{const first=D.generate(base,progress);
     progress('Checking protected exterior, fixed source silhouettes and newly introduced non-mating surfaces…');
     const q=await G.run({incumbent,candidate:first},fixed,meshes,progress);alternatives.push({route:'upper-first',parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource});if(gain(q)>0){result=q;route='upper-first';}
   }catch(e){alternatives.push({route:'upper-first',parts:null,reason:e.message});}
   // A second independently generated proposal may help where the first
   // contour order cannot recover much reference area. Each competes from
   // the identical original, never from a weaker accepted candidate.
   if(gain(result)<5){
     progress('Trying an independent side-first, fixed-view-ranked contour order…');
     try{const second=D.generate(base,progress,N.sourceEvaluator(fixed)),q=await G.run({incumbent,candidate:second},fixed,meshes,progress);
       alternatives.push({route:'side-first-ranked',parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource});
       if(gain(q)>gain(result)){result=q;route='side-first-ranked';}
     }catch(e){alternatives.push({route:'side-first-ranked',parts:null,reason:e.message});}
   }
   if(gain(result)<5){
     progress('Checking additional supported contours on the unchanged original…');
     try{const q=await L.run(incumbent,fixed,meshes,source,progress);alternatives.push({route:'late-contour',parts:q.candidate?.placements.length??null,meanGain:gain(q),source:q.summary.exactSource});if(gain(q)>gain(result)){result=q;route='late-contour';}}
     catch(e){alternatives.push({route:'late-contour',parts:null,reason:e.message});}
   }
   result.summary={...result.summary,selectedRoute:route,alternatives,selection:'Mean exact silhouette gain among completed candidates, each independently non-regressive against the same original.'};
   return {...result,schema,physicalFitCertified:false,independentCADAccepted:false};
 }
 return Object.freeze({schema,eligible,run});
});
