/* v0.41 nominal axial range analysis. Exact affine Z travel inside the
 * conditional v0.39 stack; conservative XY envelopes, not actual solids. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,
   local?require('./gear-motion'):root.TechnicGearMotion);
 if(local)module.exports=api;else root.TechnicAxialMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Motion){
 'use strict';
 const schema='technic-axial-range-motion-v1',EPS=1e-7,
   round=n=>Math.round(n*1e6)/1e6,fail=s=>{throw Error(s);};
 const shaftIds=['input-axle','intermediate-axle','output-axle'],
   gearIds=['stage1-driver','stage1-driven','stage2-driver','stage2-driven'],
   pairs=[['stage1-driver','stage1-driven'],['stage2-driver','stage2-driven']];
 const key=(a,b)=>[a,b].sort().join('|');
 function bounds(axial){
   if(axial?.status!=='conditional-nominal-stack-pass'||!(axial.runningClearanceStuds>0)||
     axial.shafts.length!==3||axial.meshes.length!==2)fail('Choose a valid positive-clearance retained compound gearbox.');
   const items=[];
   for(const id of shaftIds){
     const s=axial.shafts.find(s=>s.axleId===id);
     if(!s)fail('Missing shaft travel.');
     items.push({id,kind:'shaft',shaftId:id,min:-s.negativeTravelStuds,max:s.positiveTravelStuds});
   }
   for(const id of gearIds){
     const s=axial.shafts.find(s=>s.gears.some(g=>g.id===id)),g=s?.gears.find(g=>g.id===id);
     if(!g)fail('Missing gear travel.');
     items.push({id,kind:'gear-relative',shaftId:s.axleId,min:-g.negativeGapStuds,max:g.positiveGapStuds});
   }
   if(items.some(x=>!Number.isFinite(x.min)||!Number.isFinite(x.max)||x.min>0||x.max<0||x.min< -1||x.max>1))fail('Invalid bounded axial travel.');
   return items;
 }
 const zero=items=>Object.fromEntries(items.map(x=>[x.id,0]));
 function checkedOffsets(items,values={}){
   if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(id=>!items.some(x=>x.id===id)))fail('Unknown axial movement coordinate.');
   const out={};
   for(const b of items){
     const v=values[b.id]??0;
     if(typeof v!=='number'||!Number.isFinite(v)||v<b.min-EPS||v>b.max+EPS)fail('Travel outside the permitted range for '+b.id+'.');
     out[b.id]=Math.max(b.min,Math.min(b.max,v));
   }
   return out;
 }
 function components(id,items){
   const v=items.find(b=>b.id===id);
   if(v)return v.kind==='shaft'?[id]:[v.shaftId,id];
   const shaft=shaftIds.find(s=>id.startsWith('axial-'+s+'-'));
   return shaft?[shaft]:[];
 }
 const shift=(keys,values)=>keys.reduce((n,k)=>n+values[k],0);
 // Relative displacement cancels the motion of shared shafts exactly.
 function relative(a,b,items){
   const coefficients=items.map(x=>Number(a.includes(x.id))-Number(b.includes(x.id))),
     minPose=zero(items),maxPose=zero(items);
   for(let i=0;i<items.length;i++){
     const x=items[i],coef=coefficients[i];
     if(coef){minPose[x.id]=coef>0?x.min:x.max;maxPose[x.id]=coef>0?x.max:x.min;}
   }
   return {min:shift(a,minPose)-shift(b,minPose),max:shift(a,maxPose)-shift(b,maxPose),minPose,maxPose};
 }
 function farthest(base,r){
   return Math.abs(base+r.min)>=Math.abs(base+r.max)?r.minPose:r.maxPose;
 }
 function closest(base,r,items){
   const low=base+r.min,high=base+r.max;
   if(low>0)return r.minPose;if(high<0)return r.maxPose;
   if(high-low<EPS)return r.minPose;
   const t=-low/(high-low);
   return Object.fromEntries(items.map(x=>[x.id,r.minPose[x.id]+t*(r.maxPose[x.id]-r.minPose[x.id])]));
 }
 function face(a,b,pose){
   const za=shift(a.keys,pose),zb=shift(b.keys,pose);
   return Math.max(0,Math.min(a.maxZ+za,b.maxZ+zb)-Math.max(a.minZ+za,b.minZ+zb));
 }
 const center=a=>(a.minZ+a.maxZ)/2,half=a=>(a.maxZ-a.minZ)/2;
 function separation(a,b,pose){return Math.abs(center(a)+shift(a.keys,pose)-center(b)-shift(b.keys,pose))-half(a)-half(b);}
 function xyOverlap(a,b){
   const A=a.box,B=b.box;
   if([0,1].some(i=>Math.min(A.max[i],B.max[i])-Math.max(A.min[i],B.min[i])<=EPS))return false;
   if(a.radial&&b.radial)return Math.hypot(a.radial.center[0]-b.radial.center[0],a.radial.center[1]-b.radial.center[1])<a.radial.radius+b.radial.radius-EPS;
   if(!a.radial&&b.radial)return xyOverlap(b,a);
   if(!a.radial)return true;
   const p=a.radial.center;
   return Math.hypot(...[0,1].map(i=>Math.max(B.min[i]-p[i],0,p[i]-B.max[i])))<a.radial.radius-EPS;
 }
 function cells(parts,items){
   return parts.flatMap(p=>{
     const k=components(p.id,items),a=p.rod?[{box:p.rod.box,rod:true}]:p.cells;
     return a.map(c=>({id:p.id,kind:p.def.kind,keys:k,box:c.box,radial:c.radial,
       port:c.port?.index??null,rod:c.rod===true,minZ:c.box.min[2],maxZ:c.box.max[2],
       portMin:c.port?c.port.center[2]-c.port.depth/2:null,portMax:c.port?c.port.center[2]+c.port.depth/2:null}));
   });
 }
 function analysePrepared(motion){
   const items=bounds(motion.axialReview),base=motion.base,byId=new Map(base.map(p=>[p.id,p])),
     placed=base.map(C.place),v=C.validateAssembly(base),all=cells(placed,items),
     gearCells=new Map(all.filter(c=>c.kind==='gear').map(c=>[c.id,c])),
     gearPairs=new Set(pairs.map(p=>key(...p))),issues=new Map(),contacts=new Map(),watch=[];
   if(!v.ok)fail('Original gearbox does not pass connection review.');
   const mesh=pairs.map(([a,b],i)=>{
     const A=gearCells.get(a),B=gearCells.get(b),r=relative(A.keys,B.keys,items),delta=center(A)-center(B),
       worstPose=farthest(delta,r),bestPose=closest(delta,r,items),
       min=round(face(A,B,worstPose)),max=round(face(A,B,bestPose));
     return {stage:'stage'+(i+1),gearIds:[a,b],partIds:[byId.get(a).part,byId.get(b).part],
       minimumFaceOverlapStuds:min,maximumFaceOverlapStuds:max,worstPose,
       relativeAxialOffsetRangeStuds:[round(delta+r.min),round(delta+r.max)],
       engagementStatus:min<=EPS?'nominal-face-disengagement-possible':min<.5-EPS?'below-half-stud-screening-reference':'positive-nominal-face-overlap'};
   });
   // Bore mates are excluded from body intersection only while the entire
   // bore remains inside its shaft over the allowed range. No other cells
   // on the same host are exempt.
   const boreMates=new Set(v.mates.filter(m=>m.type==='keyed'||m.type==='free-rotation').map(m=>m.shaft+'|'+m.host+'|'+m.port));
   let testedPairs=0,xyPairs=0,boreChecks=0,minBoreMargin=Infinity;
   function keep(map,k,issue,metric){if(!map.has(k)||issue[metric]>map.get(k)[metric])map.set(k,issue);}
   for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
     let a=all[i],b=all[j];
     if(a.id===b.id||(!a.keys.length&&!b.keys.length))continue;
     if(gearPairs.has(key(a.id,b.id)))continue; // intended mesh, not two solid discs
     testedPairs++;
     if(!xyOverlap(a,b))continue;
     xyPairs++;
     if(b.rod&&!a.rod)[a,b]=[b,a];
     if(a.rod&&b.port!==null&&boreMates.has(a.id+'|'+b.id+'|'+b.port)){
       const rel=relative(b.keys,a.keys,items),lo=b.portMin+rel.min-a.minZ,hi=a.maxZ-b.portMax-rel.max,
         margin=Math.min(lo,hi);
       boreChecks++;minBoreMargin=Math.min(minBoreMargin,margin);
       if(margin<-EPS){
         watch.push({a,b,bore:true});
         keep(issues,'bore|'+key(a.id,b.id),{code:'POSSIBLE_BORE_WITHDRAWAL',
           partIds:[a.id,b.id],maximumBoreWithdrawalStuds:round(-margin),
           pose:lo<=hi?rel.minPose:rel.maxPose},'maximumBoreWithdrawalStuds');
       }
       continue;
     }
     const r=relative(a.keys,b.keys,items),pose=closest(center(a)-center(b),r,items),
       gap=separation(a,b,pose),intersection=round(face(a,b,pose)),
       pair=key(a.id,b.id);
     if(gap<-EPS){
       watch.push({a,b,bore:false});
       keep(issues,pair,{code:'POSSIBLE_AXIAL_ENVELOPE_INTERFERENCE',partIds:[a.id,b.id],
         maximumAxialIntersectionStuds:intersection,pose,kind:a.keys.length&&b.keys.length?'moving-to-moving':'moving-to-stationary'},'maximumAxialIntersectionStuds');
     }
     else if(gap<=EPS&&!issues.has(pair))keep(contacts,pair,{partIds:[a.id,b.id],pose,minimumNominalGapStuds:0},'minimumNominalGapStuds');
   }
   const warnings=[...issues.values()],touches=[...contacts].filter(([k])=>!issues.has(k)).map(([,x])=>x);
   const scenarios=[{label:'Nominal centred pose',offsets:zero(items)},
     ...mesh.map(m=>({label:'Worst '+m.stage.replace('stage','stage ')+' gear overlap',offsets:m.worstPose})),
     ...warnings.map((w,i)=>({label:'Warning '+(i+1)+': '+w.partIds.join(' / '),offsets:w.pose})),
     {label:'All components towards front',offsets:Object.fromEntries(items.map(x=>[x.id,x.min]))},
     {label:'All components towards rear',offsets:Object.fromEntries(items.map(x=>[x.id,x.max]))}];
   return {watch,report:{schema,ratio:motion.ratio,layout:motion.supportLayout,externalFixtureRequired:motion.externalFixtureRequired,
     fixtureNotice:motion.fixtureNotice,clearanceStuds:motion.axialReview.runningClearanceStuds,placements:base,coordinates:items,
     engagement:mesh,interference:{status:warnings.length?'possible-envelope-interference':'no-nominal-envelope-interference',
       warnings,nominalContactPairs:touches,testedCellPairs:testedPairs,projectedOverlapCellPairs:xyPairs,boreChecks,
       minimumBoreEngagementMarginStuds:boreChecks?round(minBoreMargin):null},scenarios,
     threshold:{minimumOverlapStuds:.5,scope:'Illustrative screening reference only, not an accepted physical limit.'},
     scope:'Continuous affine Z range over seven independent coordinates; shared shaft translation cancels for same-shaft pairs. The entire bounded box is screened using nominal conservative occupied cells and full tip-radius gear cylinders. Intended gear pitch pairs are evaluated for face overlap only. Friction-held spacers stay fixed on shafts. Face contact without volume overlap may still bind.',
     limitations:'No tooth-solid collision, real flank engagement, backlash, load, gear flex, bush slip, mould geometry or measured tolerance. Rotation remains ideal and is not a force simulation. The allowed box may overestimate real freedom if other components stop movement. Results do not certify physical fit.',
     physicalVerification:'not-tested',readyForPublicLearning:false,buildabilityPromoted:false}};
 }
 const preparedSet=new WeakMap();
 function prepare(raw){
   const motion=Motion.prepare(raw),{report,watch}=analysePrepared(motion),result={motion,report};
   preparedSet.set(result,watch);return result;
 }
 function sample(prepared,offsets={},inputDegrees=0){
   if(!preparedSet.has(prepared))fail('Prepare a checked axial range model.');
   const r=prepared.report,values=checkedOffsets(r.coordinates,offsets),
     frame=Motion.sample(prepared.motion,inputDegrees),placements=frame.placements.map(p=>({...p,position:[p.position[0],p.position[1],
       round(p.position[2]+shift(components(p.id,r.coordinates),values))]})),byId=new Map(placements.map(p=>[p.id,p]));
   const engagement=r.engagement.map(m=>({stage:m.stage,faceOverlapStuds:round(Math.max(0,1-Math.abs(byId.get(m.gearIds[0]).position[2]-byId.get(m.gearIds[1]).position[2])))}));
   const active=new Map();
   for(const {a,b,bore} of preparedSet.get(prepared)){
     const k=key(a.id,b.id),d=shift(b.keys,values)-shift(a.keys,values);
     const volume=bore?Math.max(0,a.minZ-b.portMin-d,b.portMax+d-a.maxZ):face(a,b,values);
     if(volume>EPS&&(!active.has(k)||active.get(k).axialExtentStuds<volume))active.set(k,{
       code:bore?'POSSIBLE_BORE_WITHDRAWAL':'POSSIBLE_AXIAL_ENVELOPE_INTERFERENCE',partIds:[a.id,b.id],axialExtentStuds:round(volume)});
   }
   return {...frame,placements,offsets:values,engagement,activeWarnings:[...active.values()],status:'axial-range-render-pose-only',physicalVerification:'not-tested'};
 }
 function safeExport(prepared,offsets={},inputDegrees=0){
   if(!preparedSet.has(prepared))fail('Prepare a checked axial range model.');
   // Recalculate from the original nominal placements, not derived UI claims.
   const fresh=prepare(prepared.motion.base),pose=sample(fresh,offsets,inputDegrees);
   return {...fresh.report,selectedPose:{inputDegrees:pose.inputDegrees,offsets:pose.offsets,engagement:pose.engagement,activeWarnings:pose.activeWarnings},
     physicalVerification:'not-tested',readyForPublicLearning:false,buildabilityPromoted:false};
 }
 return Object.freeze({schema,prepare,sample,safeExport});
});
