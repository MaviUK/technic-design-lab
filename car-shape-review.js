/* Whole-vehicle orthographic nominal envelope comparison. This is a
 * geometry diagnostic, not an image likeness score or physical-fit claim. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections);if(local)module.exports=api;else root.TechnicCarShapeReview=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const STEP=.5,round=n=>Math.round(n*100)/100,percent=(n,d)=>d?round(100*n/d):0;
 const scope='Half-stud sample grid comparing the union of nominal part envelopes with the complete target side and overhead silhouettes. Circular radial envelopes are projected as circles where applicable; holes and rounded mould details are not reconstructed. Missing and protruding projected area are counted. Not a visual similarity percentage, 3D reconstruction or physical certification.';
 function profile(stations,x){const lo=Math.floor(x),hi=Math.min(stations.length-1,lo+1),a=stations[lo],b=stations[hi],t=x-lo;return {top:a.top+(b.top-a.top)*t,bottom:a.bottom+(b.bottom-a.bottom)*t,width:a.planWidth+(b.planWidth-a.planWidth)*t};}
 // Fixed longitudinal zones, independent of model occupancy and camera crop.
 function regionBands(layout){
   const L=layout.dimensions.lengthStuds,a=layout.dimensions.axlesStuds;
   if(!Array.isArray(a)||a.length!==2||!a.every(Number.isFinite)||a[0]<=0||a[1]>=L||a[0]>=a[1])return [];
   const gap=(a[1]-a[0])/3,bounds=[0,a[0],a[0]+gap,a[0]+2*gap,a[1],L],names=['front-overhang','front-wheelbase','middle-wheelbase','rear-wheelbase','rear-overhang'];
   if(layout.source?.frontEnd==='right')names.reverse();
   return names.map((region,i)=>({region,start:bounds[i],end:bounds[i+1]}));
 }
 function regionalReview(layout){return review(layout,{includeRegions:true});}
 // Compare exact counts, not rounded display percentages. Each target
 // grid has its own denominator and all out-of-outline cells are charged.
 function preservesRegions(a,b){
   return a.length===b.length&&a.every((v,i)=>{const n=b[i];return v.region===n.region&&v.plane===n.plane&&v.start===n.start&&v.end===n.end&&v.targetSamples===n.targetSamples&&n.coveredSamples>=v.coveredSamples&&n.coveredSamples*(v.targetSamples+v.protrudingSamples)>=v.coveredSamples*(n.targetSamples+n.protrudingSamples)&&(!v.targetSamples?n.protrudingSamples<=v.protrudingSamples:true);});
 }
 function review(layout,{includeOutline=false,includeRegions=false}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||!Array.isArray(layout.placements)||!Array.isArray(layout.target?.stations))throw Error('A captured scale layout is required.');
   const L=layout.dimensions.lengthStuds,g=layout.mount?.groundPlaneStuds??0,s=layout.target.stations;
   if(!Number.isInteger(L)||s.length!==L+1||s.some((t,i)=>t.x!==i||![t.top,t.bottom,t.planWidth].every(Number.isFinite)||t.top<t.bottom||t.planWidth<=0))throw Error('Invalid silhouette stations.');
   const bands=includeRegions?regionBands(layout):[];
   const parts=layout.placements.map(C.place),cells=parts.flatMap(p=>p.rod?[{box:p.rod.box}]:p.cells);
   function project(plane){
     const k=plane==='side'?1:2,j=plane==='side'?2:1;
     const minT=plane==='side'?Math.min(...s.map(t=>t.bottom))+g:-Math.max(...s.map(t=>t.planWidth))/2;
     const maxT=plane==='side'?Math.max(...s.map(t=>t.top))+g:Math.max(...s.map(t=>t.planWidth))/2;
     const x0=Math.floor(Math.min(0,...cells.map(c=>c.box.min[0]))/STEP),x1=Math.ceil(Math.max(L,...cells.map(c=>c.box.max[0]))/STEP);
     const t0=Math.floor(Math.min(minT,...cells.map(c=>c.box.min[k]))/STEP),t1=Math.ceil(Math.max(maxT,...cells.map(c=>c.box.max[k]))/STEP);
     const rows=t1-t0,cols=x1-x0;if(rows<=0||cols<=0||rows*cols>250000)throw Error('Projection exceeds the bounded review grid.');
     const model=new Uint8Array(rows*cols),target=new Uint8Array(rows*cols);
     for(const c of cells){
       // Project a conservative occupied envelope; radial wheel discs are
       // sampled as discs from the side, not as square tyre outlines.
       for(let ix=Math.max(x0,Math.floor(c.box.min[0]/STEP));ix<Math.min(x1,Math.ceil(c.box.max[0]/STEP));ix++){
         const x=(ix+.5)*STEP;if(x<c.box.min[0]||x>c.box.max[0])continue;
         for(let it=Math.max(t0,Math.floor(c.box.min[k]/STEP));it<Math.min(t1,Math.ceil(c.box.max[k]/STEP));it++){
           const t=(it+.5)*STEP;if(t<c.box.min[k]||t>c.box.max[k])continue;
           if(c.radial&&Math.abs(c.radial.axis[j])===1&&Math.hypot(x-c.radial.center[0],t-c.radial.center[k])>c.radial.radius)continue;
           model[(it-t0)*cols+ix-x0]=1;
         }
       }
     }
     let targetCount=0,modelCount=0,overlap=0;
     const stations=s.map(t=>({x:t.x,target:0,covered:0,protruding:0})),outline=[],regions=bands.map(b=>({...b,plane,targetSamples:0,coveredSamples:0,protrudingSamples:0}));
     for(let ix=x0;ix<x1;ix++){
       const x=(ix+.5)*STEP,within=x>=0&&x<=L,p=within?profile(s,x):null,st=stations[Math.min(L,Math.max(0,Math.round(x)))];
       const region=regions.length?regions.find((r,i)=>x<r.end||i===regions.length-1):null;
       let low=null,high=null;
       for(let it=t0;it<t1;it++){
         const t=(it+.5)*STEP,i=(it-t0)*cols+ix-x0,m=model[i],a=!!(p&&(plane==='side'?t>=p.bottom+g&&t<=p.top+g:Math.abs(t)<=p.width/2));
         if(a){target[i]=1;targetCount++;st.target++;if(region)region.targetSamples++;}if(m){modelCount++;if(includeOutline&&plane==='side'){if(low===null)low=it*STEP-g;high=(it+1)*STEP-g;}}if(a&&m){overlap++;st.covered++;if(region)region.coveredSamples++;}if(m&&!a){st.protruding++;if(region)region.protrudingSamples++;}
       }
       if(includeOutline&&plane==='side')outline.push({x:round(x),bottom:low===null?null:round(low),top:high===null?null:round(high)});
     }
     const union=targetCount+modelCount-overlap;
     return {plane,...(includeRegions?{regions:regions.map(r=>({...r,missingSamples:r.targetSamples-r.coveredSamples,overlapPercent:r.targetSamples?percent(r.coveredSamples,r.targetSamples+r.protrudingSamples):null}))}:{}),...(includeOutline&&plane==='side'?{outline}:{}),targetAreaStuds:round(targetCount*STEP*STEP),modelAreaStuds:round(modelCount*STEP*STEP),coveredAreaStuds:round(overlap*STEP*STEP),missingAreaStuds:round((targetCount-overlap)*STEP*STEP),protrudingAreaStuds:round((modelCount-overlap)*STEP*STEP),coveragePercent:percent(overlap,targetCount),intersectionOverUnionPercent:percent(overlap,union),protrusionPercentOfTarget:percent(modelCount-overlap,targetCount),stations:stations.map(v=>({x:v.x,coveragePercent:v.target?percent(v.covered,v.target):null,missingAreaStuds:round((v.target-v.covered)*STEP*STEP),protrudingAreaStuds:round(v.protruding*STEP*STEP)}))};
   }
   const side=project('side'),top=project('top');
   const band=layout.upperBodywork?.plan?.bands?.find(b=>b.role==='cabin');
   let roof=null;
   if(band){const region=s.filter(t=>t.x>=band.start&&t.x<=band.end),targetPeak=Math.max(...region.map(t=>t.top));const bodyCells=parts.filter(p=>!['wheel','tyre','pin','axle','bush'].includes(p.def.kind)).flatMap(p=>p.cells).filter(c=>c.box.max[0]>=band.start&&c.box.min[0]<=band.end);
     const modelPeak=bodyCells.length?Math.max(...bodyCells.map(c=>c.box.max[1]))-g:null;roof={start:band.start,end:band.end,targetPeakStuds:round(targetPeak),modelPeakStuds:modelPeak===null?null:round(modelPeak),heightGapStuds:modelPeak===null?null:round(targetPeak-modelPeak)};}
   return {schema:'technic-car-envelope-review-v1',samplePitchStuds:STEP,scope,side,top,roof,...(includeRegions?{regions:[...side.regions,...top.regions]}:{}),meanOverlapPercent:round((side.intersectionOverUnionPercent+top.intersectionOverUnionPercent)/2),physicalFitCertified:false};
 }
 return Object.freeze({review,regionalReview,preservesRegions});
});

