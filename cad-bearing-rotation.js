/* v0.51: phase-resolved, sampled transverse CAD axle / intended bore
 * sections. A circle sensitivity diagnostic is not replacement geometry. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,
   local?require('./cad-frame-clearance'):root.TechnicCadFrameClearance);
 if(local)module.exports=api;else root.TechnicCadBearingRotation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Frame){
 'use strict';
 const schema='technic-cad-bearing-rotation-review-v1',N=720,EPS=1e-8,TOL=1e-5,DEPTHS=[-.45,-.35,-.2,0,.2,.35,.45],
   round=x=>{const y=Math.round(x*1e6)/1e6;return Object.is(y,-0)?0:y;},quant=x=>Math.round(x*1e8)/1e8,
   fail=x=>{throw Error(x);},cross=(a,b)=>a[0]*b[1]-a[1]*b[0],
   rays=Array.from({length:N},(_,i)=>[Math.cos(2*Math.PI*i/N),Math.sin(2*Math.PI*i/N)]);
 function slice(triangles,z,offsetX=0,flip=false){
   const out=[];
   for(const t of triangles){
     const p=t.map(v=>[v[0]-offsetX,flip?-v[1]:v[1],v[2]]),hits=[];
     const add=p=>{if(!hits.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<EPS))hits.push(p);};
     const addSegment=(a,b)=>{if(Math.hypot(a[0]-b[0],a[1]-b[1])>EPS)out.push([a,b]);};
     if(p.every(v=>Math.abs(v[2]-z)<=EPS)){for(let i=0;i<3;i++)addSegment(p[i],p[(i+1)%3]);continue;}
     for(let i=0;i<3;i++){
       const a=p[i],b=p[(i+1)%3],da=a[2]-z,db=b[2]-z;
       if(Math.abs(da)<=EPS)add(a.slice(0,2));
       if((da<-EPS&&db>EPS)||(da>EPS&&db<-EPS)){const k=da/(da-db);add([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]);}
     }
     if(hits.length===2)addSegment(hits[0],hits[1]);
   }
   if(!out.length)fail('No transverse CAD surface at requested plane.');
   return out;
 }
 function profile(segments,inner){
   // For a centred round bore use nearest positive surface intersection.
   // For an axle use farthest. Both must cover every ray with plausible
   // radii; gaps or a mismatched axle cross-section are not filled in.
   const radii=rays.map(u=>{
     let r=inner?Infinity:-Infinity;
     const accept=t=>{if(t>EPS)r=inner?Math.min(r,t):Math.max(r,t);};
     for(const [a,b] of segments){
       const v=[b[0]-a[0],b[1]-a[1]],det=cross(u,v);
       if(Math.abs(det)<1e-12){if(Math.abs(cross(u,a))<EPS&&Math.abs(cross(u,b))<EPS){accept(a[0]*u[0]+a[1]*u[1]);accept(b[0]*u[0]+b[1]*u[1]);}continue;}
       const q=cross(a,v)/det,s=cross(a,u)/det;if(s>=-EPS&&s<=1+EPS)accept(q);
     }
     if(!Number.isFinite(r))fail('Incomplete radial section coverage.');
     return quant(r);
   });
   const min=Math.min(...radii),max=Math.max(...radii);
   if(inner?(min<.26||max>.45):(min<.08||max>.31||max-min<.07))
     fail(inner?'Unexpected round bore section dimensions.':'Axle section not validated as a cross-shaped profile.');
   return {radii,min,max};
 }
 function phaseStudy(bore,axle){
   if(bore.length!==N||axle.length!==N||![...bore,...axle].every(x=>Number.isFinite(x)&&x>0))fail('Invalid radial profile grid.');
   const fine=[],coarse=[],witness=[];
   // For each sampled rotation, compare matching common transverse rays;
   // the coarser replay is exactly every second phase and ray.
   for(let k=0;k<N;k++){
     let lo=Infinity,lc=Infinity,at=0;
     for(let i=0;i<N;i++){
       const gap=bore[i]-axle[(i-k+N)%N];
       if(gap<lo){lo=gap;at=i;}
       if(!(k%2)&&!(i%2))lc=Math.min(lc,gap);
     }
     fine.push(lo);witness.push(at);if(!(k%2))coarse.push(lc);
   }
   return {fine,coarse,witness,circleGap:Math.max(...bore)-Math.max(...axle)};
 }
 const classification=g=>g<-TOL?'negative':g>TOL?'positive':'near-zero';
 function counts(gaps){const out={negative:0,'near-zero':0,positive:0};for(const g of gaps)out[classification(g)]++;return out;}
 function axleTriangles(mesh){
   const f=mesh?.faces;if(!(Array.isArray(f)||ArrayBuffer.isView(f))||!f.length||f.length%12||f.length>12*12000)fail('Missing or invalid bounded axle mesh.');
   const ts=[];for(let i=0;i<f.length;i+=12){const t=[0,3,6].map(j=>[f[i+j+1]/20,f[i+j+2]/20,f[i+j]/20]);if(t.some(p=>!p.every(Number.isFinite)))fail('Non-finite axle mesh.');ts.push(t);}return ts;
 }
 function analyse(raw,axial,frame,meshes={}){
   const parts=new Map(raw.map(C.place).map(p=>[p.id,p])),station=new Map(),axles=new Map(),
     profiles=new Map(),trials=new Map(),pairs=[],unchecked=frame.unchecked.filter(p=>p.intendedBearingMate).map(p=>({...p,reason:'Prior exact CAD coverage missing.'}));
   const read=(key,fn)=>{if(!profiles.has(key))profiles.set(key,fn());return profiles.get(key);};
   for(const p of frame.bearingPairs){
     const a=parts.get(p.movingId),b=parts.get(p.stationaryId),base={movingId:a.id,stationaryId:b.id,partIds:[a.part,b.part],portIndex:p.portIndex,previousEnvelopeStatus:p.status};
     try{
       if(Math.abs(a.axis[2])!==1||Math.abs(b.axis[2])!==1)fail('Only parallel cardinal Z bearing axes supported.');
       const validated=axial.models.find(m=>m.id===a.part&&m.sourceAxis==='X');
       if(!validated)fail('Exact axle source axis was not validated by axial review.');
       if(!station.has(b.part))station.set(b.part,Frame.extract(b.part,meshes[b.part],b.def));
       if(!axles.has(a.part))axles.set(a.part,axleTriangles(meshes[a.part]));
       const host=station.get(b.part),center=host.boreSectionChecks[p.portIndex]?.localCenterStuds;
       if(!center)fail('Missing validated bore anchor.');
       if(Math.hypot(a.position[0]-b.position[0]-b.along[0]*center[0],a.position[1]-b.position[1]-b.along[1]*center[0])>EPS)fail('Axle and bearing centres do not coincide.');
       const [lo,hi]=p.shiftRangeStuds,shifts=[...new Set([lo,(lo+hi)/2,hi].map(quant))];
       const fine=Array(N).fill(Infinity),coarse=Array(N/2).fill(Infinity),sectionRows=[],best={gap:Infinity};
       let circle=Infinity;
       for(const depth of DEPTHS){
         const bp=read('b:'+b.part+':'+p.portIndex+':'+depth,()=>profile(slice(host.triangles.map(t=>t.pts),depth,center[0]),true));
         for(const shift of shifts){
           const z=quant((b.position[2]+b.axis[2]*depth-a.position[2]-shift)/a.axis[2]),flip=a.axis[2]!==b.axis[2],
             ap=read('a:'+a.part+':'+z+':'+flip,()=>profile(slice(axles.get(a.part),z,0,flip),false));
           const key=bp.radii.join(',')+'|'+ap.radii.join(',');
           if(!trials.has(key))trials.set(key,phaseStudy(bp.radii,ap.radii));
           const trial=trials.get(key);
           for(let k=0;k<N;k++){
             if(trial.fine[k]<fine[k])fine[k]=trial.fine[k];
             if(trial.fine[k]<best.gap)Object.assign(best,{gap:trial.fine[k],bearingDepthStuds:depth,shaftShiftStuds:shift,axleLocalSectionStuds:z,phaseDegrees:k*.5,rayDegrees:trial.witness[k]*.5});
             if(!(k%2))coarse[k/2]=Math.min(coarse[k/2],trial.coarse[k/2]);
           }
           circle=Math.min(circle,trial.circleGap);
           sectionRows.push({bearingDepthStuds:depth,shaftShiftStuds:shift,axleLocalSectionStuds:z,boreMinRadiusStuds:round(bp.min),boreMaxRadiusStuds:round(bp.max),
             axleMinRadiusStuds:round(ap.min),axleMaxRadiusStuds:round(ap.max),worstSampledRadialGapStuds:round(Math.min(...trial.fine)),circularSensitivityGapStuds:round(trial.circleGap)});
         }
       }
       const f=counts(fine),c=counts(coarse),disagreements=coarse.filter((g,i)=>classification(g)!==classification(fine[i*2])).length;
       pairs.push({...base,status:f.negative?'sampled-negative-radial-gap':f['near-zero']?'sampled-near-zero-gap':'sampled-positive-radial-gap',
         finePhaseCounts:f,coarsePhaseCounts:c,sharedPhaseDisagreements:disagreements,sectionCombinations:sectionRows.length,sections:sectionRows,
         worstWitness:{...best,gap:round(best.gap),gapMm:round(8*best.gap)},circularSensitivityMinimumGapStuds:round(circle),circularSensitivityClassification:classification(circle),
         fineMinimumGapByPhaseStuds:fine.map(round)});
     }catch(e){unchecked.push({...base,reason:String(e.message).slice(0,180)});}
   }
   return {schema,release:frame.release,counts:{checked:pairs.length,unchecked:unchecked.length,negativeGapPairs:pairs.filter(p=>p.finePhaseCounts.negative).length,
     noNegativeCircleSensitivityPairs:pairs.filter(p=>p.circularSensitivityClassification!=='negative').length},
     pairs,unchecked,settings:{phaseCount:N,rayCount:N,phaseStepDegrees:.5,coarsePhaseCount:N/2,coarseRayCount:N/2,coarseStepDegrees:1,
       bearingDepthsStuds:DEPTHS,shaftShiftSamples:'minimum, midpoint, maximum',numericClassificationToleranceStuds:TOL},
     scope:'Concentric transverse CAD surface rays at seven bearing depths, three conditional shaft positions and two nested rotation/ray grids. Phase zero is an arbitrary relative profile reference, not timed gearbox motion.',
     interpretation:'Circular sensitivity replaces only the sampled bore radius by its largest observed radius at each plane, retaining the axle profile. This counterfactual illustrates facet sensitivity, not a fitted or measured bore, tolerance adjustment or collision clearance.',
     limitations:'Sampled radial surface gap, not exact closed-solid containment or continuous phase/depth/travel proof. No assumptions about manufacturing tolerance, friction, eccentricity, lateral load or deformation. Negative CAD gaps and previous surface-envelope warnings remain visible. Physical fit and buildability are unverified.',
     physicalVerification:'not-tested',buildabilityPromoted:false};
 }
 return Object.freeze({schema,slice,profile,phaseStudy,analyse});
});
