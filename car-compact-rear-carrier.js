/* Bounded re-design of the moving carrier envelope. The parent differential
 * case, fixed stops, cradle and perpendicular input support stay separate
 * and unchanged. Neutral nominal, conservative source interval evidence only. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,local?require('./car-differential-input'):root.TechnicDifferentialInput,local?require('./car-rear-package-source-profile'):root.TechnicRearPackageSourceProfile,local?require('./car-rear-module-packaging'):root.TechnicRearModulePackaging);
 if(local)module.exports=api;else root.TechnicCompactRearCarrier=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,M,D,P,X){
 'use strict';
 const schema='technic-compact-rear-carrier-search-v1',scope='Separate original compact rear carrier research. Nominal connected neutral model, full prior nominal carrier angular interval and source axial bounds. Proposed plate-face gear limits are an envelope study, not actual contact, mesh, stiffness, manufacturing tolerance, installed drive or physical buildability.',
  R=n=>Math.round(n*1e6)/1e6||0,E=1e-7,parts={3:'4519',4:'3705',7:'44294',8:'3707',9:'60485',10:'3737'},sides=['left','right'],
  policy=Object.freeze({bearingSpansStuds:[2,1.5,1],inputLengthsStuds:[8,9],outputLengthsStuds:[7,8,9],tieLengthsStuds:[3,4],wheelApproachStuds:[0,.25],tieOffsetStuds:[-.25,0,.25],limitDeg:20}),
  moving=id=>/^(left|right)-/.test(id)&&!/-fixed-/.test(id)&&!/-input$/.test(id)&&!/-input-stop-[01]$/.test(id)&&!/-diff-stop$/.test(id),
  isWheel=id=>/-wheel-(rim|tyre)$/.test(id),copy=v=>JSON.parse(JSON.stringify(v));
 function recipe(parent,o){
   const {bearingSpanStuds:span,inputLengthStuds:si,outputLengthStuds:so,tieLengthStuds:ti,tieOffsetStuds:off,wheelApproachStuds:extra}=o,delta=3-span;
   return parent.regularPlacements.flatMap(p=>{
     if(!/^(left|right)-/.test(p.id))return [copy(p)];
     const s=p.id.startsWith('left-')?-1:1,k=p.id.slice(p.id.indexOf('-')+1),z=Math.abs(p.position[2]),move=(to,part=p.part)=>[{...copy(p),part,position:[p.position[0],p.position[1],s*R(to)]}];
     if(/carrier-[02]-5.5$/.test(k))return move(z-delta);
     if(/carrier-cross-.*-5$/.test(k))return span===1?[]:move(z-delta);
     if(k.startsWith('carrier-tie-'))return move(6.5+span/2+off,parts[ti]);
     if(k.startsWith('carrier-collar-')){if(z===5.95)return [copy(p)];if(z===10.05)return move(z-delta);if(span===2&&z===7.55)return move(6.5+span/2);return [];}
     if(/-gear$/.test(k))return move(6.5+span/2);
     if(k==='input')return move(z-(10-si)/2,parts[si]);
     if(k==='output')return move(z-(9-so)/2,parts[so]);
     if(/input-stop-[23]$/.test(k)||/output-stop-[12]$/.test(k))return [];
     if(/output-stop-[456]$/.test(k)||k.startsWith('wheel-'))return move(z-delta-extra);
     if(/input-stop-4$/.test(k)||/output-stop-3$/.test(k))return move(z-delta);
     return [copy(p)];
   });
 }
 function sourceBox(r){const {center,size}=N.parts[r.part].boundsLdu,mid=r.position.map((n,i)=>n+r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+k*center[j],0)),half=mid.map((_,i)=>r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+Math.abs(k)*size[j]/2,0));return {min:mid.map((n,i)=>R(n-half[i])),max:mid.map((n,i)=>R(n+half[i]))};}
 function signedAxial(p){const f=P.parts[p.part];if(!f)throw Error('Missing actual axial source profile for '+p.part);return f.axialSpanLdu.map(n=>R(20*Math.abs(p.position[2])+n));}
 function check(parent,raw,o){
   const failed=(stage,reason)=>({ok:false,stage,reason}),v=C.validateAssembly(raw);
   if(!v.ok||v.components.length!==1)return failed('nominal-neutral',v.issues[0]?.code??'Disconnected');
   const audit=B.audit(raw);if(!audit.complete)return failed('mapping','A component lacks source mapping.');
   const by=new Map(raw.map(p=>[p.id,p])),old=new Map(parent.regularPlacements.map(p=>[p.id,p])),pinned=parent.regularPlacements.filter(p=>!moving(p.id)&&!/-input$/.test(p.id));
   if(pinned.some(p=>JSON.stringify(p)!==JSON.stringify(by.get(p.id))))return failed('fixed-core','Parent fixed support geometry changes.');
   const prior=C.validateAssembly(parent.regularPlacements),mateKey=m=>JSON.stringify(m),mates=new Set(v.mates.map(mateKey)),fixedMates=prior.mates.filter(m=>!moving(m.shaft)&&!moving(m.host));
   if(fixedMates.some(m=>!mates.has(mateKey(m))))return failed('fixed-core','Parent fixed connection lost.');
   const sourceRecords=new Map(audit.records.map(r=>[r.id,r])),signedBox=(id,side)=>{const b=sourceBox(sourceRecords.get(id));return side==='right'?[-b.max[2],-b.min[2]]:[b.min[2],b.max[2]];},
     coverage=[],gearIntervals=[],wheelClearance=[],requiredMates=[],caseBounds=X.envelopes(o.wheelDiameterMm).groups['differential-core'].sourceLateralIntervalStuds,sourceInput=X.envelopes(o.wheelDiameterMm).groups['input-support'].sourceLateralIntervalStuds;
   for(const side of sides){
     const id=k=>side+'-'+k,input=by.get(id('input')),output=by.get(id('output')),inputSource=signedAxial(input);
     if(Math.abs(inputSource[0]-signedAxial(old.get(input.id))[0])>E)return failed('fixed-core','Exact source shaft tip changed.');
     const req=(shaft,host,type)=>requiredMates.push({shaft:id(shaft),host:id(host),type});
     for(const x of [0,2]){
       const axle=x?'output':'input';for(const layer of ['2.5','5.5'])req(axle,'carrier-'+x+'-'+layer,'free-rotation');
       req(axle,axle+'-gear','keyed');
     }
     for(const x of [0,2])for(const y of [-2,2]){const shaft='carrier-tie-'+x+'-'+y;for(const layer of ['2.5','5.5'])req(shaft,'carrier-'+x+'-'+layer,'keyed');for(const layer of ['3','5'])if(by.has(id('carrier-cross-'+y+'-'+layer)))req(shaft,'carrier-cross-'+y+'-'+layer,'keyed');}
     for(const [axis,x] of [['input',0],['output',2]]){
       const lo=signedBox(id('carrier-'+x+'-2.5'),side)[1],hi=signedBox(id('carrier-'+x+'-5.5'),side)[0],g=signedAxial(by.get(id(axis+'-gear'))),travel=[R(lo-g[0]),R(hi-g[1])];
       if(travel[0]>-E||travel[1]<E)return failed('gear-interval','No positive envelope freedom between bearing plates.');
       gearIntervals.push({side,axis,sourceGearAxialSpanLdu:g,plateGapLdu:R(hi-lo),proposedGearTranslationLdu:travel,nominalSpacingStuds:o.bearingSpanStuds,plateFaceContactCertified:false});
     }
     const i=gearIntervals.at(-2),j=gearIntervals.at(-1),extrema=[...i.proposedGearTranslationLdu].flatMap(a=>j.proposedGearTranslationLdu.map(b=>Math.min(i.sourceGearAxialSpanLdu[1]+a,j.sourceGearAxialSpanLdu[1]+b)-Math.max(i.sourceGearAxialSpanLdu[0]+a,j.sourceGearAxialSpanLdu[0]+b)));
     i.minimumAxialEnvelopeOverlapLdu=j.minimumAxialEnvelopeOverlapLdu=R(Math.min(...extrema));
     if(i.minimumAxialEnvelopeOverlapLdu<=E)return failed('gear-interval','Gear axial envelopes can fully separate.');
     const shafts=raw.filter(p=>p.id===input.id||p.id===output.id||p.id.startsWith(id('carrier-tie-')));
     for(const shaft of shafts){
       const a=signedAxial(shaft),float=shaft.id===input.id?.5:0;
       for(const mate of v.mates.filter(m=>m.shaft===shaft.id&&['keyed','free-rotation'].includes(m.type))){
         const host=by.get(mate.host),port=C.place(host).ports[mate.port];if(!port||Math.abs(port.axis[2])!==1)return failed('source-seat','Unexpected non-coaxial seat.');
         const z=20*Math.abs(port.center[2]),h=10*port.depth,gear=gearIntervals.find(q=>q.side===side&&id(q.axis+'-gear')===mate.host),bounds=gear?gear.proposedGearTranslationLdu:[0,0],
          margin=R(Math.min(z-h+bounds[0]-a[0]-float,a[1]-float-z-h-bounds[1]));
         if(margin<-E)return failed('source-seat',shaft.id+' loses real axial span at '+host.id+'.');
         coverage.push({shaft:shaft.id,host:host.id,minimumSourceAxialCoverageLdu:margin});
       }
     }
     // Conservatively exclude all redesigned non-wheel assemblies (except
     // the coaxial shafts and known wheel bushes) from the inner rim face.
     const rim=by.get(id('wheel-rim')),tyre=by.get(id('wheel-tyre')),inner=Math.min(signedAxial(rim)[0],signedAxial(tyre)[0]);
     const carrier=raw.filter(p=>p.id.startsWith(side+'-carrier-')||p.id===id('input-gear')||p.id===id('output-gear')||p.id===id('input-stop-4')||p.id===id('output-stop-3'));
     const outer=Math.max(...carrier.map(p=>P.parts[p.part]?signedAxial(p)[1]:signedBox(p.id,side)[1])),minMoving=Math.min(...carrier.map(p=>P.parts[p.part]?signedAxial(p)[0]:signedBox(p.id,side)[0]));
     if(outer>inner+E)return failed('source-wheel-envelope','Redesigned carrier overlaps inner wheel source face.');
     if(minMoving<=20*Math.max(...caseBounds.map(Math.abs),...sourceInput.map(Math.abs))+E)return failed('source-core-envelope','Redesigned moving carrier is not laterally separated from fixed source case/input.');
     wheelClearance.push({side,sourceInnerWheelFaceLdu:R(inner),maximumCarrierSourceFaceLdu:R(outer),minimumLateralGapLdu:R(inner-outer)});
   }
   if(requiredMates.some(m=>!v.mates.some(q=>q.shaft===m.shaft&&q.host===m.host&&q.type===m.type)))return failed('required-mates','A bearing, tie or gear keyed seat is missing.');
   for(const s of sides)if(!v.mates.some(m=>m.type==='gear-pitch'&&m.shaft===s+'-input-gear'&&m.host===s+'-output-gear'))return failed('required-mates','Spur pitch mate missing.');
   const groups=Object.fromEntries(raw.filter(p=>moving(p.id)).map(p=>[p.id,p.id.split('-')[0]])),kin={groups,pivots:{left:[0,0,0],right:[0,0,0]},wheelCentres:Object.fromEntries(sides.map(s=>[s,by.get(s+'-wheel-rim').position])),joints:v.mates.filter(m=>!groups[m.shaft]&&groups[m.host]&&['free-rotation','keyed'].includes(m.type))},motion=M.sweep(raw,kin,[],policy.limitDeg);
   if(!motion.ok||sides.some(s=>motion.sides[s].minDegrees!==-20||motion.sides[s].maxDegrees!==20))return failed('nominal-motion','Previous independent 20 degree interval lost.');
   const source=raw.map(p=>({p,b:sourceBox(sourceRecords.get(p.id))})),original=X.envelopes(o.wheelDiameterMm),localBounds=source.map(({p,b})=>P.parts[p.part]&&p.axis[2]?signedAxial(p).map(n=>p.position[2]<0?-n/20:n/20):[-b.max[2]/20,-b.min[2]/20]),nom=raw.flatMap(p=>{const a=C.place(p);return [...(a.rod?[a.rod.box]:[]),...a.cells.map(c=>c.box)];}),width=R(Math.max(...localBounds.flat(),...nom.map(b=>b.max[2]))-Math.min(...localBounds.flat(),...nom.map(b=>b.min[2]))),track=R(Math.abs(by.get('right-wheel-rim').position[2]-by.get('left-wheel-rim').position[2]));
   return {ok:true,stage:'nominal-compact-research',partCount:raw.length+parent.sourceComponents.length,nominalMappedParts:raw.length,retainedFixedMates:fixedMates.length,totalMates:v.mates.length,widthStuds:width,sourceWidthStuds:R(Math.max(...localBounds.flat())-Math.min(...localBounds.flat())),wheelTrackStuds:track,widthReductionStuds:R(original.bounds.max[2]-original.bounds.min[2]-width),trackReductionStuds:R(original.trackStuds-track),sourceSeatCoverage:coverage,gearIntervals,wheelClearance,motion,physicalFitCertified:false,differentialMotionAccepted:false,vehicleInstalled:false};
 }
 const cache=new Map();
 function search({wheelDiameterMm=56}={}){
   if(![56,81.6].includes(wheelDiameterMm))return {schema,status:'unavailable',candidates:[],physicalFitCertified:false};
   if(cache.has(wheelDiameterMm))return copy(cache.get(wheelDiameterMm));
   const parent=D.generate({wheelDiameterMm});if(parent.status!=='nominal-supported-source-pinion-diagnostic')throw Error('Parent source input withheld.');
   const candidates=[],accepted=[];
   for(const bearingSpanStuds of policy.bearingSpansStuds)for(const inputLengthStuds of policy.inputLengthsStuds)for(const outputLengthStuds of policy.outputLengthsStuds)for(const tieLengthStuds of policy.tieLengthsStuds)for(const tieOffsetStuds of policy.tieOffsetStuds)for(const wheelApproachStuds of policy.wheelApproachStuds){
     const options={wheelDiameterMm,bearingSpanStuds,inputLengthStuds,outputLengthStuds,tieLengthStuds,tieOffsetStuds,wheelApproachStuds},raw=recipe(parent,options),result=check(parent,raw,options);
     const summary={...options,ok:result.ok,stage:result.stage,reason:result.reason??null,...(result.ok?{widthStuds:result.widthStuds,trackStuds:result.wheelTrackStuds,parts:result.partCount}: {})};candidates.push(summary);if(result.ok)accepted.push({options,raw,result});
   }
   accepted.sort((a,b)=>a.result.widthStuds-b.result.widthStuds||a.result.wheelTrackStuds-b.result.wheelTrackStuds||a.result.partCount-b.result.partCount||a.options.outputLengthStuds-b.options.outputLengthStuds);
   const chosen=accepted[0],selected=chosen?{options:chosen.options,summary:chosen.result}:null;
   let diagnostic=null;
   if(chosen){
     const audit=B.audit(chosen.raw),phaseMap=new Map(parent.records.map(r=>[r.id,r])),phaseBounds=new Map(parent.rotatedBounds.map(r=>[r.id,r.boundsLdu]));
     const records=audit.records.map(r=>({...r,...(phaseBounds.has(r.id)?{matrix:phaseMap.get(r.id).matrix,boundsLdu:phaseBounds.get(r.id)}:{boundsLdu:sourceBox(r)})})).concat(parent.sourceComponents.map(({role,...r})=>r));
     const ldr=['0 Technic Design Lab - COMPACT CARRIER RESEARCH ONLY','0 NOT FOR ASSEMBLY OR PURCHASE. '+scope,'0 Official LDraw source components, CC BY 4.0.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
     diagnostic={records,ldr,placements:chosen.raw,cameras:B.cameras(chosen.raw),physicalFitCertified:false};
   }
   const out={schema,status:chosen?'nominal-compact-research':'withheld',scope,policy,tested:candidates.length,accepted:accepted.length,candidates,selected,diagnostic,physicalFitCertified:false,differentialMotionAccepted:false,vehicleInstalled:false};
   cache.set(wheelDiameterMm,out);return copy(out);
 }
 function fit(report,width,track){if(!report.selected||![width,track].every(v=>Number.isFinite(v)&&v>0))return {status:'unavailable',physicalFitCertified:false};const s=report.selected.summary;return {status:width<s.widthStuds||Math.abs(s.wheelTrackStuds-track)>.5?'withheld-width-or-track':'lateral-envelope-only',widthMarginStuds:R(width-s.widthStuds),trackErrorStuds:R(s.wheelTrackStuds-track),minimumPerSideCompactionStuds:R(Math.max(0,(s.widthStuds-width)/2,(s.wheelTrackStuds-track)/2)),physicalFitCertified:false,vehicleInstalled:false};}
 return Object.freeze({schema,scope,policy,search,fit});
});
