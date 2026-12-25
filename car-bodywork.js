/* Original compact vehicle cladding, using nominal stud/socket geometry.
 * No physical fit, exact glazing, catalogue colour or mould geometry claim. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCarBodywork=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,M,C){
 'use strict';
 const round=n=>Math.round(n*100)/100,tenth=n=>Math.round(n*10)/10,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),scope='Original nominal compact cladding; lamps and glazing are suggested appearance roles, not identified original car features. Static wheel crown only, no steering, suspension or real clearance verification. All paint remains preview-only.';
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
 function sourceSamples(profile,length){
   const b=profile.bounds,scale=b.width/length;
   return Array.from({length:length*2},(_,i)=>{
     const x=(i+.5)/2,s=Math.min(b.width-1,Math.max(0,Math.floor(x*scale))),lo=Math.max(0,s-Math.floor(scale*.12)),hi=Math.min(b.width,s+Math.floor(scale*.12)+1);
     const arr=profile.top.slice(lo,hi).filter(y=>Number.isFinite(y)&&y<=b.bottom).sort((a,b)=>a-b);
     if(!arr.length)throw Error('Missing source roof samples.');
     return {x:round(x-.5),target:round((b.bottom-arr[Math.floor(arr.length/2)])/scale)};
   });
 }
 function slopeHeight(def,x){
   return x<=def.plateau-.5?def.height:def.height-(def.height-def.lowHeight)*clamp((x-(def.plateau-.5))/(def.length-def.plateau),0,1);
 }
 // Sample actual nominal side-envelope height (stud bumps excluded), with the
 // explicit slope surface rather than its intentionally conservative collision box.
 function heights(parts,samples){
   const placed=parts.map(C.place);
   return samples.map(s=>{
     let h=0;
     for(const p of placed){
       if(p.def.kind==='slope'&&Math.abs(p.along[0])===1&&Math.abs(p.axis[2])===1){
         const x=(s.x-p.position[0])*p.along[0];
         if(x>=-.5-1e-8&&x<=p.def.length-.5+1e-8)h=Math.max(h,p.position[1]+slopeHeight(p.def,x));
       }else for(const cell of p.cells)if(s.x>=cell.box.min[0]-1e-8&&s.x<=cell.box.max[0]+1e-8)h=Math.max(h,cell.box.max[1]);
     }
     return round(h);
   });
 }
 function score(samples,heights){return round(mean(samples.map((s,i)=>Math.abs(s.target-heights[i]))));}
 function refine(concept,profile,{frontEnd='left'}={}){
   if(concept?.schema!=='technic-car-side-concept-v1'||profile?.schema!=='technic-car-side-photo-v1')throw Error('Generate a captured car concept first.');
   if(!['left','right'].includes(frontEnd))throw Error('Select front end left or right.');
   const baseline=M.validate(concept.placements),samples=sourceSamples(profile,concept.dimensions.lengthStuds),before=heights(baseline,samples),beforeError=score(samples,before);
   let parts=baseline.slice(),appearance={},seq=0;
   const skips=[],applied={refinedStations:0,slopes:0,smoothTiles:0,wheelCrowns:0,frontLights:0,rearLights:0,glazingPieces:0};
   const length=concept.dimensions.lengthStuds,axles=baseline.filter(p=>p.id.startsWith('axle-')).map(p=>p.position[0]).sort((a,b)=>a-b);
   const add=(part,x,y,z,along=[1,0,0],axis=[0,0,1],role='body')=>({id:'cladding-'+(++seq),part,position:[tenth(x),tenth(y),tenth(z)],along,axis,colour_key:'unspecified',role});
   const clean=p=>{const {role,...v}=p;return v;};
   function trial(removed,added,{decorative=false}={}){
     const ids=new Set(removed.map(p=>p.id)),next=parts.filter(p=>!ids.has(p.id)).concat(added.map(clean));
     if(next.length>M.MAX)return false;
     const review=C.validateAssembly(next);
     if(!review.ok)return false;
     if(decorative&&score(samples,heights(next,samples))>beforeError+.12+1e-8)return false;
     parts=next;for(const p of removed)delete appearance[p.id];for(const p of added){appearance[p.id]=p.role;if(P.byId[p.part].kind==='slope')applied.slopes++;if(P.byId[p.part].kind==='tile')applied.smoothTiles++;}
     return true;
   }
   if(!concept.validation.ok){
     return {...concept,bodywork:{status:'withheld',scope,frontEnd,appearance:{},applied,skips:['Underlying nominal geometry has unresolved warnings.'],baselineProfileErrorStuds:beforeError,refinedProfileErrorStuds:beforeError,samples:samples.map((s,i)=>({...s,baseline:before[i],model:before[i]}))}};
   }
   const positionsOf=p=>C.place(p).studs.map(v=>v.center);
   const stations=Array.from({length:length/2},(_,j)=>{
     const group=baseline.filter(p=>p.id.startsWith('body-'+j+'-')),highest=Math.max(...group.map(p=>p.position[1]));
     return {j,group,highest,top:group.filter(p=>p.position[1]===highest)};
   });
   // Window/cabin roles are only heuristic; a raised central course is not
   // automatically actual glazing. No transparency or catalogue colour assigned.
   function cabin(j,x){return x>=axles[0]&&x<=axles[1]&&stations[j].highest>=4.3;}
   function flat(x,z,support,n,role='body',size=1){
     const a=[];
     for(let k=1;k<=n;k++)a.push(add(k===n?(size===2?'3069b':'3070b'):(size===2?'3023':'3024'),x,support+k*.4,z,[1,0,0],[0,0,1],k===n?'body':role));
     return a;
   }
   // Prioritise stations where the original roof is most inaccurate, so a
   // bounded editor budget is spent on the largest silhouette gains first.
   const ranked=stations.filter(s=>s.highest>=4.3&&s.top.length).sort((a,b)=>{
     const e=s=>mean(samples.slice(s.j*4,s.j*4+4).map((v,i)=>Math.abs(v.target-before[s.j*4+i])));
     return e(b)-e(a)||a.j-b.j;
   });
   for(const station of ranked){
     const j=station.j,x=j*2,support=tenth(station.highest-.7),target=samples.slice(j*4,j*4+4).map(s=>s.target),
       zs=[...new Set(station.top.flatMap(positionsOf).map(v=>v[2]))].sort((a,b)=>a-b);
     if(!zs.length)continue;
     const originalHeight=station.highest+.5,baseError=mean(target.map(t=>Math.abs(t-originalHeight)));
     // Evaluate flat 0.4-stud courses and true 45° slope alternatives, with a
     // small deterministic preference for slope when its profile is competitive.
     const fits=[];
     for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){
       const h=[support+a*.4,support+a*.4,support+b*.4,support+b*.4],err=mean(h.map((v,i)=>Math.abs(v-target[i])));
       fits.push({kind:'flat',a,b,err,cost:(a===b?a:a+b)*.012});
     }
     for(let base=0;base<=1;base++)for(const direction of [1,-1]){
       const h=Array.from({length:4},(_,i)=>support+base*.4+slopeHeight(P.byId['3040b'],direction===1?-.25+i*.5:1.25-i*.5)),err=mean(h.map((v,i)=>Math.abs(v-target[i])));
       fits.push({kind:'slope',base,direction,err,cost:.01*base-.035});
     }
     fits.sort((a,b)=>a.err+a.cost-(b.err+b.cost));
     const best=fits[0];if(best.err>baseError+.035)continue;
     // Retile symmetric rows. The removed course has a complete support row
     // below; a slope's bottom sockets are the only assumed connections.
     const adds=[];
     for(const z of zs){
       const outer=z===zs[0]||z===zs.at(-1),glass=outer&&cabin(j,x+.5)?'glazing':'body';
       if(best.kind==='slope'){
         const hi=best.direction===1?x:x+1;
         for(let k=1;k<=best.base;k++)adds.push(add('3023',x,support+k*.4,z));
         adds.push(add('3040b',hi,support+best.base*.4,z,[best.direction,0,0],[0,0,best.direction],glass));
       }else if(best.a===best.b)adds.push(...flat(x,z,support,best.a,glass,2));
       else{adds.push(...flat(x,z,support,best.a,glass),...flat(x+1,z,support,best.b,glass));}
     }
     // Preserve a small allowance for visible details rather than spending the
     // full editor limit on surface tessellation.
     if(parts.length-station.top.length+adds.length>M.MAX-12||!trial(station.top,adds)){skips.push('Roof station '+(j+1)+' left unchanged (support, clearance or part budget).');continue;}
     applied.refinedStations++;
   }
   const shapedOnlyError=score(samples,heights(parts,samples));
   // Mark remaining raised outer cabin bricks as suggested side glazing.
   for(const p of parts){
     const m=/^body-(\d+)-(\d+)-/.exec(p.id);
     if(!m||Number(m[2])<1||!cabin(Number(m[1]),p.position[0]))continue;
     const zs=positionsOf(p).map(v=>v[2]),w=concept.assumptions.roofWidthStuds;
     if(zs.some(z=>Math.abs(z)>=(w-1)/2-1e-8))appearance[p.id]='glazing';
   }
   // Find unused upward studs, respecting tile/slope faces and existing sockets.
   function freeStuds(){
     const placed=parts.map(C.place),used=new Set(placed.flatMap(p=>p.sockets.filter(s=>s.normal[1]===1).map(s=>s.center.map(tenth).join(','))));
     return placed.flatMap(p=>p.studs.filter(s=>s.normal[1]===1&&!used.has(s.center.map(tenth).join(','))).map(s=>({p:p.id,x:s.center[0],y:s.center[1],z:s.center[2]})));
   }
   // Wheel crown: cantilever a transverse 1×2 plate from an exposed outer stud
   // at three longitudinal stations above each wheel. Shoulder cheese slopes
   // provide actual sloping caps; the area beneath remains open.
   for(const axle of axles)for(const side of [-1,1]){
     const studs=freeStuds(),edge=(concept.dimensions.widthStuds-1)/2;
     const anchors=[axle-1,axle,axle+1].map(x=>studs.find(s=>s.x===x&&Math.abs(s.y-3.6)<1e-7&&Math.abs(s.z-side*edge)<1e-7));
     if(anchors.some(v=>!v)){skips.push('Wheel crown at axle '+axle+' ('+(side<0?'near':'far')+' side) withheld: exposed outer supports not available.');continue;}
     const adds=[];
     for(const [i,a] of anchors.entries()){
       adds.push(add('3023',a.x,a.y+.4,a.z,[0,0,side],[-side,0,0],'fender'));
       const outer=a.z+side;
       // Keep a low crown on a low bonnet; add inclined shoulders only when
       // the silhouette has enough height above the plate surface.
       const target=mean(samples.filter(s=>Math.abs(s.x-a.x)<.5).map(s=>s.target));
       if(target>=a.y+1.05){if(i===1)adds.push(add('3024',a.x,a.y+.8,outer),add('3070b',a.x,a.y+1.2,outer,[1,0,0],[0,0,1],'fender'));
         else{const dir=i===0?-1:1;adds.push(add('54200',a.x,a.y+.4,outer,[dir,0,0],[0,0,dir],'fender'));}
       }

     }
     if(trial([],adds,{decorative:true}))applied.wheelCrowns++;else skips.push('Wheel crown withheld at axle '+axle+' ('+side+'): nominal connection, profile error or part budget.');
   }
   // Two lamp suggestions at each end, on available upward studs. Slope
   // faces point toward that end; the preview colour is separate from part IDs.
   for(const side of ['left','right']){
     const endX=side==='left'?0:length-1,dir=side==='left'?-1:1,front=side===frontEnd;
     const atEnd=freeStuds().filter(s=>s.x===endX).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)||b.y-a.y);
     const pair=[atEnd.find(s=>s.z<0),atEnd.find(s=>s.z>0)];
     if(pair.some(v=>!v)){skips.push((front?'Front':'Rear')+' lights withheld: no exposed end studs.');continue;}
     const adds=pair.map(a=>add('54200',a.x,a.y,a.z,[dir,0,0],[0,0,dir],front?'headlight':'taillight'));
     if(trial([],adds,{decorative:true}))applied[front?'frontLights':'rearLights']=2;else skips.push((front?'Front':'Rear')+' lights withheld: nominal connection, profile error or part budget.');
   }
   const model=M.validate(parts),validation=C.validateAssembly(model),after=heights(model,samples),roofError=score(samples,after);
   const bodies=model.map(C.place).filter(p=>p.def.kind!=='axle'),planWidths=Array.from({length:length/2},(_,j)=>{
     const x=j*2+.5,cells=bodies.flatMap(p=>p.cells).filter(c=>x>=c.box.min[0]&&x<=c.box.max[0]);
     return cells.length?round(Math.max(...cells.map(c=>c.box.max[2]))-Math.min(...cells.map(c=>c.box.min[2]))):0;
   }),planError=concept.profile.orthogonal.sourceWidths?round(mean(planWidths.map((v,j)=>Math.abs(v-concept.profile.orthogonal.sourceWidths[j])))):null;

   applied.glazingPieces=Object.values(appearance).filter(r=>r==='glazing').length;
   return {...concept,placements:model,bom:M.bom(model),validation,dimensions:{...concept.dimensions,heightStuds:round(M.bounds(model).size[1])},profile:{...concept.profile,brickPlanWidthsStuds:planWidths,meanAbsolutePlanWidthDifferenceStuds:planError},bodywork:{status:'refined',scope,frontEnd,appearance,applied,skips,baselineProfileErrorStuds:beforeError,shapedRoofErrorStuds:shapedOnlyError,refinedProfileErrorStuds:roofError,samples:samples.map((s,i)=>({...s,baseline:before[i],model:after[i]})),profileScope:'Half-stud sampled total nominal side-envelope height, including decorative additions; excludes stud bumps. Slopes use simplified inclined surfaces. Not full-image likeness.'},physicalFitCertified:false,buildabilityPromoted:false};
 }
 return Object.freeze({refine,slopeHeight,sourceSamples,heights});
});
