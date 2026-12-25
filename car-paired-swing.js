/* Original compact paired geared swing carriers. Two independent coaxial
 * pivot-drive modules share a pinned stationary cradle. Engineering scope:
 * nominal connection/rigid motion and an empty central packaging volume.
 * No installed springs, differential, source running-clearance or certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,
 local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,
 local?require('./gear-profile'):root.TechnicToothProfile,local?require('./parts'):root.TechnicParts);
 if(local)module.exports=api;else root.TechnicPairedSwing=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,B,N,T,P){
 'use strict';
 const E=1e-7,round=n=>Math.round(n*1e6)/1e6||0,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],
   wheelModes=Object.freeze({56:{rim:'41896',tyre:'41897',wheelZ:8.5,stops:[7.2,9.8]},81.6:{rim:'44772',tyre:'2997',wheelZ:8.75,stops:[7.6,10.2]}}),
   shiftBeam=Object.freeze({2:'32524',3:'40490',4:'32525'}),schema='technic-paired-geared-carriers-v1';
 function recipe({wheelDiameterMm=56,shift=3}={}){
   const w=wheelModes[wheelDiameterMm],beam=shiftBeam[shift];
   if(!w||!beam||typeof wheelDiameterMm!=='number'||typeof shift!=='number')throw Error('Choose a 56 or 81.6 mm wheel and a supported mirrored cradle span.');
   const single=[],mk=(a,id,part,x,y,z,along=X,axis=Z)=>a.push({id,part,position:[x,y,z],axis:[...axis],along:[...along],colour_key:'unspecified'});
   for(const z of [0,1])mk(single,'fixed-'+z,'64179',1,2,z);
   for(const x of [-2,4])mk(single,'fixed-pin-'+x,'2780',x,4,.5);
   for(const x of [0,2])for(const z of [2.5,5.5])mk(single,'carrier-'+x+'-'+z,'11478',x,-2,z,Y);
   for(const y of [-2,2])for(const z of [3,5])mk(single,'carrier-cross-'+y+'-'+z,'6632',0,y,z);
   for(const x of [0,2])for(const y of [-2,2]){
     mk(single,'carrier-tie-'+x+'-'+y,'32073',x,y,4);
     for(const z of [1.95,3.55,4.45,6.05])mk(single,'carrier-collar-'+x+'-'+y+'-'+z,'4265c',x,y,z);
   }
   mk(single,'input','3707',0,0,2.5);mk(single,'output','60485',2,0,6);
   for(const x of [0,2])mk(single,x?'output-gear':'input-gear','4019',x,0,4);
   for(const [x,stops] of [[0,[-.8,1.9,3.1,4.9,6.05]],[2,[1.9,3.1,4.9,6.05,...w.stops]]])for(const [i,z] of stops.entries())mk(single,(x?'output':'input')+'-stop-'+i,'4265c',x,0,z);
   mk(single,'wheel-rim',w.rim,2,0,w.wheelZ);mk(single,'wheel-tyre',w.tyre,2,0,w.wheelZ);
   const raw=[],groups={},pivots={},wheelCentres={};
   for(const [side,sgn] of [['left',-1],['right',1]]){
     for(const p of single){
       const id=side+'-'+p.id;raw.push({...p,id,position:[p.position[0],p.position[1],sgn*(p.position[2]+shift)],axis:[0,0,sgn]});
       if(!p.id.startsWith('fixed-')&&!['input','input-stop-0','input-stop-1'].includes(p.id))groups[id]=side;
     }
     pivots[side]=[0,0,0];wheelCentres[side]=raw.find(p=>p.id===side+'-wheel-rim').position;
   }
   for(const x of [-1,3]){
     mk(raw,'common-cross-'+x,beam,x,5,-shift-1,Z,Y);
     for(const sign of [-1,1])for(const z of [shift,shift+1])mk(raw,'common-pin-'+x+'-'+sign*z,'2780',x,4.5,sign*z,X,Y);
   }
   const gap=shift-1.5,zones=[{id:'differential-bay',box:{min:[-2.5,-2.5,-gap],max:[2.5,2.5,gap]}},{id:'input-corridor',box:{min:[-5,-.5,-.5],max:[-2.5,.5,.5]}}];
   return {raw,groups,pivots,wheelCentres,zones};
 }
 const overlap=(a,b)=>a.min.every((n,i)=>Math.min(a.max[i],b.max[i])-Math.max(n,b.min[i])>E);
 const envelopes=raw=>raw.flatMap(p=>{const q=C.place(p);return (q.rod?[q.rod.box]:q.cells.map(c=>c.box)).map(box=>({id:p.id,box}));});
 // The exact source-to-assembly transform is shared with the CAD exporter.
 // AABB contains the source triangles; rotating about Z preserves its Z
 // interval exactly. Only a statically unobstructed bay with disjoint moving
 // Z intervals is claimed, never a full source rigid-body sweep.
 function nativeEnvelopes(records){
   return records.map(r=>{
     const {center,size}=N.parts[r.part].boundsLdu;
     const mid=r.position.map((n,i)=>(n+r.matrix.slice(i*3,i*3+3).reduce((sum,k,j)=>sum+k*center[j],0))*(i===0?1:-1)/20);
     const half=mid.map((_,i)=>r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+Math.abs(k)*size[j]/40,0));
     return {id:r.id,box:{min:mid.map((n,i)=>n-half[i]),max:mid.map((n,i)=>n+half[i])}};
   });
 }
 const conflict=(shapes,zones)=>[...new Set(shapes.filter(a=>zones.some(z=>overlap(a.box,z.box))).map(a=>a.id))].sort();
 function screen(raw,options={}){
   const {wheelDiameterMm=56,shift=3,limit=20}=options;
   const r=recipe({wheelDiameterMm,shift}),fail=(reason,details={})=>({status:'withheld',reason,...details,physicalFitCertified:false});
   if(!Array.isArray(raw)||raw.length!==r.raw.length||new Set(raw.map(p=>p.id)).size!==raw.length||r.raw.some(p=>{const q=raw.find(x=>x.id===p.id);return !q||p.part!==q.part||['position','axis','along'].some(k=>!Array.isArray(q[k])||q[k].length!==3||p[k].some((n,i)=>n!==q[k][i]));}))return fail('Exact mirrored carrier recipe changed.');
   const v=C.validateAssembly(raw),audit=B.audit(raw);
   if(!v.ok||v.components.length!==1||!audit.complete)return fail('Connected and completely mapped neutral assembly required.');
   const has=(shaft,host,type)=>v.mates.some(m=>m.shaft===shaft&&m.host===host&&m.type===type);
   for(const side of ['left','right']){
     const id=k=>side+'-'+k;
     if(!['fixed-0','fixed-1','carrier-0-2.5','carrier-0-5.5'].every(k=>has(id('input'),id(k),'free-rotation'))||
       !['carrier-2-2.5','carrier-2-5.5'].every(k=>has(id('output'),id(k),'free-rotation'))||
       !has(id('input-gear'),id('output-gear'),'gear-pitch'))return fail('Required separated bearings or pitch mate missing.');
     for(const x of [0,2])for(const y of [-2,2])for(const host of ['carrier-'+x+'-2.5','carrier-'+x+'-5.5','carrier-cross-'+y+'-3','carrier-cross-'+y+'-5'])if(!has(id('carrier-tie-'+x+'-'+y),id(host),'keyed'))return fail('Keyed tie does not connect both bearing and cross-brace layers.');
   }
   const e=envelopes(raw),native=nativeEnvelopes(audit.records),nominalBlockers=conflict(e,r.zones),nativeBlockers=conflict(native,r.zones);
   // Lateral separation from the reserved bay is continuous under rotation.
   const sourceIndependentBay=native.filter(a=>r.groups[a.id]).every(a=>r.zones.every(z=>Math.min(a.box.max[2],z.box.max[2])-Math.max(a.box.min[2],z.box.min[2])<=E));
   if(nominalBlockers.length||nativeBlockers.length||!sourceIndependentBay)return fail('An occupied or unresolved central bay.',{nominalBlockers,nativeBlockers,sourceIndependentBay});
   const kin={groups:r.groups,pivots:r.pivots,wheelCentres:r.wheelCentres,joints:v.mates.filter(m=>!r.groups[m.shaft]&&r.groups[m.host]&&['free-rotation','keyed'].includes(m.type))};
   const motion=M.sweep(raw,kin,r.zones,limit);
   if(!motion.ok||['left','right'].some(s=>motion.sides[s].minDegrees!==-limit||motion.sides[s].maxDegrees!==limit))return fail('Independent continuous carrier interval blocked.',{motion});
   const gear=P.byId['4019'],phase=T.stageTrial(gear,gear,[[0,0],[2,0]],0,11.25,1,-1,{frames:97,spanDegrees:45});
   if(phase.overlapFrames)return fail('Sampled nominal spur phase overlap.');
   const width=shapes=>Math.max(...shapes.map(a=>a.box.max[2]))-Math.min(...shapes.map(a=>a.box.min[2]));
   const track=Math.abs(r.wheelCentres.right[2]-r.wheelCentres.left[2]);
   return {status:'nominal-paired-geared-carriers',wheelDiameterMm,shift,partCount:raw.length,
     nominalWidthStuds:round(width(e)),sourceBoundsWidthStuds:round(width(native)),widthStuds:round(Math.max(width(e),width(native))),wheelCentreTrackStuds:track,
     centralBayStuds:[5,5,2*shift-3],centralBayNominalEmpty:true,centralBayNativeBoundsEmpty:true,centralBayMovingSourceZSeparated:true,
     inputShaftEndsStuds:[-shift+1.5,shift-1.5],motion,phase,carrierTies:8,commonCradlePins:8,
     physicalFitCertified:false,sourceRigidSweepCertified:false,independentAxialFloatCertified:false,differentialInstalled:false,springsInstalled:false,completeVehicleInstalled:false,
     scope:'Separate paired research cradle only. Source-AABB central reservation is not a differential compatibility test. Nominal rigid sweep, no loaded mesh, measured mould clearances, independent axial float, torque, spring or assembly sequence certification.'};
 }
 function generate(options={}){
   const r=recipe(options),summary=screen(r.raw,options);
   return {schema,summary,placements:summary.status==='nominal-paired-geared-carriers'?r.raw:[],zones:r.zones,physicalFitCertified:false};
 }
 function search({wheelDiameterMm,widthStuds,wheelCentreTrackStuds,minimumBayStuds=3,limit=20}={}){
   if(!wheelModes[wheelDiameterMm]||![widthStuds,wheelCentreTrackStuds,minimumBayStuds].every(n=>Number.isFinite(n)&&n>0))return {status:'unavailable',candidates:[],selected:null,physicalFitCertified:false};
   const candidates=[2,3,4].map(shift=>{
     const design=generate({wheelDiameterMm,shift,limit}),s=design.summary;
     if(s.status!=='nominal-paired-geared-carriers')return {...design,fit:{status:'withheld-mechanism',reasons:[s.reason]}};
     const reasons=[],widthMargin=round(widthStuds-s.widthStuds),trackError=round(Math.abs(wheelCentreTrackStuds-s.wheelCentreTrackStuds));
     if(widthMargin<0)reasons.push('Outside target width');
     if(trackError>.5)reasons.push('Wheel-centre track differs by more than 0.5L');
     if(s.centralBayStuds[2]<minimumBayStuds)reasons.push('Central bay below requested provisional width');
     return {...design,fit:{status:reasons.length?'withheld':'packaging-only',widthMarginStuds:widthMargin,trackErrorStuds:trackError,reasons}};
   });
   const sorted=candidates.filter(c=>c.fit.status==='packaging-only').sort((a,b)=>a.fit.trackErrorStuds-b.fit.trackErrorStuds||a.summary.widthStuds-b.summary.widthStuds);
   return {status:sorted.length?'packaging-option-only':'withheld',candidates,selected:sorted[0]?.summary.shift??null,physicalFitCertified:false};
 }
 return Object.freeze({schema,generate,screen,search});
});
