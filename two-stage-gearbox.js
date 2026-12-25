/* v0.28 Original two-stage Technic gearbox proposal generator.
 * Fixed-scope 3-shaft, 2-plane compound train, using only nominal parts.
 * The output is NOT an independently verified physical build, tooth-phase
 * simulation, gearbox selector, or reproduction of manual instructions.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,
   typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel,
   typeof module==='object'&&module.exports?require('./drivetrain-preflight.js'):root.TechnicDrivetrainPreflight,
   typeof module==='object'&&module.exports?require('./mechanism-generator.js'):root.TechnicMechanismGenerator,
   typeof module==='object'&&module.exports?require('./axial-retention.js'):root.TechnicAxialRetention,
   typeof module==='object'&&module.exports?require('./axial-range-core.js'):root.TechnicAxialRange
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicTwoStageGearboxes=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,D,G,R,Range){
 'use strict';
 const SCHEMA='technic-original-two-stage-gearboxes-v1',EPS=1e-7,
   AXIS=[0,0,1],ALONG=[1,0,0],
   WORKING=['stage1-driver','stage1-driven',
     'stage2-driver','stage2-driven','input-axle','intermediate-axle','output-axle'],
   SHARED=['support-front','support-back'],
   SHAFTS=['input','intermediate','output'],
   OFFSET=SHAFTS.flatMap(id=>['support-front-'+id,'support-back-'+id]),
   STAGES=[
     {id:'stage1',driver:'stage1-driver',driven:'stage1-driven',
       shafts:['input-axle','intermediate-axle']},
     {id:'stage2',driver:'stage2-driver',driven:'stage2-driven',
       shafts:['intermediate-axle','output-axle']}
   ];
 const PARTS=P.catalog.filter(p=>p.geometryStatus==='nominal');
 const gears=PARTS.filter(p=>p.kind==='gear'&&p.profile==='spur'),
   supports=PARTS.filter(p=>p.kind==='beam'&&p.holes>=7&&p.portTypes.every(t=>t==='round'))
     .sort((a,b)=>a.holes-b.holes||a.id.localeCompare(b.id)),
   axles=PARTS.filter(p=>p.kind==='axle'&&p.length>=7&&p.length<=12)
     .sort((a,b)=>a.length-b.length||a.id.localeCompare(b.id));
 const RULES=Object.freeze({maxResults:5,maxCheckedLayouts:150,maxSpacerLayoutsChecked:120,
   maxRatioErrorPct:25,minAxleLengthStuds:7,
   stagePlanesStuds:[2,4],bearingPlanesStuds:[0,6]});
 const fail=s=>{throw Error(s);};
 const round=n=>Math.round(n*1000000)/1000000;
 const place=(id,part,x,z)=>M.clean({id,part,position:[x,0,z],axis:AXIS,along:ALONG});
 function build({stage1Driver,stage1Driven,stage2Driver,stage2Driven,bearing,axle,connectedFrameOnly=false}){
   const defs=[stage1Driver,stage1Driven,stage2Driver,stage2Driven,bearing,axle];
   if(defs.some(p=>!p||p.geometryStatus!=='nominal'))
     fail('Use modelled nominal parts only.');
   if([stage1Driver,stage1Driven,stage2Driver,stage2Driven].some(p=>p.kind!=='gear'||p.profile!=='spur')||
     (connectedFrameOnly?bearing.kind!=='plate':bearing.kind!=='beam'||bearing.portTypes.some(t=>t!=='round'))||
     axle.kind!=='axle'||axle.length<7)
     fail('The two-stage generator supports only spur gears, straight round-hole beams and 7L+ axles.');
   const s1=stage1Driver.pitchRadius+stage1Driven.pitchRadius,
     s2=stage2Driver.pitchRadius+stage2Driven.pitchRadius;
   const offset=G.halfSpacing(s1)||G.halfSpacing(s2);
   if(!Number.isSafeInteger(s1*2)||!Number.isSafeInteger(s2*2)||
     ((connectedFrameOnly||offset)?((!connectedFrameOnly&&!G.offsetBearings.includes(bearing))||!defs.slice(0,4).every(p=>G.offsetGearIds.includes(p.id))):bearing.holes<2+s1+s2))
     fail('Shaft spacing must fit the shared beams or use exact CAD gears with independent offset bearings.');
   const x0=1,x1=x0+s1,x2=x1+s2;
   const frame=connectedFrameOnly?G.studdedFrame([{id:'input',x:x0,radius:stage1Driver.radius},
     {id:'intermediate',x:x1,radius:Math.max(stage1Driven.radius,stage2Driver.radius)},
     {id:'output',x:x2,radius:stage2Driven.radius}],6,bearing.id):null;
   if(connectedFrameOnly&&!frame)return null;
   return M.validate([
     ...(connectedFrameOnly?frame:offset?G.offsetSupports(bearing,[{id:'input',x:x0},{id:'intermediate',x:x1},{id:'output',x:x2}],6):[
       place('support-front',bearing.id,0,0),
       place('support-back',bearing.id,0,6)]),
     place('stage1-driver',stage1Driver.id,x0,2),
     place('stage1-driven',stage1Driven.id,x1,2),
     place('stage2-driver',stage2Driver.id,x1,4),
     place('stage2-driven',stage2Driven.id,x2,4),
     place('input-axle',axle.id,x0,3),
     place('intermediate-axle',axle.id,x1,3),
     place('output-axle',axle.id,x2,3)
   ]);
 }
 function normalise(options={}){
   if(options===null||typeof options!=='object'||Array.isArray(options))
     fail('Provide gearbox generation settings.');
   const number=(name,value,lo,hi)=>{
     if(typeof value!=='number'||!Number.isFinite(value)||value<lo||value>hi)
       fail(name+' must be a number between '+lo+' and '+hi+'.');
     return value;
   };
   const runningClearanceStuds=R.clearanceValue(options.runningClearanceStuds??0),
     maxAxialPlayStuds=number('maxAxialPlayStuds',options.maxAxialPlayStuds??.2,0,1),
     minFaceOverlapStuds=number('minFaceOverlapStuds',options.minFaceOverlapStuds??.5,0,1);
   if(runningClearanceStuds&&options.retainAxles!==true)fail('Adjustable running clearance requires the retaining bush stack.');
   if(options.axialRangeFilter!==undefined&&typeof options.axialRangeFilter!=='boolean')fail('axialRangeFilter must be a boolean.');
   if(options.searchSpacerLayouts!==undefined&&typeof options.searchSpacerLayouts!=='boolean')fail('searchSpacerLayouts must be a boolean.');
   if(options.wholeStudFrameOnly!==undefined&&typeof options.wholeStudFrameOnly!=='boolean')fail('wholeStudFrameOnly must be a boolean.');
   const wholeStudFrameOnly=options.wholeStudFrameOnly===true;
   if(wholeStudFrameOnly&&options.offsetOnly===true)fail('Choose either whole-stud or half-stud shaft spacing.');
   const connectedFrameOnly=options.connectedFrameOnly===true||wholeStudFrameOnly;
   const axialRangeFilter=runningClearanceStuds>0&&options.axialRangeFilter!==false,
     maxRatioErrorPct=number('maxRatioErrorPct',options.maxRatioErrorPct??RULES.maxRatioErrorPct,0,RULES.maxRatioErrorPct);
   return {
     runningClearanceStuds,maxAxialPlayStuds,minFaceOverlapStuds,axialRangeFilter,searchSpacerLayouts:axialRangeFilter&&options.searchSpacerLayouts!==false,maxRatioErrorPct,retainAxles:options.retainAxles===true,connectedFrameOnly,wholeStudFrameOnly,offsetOnly:!wholeStudFrameOnly&&(options.offsetOnly===true||connectedFrameOnly),
     targetRatio:number('targetRatio',options.targetRatio??9,.0625,64),
     maxWidth:number('maxWidth',options.maxWidth??11,1,40),
     maxDepth:number('maxDepth',options.maxDepth??6,1,40),
     maxHeight:number('maxHeight',options.maxHeight??8,1,20),
     inventory:G.stock(options.availableParts??''),
     inputDegrees:number('inputDegrees',options.inputDegrees??360,-3600,3600)
   };
 }
 function inventoryHas(bom,inventory){
   return !inventory||bom.every(row=>row.quantity<=(inventory.get(row.id)||0));
 }
 function within(size,o){
   return size.widthStuds<=o.maxWidth+EPS&&
     size.depthStuds<=o.maxDepth+EPS&&
     size.heightStuds<=o.maxHeight+EPS;
 }
 function review(raw,{inputDegrees=360}={}){
   if(!Number.isFinite(inputDegrees)||Math.abs(inputDegrees)>3600)
     fail('Driver angle must be between -3600 and 3600 degrees.');
   const placed=M.validate(raw),base=placed.filter(p=>!R.added(p)),hasAxial=base.length!==placed.length;
   const connected=base.length===17,offset=base.length===13||connected,bearingIds=offset?OFFSET:SHARED,
     expected=[...WORKING,...bearingIds,...(connected?G.frameIds:[])];
   if(base.length!==expected.length||expected.some(id=>!base.some(p=>p.id===id)))
     fail('Two-stage preflight requires the original nine named placements or thirteen named independent-offset or seventeen named studded-frame placements.');
   if(bearingIds.some(id=>{const p=placed.find(p=>p.id===id);return connected?P.byId[p.part]?.kind!=='technic-brick':P.byId[p.part]?.kind!=='beam'||!P.byId[p.part].portTypes.every(t=>t==='round');}))
     fail('Bearing locations require modelled round-hole beams.');
   if(placed.some(p=>P.byId[p.part]?.geometryStatus!=='nominal'))
     fail('Two-stage mechanism analysis requires modelled nominal parts.');
   const part=new Map(placed.map(p=>[p.id,p])),
     full=C.validateAssembly(placed),
     cases=STAGES.map(t=>{
       const selectedSupports=offset?t.shafts.flatMap(id=>{
         const stem=id.replace('-axle','');return ['support-front-'+stem,'support-back-'+stem];}):SHARED;
       const subset=[...selectedSupports.map(id=>part.get(id)),
         part.get(t.driver),part.get(t.driven),...t.shafts.map(id=>part.get(id))];
       return {id:t.id,driverId:t.driver,drivenId:t.driven,
         preflight:D.gearPreflight(subset,{driverId:t.driver,inputDegrees})};
     }),
     shafts=D.axlePreflight(base),
     failures=[
       ...full.issues.map(i=>({...i,origin:'whole-assembly'})),
       ...shafts.issues.map(i=>({...i,origin:'axle-check'})),
       ...cases.flatMap(t=>t.preflight.issues.map(i=>({...i,origin:t.id})))
     ];
   if(offset){
     if(!WORKING.slice(0,4).every(id=>G.offsetGearIds.includes(part.get(id).part)))fail('Offset experiments require exact CAD-supported gear variants.');
     for(const stem of SHAFTS){
       const shaft=part.get(stem+'-axle');
       for(const side of ['front','back']){
         const id='support-'+side+'-'+stem,p=part.get(id);
         const correct=connected?full.mates.some(m=>m.type==='free-rotation'&&m.shaft===shaft.id&&m.host===id)&&
           p.position[2]===(side==='front'?0:6):
           G.offsetBearings.includes(P.byId[p.part])&&p.along.every((n,i)=>n===[0,1,0][i])&&p.position[0]===shaft.position[0]&&p.position[1]===shaft.position[1]&&p.position[2]===(side==='front'?0:6);
         if(!correct)
           failures.push({code:'OFFSET_SUPPORT_POSITION',origin:'whole-assembly',message:'Independent bearing must remain centred on its own shaft at the prescribed plane.',parts:[id,shaft.id]});
       }
     }
     if(!connected&&!cases.some(t=>G.halfSpacing(t.preflight.pitch.actualCentreStuds)))
       failures.push({code:'HALF_STUD_STAGE_REQUIRED',origin:'whole-assembly',message:'An offset experiment requires at least one half-stud pitch-centre stage.',parts:WORKING.slice(0,4)});
   }
   const wholeStudFrame=connected&&cases.every(t=>Number.isInteger(t.preflight.pitch.actualCentreStuds));
   const frameCheck=connected?G.frameReview(base):null;
   const axialReview=hasAxial?R.review(placed):null;
   if(axialReview)failures.push(...axialReview.issues.map(i=>({...i,origin:'axial-stack'})));
   if(frameCheck)failures.push(...frameCheck.issues.map(i=>({...i,origin:'stationary-frame'})));
   const keyed=full.mates.filter(m=>m.type==='keyed'&&!m.host.startsWith('axial-')),
     stageMates=full.mates.filter(m=>m.type==='gear-pitch'),
     expectedPairs=STAGES.every(t=>stageMates.some(m=>
       (m.shaft===t.driver&&m.host===t.driven)||
       (m.shaft===t.driven&&m.host===t.driver)));
   if(stageMates.length!==2||!expectedPairs)
     failures.push({code:'TWO_GEAR_MESHES_REQUIRED',origin:'whole-assembly',
       message:'The assembly must contain exactly its two intended gear-pitch mates.',
       parts:STAGES.flatMap(t=>[t.driver,t.driven])});
   for(const [id,count] of [['input-axle',1],['intermediate-axle',2],['output-axle',1]]){
     const actual=keyed.filter(m=>m.shaft===id).length;
     if(actual!==count)failures.push({code:'COMPOUND_SHAFT_KEYING',origin:'whole-assembly',
       message:id+' must seat exactly '+count+' keyed working gear(s), not '+actual+'.',
       parts:[id]});
   }
   const middle=keyed.filter(m=>m.shaft==='intermediate-axle').map(m=>m.host);
   if(!middle.includes('stage1-driven')||!middle.includes('stage2-driver'))
     failures.push({code:'COMPOUND_SHAFT_WRONG_GEARS',origin:'whole-assembly',
       message:'The intermediate axle must connect the first driven and second driver gears.',
       parts:['intermediate-axle','stage1-driven','stage2-driver']});
   if(placed.some(p=>!G.frameIds.includes(p.id)&&p.axis.some((v,i)=>v!==AXIS[i])))
     failures.push({code:'ORIENTATION_OUT_OF_SCOPE',origin:'whole-assembly',
       message:'Only common-direction parallel vertical shaft axes are checked in this two-stage prototype.',
       parts:['input-axle','intermediate-axle','output-axle']});
   const teeth=STAGES.map(t=>{
     const driver=P.byId[part.get(t.driver).part],
       driven=P.byId[part.get(t.driven).part];
     return {id:t.id,driverPartId:driver.id,drivenPartId:driven.id,
       driverTeeth:driver.teeth,drivenTeeth:driven.teeth,
       ratio:round(driven.teeth/driver.teeth)};
   });
   const ratio=(teeth[0].drivenTeeth/teeth[0].driverTeeth)*
     (teeth[1].drivenTeeth/teeth[1].driverTeeth);
   const idealAt=degrees=>({
     inputDegrees:round(degrees),
     intermediateDegrees:round(-degrees*teeth[0].driverTeeth/teeth[0].drivenTeeth),
     outputDegrees:round(degrees/ratio)
   });
   return {
     schema:SCHEMA,kind:'two-stage-gearbox',
     status:failures.length?'review-needed':'nominal-preflight-pass',
     stages:teeth.map((t,i)=>({...t,pitch:cases[i].preflight.pitch,
       nominalStatus:cases[i].preflight.status})),
     ratio:round(ratio),shaftCount:3,gearCount:4,
     bearingCount:bearingIds.length,supportLayout:connected?(wholeStudFrame?'studded-frame-whole':'studded-frame-offset'):offset?'external-fixture-offset':'shared-beams',
     externalFixtureRequired:offset&&!connected,fixtureNotice:connected?G.studdedNotice:offset?G.offsetNotice:null,frameReview:frameCheck,axialReview,axles:shafts.shafts,footprint:G.footprint(placed),
     idealMotion:{
       relation:'Two external straight-spur stages on one keyed intermediate axle.',
       direction:'input and output co-rotate in the shared world axis for two gear meshes',
       inputToOutputSpeed:round(1/ratio),
       selected:idealAt(inputDegrees),
       sampleAngles:[0,45,90,180,270,360].map(idealAt)
     },
     issues:failures,componentCount:full.components.length,
     physicalVerification:'not-tested',readyForPublicLearning:false,
     sourceProvenance:'Original nominal component layout, not recovered from official manuals.',
     untested:['Physical tooth phase, backlash and torque under load',
       'Axle retention, friction, bending and tolerances',
       'Part insertion order and whether the complete frame can be assembled',
       'Continuous gear rotation and collision-free moving clearances']
   };
 }
 function reviewAxialRange(raw,{appliedAsFilter=false}={}){
   const preflight=review(raw);
   if(preflight.status!=='nominal-preflight-pass'||!(preflight.axialReview?.runningClearanceStuds>0))
     fail('A valid positive-clearance compound is required for the full axial range screen.');
   return Range.screen({base:raw,ratio:preflight.ratio,supportLayout:preflight.supportLayout,
     externalFixtureRequired:preflight.externalFixtureRequired,fixtureNotice:preflight.fixtureNotice},{appliedAsFilter});
 }
 function generate(options={}){
   const o=normalise(options),pairs=[],combos=[],results=[],rejectionExamples=[],rejectionKeys=new Set(),
     stats={eligiblePairs:0,gearTrainsConsidered:0,layoutsChecked:0,
       stockRejected:0,spaceRejected:0,nominalRejected:0,clearanceRejected:0,axialRangeChecked:0,axialRangeRejected:0,axialRangeWarnings:0,axialRangeRejectedExact:0,spacerLayoutsChecked:0,spacerLayoutsRecovered:0,spacerSearchTruncated:false,searchTruncated:false};
   for(const driver of gears)for(const driven of gears){
     const spacing=driver.pitchRadius+driven.pitchRadius;
     if(spacing<1||!Number.isSafeInteger(spacing*2)||
       ((o.connectedFrameOnly||o.offsetOnly)&&![driver,driven].every(p=>G.offsetGearIds.includes(p.id)))||
       (!o.offsetOnly&&!Number.isInteger(spacing)))continue;
     pairs.push({driver,driven,spacing,ratio:driven.teeth/driver.teeth});
   }
   stats.eligiblePairs=pairs.length;
   for(const first of pairs)for(const second of pairs){
     if(o.offsetOnly&&!G.halfSpacing(first.spacing)&&!G.halfSpacing(second.spacing))continue;
     const ratio=first.ratio*second.ratio,
       error=Math.abs(ratio-o.targetRatio)/o.targetRatio;
     if(error*100>o.maxRatioErrorPct+EPS)continue;
     combos.push({first,second,ratio,error,span:first.spacing+second.spacing});
   }
   combos.sort((a,b)=>a.error-b.error||a.span-b.span||
     a.first.driver.id.localeCompare(b.first.driver.id)||
     a.first.driven.id.localeCompare(b.first.driven.id)||
     a.second.driver.id.localeCompare(b.second.driver.id)||
     a.second.driven.id.localeCompare(b.second.driven.id));
   stats.gearTrainsConsidered=combos.length;
   function assess(model,pair,bearing,axle){
     const {first,second}=pair;
      if(!model){stats.nominalRejected++;return 'nominal';}
      const size=G.footprint(model);
      if(!within(size,o)){stats.spaceRejected++;return 'space';}
      const bom=C.billOfMaterials(model);
      if(!inventoryHas(bom,o.inventory)){stats.stockRejected++;return 'stock';}
      const preflight=review(model,{inputDegrees:o.inputDegrees});
      if(preflight.status!=='nominal-preflight-pass'){
        stats.nominalRejected++;return 'nominal';
      }
      const clearanceScreen=o.runningClearanceStuds?R.screen(preflight.axialReview,o):null;
      if(clearanceScreen&&clearanceScreen.status!=='conditional-clearance-screen-pass'){stats.clearanceRejected++;return 'clearance';}
      let axialRangeScreen=null;
      if(o.runningClearanceStuds){
        stats.axialRangeChecked++;
        axialRangeScreen=Range.screen({base:model,ratio:preflight.ratio,supportLayout:preflight.supportLayout,
          externalFixtureRequired:preflight.externalFixtureRequired,fixtureNotice:preflight.fixtureNotice},{appliedAsFilter:o.axialRangeFilter});
        if(axialRangeScreen.status!=='nominal-range-screen-pass'){
          stats.axialRangeWarnings++;
          if(o.axialRangeFilter){
            stats.axialRangeRejected++;
            if(pair.error<.000001)stats.axialRangeRejectedExact++;
            const train=[first.driver.id,first.driven.id,second.driver.id,second.driven.id].join('/');
            if(rejectionExamples.length<3&&!rejectionKeys.has(train)){
              rejectionKeys.add(train);rejectionExamples.push({gearTrain:train,ratio:round(pair.ratio),
                warningPairCount:axialRangeScreen.warningPairCount,minimumFaceOverlapStuds:axialRangeScreen.minimumFaceOverlapStuds,
                firstWarning:axialRangeScreen.warnings[0]??null,issues:axialRangeScreen.issues});
            }
            return 'range';
          }
        }
      }
      results.push({
        clearanceScreen,axialRangeScreen,spacerLayout:preflight.axialReview?.spacerLayout??null,id:'two-stage-'+[first.driver.id,first.driven.id,second.driver.id,
          second.driven.id,bearing.id,axle.id].join('-')+(preflight.axialReview?.spacerLayout&&preflight.axialReview.spacerLayout!=='standard'?'-'+preflight.axialReview.spacerLayout:''),
        kind:'two-stage-gearbox',title:'Compound '+first.driver.teeth+'T → '+
          first.driven.teeth+'T / '+second.driver.teeth+'T → '+second.driven.teeth+'T',
        ratio:round(pair.ratio),targetRatio:o.targetRatio,
        ratioErrorPct:round(pair.error*100),exactRatio:pair.error<.000001,
        stages:preflight.stages,shaftCount:3,gearCount:4,
        supportLayout:preflight.supportLayout,externalFixtureRequired:preflight.externalFixtureRequired,fixtureNotice:preflight.fixtureNotice,frameReview:preflight.frameReview,axialReview:preflight.axialReview,
        bearingId:bearing.id,axleId:axle.id,
        placements:model,bom,footprint:size,preflight,
        status:'nominal-preflight-pass',physicalVerification:'not-tested',
        readyForPublicLearning:false,independentPartReview:'not-reviewed',
        originalDesign:true
      });
     return 'accepted';
   }
   outer:for(const pair of combos){
     const {first,second}=pair,
       gearCounts=new Map();
     for(const p of [first.driver,first.driven,second.driver,second.driven])
       gearCounts.set(p.id,(gearCounts.get(p.id)||0)+1);
     if(o.inventory&&[...gearCounts].some(([id,n])=>(o.inventory.get(id)||0)<n)){
       stats.stockRejected++;continue;
     }
     for(const bearing of o.connectedFrameOnly?G.plateChoices:o.offsetOnly?G.offsetBearings:supports){
       if(!o.connectedFrameOnly&&!o.offsetOnly&&bearing.holes<pair.span+2)continue;
       if(o.inventory&&(o.inventory.get(bearing.id)||0)<(o.connectedFrameOnly?2:o.offsetOnly?6:2)){
         stats.stockRejected++;continue;
       }
       for(const axle of axles){
         if(o.inventory&&(o.inventory.get(axle.id)||0)<3){
           stats.stockRejected++;continue;
         }
         if(stats.layoutsChecked>=RULES.maxCheckedLayouts){
           stats.searchTruncated=true;break outer;
         }
         if(o.retainAxles&&axle.length<(o.runningClearanceStuds?12:11))continue;
         const base=build({stage1Driver:first.driver,stage1Driven:first.driven,
           stage2Driver:second.driver,stage2Driven:second.driven,bearing,axle,connectedFrameOnly:o.connectedFrameOnly});
         const model=o.retainAxles&&base?R.add(base,{clearanceStuds:o.runningClearanceStuds}):base;
         stats.layoutsChecked++;
         const outcome=assess(model,pair,bearing,axle);
         if(base&&o.searchSpacerLayouts&&['range','clearance','nominal'].includes(outcome)){
           if(stats.spacerLayoutsChecked>=RULES.maxSpacerLayoutsChecked){stats.spacerSearchTruncated=true;continue;}
           for(const alt of R.alternativeStacks(base,{clearanceStuds:o.runningClearanceStuds})){
             if(stats.spacerLayoutsChecked>=RULES.maxSpacerLayoutsChecked){stats.spacerSearchTruncated=true;break;}
             stats.spacerLayoutsChecked++;
             if(assess(alt.placements,pair,bearing,axle)==='accepted'){stats.spacerLayoutsRecovered++;break;}
           }
         }
       }
     }
   }
   results.sort((a,b)=>a.ratioErrorPct-b.ratioErrorPct||
     a.footprint.widthStuds*a.footprint.depthStuds*a.footprint.heightStuds-
       b.footprint.widthStuds*b.footprint.depthStuds*b.footprint.heightStuds||
     a.id.localeCompare(b.id));
   return {
     schema:SCHEMA,kind:'two-stage-gearbox',offsetOnly:o.offsetOnly,connectedFrameOnly:o.connectedFrameOnly,wholeStudFrameOnly:o.wholeStudFrameOnly,retainAxles:o.retainAxles,runningClearanceStuds:o.runningClearanceStuds,maxAxialPlayStuds:o.maxAxialPlayStuds,minFaceOverlapStuds:o.minFaceOverlapStuds,axialRangeFilter:o.axialRangeFilter,searchSpacerLayouts:o.searchSpacerLayouts,maxRatioErrorPct:o.maxRatioErrorPct,targetRatio:o.targetRatio,
     spaceLimitStuds:{width:o.maxWidth,depth:o.maxDepth,height:o.maxHeight},
     stockRestricted:!!o.inventory,stats,axialRangeRejectionExamples:rejectionExamples,
     searchedCandidateCount:results.length,
     proposals:results.slice(0,RULES.maxResults),
     status:results.length?'candidates-found':'no-nominal-solution',
     message:results.length?
       'Nominal compound gearbox candidates only. No physical tooth or assembly test completed.':
       'No two-stage nominal candidate fits the selected ratio (within '+o.maxRatioErrorPct+'%), part quantities, dimensions and geometry checks.'+(stats.clearanceRejected?' '+stats.clearanceRejected+' layouts failed the selected nominal clearance thresholds.':'')+(stats.axialRangeRejected?' '+stats.axialRangeRejected+' layouts rejected by the full nominal axial range filter.':''),
     physicalVerification:'not-tested',readyForPublicLearning:false,
     sourceProvenance:'Original nominal geometry only; no manual imagery, derived assembly or verified construction rules.'
   };
 }
 function safeExport(result,index=0){
   if(!result||result.schema!==SCHEMA||!Array.isArray(result.proposals)||
     !Number.isInteger(index)||index<0||index>=result.proposals.length)
     fail('Choose a valid two-stage candidate.');
   const p=result.proposals[index],analysis=review(p.placements);
   if(analysis.status!=='nominal-preflight-pass'||result.retainAxles&&analysis.axialReview?.status!=='conditional-nominal-stack-pass')
     fail('Selected nominal gearbox no longer passes its checks.');
   if(result.wholeStudFrameOnly!==undefined&&typeof result.wholeStudFrameOnly!=='boolean')fail('Invalid whole-stud frame setting.');
   if(result.wholeStudFrameOnly===true&&analysis.supportLayout!=='studded-frame-whole'||
      result.connectedFrameOnly===true&&result.wholeStudFrameOnly!==true&&analysis.supportLayout!=='studded-frame-offset'||
      result.offsetOnly===true&&result.connectedFrameOnly!==true&&analysis.supportLayout!=='external-fixture-offset')
     fail('Selected gearbox no longer matches the requested support layout.');
   if(result.spaceLimitStuds&&!within(analysis.footprint,{maxWidth:result.spaceLimitStuds.width,maxDepth:result.spaceLimitStuds.depth,maxHeight:result.spaceLimitStuds.height}))
     fail('Selected gearbox no longer fits the requested dimensions.');
   const requested=R.clearanceValue(result.runningClearanceStuds??0);
   if(requested!==(analysis.axialReview?.runningClearanceStuds??0))fail('Selected stack no longer matches the requested running clearance.');
   if(result.searchSpacerLayouts!==undefined&&typeof result.searchSpacerLayouts!=='boolean')fail('Invalid spacer search setting.');
   if(analysis.axialReview?.spacerLayout&&analysis.axialReview.spacerLayout!=='standard'&&result.searchSpacerLayouts!==true)fail('Alternate spacer layout was not enabled.');
   const clearanceScreen=requested?R.screen(analysis.axialReview,result):null;
   if(clearanceScreen&&clearanceScreen.status!=='conditional-clearance-screen-pass')fail('Selected stack no longer passes nominal clearance screening.');
   if(result.axialRangeFilter!==undefined&&typeof result.axialRangeFilter!=='boolean')fail('Invalid axial range filter setting.');
   const rangeFilter=requested>0&&result.axialRangeFilter!==false,
     axialRangeScreen=requested?Range.screen({base:p.placements,ratio:analysis.ratio,supportLayout:analysis.supportLayout,
       externalFixtureRequired:analysis.externalFixtureRequired,fixtureNotice:analysis.fixtureNotice},{appliedAsFilter:rangeFilter}):null;
   if(rangeFilter&&axialRangeScreen.status!=='nominal-range-screen-pass')fail('Selected gearbox no longer passes the full nominal axial range filter.');
   const maxRatioErrorPct=result.maxRatioErrorPct??RULES.maxRatioErrorPct,
     exactRatio=analysis.stages.reduce((ratio,stage)=>ratio*stage.drivenTeeth/stage.driverTeeth,1),
     ratioErrorPct=Math.abs(exactRatio-result.targetRatio)/result.targetRatio*100;
   if(!Number.isFinite(result.targetRatio)||result.targetRatio<=0||!Number.isFinite(maxRatioErrorPct)||maxRatioErrorPct<0||
      maxRatioErrorPct>RULES.maxRatioErrorPct||ratioErrorPct>maxRatioErrorPct+EPS)fail('Selected gearbox no longer fits the requested ratio tolerance.');
   return {
     clearanceScreen,axialRangeScreen,wholeStudFrameOnly:result.wholeStudFrameOnly===true,axialRangeFilter:rangeFilter,searchSpacerLayouts:rangeFilter&&result.searchSpacerLayouts===true,spacerLayout:analysis.axialReview?.spacerLayout??null,maxRatioErrorPct,
     schema:SCHEMA,kind:'two-stage-gearbox',title:p.title,
     ratio:analysis.ratio,targetRatio:result.targetRatio,ratioErrorPct:round(ratioErrorPct),selectedIndex:index,
     footprint:analysis.footprint,
     stages:analysis.stages,supportLayout:analysis.supportLayout,externalFixtureRequired:analysis.externalFixtureRequired,fixtureNotice:analysis.fixtureNotice,frameReview:analysis.frameReview,axialReview:analysis.axialReview,
     placements:p.placements.map(x=>M.clean(x)),
     bom:C.billOfMaterials(p.placements),
     preflight:analysis,
     status:'nominal-proposal-only',
     physicalVerification:'not-tested',readyForPublicLearning:false,
     rightsReview:'original prototype only; no instructions republished',
     sourceProvenance:'Generated original three-shaft, two-plane compound gear design; not independently verified.'
   };
 }
 return Object.freeze({schema:SCHEMA,rules:RULES,build,review,reviewAxialRange,generate,safeExport});
});
