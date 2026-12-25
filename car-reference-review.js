/* Nine-view evidence: five orthogonal references and four appearance views.
 * AI sheet cells are correlated estimates, never independent measurements. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-reference-sheet'):root.TechnicCarReferenceSheet,local?require('./car-photo-model'):root.TechnicCarPhoto);if(local)module.exports=api;else root.TechnicCarReferenceReview=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Sheet,Core){
 'use strict';
 const defaults=Object.freeze({side:2,front:0,top:8,otherSide:6,otherEnd:4,sideDirection:'left',otherSideDirection:'right',topDirection:'left'});
 const round=n=>Math.round(n*1000)/1000,clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const scope='Generated or imported views are estimates. Five straight-on views can constrain proportions after review; the other four are perspective appearance references, not calibrated geometry. No physical or exact visual certification.';
 function inspect(tiles,selection={},tolerance=55){
   if(!Array.isArray(tiles)||tiles.length!==9)throw Error('Nine reference views are required.');
   const sel={...defaults,...selection},assignments={side:'side',front:'front',top:'top',otherSide:'side',otherEnd:'front'},roles=Object.keys(assignments);
   const chosen=roles.filter(k=>sel[k]!==null&&sel[k]!==undefined).map(k=>sel[k]);
   if(chosen.some(i=>!Number.isInteger(i)||i<0||i>8)||new Set(chosen).size!==chosen.length||['side','front','top'].some(k=>sel[k]===null||sel[k]===undefined))throw Error('Choose different cells for each straight-on reference.');
   if(['sideDirection','otherSideDirection','topDirection'].some(k=>!['left','right'].includes(sel[k])))throw Error('Check the reference front directions.');
   const profiles={},views=tiles.map((tile,index)=>{
     const role=roles.find(k=>sel[k]===index)||'perspective',pixels=tile.pixels||tile,record={index,label:Sheet.views[index],role,usable:false,method:null,aspect:null,colour:null,reason:null};
     try{
       if(role==='perspective'){
         // Never use these perspective extents for dimensions. A side-like
         // extraction can supply a rough paint swatch; otherwise this cell
         // remains useful for the user's visual review and manual design.
         const a=Sheet.appearance(pixels,Core,tolerance);record.usable=true;record.method=a.method;record.aspect=a.aspect;record.palette=a.palette;record.colour=a.palette[0]?.colour||null;
       }else{
         const a=Sheet.analyse(pixels,assignments[role],Core,tolerance);profiles[role]=a.profile;record.usable=true;record.method=a.method;record.aspect=round(a.profile.bounds.width/a.profile.bounds.height);record.colour=a.profile.colour||null;if(assignments[role]==='side'&&!a.profile.wheels)record.reason='Wheel landmarks need review.';
       }
     }catch(e){record.reason=role==='perspective'?'Visual reference only; foreground extraction uncertain.':e.message;}
     return record;
   });
   const evidence={schema:'technic-nine-view-evidence-v1',selection:sel,views,scope,physicalFitCertified:false};
   // Profile arrays are kept in browser memory only. The exported record
   // contains concise evidence, not image pixels or reference image data.
   return {profiles,evidence};
 }
 function reconcile(review,primary,wheels,{frontProfile=null,topProfile=null,frontDirection='left',allowSide=true,allowEnd=true}={}){
   const notes=[],selection=review.evidence.selection,p=review.profiles,primaryBounds=primary.bounds;
   let designProfile=primary,endWidthRatio=null,side={used:false,reason:'Opposite side not available.'},end={used:false,reason:'Second end not available.'};
   if(allowSide&&p.otherSide?.wheels&&wheels&&Number.isFinite(wheels.diameter)&&wheels.diameter>0){
     const other=p.otherSide,b=other.bounds,flip=frontDirection!==selection.otherSideDirection;
     const normalized=(v,box)=> (box.bottom-v)/box.width,at=(i)=>Math.round(i*(b.width-1)/Math.max(1,primaryBounds.width-1)),otherAt=i=>flip?b.width-1-at(i):at(i);
     const normalizedWheel=(w,b)=>[(w.leftX-b.left)/b.width,(w.rightX-b.left)/b.width,w.diameter/b.width];
     const a=normalizedWheel(wheels,primaryBounds),o=normalizedWheel(other.wheels,b),aligned=flip?[1-o[1],1-o[0],o[2]]:o;
     const heightError=Math.abs(primaryBounds.height/primaryBounds.width-b.height/b.width),axleError=Math.max(Math.abs(a[0]-aligned[0]),Math.abs(a[1]-aligned[1])),diameterError=Math.abs(a[2]-aligned[2]);
     const samples=primary.top.map((t,i)=>normalized(other.top[otherAt(i)],b)),usable=samples.every(Number.isFinite);
     const contourError=usable?samples.reduce((sum,y,i)=>sum+Math.abs(y-normalized(primary.top[i],primaryBounds)),0)/samples.length:Infinity;
     side={used:false,heightError:round(heightError),axleError:round(axleError),diameterError:round(diameterError),contourError:usable?round(contourError):null,reason:'Opposite-side proportions disagree or are incomplete; retain selected side.'};
     if(usable&&heightError<=.045&&axleError<=.065&&diameterError<=.045&&contourError<=.04){
       // Blend only the upper edge; keep actual primary silhouette bounds,
       // all wheel landmarks and tyre/ground contour from selected input.
       designProfile={...primary,top:primary.top.map((t,i)=>clamp(t*.75+(primaryBounds.bottom-samples[i]*primaryBounds.width)*.25,primaryBounds.top,primary.bottom[i]))};
       side={...side,used:true,reason:'Matched opposite-side outline (25% upper contour blend). Selected wheel and ground landmarks retained.'};
     }
   }else if(!allowSide)side.reason='Real replacement side photo takes precedence.';
   if(allowEnd&&frontProfile&&p.otherEnd){
     const a=frontProfile.bounds.width/frontProfile.bounds.height,b=p.otherEnd.bounds.width/p.otherEnd.bounds.height,disagreement=Math.abs(a-b)/Math.max(a,b);
     end={used:disagreement<=.12,disagreement:round(disagreement),primaryRatio:round(a),secondaryRatio:round(b),reason:disagreement<=.12?'End width ratios agree; use their mean.':'End width ratios disagree; use selected end alone.'};
     if(end.used){
       const mean=(a+b)/2;
       if(topProfile){
         const sideHeight=primaryBounds.height/primaryBounds.width,topWidth=topProfile.bounds.height/topProfile.bounds.width,delta=r=>Math.abs(r*sideHeight-topWidth)/Math.max(r*sideHeight,topWidth);
         end.primaryTopDisagreement=round(delta(a));end.meanTopDisagreement=round(delta(mean));
         if(delta(mean)>.22&&delta(a)<=.22)end={...end,used:false,reason:'The averaged ends would conflict with overhead width by over 22%; retain selected end and report the disagreement.'};
       }
       if(end.used)endWidthRatio=mean;
     }
   }else if(!allowEnd)end.reason='Real replacement end photo takes precedence.';
   if(!side.used)notes.push(side.reason);if(!end.used)notes.push(end.reason);
   return {designProfile,endWidthRatio,side,end,notes};
 }
 function paintSuggestion(review,primary){
   const swatch=primary?.colour;if(!swatch)return {colour:null,used:[],reason:'No primary paint swatch.'};
   const matches=review.evidence.views.filter(v=>v.role==='perspective').map(v=>({index:v.index,sample:(v.palette||[]).filter(p=>p.fraction>=.08&&distance(p.colour,swatch)<=65).sort((a,b)=>b.fraction-a.fraction)[0]})).filter(v=>v.sample);
   // A corroborated, small blend, never let perspective/window shadows
   // overturn the selected primary-side colour.
   if(matches.length<2)return {colour:swatch.slice(),used:[],reason:'Retain selected side paint; fewer than two similar perspective swatches.'};
   return {colour:swatch.map((v,k)=>Math.round(.8*v+.2*matches.reduce((n,a)=>n+a.sample.colour[k],0)/matches.length)),used:matches.map(v=>v.index),reason:'Perspective views corroborate approximate preview paint (20% blend).'};
 }
 return Object.freeze({defaults,inspect,reconcile,paintSuggestion});
});
