/* v0.89: original parametric body hypotheses on the shared visual hull.
 * These are local proposal fields and planning landmarks, not LEGO solids. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-vehicle-target'):root.TechnicVehicleTarget);
 if(local)module.exports=api;else root.TechnicCarHypotheses=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(V){
 'use strict';
 const pitch=V.PITCH,round=n=>Math.round(n*100)/100,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),
   median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null;},centre=i=>(i+.5)*pitch;
 const scope='Original exploratory symmetric envelope hypotheses, using silhouette landmarks, explicit smooth/rounded/squared cross-section priors and nominal wheel reservations. Neither a photo-recovered surface nor a prediction of glazing, doors, lamps, mechanical space, materials, connections or physical buildability. Opposite-end evidence is a correlated review view, not calibrated ground truth.';
 const families=[
   {id:'squared',label:'Squared / upright',power:12,roof:.94,lower:.94,shoulder:.58,smoothing:.15},
   {id:'soft-square',label:'Soft-corner touring',power:8,roof:.91,lower:.88,shoulder:.56,smoothing:.30},
   {id:'rounded',label:'Rounded body',power:5,roof:.85,lower:.84,shoulder:.55,smoothing:.45},
   {id:'tapered',label:'Tapered shoulders',power:6,roof:.72,lower:.89,shoulder:.52,smoothing:.35},
   {id:'sculpted',label:'Sculpted sports',power:3.5,roof:.70,lower:.76,shoulder:.57,smoothing:.55},
   {id:'angular',label:'Angular wedge',power:9,roof:.68,lower:.91,shoulder:.49,smoothing:.20}
 ].map(Object.freeze);
 const policy=Object.freeze({maxPrimaryLossPoints:4,maxReviewLossPoints:3,minRetainedPercent:55,maxRetainedPercent:98,preferenceBandPoints:.75,
   requiredEvidence:['side','overhead','end']});
 const localIndex=(g,x,y,z)=>(x*g.n[1]+y)*g.n[2]+z;
 const occupied=(g,c,x,y,z)=>x>=0&&x<g.n[0]&&y>=0&&y<g.n[1]&&z>=0&&z<g.n[2]&&c[localIndex(g,x,y,z)]===1;
 function verify(target,plan){
   const d=plan?.dimensions,w=plan?.wheelProposal,g=target?.grid;
   if(target?.schema!=='technic-vehicle-target-v1'||!['technic-car-scale-plan-v1','technic-car-scale-layout-v1'].includes(plan?.schema)||!g||!(g.cells instanceof Uint8Array)||g.cells.length>2000000||g.lo[0]!==0||g.lo[1]!==0||g.n[2]!==-2*g.lo[2]||g.n.reduce((a,b)=>a*b,1)!==g.cells.length||!Array.isArray(target.sections)||target.sections.length!==g.n[0]||
     !Number.isFinite(d?.trackStuds)||d.trackStuds<=0||d?.lengthStuds!==target.dimensions.lengthStuds||d.overallWidthStuds!==target.dimensions.widthStuds||d.heightStuds!==target.dimensions.heightStuds||!Array.isArray(d.axlesStuds)||d.axlesStuds.length!==2||d.axlesStuds.some(a=>!Number.isFinite(a)||a<0||a>d.lengthStuds)||d.axlesStuds[0]>=d.axlesStuds[1]||!Number.isFinite(w?.radiusStuds)||w.radiusStuds<=0||!Number.isFinite(w?.widthStuds)||w.widthStuds<=0||!Array.isArray(w.centres)||w.centres.length!==4||w.centres.some(c=>!Array.isArray(c)||c.length!==3||c.some(n=>!Number.isFinite(n))))throw Error('A matching dimensional plan, wheel proposal and shared 3D target are required.');
   if(d.axlesStuds.some(x=>[-1,1].some(sign=>w.centres.filter(c=>Math.abs(c[0]-x)<.001&&Math.abs(c[1]-w.radiusStuds)<.001&&Math.abs(c[2]-sign*d.trackStuds/2)<.02).length!==1)))throw Error('An aligned symmetric four-wheel package is required.');
 }
 // Derive landmarks without using rail positions or relying on a body-class
 // classifier. All labels represent spatial planning zones, not detected parts.
 function parameters(target,plan){
   verify(target,plan);
   const g=target.grid,d=plan.dimensions,w=plan.wheelProposal,L=d.lengthStuds,H=d.heightStuds,front=target.frontEnd,
     original=target.sections,axles=d.axlesStuds.slice(),r=w.radiusStuds;
   const smooth=original.map((v,i)=>{const neighbors=original.slice(Math.max(0,i-1),i+2).filter(s=>s.samples);return v.samples?median(neighbors.map(s=>s.topStuds)):null;});
   const slice=(a,b,values)=>original.map((s,i)=>({x:s.x,v:values[i]})).filter(s=>s.x>=a*L&&s.x<=b*L&&s.v!==null);
   const left=median(slice(.07,.23,smooth).map(s=>s.v)),right=median(slice(.77,.93,smooth).map(s=>s.v)),
     interior=slice(.12,.88,smooth),peak=interior.slice().sort((a,b)=>b.v-a.v||Math.abs(a.x-L/2)-Math.abs(b.x-L/2)||a.x-b.x)[0];
   const low=Math.min(left??H,right??H),rise=peak?peak.v-low:0;
   let cabin=null;
   if(peak&&left!==null&&right!==null&&rise>=Math.max(.75,H*.12)){
     const high=peak.v,threshold=high-Math.max(.5,rise*.32);let a=Math.floor(peak.x/pitch),b=a;
     while(a>0&&smooth[a-1]!==null&&smooth[a-1]>=threshold)a--;
     while(b<original.length-1&&smooth[b+1]!==null&&smooth[b+1]>=threshold)b++;
     if((b-a+1)*pitch>=Math.max(1.5,L*.08)){
       const foot=(index,dir,deck)=>{
         if(high-deck<Math.max(.5,H*.08))return null;
         let i=index;
         while(i+dir>=0&&i+dir<original.length&&smooth[i+dir]!==null&&Math.abs(i-index)*pitch<L*.26&&smooth[i]>deck+(high-deck)*.22)i+=dir;
         return i!==index&&smooth[index]-smooth[i]>=pitch?{footX:round(original[i].x),crestEdgeX:round(original[index].x),footHeightStuds:round(smooth[i]),crestEdgeHeightStuds:round(smooth[index])}:null;
       };
       const leftFoot=foot(a,-1,left),rightFoot=foot(b,1,right);
       cabin={startX:round(a*pitch),endX:round((b+1)*pitch),crestX:round(peak.x),crestHeightStuds:round(high),
         frontTransition:front==='left'?leftFoot:rightFoot,rearTransition:front==='left'?rightFoot:leftFoot,
         basis:'raised contour over sampled end-deck height(s); not glass segmentation'};
     }
   }
   // Sill is estimated *outside* the longitudinal wheel circles, between
   // axles. End bumpers and low tyre samples must not set floor height.
   const central=original.filter(s=>s.samples&&s.x>axles[0]&&s.x<axles[1]&&axles.every(x=>Math.abs(x-s.x)>r+.25)),
     sill=median(central.map(s=>s.bottomStuds)),profiles=original.map((s,i)=>{
       if(!s.samples)return null;
       let maxHalf=0;const widths=[];
       for(let y=0;y<g.n[1];y++){
         let half=0;
         for(let z=0;z<g.n[2];z++)if(occupied(g,g.cells,i,y,z))half=Math.max(half,Math.abs(centre(z+g.lo[2]))+pitch/2);
         widths.push(half);maxHalf=Math.max(maxHalf,half);
       }
       const shoulderRows=widths.map((v,y)=>({v,y:centre(y+g.lo[1])})).filter(v=>v.v>=maxHalf-pitch/2&&v.y>=s.bottomStuds+(s.topStuds-s.bottomStuds)*.30&&v.y<=s.topStuds+(pitch/2));
       return {x:s.x,bottom:s.bottomStuds,top:s.topStuds,halfWidth:maxHalf,shoulder:median(shoulderRows.map(v=>v.y))??(s.bottomStuds+s.topStuds)/2};
     });
   const arches=axles.map((x,i)=>({role:(i===0)===(front==='left')?'front':'rear',axleX:x,fromX:round(Math.max(0,x-r-.5)),toX:round(Math.min(L,x+r+.5)),
     centreY:r,nominalRadiusStuds:r,reserveRadiusStuds:round(r+.5),tyreWidthStuds:w.widthStuds}));
   const ordered=front==='left'?axles:axles.slice().reverse(),deck=(start,end,height)=>({fromX:round(Math.min(start,end)),toX:round(Math.max(start,end)),heightStuds:height===null?null:round(height)});
   const ends=front==='left'?[0,L]:[L,0],frontDeck=deck(ends[0],ordered[0],front==='left'?left:right),rearDeck=deck(ordered[1],ends[1],front==='left'?right:left);
   const summary={axlesStuds:axles,frontEnd:front,frontDeck,rearDeck,roof:cabin,sillHeightStuds:sill===null?null:round(sill),
     shoulderHeightStuds:profiles.some(Boolean)?round(median(profiles.filter(Boolean).map(p=>p.shoulder))):null,
     arches,featureZones:{frontFascia:deck(ends[0],ends[0]+(front==='left'?1:-1)*Math.min(L*.12,Math.abs(ordered[0]-ends[0])),null),
       rearFascia:deck(ends[1],ends[1]+(front==='left'?-1:1)*Math.min(L*.12,Math.abs(ordered[1]-ends[1])),null),
       sideAccess: cabin?deck(Math.max(axles[0],cabin.startX),Math.min(axles[1],cabin.endX),null):null,
       basis:'suggested search regions only; no lights, glass, door hinges or handles detected'},
     uncertainty:{depth:target.summary.status==='three-axis-estimate'?'estimated-three-axis':'assumed-depth',roof:cabin?'silhouette-transition-estimate':'no distinct raised cabin established',sill:sill===null?'unavailable':'between-wheel contour estimate',wheel:'nominal tyre package; not measured travel',shoulder:'widest estimated cross-section rows; not actual body crease'}};
   // A cabin band outside the axle interval is not evidence of side access.
   if(cabin&&Math.max(axles[0],cabin.startX)>=Math.min(axles[1],cabin.endX))summary.featureZones.sideAccess=null;
   return {summary,profiles};
 }
 function wheelFields(target,plan){
   const g=target.grid,w=plan.wheelProposal,wheel=new Uint8Array(g.cells.length),reserve=new Uint8Array(g.cells.length);
   let occupiedWheel=0,missingWheel=0,reserved=0;
   for(let x=0;x<g.n[0];x++){
     const X=centre(x+g.lo[0]),axles=w.centres.filter(c=>Math.abs(X-c[0])<=w.radiusStuds+.5);
     if(!axles.length)continue;
     for(let y=0;y<g.n[1];y++){
       const Y=centre(y+g.lo[1]),near=axles.map(c=>({c,d:Math.hypot(X-c[0],Y-c[1])})).filter(a=>a.d<=w.radiusStuds+.5);
       for(let z=0;z<g.n[2]&&near.length;z++){
         const Z=centre(z+g.lo[2]),i=localIndex(g,x,y,z),inWheel=near.some(a=>a.d<=w.radiusStuds&&Math.abs(Z-a.c[2])<=w.widthStuds/2),
           inReserve=near.some(a=>Math.abs(Z-a.c[2])<=w.widthStuds/2+.25);
         if(inWheel){if(g.cells[i]){wheel[i]=1;occupiedWheel++;}else missingWheel++;}
         if(inReserve&&g.cells[i]){reserve[i]=1;reserved++;}
       }
     }
   }
   // The grid bounds may cut protruding tyres. Expose analytical envelope
   // disagreement separately rather than pretending in-grid missing counts
   // fully account for out-of-bounds volume.
   const outsideBounds=w.centres.some(c=>c[0]-w.radiusStuds<0||c[0]+w.radiusStuds>target.dimensions.lengthStuds||c[1]-w.radiusStuds<0||c[1]+w.radiusStuds>target.dimensions.heightStuds||Math.abs(c[2])+w.widthStuds/2>target.dimensions.widthStuds/2+.001);
   return {wheel,reserve,summary:{retainedWheelSamples:occupiedWheel,missingWheelSamplesWithinGrid:missingWheel,nominalWheelExtendsPastTargetBounds:outsideBounds,reservedHullSamples:reserved,staticOnly:true}};
 }
 function field(target,params,wheels,family){
   const g=target.grid,body=new Uint8Array(g.cells.length),cells=new Uint8Array(g.cells.length),p=params.profiles,sill=params.summary.sillHeightStuds;
   for(let x=0;x<g.n[0];x++){
     if(!p[x])continue;
     const s=p[x],neighbors=p.slice(Math.max(0,x-2),x+3).filter(Boolean),avg=key=>neighbors.reduce((a,b)=>a+b[key],0)/neighbors.length,
       top=Math.min(s.top,s.top*(1-family.smoothing)+avg('top')*family.smoothing),
       half=Math.min(s.halfWidth,s.halfWidth*(1-family.smoothing)+avg('halfWidth')*family.smoothing),
       // Wheel cylinders are represented independently. In their vicinity,
       // remove the phantom full-width lower side-projection extrusion.
       nearAxle=params.summary.arches.some(a=>Math.abs(s.x-a.axleX)<=a.reserveRadiusStuds),
       bottom=nearAxle&&sill!==null?Math.min(top-pitch*.5,Math.max(s.bottom,sill)):s.bottom,
       shoulder=clamp(s.shoulder,bottom+(top-bottom)*.28,bottom+(top-bottom)*.80),
       centreY=shoulder*.55+(bottom+(top-bottom)*family.shoulder)*.45;
     for(let y=0;y<g.n[1];y++){
       const Y=centre(y+g.lo[1]),upper=Y>=centreY,den=upper?top-centreY:centreY-bottom,
         t=den>0?Math.abs(Y-centreY)/den:2,
         // Superellipse, with an explicit nonzero roof/underbody shoulder
         // width prior. Retain a centre sample at the extremes.
         taper=upper?family.roof:family.lower,
         maxHalf=t<=1?half*Math.pow(Math.max(0,1-Math.pow(t,family.power)),1/family.power)*(1-(1-taper)*t*t):0;
       for(let z=0;z<g.n[2];z++){
         const i=localIndex(g,x,y,z);if(!g.cells[i])continue;
         if(wheels.wheel[i]){cells[i]=1;continue;}
         if(wheels.reserve[i]||Y<bottom||Y>top)continue;
         const Z=Math.abs(centre(z+g.lo[2]));
         if(Z<=Math.max(pitch/2,maxHalf)+1e-8){body[i]=1;cells[i]=1;}
       }
     }
   }
   return {cells,body};
 }
 // Repair missing end rays by widening a contiguous longitudinal shoulder
 // patch, not by sprinkling disconnected samples or restoring the entire
 // hull. A patch must already touch the proposed body at every X station,
 // lie in the source hull, and avoid the static wheel reservation.
 function repairEnd(target,shape,wheels){
   const g=target.grid,[nx,ny,nz]=g.n,mid=-g.lo[2],budget=Math.floor(target.occupied*.06),minimumSpan=3;
   let added=0,patches=0,unresolved=0;
   if(!target.evidence.end.constrained)return {addedSamples:0,patches:0,unresolvedEndRayPairs:0,budgetSamples:budget};
   const present=(y,z)=>{for(let x=0;x<nx;x++)if(occupied(g,shape.cells,x,y,z))return true;return false;};
   const targetRay=(y,z)=>{for(let x=0;x<nx;x++)if(occupied(g,g.cells,x,y,z))return true;return false;};
   // Positive-Z ray, mirrored exactly across the common centre plane.
   // Move outwards so each repaired ray becomes support for its neighbour.
   for(let y=0;y<ny;y++)for(let z=mid;z<nz;z++){
     const mirror=nz-1-z;
     if(!targetRay(y,z)||present(y,z))continue;
     const slots=Array(nx).fill(null);
     for(let x=0;x<nx;x++){
       if(!occupied(g,g.cells,x,y,z)||!occupied(g,g.cells,x,y,mirror))continue;
       let inner=z-1;
       while(inner>=mid&&!occupied(g,shape.body,x,y,inner))inner--;
       if(inner<mid||!occupied(g,shape.body,x,y,nz-1-inner))continue;
       const fill=[];
       for(let q=inner+1;q<=z;q++){
         const ids=[localIndex(g,x,y,q),localIndex(g,x,y,nz-1-q)];
         if(ids.some(i=>!g.cells[i]||wheels.reserve[i])){fill.length=0;break;}
         for(const i of ids)if(!shape.body[i])fill.push(i);
       }
       if(fill.length)slots[x]=fill;
     }
     let best=null;
     // At least 1.5 studs of contiguous support, so no one-sample islands.
     // Prefer the lowest-cost supported attachment with a deterministic tie.
     for(let x=0;x<=nx-minimumSpan;x++){
       const rows=slots.slice(x,x+minimumSpan);if(rows.some(r=>!r))continue;
       const ids=rows.flat(),cost=ids.length;
       if(added+cost>budget)continue;
       if(!best||cost<best.cost||cost===best.cost&&Math.abs(x-nx/2)<Math.abs(best.x-nx/2))best={ids,cost,x};
     }
     if(!best){unresolved++;continue;}
     for(const i of best.ids){shape.body[i]=1;shape.cells[i]=1;}added+=best.cost;patches++;
   }
   return {addedSamples:added,patches,unresolvedEndRayPairs:unresolved,budgetSamples:budget,minimumLongitudinalSpanStuds:minimumSpan*pitch};
 }
 // Keep lower-boundary uncertainty separate from upper-body agreement.
 // The reference hull can include shadow/underbody rays between tyres. We
 // cannot classify those rays as material or "repair" them with ground-level
 // bodywork. This diagnostic compares derived hull projections, not photos.
 function upperReview(target,cells,sill){
   if(sill===null||sill<=0)return null;
   const g=target.grid,[nx,ny,nz]=g.n,rows=(length)=>({target:new Uint8Array(length),model:new Uint8Array(length)}),
     side=rows(nx*ny),end=rows(ny*nz);
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
     const i=localIndex(g,x,y,z);
     if(g.cells[i]){side.target[x*ny+y]=1;end.target[y*nz+z]=1;}
     if(cells[i]){side.model[x*ny+y]=1;end.model[y*nz+z]=1;}
   }
   const tally=(r,yAt)=>{
     let above=0,aboveHit=0,below=0,belowHit=0;
     for(let i=0;i<r.target.length;i++)if(r.target[i]){
       if(centre(yAt(i)+g.lo[1])>=sill){above++;aboveHit+=r.model[i];}
       else{below++;belowHit+=r.model[i];}
     }
     return {aboveTargetSamples:above,aboveMissingSamples:above-aboveHit,aboveCoveragePercent:above?round(100*aboveHit/above):null,
       belowTargetSamples:below,belowMissingSamples:below-belowHit,belowCoveragePercent:below?round(100*belowHit/below):null};
   };
   return {sillHeightStuds:sill,side:tally(side,i=>i%ny),end:tally(end,i=>Math.floor(i/nz)),scope:'Coverage of the intersected hull projection above/below estimated sill; not an independently segmented body or shadow mask.'};
 }
 function evidence(target,quality){
   const keys=policy.requiredEvidence.filter(k=>target.summary.closure[k]),baseline=target.summary.closure;
   const losses=keys.map(k=>({view:k,lossPoints:round(baseline[k].intersectionOverUnionPercent-quality.projections[k].intersectionOverUnionPercent)}));
   const review=baseline.corroboratingEnd?round(baseline.corroboratingEnd.intersectionOverUnionPercent-quality.projections.corroboratingEnd.intersectionOverUnionPercent):null;
   const reasons=[];
   if(keys.length!==policy.requiredEvidence.length)reasons.push('Depth evidence incomplete; no preferred sculpted candidate.');
   if(target.summary.warnings.length&&keys.some(k=>baseline[k].coveragePercent<90))reasons.push('Source closure is below the review threshold.');
   if(quality.outsideSamples!==0)reasons.push('Outside the shared target.');
   if(!quality.occupiedSamples||quality.retainedTargetPercent<policy.minRetainedPercent)reasons.push('Excessive hull removal.');
   if(quality.retainedTargetPercent>policy.maxRetainedPercent)reasons.push('Insufficient geometric difference from the baseline.');
   if(losses.some(l=>l.lossPoints>policy.maxPrimaryLossPoints))reasons.push('Primary projection loss exceeds four points.');
   if(review!==null&&review>policy.maxReviewLossPoints)reasons.push('Opposite-end review loss exceeds three points.');
   return {losses,reviewLossPoints:review,meanPrimaryLossPoints:round(losses.reduce((a,b)=>a+b.lossPoints,0)/Math.max(1,losses.length)),eligible:!reasons.length,reasons};
 }
 function generate(target,plan){
   const params=parameters(target,plan),wheels=wheelFields(target,plan),candidates=[];
   for(const f of families){
     const shape=field(target,params,wheels,f),initial=V.compareField(target,shape.cells),repair=repairEnd(target,shape,wheels),quality=V.compareField(target,shape.cells),review=evidence(target,quality),upper=upperReview(target,shape.cells,params.summary.sillHeightStuds),
       bodySamples=shape.body.reduce((a,b)=>a+b,0);
     if(!bodySamples){review.eligible=false;review.reasons.push('No proposed body samples.');}
     // A separately labelled upper-body preview is allowed only if unresolved
     // full end evidence is concentrated below the estimated sill. It never
     // replaces the fallback for whole-vehicle generation or certification.
     const conditional=!!(target.summary.status==='three-axis-estimate'&&upper&&bodySamples&&quality.outsideSamples===0&&
       quality.retainedTargetPercent>=policy.minRetainedPercent&&quality.retainedTargetPercent<=policy.maxRetainedPercent&&
       upper.side.aboveCoveragePercent>=96&&upper.end.aboveCoveragePercent>=96&&
       upper.end.belowMissingSamples>0&&upper.end.belowMissingSamples>=.9*(upper.end.belowMissingSamples+upper.end.aboveMissingSamples)&&
       review.losses.find(l=>l.view==='overhead')?.lossPoints<=policy.maxPrimaryLossPoints&&
       policy.requiredEvidence.every(k=>target.summary.closure[k]?.coveragePercent>=90));
     candidates.push({id:f.id,label:f.label,genome:{...f},cells:shape.cells,bodyCells:shape.body,
       summary:{id:f.id,label:f.label,genome:{power:f.power,roofTaper:f.roof,lowerTaper:f.lower,shoulderFraction:f.shoulder,profileSmoothing:f.smoothing},bodySamples,quality,upperReview:upper,conditionalUpperPreview:conditional,repair:{...repair,initialEndIoU:initial.projections.end?.intersectionOverUnionPercent??null,finalEndIoU:quality.projections.end?.intersectionOverUnionPercent??null},review,physicalFitCertified:false}});
   }
   // A projection match cannot identify the actual unseen shape. Prefer
   // more sculpting only within a declared band of best primary evidence.
   const eligible=candidates.filter(c=>c.summary.review.eligible),bestLoss=eligible.length?Math.min(...eligible.map(c=>c.summary.review.meanPrimaryLossPoints)):Infinity,
     best=eligible.filter(c=>c.summary.review.meanPrimaryLossPoints<=bestLoss+policy.preferenceBandPoints).sort((a,b)=>a.summary.quality.retainedTargetPercent-b.summary.quality.retainedTargetPercent||a.summary.review.meanPrimaryLossPoints-b.summary.review.meanPrimaryLossPoints||a.id.localeCompare(b.id))[0];
   const conditional=candidates.filter(c=>c.summary.conditionalUpperPreview).sort((a,b)=>
     a.summary.review.meanPrimaryLossPoints-b.summary.review.meanPrimaryLossPoints||a.summary.quality.retainedTargetPercent-b.summary.quality.retainedTargetPercent||a.id.localeCompare(b.id));
   const conditionalBest=conditional.filter(c=>c.summary.review.meanPrimaryLossPoints<=((conditional[0]?.summary.review.meanPrimaryLossPoints??0)+policy.preferenceBandPoints))
     .sort((a,b)=>a.summary.quality.retainedTargetPercent-b.summary.quality.retainedTargetPercent||a.id.localeCompare(b.id))[0];
   const baseline={id:'visual-hull',label:'Original visual hull (fallback)',cells:target.grid.cells,bodyCells:null,summary:{id:'visual-hull',label:'Original visual hull (fallback)',quality:V.compareField(target,target.grid.cells),review:{eligible:true,reasons:[]},physicalFitCertified:false}};
   return {schema:'technic-vehicle-shape-study-v1',target,parameters:params,candidates:[baseline,...candidates],selectedId:best?.id||baseline.id,conditionalPreviewId:best?null:conditionalBest?.id||null,wheelFields:wheels,
     summary:{schema:'technic-vehicle-shape-study-v1',status:best?'exploratory-shape-preferred':'visual-hull-fallback',selectedId:best?.id||baseline.id,selectedLabel:best?.label||baseline.label,conditionalPreviewId:best?null:conditionalBest?.id||null,conditionalPreviewLabel:best?null:conditionalBest?.label||null,parameters:params.summary,wheelReview:wheels.summary,
       selectionPolicy:{...policy,basis:'Reject candidates outside declared projection/volume floors; among the best primary evidence band prefer more carved volume. Opposite end is a separate review gate. Not a measured correctness ranking. If whole-vehicle gates fail, a distinct review-only upper-body candidate can be shown when above-sill hull coverage is at least 96% and at least 90% of missing end rays are below the estimated sill. This never promotes the candidate.'},
       candidates:[baseline,...candidates].map(c=>c.summary),scope,physicalFitCertified:false}};
 }
 function guides(study,id,ground=0){
   const c=study.candidates.find(c=>c.id===id);if(!c)throw Error('Unknown shape hypothesis.');
   const t=study.target,g=t.grid,f={...t,grid:{...g,cells:c.cells}},out=V.guides(f,ground);
   // Join neighbouring ridge samples for clearer longitudinal definition.
   const lines=out.lines,point=(x,y,z)=>[centre(x+g.lo[0]),centre(y+g.lo[1])+ground,centre(z+g.lo[2])];
   for(const sign of [-1,1]){
     let last=null,lastRoof=null;
     for(let x=0;x<g.n[0];x++){
       let ridge=null,roof=null;
       for(let y=0;y<g.n[1];y++)for(let z=0;z<g.n[2];z++)if(occupied(g,c.cells,x,y,z)){
         const zz=centre(z+g.lo[2]);if(Math.sign(zz)!==sign)continue;
         if(!ridge||Math.abs(zz)>Math.abs(centre(ridge[2]+g.lo[2]))+1e-8||(Math.abs(zz)===Math.abs(centre(ridge[2]+g.lo[2]))&&y>ridge[1]))ridge=[x,y,z];
         if(!roof||y>roof[1]||(y===roof[1]&&Math.abs(zz)<Math.abs(centre(roof[2]+g.lo[2]))))roof=[x,y,z];
       }
       if(ridge&&last)lines.push([point(...last),point(...ridge)]);
       if(roof&&lastRoof)lines.push([point(...lastRoof),point(...roof)]);
       last=ridge;lastRoof=roof;
     }
   }
   return {colour:[.29,.86,.45],lines};
 }
 return Object.freeze({generate,parameters,guides,policy});
});
