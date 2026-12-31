/* Fixed checked source-triangle proposal ranking. Candidate scores never
 * use a fresh crop, estimated scene framing, or native mould-clearance claim. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-native-raster'):root.TechnicCADNativeRaster);if(local)module.exports=api;else root.TechnicExactSourceEvaluator=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,N,R){
 'use strict';
 const scope='Checked pinned LDraw source-triangle silhouettes against the same fixed reference masks. This is a geometric image objective, not calibrated photographic reconstruction or physical fit, assembly or independent LeoCAD acceptance.';
 const round=n=>Math.round(10000*n)/10000;
 function create(prepared,meshes,ground=0,{deltaSource=false,sparseRank=false}={}){
   if(typeof deltaSource!=='boolean'||typeof sparseRank!=='boolean')throw Error('Invalid exact source ranking mode.');
   if(!prepared||prepared.frames?.length!==9||prepared.refs?.length!==9||prepared.registered?.length!==9||!(meshes instanceof Map)||!Number.isFinite(ground)||Math.abs(ground)>100)throw Error('Exact fixed source reference and verified mesh set required.');
   // Capture the camera and mask inputs once; callers cannot alter the
   // ranking objective between the incumbent and a proposal.
   const specs=prepared.frames.flatMap((f,i)=>{const r=prepared.registered[i];return !f.pose.oblique&&r&&!r.clipped&&r.mask.some(Boolean)?[{frame:JSON.parse(JSON.stringify(f)),ref:{id:f.pose.id,basis:prepared.refs[i]?.basis??null,...(prepared.refs[i]?.mask?.method?.startsWith('user-traced')?{sourceMethod:prepared.refs[i].mask.method}:{})},mask:Uint8Array.from(r.mask),foreground:prepared.foregroundRegistered?.[i]?Uint8Array.from(prepared.foregroundRegistered[i].mask):null,foregroundSourceMethod:prepared.foregroundRegistered?.[i]?.sourceMethod??null}]:[];});
   if(!specs.length)throw Error('At least one scoreable straight-on source view is required.');
   const fixed={frames:specs.map(x=>x.frame)},native=R.createRasters(fixed,meshes,ground),cache=new WeakMap();let occupancyIndex=null;
   function measure(models,occupancy=false){const result={views:specs.flatMap((s,i)=>{const mask=occupancy?s.foreground:s.mask;if(!mask)return [];let t=0,m=0,o=0;const v=models[i];for(let j=0;j<mask.length;j++){t+=mask[j]?1:0;m+=v.mask[j]?1:0;o+=mask[j]&&v.mask[j]?1:0;}return [{id:s.ref.id,basis:s.ref.basis,...((occupancy?s.foregroundSourceMethod:s.ref.sourceMethod)?{sourceMethod:occupancy?s.foregroundSourceMethod:s.ref.sourceMethod}:{}),advisory:false,referencePixels:t,modelPixels:v.clipped?null:m,overlapPixels:v.clipped?null:o,iouPercent:v.clipped?null:round(100*o/(t+m-o)),reason:v.clipped?'Model exceeds fixed camera frame.':null}];}),scope,physicalFitCertified:false};if(!occupancy&&specs.some(s=>s.foreground))result.foreground=measure(models,true);return result;}
   function capture(l){if(!Array.isArray(l?.placements)||!l.placements.length||l.placements.length>C.MAX||(l.mount?.groundPlaneStuds??l.ground??0)!==ground)throw Error('Candidate differs from fixed ground or mapped capacity.');const raw=JSON.stringify(l.placements),old=cache.get(l.placements);if(old?.raw===raw)return old;const models=deltaSource?(occupancyIndex?occupancyIndex.raster(l.placements):(occupancyIndex=native.createDelta(l.placements),occupancyIndex.base())):native.raster(l.placements),v={raw,models,score:measure(models)};cache.set(l.placements,v);return v;}
   function score(l){const s=capture(l).score;return {...s,views:s.views.map(v=>({...v})),...(s.foreground?{foreground:{...s.foreground,views:s.foreground.views.map(v=>({...v}))}}:{})};}
   function compare(a,b){return N.compareSourceScores(score(a),score(b));}
   const useSparse=sparseRank&&specs.every(s=>s.mask.length===N.WIDTH*N.HEIGHT&&(!s.foreground||s.foreground.length===N.WIDTH*N.HEIGHT));
   function sparseScore(a,additions){
     const delta=native.rankUnionDelta(a.models,additions,specs);
     const view=(old,q,occupancy)=>{const m=q.clipped?null:old.modelPixels+q.addedPixels,o=q.clipped?null:old.overlapPixels+(occupancy?q.foregroundGain:q.referenceGain);return {...old,modelPixels:m,overlapPixels:o,iouPercent:q.clipped?null:round(100*o/(old.referencePixels+m-o)),reason:q.clipped?'Model exceeds fixed camera frame.':null};};
     const result={...a.score,views:a.score.views.map((v,i)=>view(v,delta[i],false))};
     if(a.score.foreground){let j=0;result.foreground={...a.score.foreground,views:specs.flatMap((s,i)=>s.foreground?[view(a.score.foreground.views[j++],delta[i],true)]:[])};}
     return result;
   }
   function rankAdditions(l,additions){if(!Array.isArray(additions)||!additions.length||l.placements.length+additions.length>C.MAX)throw Error('Invalid exact source additions.');const a=capture(l),after=useSparse?sparseScore(a,additions):measure(R.union(a.models,native.raster(additions))),check=N.compareSourceScores(a.score,after);let recoveredPixels=0,addedExcessPixels=0,gain=0,n=0;for(const [i,x] of a.score.views.entries()){const y=after.views[i];if(x.overlapPixels===null||y.overlapPixels===null)continue;recoveredPixels+=y.overlapPixels-x.overlapPixels;addedExcessPixels+=(y.modelPixels-y.overlapPixels)-(x.modelPixels-x.overlapPixels);gain+=100*(y.overlapPixels/(y.referencePixels+y.modelPixels-y.overlapPixels)-x.overlapPixels/(x.referencePixels+x.modelPixels-x.overlapPixels));n++;}return {...check,gain:n?gain/n:0,recoveredPixels,addedExcessPixels,after:after.views,physicalFitCertified:false};}
   return Object.freeze({score,compare,rankAdditions,scope,hardSourceViews:specs.length,sourceViews:specs.length,stats:()=>({...native.stats(),...(deltaSource?{delta:occupancyIndex?.stats()??null}:{}),...(sparseRank?{sparseRank:useSparse?native.rankStats():null}:{})})});
 }
 return Object.freeze({create,scope});
});
