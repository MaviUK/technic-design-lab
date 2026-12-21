/* v0.52: raw user readings for loose axle/bearing specimens, bound to
 * an exact digital mate reference. No generated measurements or fit approval. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./editor-model'):root.TechnicEditorModel,
   local?require('./two-stage-gearbox'):root.TechnicTwoStageGearboxes,
   local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicBearingPhysicalCalibration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,S,C){
 'use strict';
 const schema='technic-bearing-physical-calibration-v1',round=n=>Math.round(n*1e6)/1e6,fail=s=>{throw Error(s);},
   rotations=['not-attempted','free-one-turn','binding-observed','incomplete'],slots=()=>[null,null,null];
 function model(raw){
   if(!Array.isArray(raw)||raw.length<9||raw.length>30)fail('Capture a valid original compound gearbox.');
   const placements=M.validate(raw),r=S.review(placements);
   if(r.status!=='nominal-preflight-pass')fail('The reference gearbox must pass nominal preflight.');
   const map=new Map(placements.map(p=>[p.id,p]));
   const mates=C.validateAssembly(placements).mates.filter(m=>m.type==='free-rotation').map(m=>({
     key:m.shaft+'|'+m.host+'|'+m.port,shaftId:m.shaft,hostId:m.host,portIndex:m.port,axlePartId:map.get(m.shaft).part,bearingPartId:map.get(m.host).part
   })).sort((a,b)=>a.key.localeCompare(b.key));
   if(!mates.length||mates.length>24)fail('No supported intended bearing mates in this snapshot.');
   return {placements,ratio:r.ratio,supportLayout:r.supportLayout,mates};
 }
 const blankPair=()=>({axleSpecimen:'',bearingSpecimen:'',matchesVariantAndPort:false,axleWidthMm:slots(),boreGoMm:slots(),boreNoGoMm:slots(),rotation:'not-attempted',gentleLooseUnpowered:false,notes:''});
 function blank(raw){const m=model(raw);return {placements:m.placements,date:'',
   calliper:{description:'',resolutionMm:null,accuracyMm:null,zeroChecked:false},pinGauges:{description:'',toleranceMm:null,sizesChecked:false},
   pairs:Object.fromEntries(m.mates.map(p=>[p.key,blankPair()]))};}
 const str=(x,label,max)=>typeof x==='string'&&x.length<=max?x.trim():fail(label+' must be text (at most '+max+' characters).'),
   bool=(x,label)=>typeof x==='boolean'?x:fail(label+' must be boolean.'),
   num=(x,label,min,max)=>x===null?null:typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max?x:fail(label+' must be between '+min+' and '+max+' mm or blank.');
 function values(x,label){if(!Array.isArray(x)||x.length!==3)fail(label+' needs three reading slots.');return x.map((v,i)=>num(v,label+' '+(i+1),.1,10));}
 function validate(input){
   if(!input||typeof input!=='object')fail('Provide a bearing measurement worksheet.');
   const m=model(input.placements),d=str(input.date,'Measurement date',10);
   if(d&&(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d))fail('Invalid measurement date.');
   const c=input.calliper,g=input.pinGauges;
   if(!input.pairs||Object.keys(input.pairs).length!==m.mates.length||m.mates.some(p=>!Object.hasOwn(input.pairs,p.key)))fail('Bearing entries do not match the exact intended mates.');
   const data={placements:m.placements,date:d,calliper:{description:str(c?.description,'Calliper identity',100),resolutionMm:num(c?.resolutionMm,'Display resolution',.001,1),accuracyMm:num(c?.accuracyMm,'Stated accuracy magnitude',.001,1),zeroChecked:bool(c?.zeroChecked,'Zero check')},
     pinGauges:{description:str(g?.description,'Pin gauge identity',100),toleranceMm:num(g?.toleranceMm,'Stated gauge size tolerance magnitude',.001,1),sizesChecked:bool(g?.sizesChecked,'Gauge sizes checked')},pairs:{}};
   for(const p of m.mates){
     const v=input.pairs[p.key],go=values(v?.boreGoMm,'GO pin size'),no=values(v?.boreNoGoMm,'NO-GO pin size');
     if(go.some((n,i)=>n!==null&&no[i]!==null&&n>=no[i]))fail('Each GO gauge must be strictly smaller than its NO-GO gauge ('+p.key+').');
     data.pairs[p.key]={axleSpecimen:str(v.axleSpecimen,'Axle specimen',100),bearingSpecimen:str(v.bearingSpecimen,'Bearing specimen',100),
       matchesVariantAndPort:bool(v.matchesVariantAndPort,'Specimen/port match'),axleWidthMm:values(v.axleWidthMm,'Axle maximum width'),boreGoMm:go,boreNoGoMm:no,
       rotation:rotations.includes(v.rotation)?v.rotation:fail('Invalid loose-pair rotation observation.'),gentleLooseUnpowered:bool(v.gentleLooseUnpowered,'Loose unpowered hand test'),notes:str(v.notes,'Specimen and test notes',500)};
   }
   return {m,data};
 }
 const entered=a=>a.filter(x=>x!==null);
 function report(input,cad=null){
   const {m,data}=validate(input),{calliper:c,pinGauges:g}=data,
     calReady=!!c.description&&c.resolutionMm!==null&&c.accuracyMm!==null&&c.zeroChecked,
     gaugesReady=!!g.description&&g.toleranceMm!==null&&g.sizesChecked,
     pairs=m.mates.map(p=>{
       const v=data.pairs[p.key],ax=entered(v.axleWidthMm),go=entered(v.boreGoMm),no=entered(v.boreNoGoMm),recorded=ax.length+go.length+no.length,
         specimens=!!v.axleSpecimen&&!!v.bearingSpecimen&&v.matchesVariantAndPort,
         widthStats=ax.length===3?{minimum:Math.min(...ax),maximum:Math.max(...ax),mean:round(ax.reduce((a,b)=>a+b,0)/3),spread:round(Math.max(...ax)-Math.min(...ax))}:null,
         widthFlag=!!widthStats&&c.resolutionMm!==null&&widthStats.spread>2*c.resolutionMm+1e-9,
         ga=go.length===3&&no.length===3&&gaugesReady,
         inconsistent=ga&&Math.max(...go.map(x=>x-g.toleranceMm))>Math.min(...no.map(x=>x+g.toleranceMm))+1e-9,
         warnings=[];
       if(widthFlag)warnings.push('Axle width spread exceeds two display increments.');
       if(inconsistent)warnings.push('Repeated GO/NO-GO brackets disagree even after stated pin-size allowance.');
       if(v.rotation==='binding-observed')warnings.push('Binding reported during loose pair hand rotation.');
       let axleBand=null,boreBand=null,gap=null,classification='not-compared';
       if(specimens&&calReady&&widthStats)axleBand=[round(Math.min(...ax)-c.accuracyMm-c.resolutionMm),round(Math.max(...ax)+c.accuracyMm+c.resolutionMm)];
       if(specimens&&ga&&!inconsistent)boreBand=[round(Math.min(...go)-g.toleranceMm),round(Math.max(...no)+g.toleranceMm)];
       if(axleBand&&boreBand&&!widthFlag){gap=[round(boreBand[0]-axleBand[1]),round(boreBand[1]-axleBand[0])];
         classification=gap[0]>0?'positive-descriptive-bracket':gap[1]<0?'negative-descriptive-bracket':'zero-within-descriptive-bracket';
         if(classification==='negative-descriptive-bracket')warnings.push('Reported descriptive diameter bracket entirely negative.');}
       const source=cad?.pairs?.find(q=>q.movingId===p.shaftId&&q.stationaryId===p.hostId&&q.portIndex===p.portIndex&&q.partIds[0]===p.axlePartId&&q.partIds[1]===p.bearingPartId);
       // CAD is freshly computed by the caller. These are descriptive
       // reference values, not measurements of that physical specimen.
       const cadReference=source?{sourceSchema:cad.schema,minimumRadialGapMm:source.worstWitness.gapMm,
         circularSensitivityRadialGapMm:round(source.circularSensitivityMinimumGapStuds*8),
         sampledBoreMinimumDiameterMm:round(16*Math.min(...source.sections.map(s=>s.boreMinRadiusStuds))),
         sampledBoreMaximumDiameterMm:round(16*Math.max(...source.sections.map(s=>s.boreMaxRadiusStuds))),
         sampledAxleMaximumEnvelopeDiameterMm:round(16*Math.max(...source.sections.map(s=>s.axleMaxRadiusStuds))),negativePhaseCount:source.finePhaseCounts.negative}:null;
       const reason=!specimens?'Identify both specimens and confirm exact part variants and hole index.':!calReady||!gaugesReady?'Record instrument identity, stated allowances and checks.':recorded<9?'Enter three independent axle widths and three GO/NO-GO pairs.':widthFlag||inconsistent?'Repeatability concern; descriptive gap withheld.':'Descriptive interval only; no calibrated uncertainty or physical fit approval.';
       return {...p,axleSpecimen:v.axleSpecimen,bearingSpecimen:v.bearingSpecimen,recorded,setupConfirmed:specimens,
         axleWidthStats:widthStats,axleDiameterBandMm:axleBand,boreGaugeBandMm:boreBand,diameterGapBracketMm:gap,
         concentricRadialGapBracketMm:gap?.map(n=>round(n/2))??null,classification,reason,rotation:v.rotation,
         rotationStatus:v.rotation==='not-attempted'?'not-tested':specimens&&v.gentleLooseUnpowered?'user-reported-loose-pair-only':'setup-not-confirmed',
         notes:v.notes,warnings,cadReference};
     });
   const recorded=pairs.reduce((n,p)=>n+p.recorded+(p.rotation!=='not-attempted'?1:0),0),warnings=pairs.flatMap(p=>p.warnings.map(w=>p.key+': '+w));
   return {schema,input:data,reference:{ratio:m.ratio,supportLayout:m.supportLayout,mates:m.mates,scope:'Exact captured digital mate references; user-identified loose specimens, not verified installed parts.'},
     pairs,evidence:{recorded,readings:pairs.reduce((n,p)=>n+p.recorded,0),readingSlots:pairs.length*9,descriptiveBrackets:pairs.filter(p=>p.diameterGapBracketMm!==null).length,
       totalPairs:pairs.length,rotationObservations:pairs.filter(p=>p.rotation!=='not-attempted').length,warnings},
     physicalVerification:recorded?'not-independently-verified':'not-tested',physicalFitCertified:false,buildabilityPromoted:false,readyForPublicLearning:false,
     limitations:'User-reported loose specimen observations only. GO/NO-GO sizes are whole-path indications; an axle maximum calliper width is not a full shape measurement. Reported instrument allowances and repeat ranges are not a calibrated uncertainty interval. Half of a diameter difference assumes concentric circular clearance; actual cross shape, eccentricity, friction, load and assembled alignment remain unverified. CAD sections use sampled surface radii, not a real bore gauge. No automatic model change.'};
 }
 function importWorksheet(payload){if(payload?.schema!==schema)fail('Unsupported bearing measurement worksheet.');return validate(payload.input).data;}
 return Object.freeze({schema,rotations:Object.freeze(rotations),model,blank,report,importWorksheet});
});
